import { getSettings } from './lib/storage.js';

const $ = (id) => document.getElementById(id);

async function init() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.url) $('url').value = tab.url;

  const settings = await getSettings();
  $('sendCookies').checked = !!settings.sendCookies;

  const ready = settings.serverUrl && settings.username && settings.password;
  $('status').textContent = ready
    ? `server: ${settings.serverUrl}`
    : 'not configured — open Settings…';
  $('enqueue').disabled = !ready;
}

$('enqueue').addEventListener('click', async () => {
  const url = $('url').value.trim();
  if (!url) return;
  $('enqueue').disabled = true;
  $('result').textContent = 'sending…';

  const resp = await chrome.runtime.sendMessage({
    type: 'enqueue',
    url,
    options: {
      isPlaylist: $('playlist').checked,
      sendCookies: $('sendCookies').checked,
      extraParams: $('extraArgs').value.trim().split(/\s+/).filter(Boolean),
    },
  });

  if (resp?.ok) {
    $('result').textContent = `OK${resp.result ? ` (id: ${resp.result})` : ''}`;
  } else {
    $('result').textContent = `error: ${resp?.error ?? 'unknown'}`;
  }
  $('enqueue').disabled = false;
});

$('openOptions').addEventListener('click', () => chrome.runtime.openOptionsPage());

init();
