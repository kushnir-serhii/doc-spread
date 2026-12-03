import { useId, useRef, useState, type FormEvent } from 'react'
import { LoaderCircle } from 'lucide-react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useCreateCompany } from '@/lib/api'
import { AuthError } from '@/lib/mock/types'
import { CompanyExistsError } from '@/lib/real/create-company'
import { GENERIC_ERROR, authErrorMessage } from '@/features/auth/auth-error-message'

const nameMessage = (name: string): string | null => {
  const length = name.trim().length
  if (length === 0) return 'Enter your company name.'
  return length < 2 || length > 100 ? 'Use 2 to 100 characters.' : null
}

const errorMessage = (error: Error): string => {
  if (error instanceof AuthError) return authErrorMessage(error.code)
  if (error instanceof CompanyExistsError) return error.message
  return GENERIC_ERROR
}

/** Real mode: a signed-in user without a company names it (name only; the currency starts as USD, as at sign-up). */
export const CreateCompanyStep = () => {
  const id = useId()
  const navigate = useNavigate()
  const create = useCreateCompany()
  const nameRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const nameError = submitted ? nameMessage(name) : null
  const pending = create.isPending

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)
    if (nameMessage(name) !== null) {
      nameRef.current?.focus()
      return
    }
    create.mutate({ companyName: name.trim() }, { onSuccess: () => void navigate('/onboarding?step=types') })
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
      {create.error && (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage(create.error)}
        </p>
      )}
      <Button type="submit" disabled={pending} className="min-h-touch md:min-h-9">
        {pending && <LoaderCircle className="animate-spin" aria-hidden="true" />}
        {pending ? 'Creating…' : 'Continue'}
      </Button>
    </form>
  )
}
