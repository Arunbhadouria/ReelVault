import * as SecureStore from "expo-secure-store";

const ACCESS_TOKEN_KEY = "reelvault_access_token";
const REFRESH_TOKEN_KEY = "reelvault_refresh_token";

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

/**
 * Stores access and refresh tokens in the device's encrypted keystore
 * (Android Keystore via expo-secure-store). Never store tokens in AsyncStorage.
 */
export async function saveTokens(tokens: AuthTokens): Promise<void> {
  await Promise.all([
    SecureStore.setItemAsync(ACCESS_TOKEN_KEY, tokens.accessToken),
    SecureStore.setItemAsync(REFRESH_TOKEN_KEY, tokens.refreshToken),
  ]);
}

export async function getAccessToken(): Promise<string | null> {
  return SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
}

export async function getRefreshToken(): Promise<string | null> {
  return SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
}

export async function clearTokens(): Promise<void> {
  await Promise.all([
    SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY),
    SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
  ]);
}
