import { getSettings, getSession, setSession, clearSession } from './storage.js';

export class AuthError extends Error {}
export class RpcError extends Error {}

const SERVER_TOKEN_LIFETIME_MS = 30 * 24 * 3600 * 1000;
const REFRESH_BEFORE_MS = 24 * 3600 * 1000;

function trimSlash(url) {
  return url.replace(/\/+$/, '');
}

async function loginRequest(serverUrl, username, password) {
  const res = await fetch(`${trimSlash(serverUrl)}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) {
    throw new AuthError(`login failed: ${res.status} ${await res.text()}`);
  }
  return await res.json();
}

export async function ensureToken({ force = false } = {}) {
  const settings = await getSettings();
  if (!settings.serverUrl) throw new AuthError('serverUrl not configured');

  if (!force) {
    const session = await getSession();
    if (session?.token && session.expiresAt > Date.now() + REFRESH_BEFORE_MS) {
      return { settings, token: session.token };
    }
  }

  if (!settings.username || !settings.password) {
    return { settings, token: null };
  }

  const token = await loginRequest(settings.serverUrl, settings.username, settings.password);
  await setSession({
    token,
    expiresAt: Date.now() + SERVER_TOKEN_LIFETIME_MS - 60_000,
  });
  return { settings, token };
}

async function rpcRequest(serverUrl, token, method, params) {
  const res = await fetch(`${trimSlash(serverUrl)}/rpc/http`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'X-Authentication': token } : {}),
    },
    body: JSON.stringify({ method, params, id: crypto.randomUUID() }),
  });
  return res;
}

export async function rpcCall(method, params) {
  let { settings, token } = await ensureToken();
  let res = await rpcRequest(settings.serverUrl, token, method, params);

  if (res.status === 400 && token) {
    await clearSession();
    ({ settings, token } = await ensureToken({ force: true }));
    res = await rpcRequest(settings.serverUrl, token, method, params);
  }

  if (!res.ok) {
    throw new RpcError(`HTTP ${res.status}: ${await res.text()}`);
  }
  const data = await res.json();
  if (data.error != null) {
    throw new RpcError(`rpc error: ${JSON.stringify(data.error)}`);
  }
  return data.result;
}

export async function enqueueDownload({ url, isPlaylist = false, extraParams = [], cookieHeader = null }) {
  const settings = await getSettings();
  const params = [...extraParams];
  if (settings.extraArgs) {
    for (const a of settings.extraArgs.split(/\s+/).filter(Boolean)) {
      params.push(a);
    }
  }
  if (cookieHeader) {
    params.push('--add-header', `Cookie:${cookieHeader}`);
  }
  const method = isPlaylist ? 'Service.ExecPlaylist' : 'Service.Exec';
  return rpcCall(method, [{
    URL: url,
    Params: params,
    Path: settings.downloadPath || '',
    Rename: '',
  }]);
}

export async function login() {
  await clearSession();
  const settings = await getSettings();
  if (!settings.username || !settings.password) {
    throw new AuthError('credentials not configured');
  }
  return ensureToken({ force: true });
}
