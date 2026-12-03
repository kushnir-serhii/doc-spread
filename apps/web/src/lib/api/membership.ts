import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { USE_MOCKS } from '@/lib/env'
import { createCompany } from '@/lib/real/create-company'
import { hasCompany } from '@/lib/real/company-id'
import { companyKeys } from './company'
import { useSession } from './auth'

export const membershipKeys = {
  all: ['membership'] as const,
  /** Per user, so a second sign-in in the same tab never reads the previous user's answer. */
  mine: (email: string) => [...membershipKeys.all, email] as const,
}

/**
 * Does the signed-in user have a company? Always `true` with mocks on (the mock user has one).
 * `undefined` while it is being read (or there is no session). A failed lookup answers `true`: the guard must not
 * send someone who may have a company to the company step; the pages show their own load errors.
 */
export const useHasCompany = (): boolean | undefined => {
  const session = useSession()
  const email = session.status === 'signed-in' ? session.user.email : ''
  const query = useQuery({
    queryKey: membershipKeys.mine(email),
    queryFn: hasCompany,
    enabled: !USE_MOCKS && email !== '',
    staleTime: Infinity,
  })
  if (USE_MOCKS || query.isError) return true
  return query.data
}

/** Real mode only: creates the company through the API, then refreshes everything that depends on membership. */
export const useCreateCompany = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createCompany,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: membershipKeys.all }),
        queryClient.invalidateQueries({ queryKey: companyKeys.all }),
      ])
    },
  })
}
