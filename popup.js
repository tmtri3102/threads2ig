// popup.js
document.addEventListener("DOMContentLoaded", () => {
  const threadsUrlInput = document.getElementById("threadsUrl");
  const generateButton = document.getElementById("generateBtn");
  const messageElement = document.getElementById("message");

  function showMessage(msg, isError = false) {
    messageElement.textContent = msg;
    messageElement.classList.toggle("error", isError);
    messageElement.classList.remove("hidden");
    setTimeout(() => messageElement.classList.add("hidden"), 3000);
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
        "Invalid Threads URL. Use format: https://www.threads.com/@username/post/...",
        true
      );
      return;
    }

    chrome.tabs.create({
      url: `generator.html?url=${encodeURIComponent(url)}`,
      active: true,
    });
    window.close();
  });

  threadsUrlInput.addEventListener("keypress", (event) => {
    if (event.key === "Enter") generateButton.click();
  });
});
