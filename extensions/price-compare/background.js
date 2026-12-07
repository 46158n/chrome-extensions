importScripts("sites.js");

// content script は別オリジンへ fetch できないので、host_permissions を持つここで代行する。
// レジストリに載っているホスト以外は取得しない。
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "fetchHtml") return;

  fetchHtml(message.url)
    .then((html) => sendResponse({ ok: true, html }))
    .catch((error) => sendResponse({ ok: false, error: String(error.message || error) }));
  return true;
});

async function fetchHtml(rawUrl) {
  const url = new URL(rawUrl);
  if (url.protocol !== "https:" || !SITES.some((site) => site.host === url.host)) {
    throw new Error(`unsupported host: ${url.host}`);
  }
  const response = await fetch(url, { credentials: "omit" });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.text();
}
