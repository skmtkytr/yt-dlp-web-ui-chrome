import { getSettings, setSettings, clearSession } from './lib/storage.js';
import { rpcCall } from './lib/rpc.js';

const $ = (id) => document.getElementById(id);

async function load() {
  const s = await getSettings();
  $('serverUrl').value = s.serverUrl;
  $('username').value = s.username;
  $('password').value = s.password;
  $('downloadPath').value = s.downloadPath;
  $('extraArgs').value = s.extraArgs;
  $('sendCookies').checked = s.sendCookies;
}

$('form').addEventListener('submit', async (e) => {
  e.preventDefault();
  await setSettings({
    serverUrl: $('serverUrl').value.trim().replace(/\/+$/, ''),
    username: $('username').value,
    password: $('password').value,
    downloadPath: $('downloadPath').value.trim(),
    extraArgs: $('extraArgs').value.trim(),
    sendCookies: $('sendCookies').checked,
  });
  await clearSession();
  $('status').textContent = 'saved.';
});

$('testLogin').addEventListener('click', async () => {
  $('status').textContent = 'testing…';
  try {
    const settings = await getSettings();
    const hasCreds = !!(settings.username && settings.password);
    const pending = await rpcCall('Service.Pending', []);
    const count = Array.isArray(pending) ? pending.length : 0;
    $('status').textContent = hasCreds
      ? `OK (auth + RPC reachable, pending=${count}).`
      : `OK (RPC reachable without auth, pending=${count}).`;
  } catch (e) {
    $('status').textContent = `failed: ${e.message}`;
  }
});

$('clearSession').addEventListener('click', async () => {
  await clearSession();
  $('status').textContent = 'cached token cleared.';
});

load();
