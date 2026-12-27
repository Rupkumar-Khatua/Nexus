/**
 * Lightweight real Matrix Client-Server API (v3) helper.
 * Enables users to connect Nexus directly to any real federated Matrix homeserver
 * (e.g. https://matrix.org, https://envs.net, or self-hosted Synapse/Conduit).
 */

export interface MatrixWhoAmI {
  user_id: string;
  device_id?: string;
}

export interface MatrixRoomSummary {
  roomId: string;
  name: string;
  lastMessage?: string;
  lastSender?: string;
  lastTimestamp?: number;
}

function normalizeHomeserver(url: string): string {
  let clean = url.trim().replace(/\/+$/, "");
  if (!/^https?:\/\//i.test(clean)) {
    clean = `https://${clean}`;
  }
  return clean;
}

export async function matrixVerifyToken(
  homeserverUrl: string,
  accessToken: string
): Promise<MatrixWhoAmI> {
  const base = normalizeHomeserver(homeserverUrl);
  const res = await fetch(`${base}/_matrix/client/v3/account/whoami`, {
    headers: { Authorization: `Bearer ${accessToken.trim()}` },
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Matrix auth failed (${res.status}): ${errText || res.statusText}`);
  }
  return res.json();
}

export async function matrixLoginPassword(
  homeserverUrl: string,
  username: string,
  password: string
): Promise<{ user_id: string; access_token: string; device_id?: string }> {
  const base = normalizeHomeserver(homeserverUrl);
  const res = await fetch(`${base}/_matrix/client/v3/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      type: "m.login.password",
      identifier: { type: "m.id.user", user: username.trim() },
      password,
      initial_device_display_name: "Nexus Interop Client",
    }),
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || `Login failed (${res.status})`);
  }
  return res.json();
}

export async function matrixFetchRooms(
  homeserverUrl: string,
  accessToken: string
): Promise<MatrixRoomSummary[]> {
  const base = normalizeHomeserver(homeserverUrl);
  const res = await fetch(`${base}/_matrix/client/v3/sync?timeout=0`, {
    headers: { Authorization: `Bearer ${accessToken.trim()}` },
  });
  if (!res.ok) {
    throw new Error(`Matrix sync failed (${res.status})`);
  }
  const data = await res.json();
  const joined = data?.rooms?.join || {};
  const rooms: MatrixRoomSummary[] = [];

  for (const [roomId, roomData] of Object.entries(joined)) {
    const rd = roomData as {
      state?: { events?: Array<{ type: string; content?: { name?: string } }> };
      timeline?: {
        events?: Array<{
          type: string;
          sender?: string;
          origin_server_ts?: number;
          content?: { body?: string };
        }>;
      };
    };
    const nameEvent = rd.state?.events?.find((e) => e.type === "m.room.name");
    const msgEvents = (rd.timeline?.events || []).filter((e) => e.type === "m.room.message");
    const lastMsg = msgEvents[msgEvents.length - 1];

    rooms.push({
      roomId,
      name: nameEvent?.content?.name || roomId,
      lastMessage: lastMsg?.content?.body,
      lastSender: lastMsg?.sender,
      lastTimestamp: lastMsg?.origin_server_ts,
    });
  }

  return rooms;
}

export async function matrixSendMessage(
  homeserverUrl: string,
  accessToken: string,
  roomId: string,
  body: string
): Promise<{ event_id: string }> {
  const base = normalizeHomeserver(homeserverUrl);
  const txnId = `nexus_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const res = await fetch(
    `${base}/_matrix/client/v3/rooms/${encodeURIComponent(roomId)}/send/m.room.message/${txnId}`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${accessToken.trim()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        msgtype: "m.text",
        body,
      }),
    }
  );
  if (!res.ok) {
    throw new Error(`Failed to send Matrix event (${res.status})`);
  }
  return res.json();
}
