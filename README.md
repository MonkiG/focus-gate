# Focus Gate

A small Chromium extension that blocks user-defined pages for a chosen amount of time. When a blocked page is opened during an active focus session, the tab redirects to a local `Focus` page.

## Install locally

1. Open `chrome://extensions` or `edge://extensions`.
2. Enable developer mode.
3. Choose `Load unpacked`.
4. Select this folder.

## Use

1. Click the Focus Gate extension icon.
2. Add domains such as `youtube.com`, `x.com`, or `reddit.com`.
3. Choose the duration in minutes.
4. Start the focus session.

The extension blocks exact domains and their subdomains, so adding `youtube.com` also blocks `www.youtube.com` and `m.youtube.com`.

## Test

```bash
npm test
```
