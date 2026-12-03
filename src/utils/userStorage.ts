import { LocalUserDetails } from '../types/userDetails'

export const setUserDetails = (user: LocalUserDetails): void => {
  localStorage.setItem('userDetails', JSON.stringify(user))
}

export const getUserDetails = (): LocalUserDetails | null => {
  const userData = localStorage.getItem('userDetails')

  if (!userData) {
    return null
  }

  try {
    return JSON.parse(userData) as LocalUserDetails
  } catch {
    return null
  }
}

export const getUserName = (): string => {
  return getUserDetails()?.name ?? ''
}

export const getUserEmail = (): string => {
  return getUserDetails()?.email ?? ''
}

export const getUserId = (): string => {
  return getUserDetails()?.userId ?? ''
}

export const clearUserDetails = (): void => {
  localStorage.removeItem('userDetails')
}
