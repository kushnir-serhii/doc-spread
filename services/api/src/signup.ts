import type { SupabaseClient } from '@supabase/supabase-js'
import { CompanyError, companyNameTaken, createCompanyWithOwner, normalizeCompanyName, validateCompanyName } from './company.js'

/** Validated sign-up input: the company name is trimmed, the email too. */
export interface SignupRequest {
  companyName: string
  email: string
  password: string
}

export type SignupValidation = { ok: true; value: SignupRequest } | { ok: false; code: string; message: string }

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const validateSignup = (body: unknown): SignupValidation => {
  if (typeof body !== 'object' || body === null) return { ok: false, code: 'invalid_body', message: 'Send a JSON object' }
  const { companyName, email, password } = body as Record<string, unknown> // narrowed field by field below
  const validName = validateCompanyName(companyName)
  if (validName === undefined) {
    return { ok: false, code: 'invalid_company_name', message: 'companyName must be 2 to 100 characters' }
  }
  if (typeof email !== 'string' || email.trim().length > 254 || !EMAIL.test(email.trim())) {
    return { ok: false, code: 'invalid_email', message: 'email is not valid' }
  }
  if (typeof password !== 'string' || password.length < 8 || password.length > 200) {
    return { ok: false, code: 'invalid_password', message: 'password must be at least 8 characters' }
  }
  return { ok: true, value: { companyName: validName, email: email.trim(), password } }
}

/**
 * Creates a user (email already confirmed), their company (currency USD, no locale) and an active owner membership.
 * What was created is removed again if a later step fails. Never logs the password.
 */
export const signup = async (supabase: SupabaseClient, input: SignupRequest): Promise<{ userId: string; companyId: string }> => {
  const normalized = normalizeCompanyName(input.companyName)
  if (await companyNameTaken(supabase, normalized)) throw new CompanyError(409, 'company_taken', 'A company with this name already exists')

  const { data: created, error: userError } = await supabase.auth.admin.createUser({
    email: input.email,
    password: input.password,
    email_confirm: true,
  })
  if (userError) {
    if (userError.code === 'email_exists') throw new CompanyError(409, 'email_taken', 'This email is already registered')
    throw new Error(`user creation failed: ${userError.code ?? userError.status ?? 'unknown'}`)
  }
  const userId = created.user.id

  try {
    const { companyId } = await createCompanyWithOwner(supabase, { userId, email: input.email, companyName: input.companyName })
    return { userId, companyId }
  } catch (failure) {
    await supabase.auth.admin.deleteUser(userId)
    throw failure
  }
}
