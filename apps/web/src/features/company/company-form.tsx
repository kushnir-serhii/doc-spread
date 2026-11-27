import { useId, useRef, useState, type FormEvent } from 'react'
import { LoaderCircle } from 'lucide-react'
import { CurrencySelect } from '@/components/currency-select'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { CurrencyCode } from '@/lib/fields/currencies'
import type { Company } from '@/lib/mock/types'

export type CompanyFormValues = Pick<Company, 'name' | 'taxId' | 'defaultCurrency'>

interface CompanyFormProps {
  initialValues: CompanyFormValues
  onSubmit: (values: CompanyFormValues) => void
  pending: boolean
  /** Message of a failed save; the form stays as it is. */
  error: string | null
  submitLabel: string
}

export const CompanyForm = ({ initialValues, onSubmit, pending, error, submitLabel }: CompanyFormProps) => {
  const id = useId()
  const nameRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState(initialValues.name)
  const [taxId, setTaxId] = useState(initialValues.taxId)
  const [currency, setCurrency] = useState<CurrencyCode>(initialValues.defaultCurrency)
  const [submitted, setSubmitted] = useState(false)

  const nameError = submitted && name.trim() === '' ? 'Enter your company name.' : null

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)
    const trimmed = name.trim()
    if (trimmed === '') {
      nameRef.current?.focus()
      return
    }
    onSubmit({ name: trimmed, taxId: taxId.trim(), defaultCurrency: currency })
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-name`}>Company name</Label>
        <Input
          id={`${id}-name`}
          ref={nameRef}
          autoComplete="organization"
          value={name}
          aria-invalid={nameError !== null}
          aria-describedby={nameError ? `${id}-name-error` : undefined}
          disabled={pending}
          onChange={(event) => setName(event.target.value)}
          className="min-h-touch md:min-h-9"
        />
        {nameError && (
          <p id={`${id}-name-error`} className="text-xs text-destructive">
            {nameError}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-tax-id`}>
          Tax ID <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <Input
          id={`${id}-tax-id`}
          value={taxId}
          disabled={pending}
          onChange={(event) => setTaxId(event.target.value)}
          className="min-h-touch md:min-h-9"
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-currency`}>Default currency</Label>
        <CurrencySelect
          id={`${id}-currency`}
          value={currency}
          onChange={setCurrency}
          disabled={pending}
          aria-describedby={`${id}-currency-help`}
          triggerClassName="min-h-touch md:min-h-9"
        />
        <p id={`${id}-currency-help`} className="text-xs text-muted-foreground">
          Used when a document doesn’t show a currency.
        </p>
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          Couldn’t save: {error}
        </p>
      )}
      <Button type="submit" disabled={pending} className="min-h-touch md:min-h-9">
        {pending && <LoaderCircle className="animate-spin" aria-hidden="true" />}
        {pending ? 'Saving…' : submitLabel}
      </Button>
    </form>
  )
}
