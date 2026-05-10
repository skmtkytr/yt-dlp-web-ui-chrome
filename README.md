# yt-dlp-web-ui Sender (Chrome extension)

Send the current page or a link to a self-hosted
[yt-dlp-web-ui](https://github.com/marcopiovanello/yt-dlp-web-ui) download
queue, without leaving the browser.

- Toolbar popup: enqueue the active tab's URL.
- Right-click context menu: send a page or a specific link.
- Best-effort cookie passing via `--add-header "Cookie:..."` for sites where
  the server-side `yt-dlp` would otherwise be blocked by login walls.

## Install (unpacked)

1. `git clone` this repo.
2. Chrome → `chrome://extensions` → enable **Developer mode**.
3. **Load unpacked** → pick this directory.
4. Open the extension's options and fill in:
   - **Server URL** — e.g. `http://localhost:3033`
   - **Username / Password** — same values as `username:` / `password:` in
     yt-dlp-web-ui's `config.yml` (only required when the server has
     `require_auth: true`)

The extension exchanges username/password for a JWT via `POST /auth/login`,
caches it for ~30 days, and sends every RPC call with `X-Authentication: <jwt>`.

## How it talks to the server

- `POST {serverUrl}/auth/login` → `{ username, password }` returns a JWT string.
- `POST {serverUrl}/rpc/http` JSON-RPC 1.0:

  ```json
  {
    "method": "Service.Exec",
    "params": [{
      "URL": "...",
      "Params": ["--no-mtime"],
      "Path": "",
      "Rename": ""
    }],
    "id": "..."
  }
  ```

  `Service.ExecPlaylist` is used when the **playlist** checkbox is on.

## Cookie passing — known limitations

When **send cookies for this site** is enabled, the extension reads the active
URL's cookies via `chrome.cookies.getAll` and appends
`--add-header "Cookie:k1=v1; k2=v2"` to the yt-dlp invocation. This is
"best-effort":

- It works for sites whose extractor only needs a session cookie.
- It will **not** work where yt-dlp regenerates auth headers (e.g. YouTube's
  SAPISIDHASH) — for those, prefer running the server with
  `--cookies-from-browser` or pre-staged `--cookies` files.

## Permissions

| permission | why |
|---|---|
| `storage` | persist settings + cached JWT |
| `contextMenus` | "Send to yt-dlp-web-ui" right-click items |
| `cookies` + `host_permissions: <all_urls>` | read cookies for the current site (only when "send cookies" is on) |
| `activeTab` | read the current tab URL for the popup |

## Files

- `manifest.json` — MV3 manifest
- `background.js` — service worker (context menu, message dispatch)
- `popup.{html,css,js}` — toolbar popup
- `options.{html,css,js}` — settings page
- `lib/rpc.js` — JWT login + JSON-RPC client
- `lib/storage.js` — `chrome.storage.local` wrapper
- `lib/cookies.js` — `chrome.cookies` → `Cookie:` header
