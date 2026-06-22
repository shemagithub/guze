import { createContext, useContext, useState, useEffect } from 'react';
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
  const [lastActivityAt, setLastActivityAt] = useState(Date.now());

  // Auto-logout after 20 minutes of inactivity
  useEffect(() => {
    const INACTIVITY_LIMIT_MS = 20 * 60 * 1000; // 20 minutes
    let timeoutId;

    const scheduleCheck = () => {
      clearTimeout(timeoutId);
      const elapsed = Date.now() - lastActivityAt;
      const remaining = Math.max(0, INACTIVITY_LIMIT_MS - elapsed);
      timeoutId = setTimeout(() => {
        // If still inactive and authenticated, log out
        if (token && user && Date.now() - lastActivityAt >= INACTIVITY_LIMIT_MS) {
          logout();
        } else {
          scheduleCheck();
        }
      }, remaining || 0);
    };

    scheduleCheck();
    return () => clearTimeout(timeoutId);
  }, [lastActivityAt, token, user]);

  // Track user activity events to refresh lastActivityAt
  useEffect(() => {
    const touch = () => setLastActivityAt(Date.now());
    const events = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll'];
    events.forEach(evt => window.addEventListener(evt, touch, { passive: true }));
    return () => events.forEach(evt => window.removeEventListener(evt, touch));
  }, []);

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

  const login = (userData, authToken) => {
    setUser(userData);
    setToken(authToken);
    localStorage.setItem('user', JSON.stringify(userData));
    localStorage.setItem('token', authToken);
    setLastActivityAt(Date.now());
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    clearStoredSession();
    setLastActivityAt(Date.now());
  };

  const updateUser = (updatedUserData) => {
    setUser(updatedUserData);
    localStorage.setItem('user', JSON.stringify(updatedUserData));
  };

  const isAuthenticated = () => {
    return !!user && !!token;
  };

  const value = {
    user,
    token,
    loading,
    login,
    logout,
    updateUser,
    isAuthenticated,
    lastActivityAt,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
