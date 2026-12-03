import { DEFAULT_CURRENCY } from '@/lib/fields/default-currency'
import { isKnownCurrency } from '@/lib/fields/currencies'
import { AuthError, isCurrencyCode } from '@/lib/mock/types'
import type { Company, CurrencyCode, Recipient } from '@/lib/mock/types'
import { getSupabase } from './client'
import { getCompanyId } from './company-id'

const NAME_MIN = 2
const NAME_MAX = 100
const TAX_ID_MAX = 50
const RECIPIENT_FIELD_MAX = 254
const COLUMNS = 'name, tax_id, recipients, default_currency, locale'

/** The company's own ISO code is kept as is; only a value that isn't a 3-letter code (never stored by the API) falls back. */
const toCurrency = (value: unknown): CurrencyCode =>
  typeof value === 'string' && isCurrencyCode(value) ? value : DEFAULT_CURRENCY

const toRecipients = (value: unknown): Recipient[] => (Array.isArray(value) ? (value as Recipient[]) : []) // jsonb written by the app in this shape

interface CompanyRow {
  name: string
  tax_id: string
  recipients: unknown
  default_currency: unknown
  locale: unknown
}

/** A `companies` row (columns of `COLUMNS`) as the app's `Company`. */
export const toCompany = (row: CompanyRow): Company => ({
  name: row.name,
  taxId: row.tax_id,
  recipients: toRecipients(row.recipients),
  defaultCurrency: toCurrency(row.default_currency),
  locale: typeof row.locale === 'string' ? row.locale : null,
})

const validName = (value: string): string => {
  const name = value.trim().replace(/\s+/g, ' ')
  if (name.length < NAME_MIN || name.length > NAME_MAX) {
    throw new Error(`The company name must be ${NAME_MIN} to ${NAME_MAX} characters`)
  }
  return name
}

const validTaxId = (value: string): string => {
  const taxId = value.trim()
  if (taxId.length > TAX_ID_MAX) throw new Error(`The tax id must be at most ${TAX_ID_MAX} characters`)
  return taxId
}

const validLocale = (value: string | null): string | null => {
  if (value === null) return null
  try {
    const [tag] = Intl.getCanonicalLocales(value)
    if (tag !== undefined) return tag
  } catch {
    // falls through to the error below
  }
  throw new Error('The locale is not a valid language tag')
}

const validRecipients = (value: Recipient[]): Recipient[] => {
  if (!Array.isArray(value)) throw new Error('The recipients are not valid')
  return value.map((r) => {
    const ok =
      typeof r === 'object' &&
      r !== null &&
      typeof r.id === 'string' &&
      typeof r.name === 'string' &&
      typeof r.email === 'string' &&
      r.id.length > 0 &&
      r.id.length <= RECIPIENT_FIELD_MAX &&
      r.name.length <= RECIPIENT_FIELD_MAX &&
      r.email.length <= RECIPIENT_FIELD_MAX
    if (!ok) throw new Error('The recipients are not valid')
    return { id: r.id, name: r.name, email: r.email }
  })
}

/** Updates the caller's company (name, tax id, recipients, default currency, locale); only an owner or admin can (RLS). */
export const updateCompany = async (patch: Partial<Company>): Promise<Company> => {
  const update: Record<string, unknown> = {}
  if (patch.name !== undefined) update.name = validName(patch.name)
  if (patch.taxId !== undefined) update.tax_id = validTaxId(patch.taxId)
  if (patch.recipients !== undefined) update.recipients = validRecipients(patch.recipients)
  if (patch.defaultCurrency !== undefined) {
    if (!isKnownCurrency(patch.defaultCurrency)) throw new Error('The default currency is not a known currency')
    update.default_currency = patch.defaultCurrency
  }
  if (patch.locale !== undefined) update.locale = validLocale(patch.locale)
  if (Object.keys(update).length === 0) throw new Error('Nothing to update')

  const companyId = await getCompanyId()
  const { data, error } = await getSupabase().from('companies').update(update).eq('id', companyId).select(COLUMNS)
  if (error) {
    if (error.code === '23505') throw new AuthError('company_taken')
    throw new Error(`company update failed: ${error.message}`)
  }
  const row = data[0]
  if (row === undefined) throw new Error('Only an owner or admin can change the company')
  return toCompany(row)
}
