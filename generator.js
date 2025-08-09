// generator.js
document.addEventListener("DOMContentLoaded", async () => {
  const urlParams = new URLSearchParams(window.location.search);
  const threadsUrl = urlParams.get("url");
  const statusMessage = document.getElementById("status-message");
  const loadingSpinner = document.getElementById("loading-spinner");
  const postPreviewContainer = document.getElementById("threads-post-preview");
  const downloadButton = document.getElementById("downloadBtn");

  // --- NEW: Get new control elements ---
  const darkModeToggle = document.getElementById("darkModeToggle");
  const bgControls = document.getElementById("bg-controls");
  // ---

  // --- NEW: Dark Mode Logic ---
  darkModeToggle.addEventListener("change", () => {
    document.body.classList.toggle("dark-mode");
  });
  // ---

  // --- NEW: Background Color Logic ---
  bgControls.addEventListener("click", (event) => {
    if (event.target.classList.contains("color-swatch")) {
      const color = event.target.dataset.color;
      postPreviewContainer.style.backgroundColor = color;
    }
  });
  // ---

  if (!threadsUrl) {
    statusMessage.textContent = "No URL provided.";
    statusMessage.classList.add("error");
    loadingSpinner.style.display = "none";
    return;
  }

  try {
    statusMessage.textContent = "Fetching data...";
    loadingSpinner.style.display = "block";

    const response = await chrome.runtime.sendMessage({
      action: "fetchHtml",
      url: threadsUrl,
    });
    let html = response.html;

    if (!response.success || !html) {
      throw new Error("Failed to fetch HTML.");
    }

    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");

    const ogTitle =
      doc.querySelector('meta[property="og:title"]')?.content || "";
    const ogDescription =
      doc.querySelector('meta[property="og:description"]')?.content || "";
    const ogImage =
      doc.querySelector('meta[property="og:image"]')?.content || "";

    const usernameMatch = ogTitle.match(/@([\w.\-]+)/);
    const username = usernameMatch ? `@${usernameMatch[1]}` : "Unknown User";
    let avatarUrl = "";
    if (ogImage) {
      const avatarResponse = await chrome.runtime.sendMessage({
        action: "fetchAvatar",
        url: ogImage,
      });
      avatarUrl = avatarResponse.success
        ? avatarResponse.avatarUrl
        : generateAvatarPlaceholder(username);
    } else {
      avatarUrl = generateAvatarPlaceholder(username);
    }

    const postData = {
      username,
      postText: ogDescription || "No post text.",
      avatarUrl,
    };

    renderPostPreview(postData);
    postPreviewContainer.classList.remove("hidden");

    // --- NEW: Show background controls and set a default color ---
    bgControls.classList.remove("hidden");
    postPreviewContainer.style.backgroundColor = "#f9d423"; // Default to yellow
    // ---

    downloadButton.disabled = false;
    statusMessage.textContent = "Data loaded!";
    loadingSpinner.style.display = "none";
  } catch (error) {
    console.error("Fetch error:", error);
    statusMessage.textContent = "Error fetching data. Using placeholder.";
    statusMessage.classList.add("error");
    loadingSpinner.style.display = "none";

    const postData = {
      username: "Unknown User",
      postText: "No post text.",
      avatarUrl: generateAvatarPlaceholder("Unknown User"),
    };
    renderPostPreview(postData);
    postPreviewContainer.classList.remove("hidden");
    downloadButton.disabled = false;
  }

  function generateAvatarPlaceholder(username) {
    const canvas = document.createElement("canvas");
    canvas.width = 96;
    canvas.height = 96;
    const ctx = canvas.getContext("2d");
    const gradient = ctx.createLinearGradient(0, 0, 96, 96);
    gradient.addColorStop(0, "#667eea");
    gradient.addColorStop(1, "#764ba2");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 96, 96);
    const initial = username
      .charAt(username.startsWith("@") ? 1 : 0)
      .toUpperCase();
    ctx.fillStyle = "white";
    ctx.font = "bold 36px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(initial, 48, 48);
    return canvas.toDataURL();
  }

  function renderPostPreview(data) {
    // UPDATED: Now renders just the card, as the container is the frame
    const formattedText = data.postText.replace(/\n/g, "<br>"); // Handle newlines
    postPreviewContainer.innerHTML = `
      <div class="threads-card">
        <div class="threads-header">
          <img src="${data.avatarUrl}" alt="${data.username}'s avatar" class="threads-avatar" style="background: #f0f0f0;">
          <span class="threads-username">${data.username}</span>
        </div>
        <div class="threads-body">
          <p class="threads-text">${formattedText}</p>
        </div>
      </div>
    `;
  }

  downloadButton.addEventListener("click", async () => {
    statusMessage.textContent = "Generating image...";
    loadingSpinner.style.display = "block";
    downloadButton.disabled = true;

    try {
      // UPDATED: Now captures the entire preview container
      // The backgroundColor is now inherited from the element's style, so no need to set it here
      const canvas = await html2canvas(postPreviewContainer, {
        scale: 2, // Scale 2 is usually sufficient and faster
        useCORS: true,
      });
      const link = document.createElement("a");
      link.download = `threads-post-${Date.now()}.png`;
      link.href = canvas.toDataURL("image/png", 1.0);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      statusMessage.textContent = "Downloaded!";
      statusMessage.classList.remove("error");
    } catch (error) {
      console.error("Download error:", error);
      statusMessage.textContent = `Error: ${error.message}`;
      statusMessage.classList.add("error");
    } finally {
      loadingSpinner.style.display = "none";
      downloadButton.disabled = false;
    }
  });
});
