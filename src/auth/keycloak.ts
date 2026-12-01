
import Keycloak, { type KeycloakInstance } from "keycloak-js";

const keycloak: KeycloakInstance = new Keycloak({
  url: import.meta.env.VITE_KEYCLOAK_URL,
  realm: import.meta.env.VITE_KEYCLOAK_REALM,
  clientId: import.meta.env.VITE_KEYCLOAK_CLIENT_ID,
});

let initPromise: Promise<boolean> | null = null;

export const initializeKeycloak = (): Promise<boolean> => {
  if (!initPromise) {
    initPromise = keycloak
      .init({
        onLoad: "check-sso",
        pkceMethod: "S256",
        checkLoginIframe: false,
      })
      .catch((error) => {
        initPromise = null;
        throw error;
      });
  }

  return initPromise;
};

export const login = (): Promise<void> => {
  return keycloak.login({
    redirectUri: `${window.location.origin}/dashboard`,
  });
};

export const logout = (): Promise<void> => {
  return keycloak.logout({
    redirectUri: `${window.location.origin}/login`,
  });
};

export const getAccessToken = async (): Promise<string | null> => {
  if (!keycloak.authenticated) {
    return null;
  }

  try {
    await keycloak.updateToken(30);
    return keycloak.token ?? null;
  } catch (error) {
    console.error("Unable to refresh access token", error);
    await keycloak.login();
    return null;
  }
};

export const getUserRoles = (): string[] => {
  return keycloak.tokenParsed?.realm_access?.roles ?? [];
};

export const getKeycloak = (): KeycloakInstance => {
  return keycloak;
};
