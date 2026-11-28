import type { AnyExtractedValue, DocumentType, FieldValue, Money } from '@/lib/mock/types'
import { rescaleMinor } from './currency-digits'

/** What the document's amounts are in: one code, 'mixed' when they differ, null when there are no amounts (or none filled). */
export type DocumentCurrency = string | 'mixed' | null

/** Whether the type has a money field or a money table column. */
export const hasMoneyFields = (type: DocumentType): boolean =>
  type.fields.some((field) => field.type === 'money' || (field.type === 'table' && field.columns?.some((column) => column.type === 'money')))

const amountsOf = (values: Record<string, FieldValue>): Money[] => {
  const amounts: Money[] = []
  for (const value of Object.values(values)) {
    if (value.type === 'money' && value.value) amounts.push(value.value)
    if (value.type === 'table') {
      for (const row of value.rows) {
        for (const cell of Object.values(row.cells)) if (cell.type === 'money' && cell.value) amounts.push(cell.value)
      }
    }
  }
  return amounts
}

export const documentCurrency = (values: Record<string, FieldValue>): DocumentCurrency => {
  const codes = new Set(amountsOf(values).map((amount) => amount.currency))
  if (codes.size === 0) return null
  return codes.size === 1 ? [...codes][0] : 'mixed'
}

/** The money fields and cells rewritten into `currency` (same major value, confidence 1); other values are left out. Empty amounts are left as they are (not marked verified). */
export const withDocumentCurrency = (values: Record<string, FieldValue>, currency: string): Record<string, FieldValue> => {
  const patch: Record<string, FieldValue> = {}
  for (const [id, value] of Object.entries(values)) {
    if (value.type === 'money') {
      if (!value.value) continue
      patch[id] = { ...value, value: { amount: rescaleMinor(value.value.amount, value.value.currency, currency), currency }, confidence: 1 }
    } else if (value.type === 'table') {
      let touched = false
      const rows = value.rows.map((row) => {
        const cells = { ...row.cells }
        for (const [columnId, cell] of Object.entries(cells)) {
          if (cell.type !== 'money' || !cell.value) continue
          touched = true
          cells[columnId] = { ...cell, value: { amount: rescaleMinor(cell.value.amount, cell.value.currency, currency), currency }, confidence: 1 }
        }
        return { ...row, cells }
      })
      if (touched) patch[id] = { ...value, rows }
    }
  }
  return patch
}


/** The assumed currency of an amount whose currency was not on the document, else null. */
export const assumedCurrencyOf = (value: FieldValue | AnyExtractedValue): string | null =>
  value.type === 'money' && value.value?.currencyAssumed ? value.value.currency : null

/** The value as a person's own: an assumed-currency flag on an amount (or on a table's amounts) is dropped. */
export const settled = <V extends FieldValue>(value: V): V => {
  if (value.type === 'money') {
    if (!value.value?.currencyAssumed) return value
    return { ...value, value: { amount: value.value.amount, currency: value.value.currency } }
  }
  if (value.type === 'table') {
    if (!value.rows.some((row) => Object.values(row.cells).some((cell) => assumedCurrencyOf(cell) !== null))) return value
    return { ...value, rows: value.rows.map((row) => ({ ...row, cells: Object.fromEntries(Object.entries(row.cells).map(([id, cell]) => [id, settled(cell)])) })) }
  }
  return value
}

/** How many filled amounts (scalars and table cells) have an assumed currency, and which currencies were assumed. */
export const assumedAmounts = (values: Record<string, FieldValue>): { count: number; currencies: string[] } => {
  const found: string[] = []
  for (const value of Object.values(values)) {
    if (value.type === 'table') {
      for (const row of value.rows) for (const cell of Object.values(row.cells)) found.push(assumedCurrencyOf(cell) ?? '')
    } else found.push(assumedCurrencyOf(value) ?? '')
  }
  const assumed = found.filter((code) => code !== '')
  return { count: assumed.length, currencies: [...new Set(assumed)] }
}

export const assumedFieldText = (currency: string): string => `No currency on the document: ${currency} assumed. Check the document.`

export const assumedNoticeText = (count: number, currencies: string[]): string =>
  `${count} ${count === 1 ? 'amount has' : 'amounts have'} no currency on the document, so ${currencies.join(', ')} was assumed. Check the document and set its currency.`
