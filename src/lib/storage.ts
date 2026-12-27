/**
 * Safe JSON persistence layer (never attempts to serialize React components or icons).
 */

export function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn(`Could not persist ${key}:`, err);
  }
}

export function removeKey(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // ignore storage errors
  }
}

export function downloadJsonFile(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const STORAGE_KEYS = {
  platforms: "nexus_v2_platforms",
  contacts: "nexus_v2_contacts",
  conversations: "nexus_v2_conversations",
  messages: "nexus_v2_messages",
  alerts: "nexus_v2_alerts",
  notifications: "nexus_v2_notifications",
  identity: "nexus_v2_identity",
  settings: "nexus_v2_settings",
  matrix: "nexus_v2_matrix_conn",
  legacyPlatforms: "crossmessage-platforms",
} as const;
