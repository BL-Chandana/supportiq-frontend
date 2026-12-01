
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import {
  initializeKeycloak,
  getKeycloak,
  getUserRoles,
  login,
  logout,
} from "./keycloak";

import type Keycloak from "keycloak-js";

interface AuthContextType {
  initialized: boolean;
  authenticated: boolean;
  roles: string[];
  login: typeof login;
  logout: typeof logout;
  keycloak: Keycloak;
}

interface AuthProviderProps {
  children: ReactNode;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [initialized, setInitialized] = useState<boolean>(false);
  const [authenticated, setAuthenticated] = useState<boolean>(false);
  const [roles, setRoles] = useState<string[]>([]);

  useEffect(() => {
    initializeKeycloak()
      .then((isAuthenticated: boolean) => {
        setAuthenticated(isAuthenticated);
        setRoles(isAuthenticated ? getUserRoles() : []);
        setInitialized(true);
      })
      .catch((error: unknown) => {
        console.error("Keycloak initialization failed", error);
        setInitialized(true);
      });
  }, []);

  const keycloak = getKeycloak();

  const value: AuthContextType = {
    initialized,
    authenticated,
    roles,
    login,
    logout,
    keycloak,
  };

  if (!initialized) {
    return <div>Loading authentication...</div>;
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
};
