import { enqueueDownload } from './lib/rpc.js';
import { getCookieHeaderForUrl } from './lib/cookies.js';
import { getSettings } from './lib/storage.js';

const MENU_PAGE = 'ytdlp-send-page';
const MENU_LINK = 'ytdlp-send-link';

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: MENU_PAGE,
    title: 'Send page to yt-dlp-web-ui',
    contexts: ['page'],
  });
  chrome.contextMenus.create({
    id: MENU_LINK,
    title: 'Send link to yt-dlp-web-ui',
    contexts: ['link'],
  });
});

chrome.contextMenus.onClicked.addListener(async (info) => {
  const url = info.menuItemId === MENU_LINK ? info.linkUrl : info.pageUrl;
  if (!url) return;
  try {
    await sendUrl(url);
    flashBadge('OK', '#1a7f37');
  } catch (e) {
    console.error('enqueue failed', e);
    flashBadge('ERR', '#cf222e');
  }
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type !== 'enqueue') return false;
  (async () => {
    try {
      const result = await sendUrl(msg.url, msg.options);
      sendResponse({ ok: true, result });
    } catch (e) {
      sendResponse({ ok: false, error: String(e?.message ?? e) });
    }
  })();
  return true;
});

async function sendUrl(url, options = {}) {
  const settings = await getSettings();
  const sendCookies = options.sendCookies ?? settings.sendCookies;
  const cookieHeader = sendCookies ? await getCookieHeaderForUrl(url) : null;
  return await enqueueDownload({
    url,
    isPlaylist: options.isPlaylist ?? false,
    extraParams: options.extraParams ?? [],
    cookieHeader,
  });
}

async function flashBadge(text, color) {
  await chrome.action.setBadgeBackgroundColor({ color });
  await chrome.action.setBadgeText({ text });
  setTimeout(() => chrome.action.setBadgeText({ text: '' }), 3000);
}
