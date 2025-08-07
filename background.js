// background.js - Reverted to stable HTML fetch, added separate downloadAvatar listener

// Listen for the extension to be installed or updated
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "threads2ig",
    title: "Generate post image on Threads2IG",
    contexts: ["link"],
    targetUrlPatterns: ["https://www.threads.com/*/post/*"],
  });
});

// Listen for when a context menu item is clicked
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "threads2ig" && info.linkUrl) {
    chrome.tabs.create({
      url: `generator.html?url=${encodeURIComponent(info.linkUrl)}`,
      active: true,
    });
  }
});

// Listener for messages from generator.js to fetch HTML content
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "fetchThreadsHtml") {
    // This is the simple HTML fetch that has always worked
    fetch(request.url)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.text();
      })
      .then((html) => {
        sendResponse({ html: html });
      })
      .catch((error) => {
        console.error("Background: Error fetching HTML:", error);
        sendResponse({ error: error.message });
      });
    return true; // Indicates asynchronous response
  }
  // NEW: Listener for generator.js to request avatar download
  else if (request.action === "downloadAvatar") {
    if (request.avatarUrl) {
      // It's crucial to check chrome.downloads exists as it might rarely be undefined on startup
      if (chrome.downloads && typeof chrome.downloads.download === "function") {
        chrome.downloads.download({
          url: request.avatarUrl,
          filename: `threads_avatar_${Date.now()}.jpg`,
          saveAs: false, // Don't show "Save As" dialog by default
        });
        console.log(
          "Background: Avatar download initiated via chrome.downloads."
        );
      } else {
        console.error(
          "Background: chrome.downloads API is not available to initiate download."
        );
      }
    } else {
      console.warn("Background: No avatar URL provided for download.");
    }
  }
});
