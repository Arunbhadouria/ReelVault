import { API_BASE_URL } from "../config/env";
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  saveTokens,
} from "./tokenStorage";

export class ApiError extends Error {
  status: number;
  errors?: unknown[];

  constructor(status: number, message: string, errors?: unknown[]) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

export interface ApiRequestOptions {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  /** Set to false on public endpoints like /auth/login or /auth/register */
  auth?: boolean;
}

type SessionExpiredHandler = () => void;

let onSessionExpired: SessionExpiredHandler | null = null;
let refreshInFlight: Promise<string | null> | null = null;

/**
 * Registers a callback triggered whenever refresh-token rotation fails
 * so the Auth context can return the user cleanly to the Login screen.
 */
export function setSessionExpiredHandler(
  handler: SessionExpiredHandler | null,
): void {
  onSessionExpired = handler;
}

async function performTokenRefresh(): Promise<string | null> {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) {
    return null;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ refreshToken }),
    });

    if (!response.ok) {
      await clearTokens();
      onSessionExpired?.();
      return null;
    }

    const json = (await response.json()) as {
      data?: { accessToken: string; refreshToken: string };
    };

    if (!json.data?.accessToken || !json.data?.refreshToken) {
      await clearTokens();
      onSessionExpired?.();
      return null;
    }

    await saveTokens({
      accessToken: json.data.accessToken,
      refreshToken: json.data.refreshToken,
    });

    return json.data.accessToken;
  } catch {
    return null;
  }
}

/**
 * Single-flight lock: if multiple screens hit 401 at the same instant,
 * they all wait on the same /auth/refresh call instead of racing and
 * invalidating rotated refresh tokens.
 */
async function refreshAccessTokenSingleFlight(): Promise<string | null> {
  if (!refreshInFlight) {
    refreshInFlight = performTokenRefresh().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

async function parseErrorResponse(response: Response): Promise<ApiError> {
  try {
    const json = (await response.json()) as {
      message?: string;
      errors?: unknown[];
    };
    return new ApiError(
      response.status,
      json.message || `Request failed with status ${response.status}`,
      json.errors,
    );
  } catch {
    return new ApiError(
      response.status,
      `Request failed with status ${response.status}`,
    );
  }
}

/**
 * Sends a typed HTTP request to the ReelVault API.
 * Automatically attaches Bearer JWTs and transparently rotates expired tokens once on 401.
 */
export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { method = "GET", body, auth = true } = options;

  const execute = async (tokenOverride?: string): Promise<Response> => {
    const headers: Record<string, string> = {};

    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
    }

    if (auth) {
      const token = tokenOverride ?? (await getAccessToken());
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    }

    return fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  };

  let response = await execute();

  if (response.status === 401 && auth) {
    const newAccessToken = await refreshAccessTokenSingleFlight();
    if (newAccessToken) {
      response = await execute(newAccessToken);
    }
  }

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
