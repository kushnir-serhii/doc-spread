/** The shortlist pickers offer. A value or the company may carry any other ISO 4217 code. */
export const CURRENCIES = ['EUR', 'USD', 'GBP', 'PLN', 'CHF', 'SEK', 'NOK', 'DKK', 'CZK', 'HUF', 'UAH', 'JPY', 'CNY', 'CAD', 'AUD'] as const

/** Any 3-letter ISO 4217 code ("CHF", "SEK"): the backend stores whatever the model reads. */
export type CurrencyCode = string

const ISO_CURRENCY = /^[A-Z]{3}$/
export const isCurrencyCode = (value: string): boolean => ISO_CURRENCY.test(value)

let known: Set<string> | null | undefined

/** True for a code in the runtime's ISO 4217 list (THB yes, ABC no); falls back to the 3-letter shape where the list is missing. */
export const isKnownCurrency = (value: string): boolean => {
  if (!isCurrencyCode(value)) return false
  if (known === undefined) {
    try {
      known = new Set(Intl.supportedValuesOf('currency'))
    } catch {
      known = null
    }
  }
  return known === null || known.has(value)
}

/** The shortlist, plus `current` when it isn't on it (so a document's own code stays selectable). */
export const currencyOptions = (current?: string | null): CurrencyCode[] =>
  current && isCurrencyCode(current) && !CURRENCIES.some((code) => code === current) ? [...CURRENCIES, current] : [...CURRENCIES]
