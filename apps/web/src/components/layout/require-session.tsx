import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { RoutePending } from '@/components/layout/route-pending'
import { useHasCompany, useSession } from '@/lib/api'

/**
 * App routes need a session: without one the visitor goes to sign-in and comes back to the page they asked for.
 * With mocks off, a signed-in user without a company (a first Google sign-in) goes to the company step first.
 */
export const RequireSession = ({ children }: { children: ReactNode }) => {
  const session = useSession()
  const hasCompany = useHasCompany()
  const location = useLocation()
  if (session.status === 'loading') return <RoutePending forceVisible />
  if (session.status === 'signed-out') {
    const returnTo = encodeURIComponent(`${location.pathname}${location.search}`)
    return <Navigate to={`/sign-in?returnTo=${returnTo}`} replace />
  }
  if (hasCompany === undefined) return <RoutePending forceVisible />
  if (!hasCompany) return <Navigate to="/onboarding?step=company" replace />
  return <>{children}</>
}
