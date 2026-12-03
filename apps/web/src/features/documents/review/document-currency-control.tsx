import { AlertTriangle } from 'lucide-react'
import { useId } from 'react'
import { CurrencySelect } from '@/components/currency-select'
import { Label } from '@/components/ui/label'
import { assumedAmounts, assumedNoticeText, documentCurrency, withDocumentCurrency } from '@/lib/fields/document-currency'
import type { FieldValue } from '@/lib/mock/types'

interface DocumentCurrencyControlProps {
  values: Record<string, FieldValue>
  /** omitted when the document is read-only */
  onValuesChange?: (patch: Record<string, FieldValue>) => void
}

/** The one currency of the document's amounts; choosing another rewrites every amount into the draft (saved like any edit). */
export const DocumentCurrencyControl = ({ values, onValuesChange }: DocumentCurrencyControlProps) => {
  const id = useId()
  const helpId = useId()
  const current = documentCurrency(values)
  const assumed = assumedAmounts(values)
  return (
    <div className="flex flex-col gap-2 rounded-md border bg-card p-3">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
        <div className="flex min-w-0 flex-col gap-0.5">
          <Label htmlFor={id}>Document currency</Label>
          <p id={helpId} className="text-xs text-muted-foreground">
            Changes every amount on this document.
          </p>
        </div>
        <CurrencySelect
          id={id}
          aria-describedby={helpId}
          value={current === 'mixed' || current === null ? '' : current}
          placeholder={current === 'mixed' ? 'Mixed' : 'Not set'}
          disabled={!onValuesChange}
          onChange={(code) => onValuesChange?.(withDocumentCurrency(values, code))}
          className="w-full sm:w-32"
        />
      </div>
      {onValuesChange && assumed.count > 0 && (
        <p className="flex items-start gap-1.5 rounded-md bg-confidence-low-bg p-2 text-sm">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {assumedNoticeText(assumed.count, assumed.currencies)}
        </p>
      )}
    </div>
  )
}
