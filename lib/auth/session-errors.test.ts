import { describe, expect, it } from 'vitest'
import { isInvalidAuthSessionError } from './session-errors'

describe('auth session errors', () => {
  it('identifies expired or missing sessions as unauthenticated', () => {
    expect(isInvalidAuthSessionError({ name: 'AuthSessionMissingError' })).toBe(true)
    expect(isInvalidAuthSessionError({ status: 401 })).toBe(true)
    expect(isInvalidAuthSessionError({ status: 403 })).toBe(true)
  })

  it('does not treat auth service failures as invalid credentials', () => {
    expect(isInvalidAuthSessionError({ status: 500 })).toBe(false)
    expect(isInvalidAuthSessionError({ name: 'AuthRetryableFetchError' })).toBe(false)
  })
})
