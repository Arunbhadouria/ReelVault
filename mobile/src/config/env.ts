/**
 * Base URL for the ReelVault REST API.
 *
 * - Android Emulator: 10.0.2.2 maps to your laptop's localhost.
 * - Physical Android phone on Wi-Fi / Tunnel: set EXPO_PUBLIC_API_URL in mobile/.env
 */
export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, "") ||
  "http://10.0.2.2:5000/api/v1";
