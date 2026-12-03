import { useId, useState } from 'react'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectSeparator, SelectTrigger, SelectValue } from '@/components/ui/select'
import { currencyOptions, isKnownCurrency } from '@/lib/fields/currencies'
import { cn } from '@/lib/utils'

const OTHER = '__other__'

interface CurrencySelectProps {
  /** Any ISO 4217 code; one not on the shortlist stays shown and selected. */
  value: string
  /** Called only with a valid code. */
  onChange: (code: string) => void
  /** Id of the picker (for a visible <label htmlFor>). */
  id?: string
  'aria-label'?: string
  'aria-describedby'?: string
  disabled?: boolean
  /** Shown when `value` is '' (e.g. "Mixed"). */
  placeholder?: string
  /** Classes of the wrapper (width). */
  className?: string
  /** Classes of the picker button. */
  triggerClassName?: string
}

/** Shortlist of common currencies plus "Other…", which reveals a 3-letter code input checked against ISO 4217. */
export const CurrencySelect = ({
  value,
  onChange,
  id,
  'aria-label': ariaLabel,
  'aria-describedby': describedBy,
  disabled,
  placeholder,
  className,
  triggerClassName,
}: CurrencySelectProps) => {
  const errorId = useId()
  const [other, setOther] = useState(false)
  const [draft, setDraft] = useState('')
  const [touched, setTouched] = useState(false)
  // judged once three letters are typed or the input is left, not while typing
  const invalid = other && (draft.length === 3 || (touched && draft.length > 0)) && !isKnownCurrency(draft)

  const handleDraft = (raw: string) => {
    const code = raw.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3)
    setDraft(code)
    if (isKnownCurrency(code)) onChange(code)
  }

  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <Select
        value={other ? OTHER : value || undefined}
        disabled={disabled}
        onValueChange={(next) => {
          if (next === OTHER) {
            setOther(true)
            setTouched(false)
            setDraft(currencyOptions().some((code) => code === value) ? '' : value)
          } else {
            setOther(false)
            onChange(next)
          }
        }}
      >
        <SelectTrigger id={id} aria-label={ariaLabel} aria-describedby={describedBy} className={cn('w-full', triggerClassName)}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {currencyOptions(other || !value ? null : value).map((code) => (
            <SelectItem key={code} value={code}>
              {code}
            </SelectItem>
          ))}
          <SelectSeparator />
          <SelectItem value={OTHER}>Other…</SelectItem>
        </SelectContent>
      </Select>
      {other && (
        <>
          <Input
            autoFocus
            value={draft}
            disabled={disabled}
            maxLength={3}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            placeholder="THB"
            aria-label={ariaLabel ? `${ariaLabel}, other code` : 'Other currency code'}
            aria-invalid={invalid}
            aria-describedby={invalid ? errorId : undefined}
            onChange={(event) => handleDraft(event.target.value)}
            onBlur={() => setTouched(true)}
            className="min-h-touch text-center uppercase tabular-nums md:min-h-9"
          />
          {invalid && (
            <p id={errorId} role="alert" className="text-xs text-destructive">
              {draft.length < 3 ? 'Enter a 3-letter code.' : `“${draft}” isn’t a currency code.`}
            </p>
          )}
        </>
      )}
    </div>
  )
}
