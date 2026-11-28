export function isInvalidAuthSessionError(error: {
  name?: string
  status?: number
}): boolean {
  return (
    error.name === 'AuthSessionMissingError' ||
    error.status === 400 ||
    error.status === 401 ||
    error.status === 403
  )
}
