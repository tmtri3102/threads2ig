// generator.js - Stable, with optional auto-download avatar trigger

document.addEventListener("DOMContentLoaded", async () => {
  const urlParams = new URLSearchParams(window.location.search);
  const threadsUrl = urlParams.get("url");

  const statusMessage = document.getElementById("status-message");
  const loadingSpinner = document.getElementById("loading-spinner");
  const policyUploadSection = document.querySelector(".policy-upload-section");
  const avatarUploadInput = document.getElementById("avatarUpload");
  const uploadedAvatarPreview = document.getElementById(
    "uploadedAvatarPreview"
  );
  const uploadStatusMessage = document.getElementById("upload-status");
  const postPreviewContainer = document.getElementById("threads-post-preview");
  const downloadButton = document.getElementById("downloadBtn");

  let uploadedAvatarDataURL = "placeholder-avatar.png"; // Stores the user's uploaded avatar
  let postData = {
    avatarUrl: uploadedAvatarDataURL, // Will use placeholder until user uploads
    username: "Unknown User",
    postText: "Could not retrieve post text.",
  };

  // --- Initial Loading and Data Fetching ---
  if (!threadsUrl) {
    statusMessage.textContent = "Error: No Threads URL provided.";
    statusMessage.classList.add("error");
    loadingSpinner.style.display = "none";
    return;
  }

  statusMessage.textContent = `Fetching content from ${threadsUrl}...`;
  loadingSpinner.style.display = "block";

  try {
    // Request HTML content from background script (the stable fetchThreadsHtml action)
    const htmlResponse = await chrome.runtime.sendMessage({
      action: "fetchThreadsHtml", // This is the simple HTML fetch that consistently works
      url: threadsUrl,
    });

    if (htmlResponse.error) {
      throw new Error(`Failed to fetch Threads HTML: ${htmlResponse.error}`);
    }
    const htmlContent = htmlResponse.html;

    statusMessage.textContent = "Parsing post data from meta tags...";

    // DOMParser is available here in generator.js (page context)
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlContent, "text/html");

    window.parsedDoc = doc; // For debugging
    console.log(
      "Parsed document object available as window.parsedDoc. Inspect its <head> for meta tags."
    );

    let ogImageUrlFromMeta = null; // Variable to store the avatar URL from meta

    try {
      const ogTitleMeta = doc.querySelector('meta[property="og:title"]');
      if (ogTitleMeta && ogTitleMeta.content) {
        const titleContent = ogTitleMeta.content;
        const usernameMatch = titleContent.match(/@([\w.\-]+)\)/);
        if (usernameMatch && usernameMatch[1]) {
          postData.username = `@${usernameMatch[1]}`;
        } else {
          const fallbackNameMatch = titleContent.match(/(.*) trên Threads/i);
          if (fallbackNameMatch && fallbackNameMatch[1]) {
            postData.username = fallbackNameMatch[1]
              .replace(/Atomic Habits by | ✍️/g, "")
              .trim();
          }
        }
      }

      const ogDescriptionMeta = doc.querySelector(
        'meta[property="og:description"]'
      );
      if (ogDescriptionMeta && ogDescriptionMeta.content) {
        postData.postText = ogDescriptionMeta.content;
      }

      // Get the original og:image URL
      const ogImageMeta = doc.querySelector('meta[property="og:image"]');
      if (ogImageMeta && ogImageMeta.content) {
        ogImageUrlFromMeta = ogImageMeta.content;
      }
    } catch (parseError) {
      console.error(
        "Error during meta HTML parsing (non-critical fields may be missing):",
        parseError
      );
      statusMessage.textContent = `Error parsing some post data: ${parseError.message}`;
      statusMessage.classList.add("warning-message");
    }

    // Now, trigger the avatar download from the background script if URL is found
    if (ogImageUrlFromMeta) {
      chrome.runtime.sendMessage({
        action: "downloadAvatar", // Request background.js to download this URL
        avatarUrl: ogImageUrlFromMeta,
      });
      statusMessage.textContent = `Preview generated. Avatar download initiated (check your downloads folder). Please upload the downloaded avatar here to include it in the screenshot.`;
      statusMessage.classList.add("info-message");
    } else {
      statusMessage.textContent = `Preview generated. No original avatar found for download. Please upload an avatar.`;
      statusMessage.classList.add("warning-message");
    }

    loadingSpinner.style.display = "none";
    policyUploadSection.classList.remove("hidden");

    renderPostPreview(postData); // Render with placeholder first
    postPreviewContainer.classList.remove("hidden");
    downloadButton.disabled = true; // Still initially disabled until user uploads
  } catch (error) {
    statusMessage.textContent = `Error: ${error.message}. Please check the URL and try again.`;
    statusMessage.classList.add("error");
    loadingSpinner.style.display = "none";
    policyUploadSection.classList.add("hidden");
    return;
  }

  // --- Avatar Upload Logic (Remains the same) ---
  avatarUploadInput.addEventListener("change", (event) => {
    const file = event.target.files[0];
    if (file) {
      if (!file.type.startsWith("image/")) {
        uploadStatusMessage.textContent =
          "Please upload an image file (PNG, JPG, WEBP).";
        uploadStatusMessage.classList.remove("hidden");
        uploadedAvatarPreview.classList.add("hidden");
        uploadedAvatarDataURL = "placeholder-avatar.png";
        downloadButton.disabled = true;
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        uploadedAvatarDataURL = e.target.result;
        uploadedAvatarPreview.src = uploadedAvatarDataURL;
        uploadedAvatarPreview.classList.remove("hidden");
        uploadStatusMessage.textContent =
          "Avatar uploaded successfully! Click Download to save.";
        uploadStatusMessage.classList.remove("hidden", "error");

        postData.avatarUrl = uploadedAvatarDataURL;
        renderPostPreview(postData);
        downloadButton.disabled = false;
      };
      reader.onerror = () => {
        uploadStatusMessage.textContent = "Failed to read file.";
        uploadStatusMessage.classList.remove("hidden");
        uploadedAvatarPreview.classList.add("hidden");
        uploadedAvatarDataURL = "placeholder-avatar.png";
        downloadButton.disabled = true;
      };
      reader.readAsDataURL(file);
    } else {
      uploadedAvatarDataURL = "placeholder-avatar.png";
      uploadedAvatarPreview.classList.add("hidden");
      uploadStatusMessage.textContent =
        "No avatar selected. Please upload an avatar.";
      uploadStatusMessage.classList.remove("hidden");
      downloadButton.disabled = true;
    }
  });

  // --- Functions to render the HTML structure and convert to image (Remains the same) ---

  function renderPostPreview(data) {
    postPreviewContainer.innerHTML = `
      <div class="threads-card">
        <div class="threads-header">
          <img src="${data.avatarUrl}" alt="${data.username}'s avatar" class="threads-avatar">
          <span class="threads-username">${data.username}</span>
        </div>
        <div class="threads-body">
          <p class="threads-text">${data.postText}</p>
        </div>
      </div>
    `;
    postPreviewContainer.offsetHeight;
  }

  downloadButton.addEventListener("click", async () => {
    statusMessage.textContent = "Preparing image for download...";
    statusMessage.classList.remove("error", "warning-message", "info-message");
    loadingSpinner.style.display = "block";
    downloadButton.disabled = true;

    try {
      if (typeof html2canvas === "undefined") {
        throw new Error(
          "html2canvas library is not loaded. Check script path or if file exists."
        );
      }

      const canvas = await html2canvas(postPreviewContainer, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
      });

      const imageFormat = "image/png";
      const imageDataURL = canvas.toDataURL(imageFormat);

      const link = document.createElement("a");
      link.download = `threads-post-${Date.now()}.png`;
      link.href = imageDataURL;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      statusMessage.textContent = "Image downloaded!";
    } catch (error) {
      statusMessage.textContent = `Error downloading image: ${error.message}`;
      statusMessage.classList.add("error");
      console.error("Download Error:", error);
    } finally {
      loadingSpinner.style.display = "none";
      downloadButton.disabled = false;
    }
  });
});
