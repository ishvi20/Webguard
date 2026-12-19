const API_BASE = "/api/auth";

export interface User {
  id: number;
  name: string;
  email: string;
}

interface AuthResponse {
  message: string;
  user: User;
}

function getCookie(name: string): string | null {
  const cookies = document.cookie.split(";");

  for (const cookie of cookies) {
    const [key, ...value] = cookie.trim().split("=");

    if (key === name) {
      return decodeURIComponent(value.join("="));
    }
  }

  return null;
}

async function initializeCSRF(): Promise<void> {
  const response = await fetch(`${API_BASE}/csrf`, {
    method: "GET",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("Unable to initialize secure session.");
  }
}

async function apiRequest<T>(
  endpoint: string,
  body?: Record<string, unknown>
): Promise<T> {
  await initializeCSRF();

  const csrfToken = getCookie("csrf_token");

  if (!csrfToken) {
    throw new Error("Security token missing. Please refresh.");
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      "X-CSRF-Token": csrfToken,
    },
    body: JSON.stringify(body ?? {}),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.detail || "Something went wrong.");
  }

  return data as T;
}

export const authService = {
  async register(
    name: string,
    email: string,
    password: string
  ): Promise<AuthResponse> {
    return apiRequest<AuthResponse>("/register", {
      name,
      email,
      password,
    });
  },

  async login(
    email: string,
    password: string
  ): Promise<AuthResponse> {
    return apiRequest<AuthResponse>("/login", {
      email,
      password,
    });
  },

  async getCurrentUser(): Promise<User> {
    const response = await fetch(`${API_BASE}/me`, {
      credentials: "include",
    });

    if (!response.ok) {
      throw new Error("Not authenticated.");
    }

    const data = await response.json();

    return data.user as User;
  },

  async logout(): Promise<void> {
    await apiRequest("/logout");
  },

  async forgotPassword(email: string): Promise<{ message: string }> {
    return apiRequest("/forgot-password", { email });
  },

  async resetPassword(
    token: string,
    new_password: string
  ): Promise<{ message: string }> {
    return apiRequest("/reset-password", {
      token,
      new_password,
    });
  },
};