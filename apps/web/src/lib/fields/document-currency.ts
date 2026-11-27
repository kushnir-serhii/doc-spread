import type { DocumentType, FieldValue, Money } from '@/lib/mock/types'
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
