import { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { getUserProfile } from '~api/userService.js';
import { clearStoredSession } from '~utils/authSession';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const lastActivityAtRef = useRef(Date.now());

  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
    clearStoredSession();
    lastActivityAtRef.current = Date.now();
  }, []);

  // Auto-logout after 20 minutes of inactivity (ref-based to avoid re-renders on activity)
  useEffect(() => {
    const INACTIVITY_LIMIT_MS = 20 * 60 * 1000;
    let timeoutId;

    const scheduleCheck = () => {
      clearTimeout(timeoutId);
      const elapsed = Date.now() - lastActivityAtRef.current;
      const remaining = Math.max(0, INACTIVITY_LIMIT_MS - elapsed);
      timeoutId = setTimeout(() => {
        if (token && user && Date.now() - lastActivityAtRef.current >= INACTIVITY_LIMIT_MS) {
          logout();
        } else if (token && user) {
          scheduleCheck();
        }
      }, remaining || 0);
    };

    const touch = () => {
      lastActivityAtRef.current = Date.now();
      if (token && user) scheduleCheck();
    };

    if (token && user) scheduleCheck();

    const events = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll'];
    events.forEach((evt) => window.addEventListener(evt, touch, { passive: true }));

    return () => {
      clearTimeout(timeoutId);
      events.forEach((evt) => window.removeEventListener(evt, touch));
    };
  }, [token, user, logout]);

  useEffect(() => {
    const onSessionCleared = () => {
      setUser(null);
      setToken(null);
    };
    window.addEventListener('auth:session-cleared', onSessionCleared);
    return () => window.removeEventListener('auth:session-cleared', onSessionCleared);
  }, []);

  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');

    if (storedToken && storedUser) {
      verifyToken(storedToken);
    } else {
      setLoading(false);
    }
  }, []);

  const verifyToken = async (tokenToVerify) => {
    try {
      const response = await getUserProfile();
      setUser(response.user);
      setToken(tokenToVerify);
    } catch {
      logout();
    } finally {
      setLoading(false);
    }
  };

  const login = useCallback((userData, authToken) => {
    const normalized = String(authToken || '').trim().replace(/^Bearer\s+/i, '');
    if (!userData || !normalized || normalized === 'null' || normalized === 'undefined') {
      return;
    }
    setUser(userData);
    setToken(normalized);
    localStorage.setItem('user', JSON.stringify(userData));
    localStorage.setItem('token', normalized);
    lastActivityAtRef.current = Date.now();
  }, []);

  const updateUser = useCallback((updatedUserData) => {
    setUser(updatedUserData);
    localStorage.setItem('user', JSON.stringify(updatedUserData));
  }, []);

  const isAuthenticated = useCallback(() => {
    return !!user && !!token;
  }, [user, token]);

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      login,
      logout,
      updateUser,
      isAuthenticated,
    }),
    [user, token, loading, login, logout, updateUser, isAuthenticated]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
