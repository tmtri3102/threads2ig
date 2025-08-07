// popup.js

document.addEventListener("DOMContentLoaded", () => {
  const threadsUrlInput = document.getElementById("threadsUrl");
  const generateButton = document.getElementById("generateBtn");
  const messageElement = document.getElementById("message");

  function showMessage(msg, isError = false) {
    messageElement.textContent = msg;
    messageElement.classList.remove("hidden", "error");
    if (isError) {
      messageElement.classList.add("error");
    }
    // Remove after 3 seconds
    setTimeout(() => {
      messageElement.classList.add("hidden");
    }, 3000);
  }

  generateButton.addEventListener("click", () => {
    const url = threadsUrlInput.value.trim();

    if (!url) {
      showMessage("Please enter a Threads URL.", true);
      return;
    }

    const threadsUrlRegex =
      /^https:\/\/www\.threads\.com\/@[\w.\-]+\/post\/[a-zA-Z0-9\-_]+(\/?.*)?$/;

    if (!threadsUrlRegex.test(url)) {
      showMessage(
        "Invalid Threads URL. Please ensure it starts with https://www.threads.com/@ and includes /post/.",
        true
      );
      return;
    }

    // Direct creation of generator.html with URL param for meta-tag scraping
    chrome.tabs.create({
      url: `generator.html?url=${encodeURIComponent(url)}`,
      active: true,
    });

    window.close(); // Close the popup
  });

  // Optional: Allow pressing Enter key to trigger generation
  threadsUrlInput.addEventListener("keypress", (event) => {
    if (event.key === "Enter") {
      generateButton.click();
    }
  });
});
