const EXPO_PUSH_ENDPOINT = "https://exp.host/--/api/v2/push/send";
const MAX_EXPO_BATCH_SIZE = 100;

export interface ExpoPushMessage {
  to: string;
  title: string;
  body: string;
  sound?: "default" | null;
  data?: Record<string, unknown>;
}

interface ExpoPushTicket {
  status: "ok" | "error";
  id?: string;
  message?: string;
  details?: {
    error?: string;
  };
}

export interface ExpoPushDispatchResult {
  acceptedCount: number;
  unregisteredTokens: string[];
}

export function isValidExpoPushToken(token: string): boolean {
  return (
    token.startsWith("ExponentPushToken[") ||
    token.startsWith("ExpoPushToken[")
  );
}

/**
 * Dispatches push notifications to Expo's Push API v2 in batches of 100.
 * Throws on transient HTTP/network failures so BullMQ retries with backoff.
 * Collects DeviceNotRegistered tokens so callers can prune stale Device rows.
 */
export async function sendExpoPushNotifications(
  messages: ExpoPushMessage[],
): Promise<ExpoPushDispatchResult> {
  if (messages.length === 0) {
    return { acceptedCount: 0, unregisteredTokens: [] };
  }

  const validMessages: ExpoPushMessage[] = [];
  const unregisteredTokens: string[] = [];

  for (const msg of messages) {
    if (isValidExpoPushToken(msg.to)) {
      validMessages.push(msg);
    } else {
      unregisteredTokens.push(msg.to);
    }
  }

  if (validMessages.length === 0) {
    return { acceptedCount: 0, unregisteredTokens };
  }

  if (process.env.EXPO_PUSH_DRY_RUN === "true") {
    console.log(
      `[ExpoPush DRY_RUN] Simulated dispatch of ${validMessages.length} notification(s)`,
    );
    return {
      acceptedCount: validMessages.length,
      unregisteredTokens,
    };
  }

  let acceptedCount = 0;

  for (let i = 0; i < validMessages.length; i += MAX_EXPO_BATCH_SIZE) {
    const batch = validMessages.slice(i, i + MAX_EXPO_BATCH_SIZE);

    const response = await fetch(EXPO_PUSH_ENDPOINT, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Accept-encoding": "gzip, deflate",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(batch),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "Unknown error");
      throw new Error(
        `Expo Push API returned HTTP ${response.status}: ${errorText}`,
      );
    }

    const payload = (await response.json()) as { data?: ExpoPushTicket[] };
    const tickets = payload.data ?? [];

    tickets.forEach((ticket, index) => {
      const targetToken = batch[index]?.to;
      if (ticket.status === "ok") {
        acceptedCount += 1;
      } else if (
        ticket.details?.error === "DeviceNotRegistered" &&
        targetToken
      ) {
        unregisteredTokens.push(targetToken);
      } else {
        console.warn(
          `[ExpoPush] Ticket error for token ${targetToken ?? "unknown"}: ${ticket.message ?? "unknown"}`,
        );
      }
    });
  }

  return {
    acceptedCount,
    unregisteredTokens,
  };
}
