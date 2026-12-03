import { getAccessToken } from '../auth/keycloak'
import { env } from '../config/env'

export const apiRequest = async <T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> => {
  const token = await getAccessToken()

  if (!token) {
    throw new Error('User is not authenticated')
  }

  const headers = new Headers(options.headers)

  headers.set('Authorization', `Bearer ${token}`)

  // Set JSON content type only when the body is not FormData
  if (options.body instanceof FormData) {
    headers.delete('Content-Type')
  } else if (options.body) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(`${env.API_BASE_URL}${endpoint}`, {
    ...options,
    headers
  })

  if (!response.ok) {
    const errorMessage = await response.text()

    throw new Error(errorMessage || `API request failed: ${response.status}`)
  }

  if (response.status === 204) {
    return null as T
  }

  return response.json() as Promise<T>
}
