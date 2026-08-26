import { accountApi, type AccountRole } from "@/lib/account-api";

const STORAGE_KEY = "ot-learning-device-recovery-v1";

function storageId(email: string, role: AccountRole) {
  return `${role}:${email.trim().toLowerCase()}`;
}

function readKeys() {
  try { return JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "{}") as Record<string, string>; }
  catch { return {}; }
}

function createKey() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function registerDeviceRecovery(email: string, role: AccountRole) {
  const keys = readKeys();
  const id = storageId(email, role);
  const deviceKey = keys[id] || createKey();
  await accountApi.registerRecoveryDevice(deviceKey, role);
  keys[id] = deviceKey;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(keys));
}

export async function resetPasswordOnThisDevice(email: string, role: AccountRole, newPassword: string) {
  const keys = readKeys();
  const id = storageId(email, role);
  const deviceKey = keys[id];
  if (!deviceKey) throw new Error("This browser has not previously registered that account. Contact the pilot administrator for recovery.");
  const nextDeviceKey = createKey();
  await accountApi.resetWithRecoveryDevice({ email: email.trim(), role, newPassword, deviceKey, nextDeviceKey });
  keys[id] = nextDeviceKey;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(keys));
}
