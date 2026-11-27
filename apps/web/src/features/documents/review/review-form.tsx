import type { Ref } from 'react'
import { fieldFocusId } from '@/features/documents/fields/field-focus-ids'
import { FIELD_TYPE_META } from '@/lib/fields/field-meta'
import { getComputedColumnIds } from '@/lib/fields/computed-fields'
import type { ComputeOutcome } from '@/lib/fields/evaluate'
import type { RowComputeOutcomes } from '@/lib/fields/evaluate-rows'
import type { DocumentType, FieldValue } from '@/lib/mock/types'
import type { RowFailures } from '@/features/documents/fields/row-failures'
import { hasMoneyFields } from '@/lib/fields/document-currency'
import { DocumentCurrencyControl } from './document-currency-control'
import { ReviewFieldRow } from './review-field-row'
import type { ReviewPointing } from './use-review-pointing'

interface ReviewFormProps {
  docId: string
  type: DocumentType
  /** the draft values */
  values: Record<string, FieldValue>
  /** omitted when the document is read-only */
  onValueChange?: (fieldId: string, next: FieldValue) => void
  onConfirm?: (fieldId: string) => void
  /** several fields at once; omitted when read-only */
  onValuesChange?: (patch: Record<string, FieldValue>) => void
  pointing?: ReviewPointing
  /** one outcome per computed field */
  computed: Record<string, ComputeOutcome>
  /** one outcome per cell of a computed column */
  rowOutcomes: RowComputeOutcomes
  /** fields read by a failed check */
  involvedFieldIds: ReadonlySet<string>
  /** table field id → the rows a failed row check fails in */
  rowFailures: ReadonlyMap<string, RowFailures>
  /** a field (or table cell) took focus; id as in field-focus-ids.ts */
  onFieldFocus: (id: string) => void
  onFieldHover: (id: string | null) => void
  ref?: Ref<HTMLDivElement>
}

const focusIdOf = (target: EventTarget): string | null =>
  target instanceof HTMLElement ? (target.closest<HTMLElement>('[data-focus-id]')?.dataset.focusId ?? null) : null

/** Every field of the type, in order. Focus and hover are caught once here instead of on every field. */
export const ReviewForm = ({
  docId,
  type,
  values,
  onValueChange,
  onConfirm,
  onValuesChange,
  pointing,
  computed,
  rowOutcomes,
  involvedFieldIds,
  rowFailures,
  onFieldFocus,
  onFieldHover,
  ref,
}: ReviewFormProps) => (
  <div
    ref={ref}
    role="group"
    aria-label="Extracted fields"
    className="flex flex-col gap-3"
    onFocus={(event) => {
      const id = focusIdOf(event.target)
      if (id) onFieldFocus(id)
    }}
    onMouseOver={(event) => onFieldHover(focusIdOf(event.target))}
    onMouseLeave={() => onFieldHover(null)}
  >
    {hasMoneyFields(type) && <DocumentCurrencyControl values={values} onValuesChange={onValuesChange} />}
    {type.fields.length === 0 && <p className="text-sm text-muted-foreground">This type has no fields.</p>}
    {type.fields.map((field) => (
      <ReviewFieldRow
        key={field.id}
        field={field}
        value={values[field.id] ?? FIELD_TYPE_META[field.type].empty()}
        focusId={fieldFocusId(docId, field.id)}
        onChange={onValueChange && ((next) => onValueChange(field.id, next))}
        onConfirm={onConfirm && (() => onConfirm(field.id))}
        pointing={pointing}
        computed={computed[field.id]}
        involved={involvedFieldIds.has(field.id)}
        failedRows={rowFailures.get(field.id)}
        fields={type.fields}
        rowOutcomes={rowOutcomes[field.id]}
        computedColumnIds={field.type === 'table' ? getComputedColumnIds(type, field.id) : undefined}
      />
    ))}
  </div>
)
