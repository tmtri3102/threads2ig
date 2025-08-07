// background.js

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
    // Open generator.html with the clicked URL as a parameter
    chrome.tabs.create({
      url: `generator.html?url=${encodeURIComponent(info.linkUrl)}`,
      active: true,
    });
  }
});

// Listener for messages from generator.js to fetch HTML
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "fetchThreadsHtml") {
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
        console.error("Background Fetch HTML Error:", error);
        sendResponse({ error: error.message });
      });
    return true; // Indicates asynchronous response
  }
});
