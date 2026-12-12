import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { authService } from '@/services/api';
import { setUnauthorizedHandler } from '@/lib/api';
import type { User, ApiResponse } from '@/types';

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  /** Met à jour l'utilisateur courant sans reconnexion (ex. changement de nom). */
  updateUser: (user: User) => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const verifyToken = async () => {
      const storedToken = localStorage.getItem('auth_token');

      if (!storedToken) {
        localStorage.removeItem('auth_user');
        if (active) setLoading(false);
        return;
      }

      try {
        // Le rôle est toujours repris depuis le serveur : aucune confiance
        // dans le rôle éventuellement stocké dans localStorage.
        const response = await authService.me();
        if (!active) return;

        const userData = response.data as User;
        setToken(storedToken);
        setUser(userData);
        localStorage.setItem('auth_user', JSON.stringify(userData));
      } catch {
        localStorage.removeItem('auth_token');
        localStorage.removeItem('auth_user');
        if (active) {
          setToken(null);
          setUser(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    verifyToken();

    return () => {
      active = false;
    };
  }, []);

  // Toute réponse 401 déconnecte l'utilisateur, y compris sur les uploads.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('auth_user');
      setToken(null);
      setUser(null);
    });

    return () => setUnauthorizedHandler(() => {});
  }, []);

  const login = async (email: string, password: string) => {
    const response: ApiResponse<{ token: string; user: User }> = await authService.login(email, password);
    const { token: newToken, user: newUser } = response.data;
    localStorage.setItem('auth_token', newToken);
    localStorage.setItem('auth_user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  };

  const logout = async () => {
    if (token) {
      try {
        await authService.logout();
      } catch {
        // La déconnexion locale doit toujours avoir lieu, même si l'API échoue.
      }
    }
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_user');
    setToken(null);
    setUser(null);
  };

  const isAuthenticated = !!token && !!user;

  const updateUser = (nextUser: User) => {
    localStorage.setItem('auth_user', JSON.stringify(nextUser));
    setUser(nextUser);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, updateUser, isAuthenticated }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
