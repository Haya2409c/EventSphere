import React, { createContext, useCallback, useContext, useState } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('eventsphere_user');
    return saved ? JSON.parse(saved) : null;
  });

  const saveSession = (data) => {
    // Backend response chahe { token, user: {...} } ho ya flat { _id, name, role, token }
    const userData = data.user ? { ...data.user, token: data.token } : data;
    localStorage.setItem('eventsphere_user', JSON.stringify(userData));
    setUser(userData);
    return userData;
  };

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    return saveSession(data);
  };

  const register = async (payload) => {
    // payload: { name, email, password, role, companyName, companyCategory, interests }
    const { data } = await api.post('/auth/register', payload);
    return saveSession(data);
  };

  const logout = useCallback(() => {
    localStorage.removeItem('eventsphere_user');
    setUser(null);
  }, []);

  // The saved login data gets old (e.g. an admin approves the exhibitor later).
  // Get the latest data from the server and keep the same token.
  // Returns false if the account is no longer allowed in (rejected or deleted).
  const refreshUser = useCallback(async () => {
    try {
      const { data } = await api.get('/auth/me');
      setUser((old) => {
        if (!old) return old;
        const fresh = { ...old, ...data, token: old.token };
        localStorage.setItem('eventsphere_user', JSON.stringify(fresh));
        return fresh;
      });
      return true;
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        return false;
      }
      return true; // network problem: keep the old data
    }
  }, [logout]);

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user?.token, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);