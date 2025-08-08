// background.js
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "threads2ig",
    title: "Generate screenshot on Threads2IG",
    contexts: ["link"],
    targetUrlPatterns: ["https://www.threads.com/*/post/*"],
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "threads2ig" && info.linkUrl) {
    chrome.tabs.create({
      url: `generator.html?url=${encodeURIComponent(info.linkUrl)}`,
      active: true,
    });
  }
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "fetchHtml") {
    (async () => {
      try {
        const response = await fetch(request.url);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const html = await response.text();
        sendResponse({ success: true, html });
      } catch (error) {
        console.error("Fetch error:", error);
        sendResponse({ success: false, html: "" });
      }
    })();
    return true;
  }
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "fetchAvatar") {
    (async () => {
      try {
        const proxyUrl = `https://threads2ig-proxy-app.vercel.app/api/proxy-image?url=${encodeURIComponent(
          request.url
        )}`;
        const response = await fetch(proxyUrl, {
          method: "GET",
          headers: { "Content-Type": "application/json" },
        });
        if (!response.ok) throw new Error(`Proxy error: ${response.status}`);
        const blob = await response.blob();
        const avatarUrl = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.readAsDataURL(blob);
        });
        sendResponse({ success: true, avatarUrl });
      } catch (error) {
        console.error("Avatar fetch error:", error);
        sendResponse({ success: false, avatarUrl: "" });
      }
    })();
    return true;
  }
});
