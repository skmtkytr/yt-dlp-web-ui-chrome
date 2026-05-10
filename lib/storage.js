const SETTINGS_KEY = 'settings';
const SESSION_KEY = 'session';

const DEFAULTS = {
  serverUrl: 'http://localhost:3033',
  username: '',
  password: '',
  downloadPath: '',
  extraArgs: '',
  sendCookies: false,
};

export async function getSettings() {
  const stored = await chrome.storage.local.get(SETTINGS_KEY);
  return { ...DEFAULTS, ...(stored[SETTINGS_KEY] ?? {}) };
}

export async function setSettings(patch) {
  const current = await getSettings();
  await chrome.storage.local.set({ [SETTINGS_KEY]: { ...current, ...patch } });
}

export async function getSession() {
  const stored = await chrome.storage.local.get(SESSION_KEY);
  return stored[SESSION_KEY] ?? null;
}

export async function setSession(session) {
  await chrome.storage.local.set({ [SESSION_KEY]: session });
}

export async function clearSession() {
  await chrome.storage.local.remove(SESSION_KEY);
}
