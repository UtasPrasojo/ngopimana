export function rating(value: number) {
  return Math.round(value).toLocaleString('en-US')
}
export function winRate(wins: number, matches: number) {
  return matches > 0 ? Math.round((wins / matches) * 100) : 0
}
export function signed(value: number) {
  return `${value >= 0 ? '+' : ''}${value.toFixed(1)}`
}
export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  if (typeof error === 'object' && error && 'message' in error && typeof error.message === 'string')
    return error.message
  return 'Something went wrong. Please try again.'
}
