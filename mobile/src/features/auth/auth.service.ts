import { apiRequest } from "../../services/apiClient";
import {
  clearTokens,
  getRefreshToken,
  saveTokens,
} from "../../services/tokenStorage";
import type {
  AuthUser,
  CurrentUserApiResponse,
  LoginApiResponse,
  RegisterApiResponse,
} from "../../types/auth.types";

/**
 * Authenticates an existing user, stores access + refresh tokens in SecureStore,
 * and returns the public user profile.
 */
export async function login(
  email: string,
  password: string,
): Promise<AuthUser> {
  const response = await apiRequest<LoginApiResponse>("/auth/login", {
    method: "POST",
    auth: false,
    body: {
      email: email.trim().toLowerCase(),
      password,
    },
  });

  await saveTokens({
    accessToken: response.data.accessToken,
    refreshToken: response.data.refreshToken,
  });

  return response.data.user;
}

/**
 * Registers a new user and immediately logs them in so they land inside the app.
 */
export async function registerAndLogin(
  email: string,
  password: string,
): Promise<AuthUser> {
  await apiRequest<RegisterApiResponse>("/auth/register", {
    method: "POST",
    auth: false,
    body: {
      email: email.trim().toLowerCase(),
      password,
    },
  });

  return login(email, password);
}

/**
 * Fetches the authenticated user's profile. Automatically triggers refresh rotation
 * via apiRequest if the short-lived access token has expired.
 */
export async function fetchCurrentUser(): Promise<AuthUser> {
  const response = await apiRequest<CurrentUserApiResponse>("/users/me");
  return response.user;
}

/**
 * Revokes the current refresh session on the backend and always clears local tokens,
 * even if the network request fails.
 */
export async function logout(): Promise<void> {
  const refreshToken = await getRefreshToken();

  try {
    if (refreshToken) {
      await apiRequest<{ message: string }>("/auth/logout", {
        method: "POST",
        auth: false,
        body: { refreshToken },
      });
    }
  } catch {
    // Even if offline or already revoked, proceed to wipe device tokens
  } finally {
    await clearTokens();
  }
}
