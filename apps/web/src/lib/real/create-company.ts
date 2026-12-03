import { AuthError } from '@/lib/mock/types'
import { ApiError, apiFetch } from './api-fetch'

/** Creates the signed-in user's company and owner membership (`POST /companies`; the server reads the user from the token). */
export const createCompany = async (input: { companyName: string }): Promise<{ companyId: string }> => {
  try {
    const body = await apiFetch('/companies', { body: { companyName: input.companyName } })
    const companyId = typeof body === 'object' && body !== null && 'companyId' in body ? body.companyId : undefined
    if (typeof companyId !== 'string') throw new Error('The company was created but the answer had no id')
    return { companyId }
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.code === 'company_taken') throw new AuthError('company_taken')
      if (error.code === 'already_member') throw new CompanyExistsError()
      if (error.status === 429) throw new AuthError('rate_limited')
    }
    throw error
  }
}

/** The user already has a company: the caller should move on instead of creating another. */
export class CompanyExistsError extends Error {
  constructor() {
    super('You already have a company.')
    this.name = 'CompanyExistsError'
  }
}
