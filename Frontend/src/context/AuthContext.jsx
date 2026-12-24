
import { createContext, useContext, useState } from "react";
import { authAPI, setAuthToken } from "../services/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);

  // Store authentication details after a successful request
  const saveSession = (data) => {
    const { token: accessToken, user: userData } = data;

    setAuthToken(accessToken);
    setToken(accessToken);
    setUser(userData);
  };

  // Create a new account
  const signup = async (name, email, password) => {
    const { data } = await authAPI.signup({
      name,
      email,
      password,
    });

    saveSession(data);
    return data;
  };

  // Authenticate an existing account
  const login = async (email, password) => {
    const { data } = await authAPI.login({
      email,
      password,
    });

    saveSession(data);
    return data;
  };

  // Clear the current session
  const logout = () => {
    setAuthToken(null);
    setToken(null);
    setUser(null);
  };

  const authValue = {
    token,
    user,
    isAuthenticated: !!token,
    signup,
    login,
    logout,
  };

  return (
    <AuthContext.Provider value={authValue}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook for accessing authentication
export const useAuth = () => {
  const auth = useContext(AuthContext);

  if (auth === null) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return auth;
};
