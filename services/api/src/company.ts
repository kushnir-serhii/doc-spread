import type { SupabaseClient } from '@supabase/supabase-js'

/** A refusal the router answers with `status` and `code` (sign-up and `POST /companies` share it). */
export class CompanyError extends Error {
  readonly status: number
  readonly code: string
  constructor(status: number, code: string, message: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

/** Trim, collapse inner whitespace, lowercase. The same rule as the unique index `companies_name_normalized_key`. */
export const normalizeCompanyName = (name: string): string => name.trim().replace(/\s+/g, ' ').toLowerCase()

/** The trimmed name when it is a string of 2 to 100 characters, otherwise `undefined`. */
export const validateCompanyName = (value: unknown): string | undefined => {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  return trimmed.length >= 2 && trimmed.length <= 100 ? trimmed : undefined
}

/** `%` and `_` are wildcards in `ilike`; `\` escapes them. */
const escapeLike = (text: string): string => text.replace(/[\\%_]/g, (char) => `\\${char}`)

/** Is there a company whose normalized name equals this one? (The index is the final guard against races.) */
export const companyNameTaken = async (supabase: SupabaseClient, normalized: string): Promise<boolean> => {
  const pattern = `%${normalized.split(' ').map(escapeLike).join('%')}%`
  const { data, error } = await supabase.from('companies').select('name').ilike('name', pattern).limit(100)
  if (error) throw new Error(`company lookup failed: ${error.message}`)
  return data.some((row) => typeof row.name === 'string' && normalizeCompanyName(row.name) === normalized)
}

/** Does this user have any membership row (whatever its status)? One company per user. */
export const userHasMembership = async (supabase: SupabaseClient, userId: string): Promise<boolean> => {
  const { data, error } = await supabase.from('team_members').select('id').eq('user_id', userId).limit(1)
  if (error) throw new Error(`membership lookup failed: ${error.message}`)
  return data.length > 0
}

/**
 * Creates the company (currency USD, no locale) and the user's active owner membership; removes the company again
 * if the membership fails. The user must exist already; what happens to them on failure is the caller's business.
 */
export const createCompanyWithOwner = async (
  supabase: SupabaseClient,
  input: { userId: string; email: string; companyName: string },
): Promise<{ companyId: string }> => {
  const { data: company, error: companyError } = await supabase
    .from('companies')
    .insert({ name: input.companyName.replace(/\s+/g, ' '), default_currency: 'USD' })
    .select('id')
    .single()
  if (companyError) {
    // 23505: the unique index on the normalized name caught a parallel request
    if (companyError.code === '23505') throw new CompanyError(409, 'company_taken', 'A company with this name already exists')
    throw new Error(`company insert failed: ${companyError.message}`)
  }
  const { error: memberError } = await supabase
    .from('team_members')
    .insert({ company_id: company.id, user_id: input.userId, email: input.email, role: 'owner', status: 'active' })
  if (memberError) {
    await supabase.from('companies').delete().eq('id', company.id) // cascades to the membership
    throw new Error(`membership insert failed: ${memberError.message}`)
  }
  return { companyId: company.id }
}
