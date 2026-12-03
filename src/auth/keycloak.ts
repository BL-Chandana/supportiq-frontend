import Keycloak, { type KeycloakInstance } from 'keycloak-js'
import { LocalUserDetails } from '../types/userDetails'
import { clearUserDetails, setUserDetails } from '../utils/userStorage'

const keycloak: KeycloakInstance = new Keycloak({
  url: import.meta.env.VITE_KEYCLOAK_URL,
  realm: import.meta.env.VITE_KEYCLOAK_REALM,
  clientId: import.meta.env.VITE_KEYCLOAK_CLIENT_ID
})

let initPromise: Promise<boolean> | null = null

export const initializeKeycloak = (): Promise<boolean> => {
  if (!initPromise) {
    initPromise = keycloak
      .init({
        onLoad: 'check-sso',
        pkceMethod: 'S256',
        checkLoginIframe: false
      })
      .then(authenticated => {
        if (authenticated) {
          saveUserDetails()
        }
        return authenticated
      })
      .catch(error => {
        initPromise = null
        throw error
      })
  }

  return initPromise
}

export const login = (): Promise<void> => {
  return keycloak.login({
    redirectUri: `${window.location.origin}/login`
  })
}

export const logout = (): Promise<void> => {
  clearUserDetails();
  return keycloak.logout({
    redirectUri: `${window.location.origin}/login`
  })
}

export const getAccessToken = async (): Promise<string | null> => {
  if (!keycloak.authenticated) {
    return null
  }

  try {
    await keycloak.updateToken(30)
    return keycloak.token ?? null
  } catch (error) {
    console.error('Unable to refresh access token', error)
    await keycloak.login()
    return null
  }
}

export const getUserRoles = (): string[] => {
  return keycloak.tokenParsed?.realm_access?.roles ?? []
}

export const getKeycloak = (): KeycloakInstance => {
  return keycloak
}

const saveUserDetails = (): void => {
  const user = keycloak.tokenParsed

  if (!user) return

  const userDetails: LocalUserDetails = {
    email: user.email ?? '',
    name: user.name ?? '',
    userId: user.sub ?? ''
  }

  setUserDetails(userDetails);
}
