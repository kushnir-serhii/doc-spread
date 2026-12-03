import { Navigate, useSearchParams } from 'react-router'
import { NotAvailableYet } from '@/components/layout/not-available-yet'
import { CreateCompanyStep } from '@/features/onboarding/create-company-step'
import { CompanyStep } from '@/features/onboarding/company-step'
import { OnboardingCard } from '@/features/onboarding/onboarding-card'
import { TypesStep } from '@/features/onboarding/types-step'
import { RoutePending } from '@/components/layout/route-pending'
import { useHasCompany, useSession } from '@/lib/api'
import { USE_MOCKS } from '@/lib/env'

const OnboardingSteps = () => {
  const [searchParams] = useSearchParams()

  if (searchParams.get('step') === 'types') {
    return (
      <OnboardingCard width="wide" step={USE_MOCKS ? 2 : undefined} title="What documents do you process?">
        <TypesStep />
      </OnboardingCard>
    )
  }
  return (
    <OnboardingCard width="narrow" step={1} title="Set up your company">
      <CompanyStep />
    </OnboardingCard>
  )
}

/**
 * With mocks off the types step is real, and so is the company step for a signed-in user without a company (a first
 * Google sign-in). Someone who already has a company keeps the "not available" notice for the company step.
 */
const OnboardingPage = () => {
  const [searchParams] = useSearchParams()
  const session = useSession()
  const hasCompany = useHasCompany()
  if (USE_MOCKS || searchParams.get('step') === 'types') return <OnboardingSteps />
  if (session.status === 'loading' || (session.status === 'signed-in' && hasCompany === undefined)) {
    return <RoutePending forceVisible />
  }
  if (session.status === 'signed-out') return <Navigate to="/sign-in?returnTo=%2Fonboarding%3Fstep%3Dcompany" replace />
  if (!hasCompany) {
    return (
      <OnboardingCard width="narrow" title="Set up your company">
        <CreateCompanyStep />
      </OnboardingCard>
    )
  }
  return (
    <div className="w-full max-w-sm">
      <NotAvailableYet
        title="Not available yet"
        description="Company setup is not available yet. Signing up already created your company; pick your document types in the next step."
        backTo="/onboarding?step=types"
        backLabel="Choose document types"
      />
    </div>
  )
}

export default OnboardingPage
