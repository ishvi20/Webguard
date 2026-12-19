
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

// User information returned by the backend
export interface User {
  id: number | string;
  name: string;
  email: string;
}

// Login data
interface LoginData {
  email: string;
  password: string;
  rememberMe: boolean;
}

// Registration data
interface RegisterData {
  name: string;
  email: string;
  password: string;
}

// Authentication context type
interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (data: LoginData) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => Promise<void>;
}

// Context creation
const AuthContext = createContext<AuthContextType | undefined>(
  undefined
);

const API_URL = "/api/auth";

// Get stored token
function getStoredToken(): string | null {
  return (
    localStorage.getItem("access_token") ||
    sessionStorage.getItem("access_token")
  );
}

// Save token
function saveToken(token: string, rememberMe: boolean) {
  localStorage.removeItem("access_token");
  sessionStorage.removeItem("access_token");

  if (rememberMe) {
    localStorage.setItem("access_token", token);
  } else {
    sessionStorage.setItem("access_token", token);
  }
}

// Clear token
function clearToken() {
  localStorage.removeItem("access_token");
  sessionStorage.removeItem("access_token");
}

// API response helper
async function handleResponse(response: Response) {
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.detail ||
      data.message ||
      data.error ||
      "Something went wrong. Please try again."
    );
  }

  return data;
}

// Authentication provider
export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Get current logged-in user
  async function fetchCurrentUser(token: string) {
    const response = await fetch(`${API_URL}/me`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });

    const data = await handleResponse(response);

    const currentUser = data.user ?? data;

    setUser(currentUser);
  }

  // Restore session when application loads
  useEffect(() => {
    let active = true;

    async function restoreSession() {
      const token = getStoredToken();

      if (!token) {
        if (active) {
          setLoading(false);
        }
        return;
      }

      try {
        const response = await fetch(`${API_URL}/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });

        const data = await handleResponse(response);

        if (active) {
          setUser(data.user ?? data);
        }
      } catch {
        clearToken();

        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    restoreSession();

    return () => {
      active = false;
    };
  }, []);

  // Login function
  async function login(data: LoginData): Promise<void> {
    const response = await fetch(`${API_URL}/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: data.email,
        password: data.password,
      }),
    });

    const result = await handleResponse(response);

    const token =
      result.access_token ||
      result.token;

    if (!token) {
      throw new Error("Login response did not contain an access token.");
    }

    saveToken(token, data.rememberMe);

    try {
      if (result.user) {
        setUser(result.user);
      } else {
        await fetchCurrentUser(token);
      }
    } catch (error) {
      clearToken();
      setUser(null);
      throw error;
    }
  }

  // Registration function
  async function register(data: RegisterData): Promise<void> {
    const response = await fetch(`${API_URL}/register`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: data.name,
        email: data.email,
        password: data.password,
      }),
    });

    await handleResponse(response);

    // Automatically log in after successful registration
    await login({
      email: data.email,
      password: data.password,
      rememberMe: true,
    });
  }

  // Logout function
  async function logout(): Promise<void> {
    const token = getStoredToken();

    try {
      if (token) {
        await fetch(`${API_URL}/logout`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });
      }
    } finally {
      clearToken();
      setUser(null);
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// Custom authentication hook
export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside an AuthProvider."
    );
  }

  return context;
}
