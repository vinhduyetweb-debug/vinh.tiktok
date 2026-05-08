const feed = document.getElementById("feed");
const emptyState = document.getElementById("emptyState");
const drawer = document.getElementById("drawer");

const openMenuBtn = document.getElementById("openMenuBtn");
const closeMenuBtn = document.getElementById("closeMenuBtn");
const startBtn = document.getElementById("startBtn");
const muteBtn = document.getElementById("muteBtn");

const fileInput = document.getElementById("fileInput");
const folderInput = document.getElementById("folderInput");
const driveFolderInput = document.getElementById("driveFolderInput");
const apiKeyInput = document.getElementById("apiKeyInput");
const loadDriveBtn = document.getElementById("loadDriveBtn");
const directLinkInput = document.getElementById("directLinkInput");
const addDirectBtn = document.getElementById("addDirectBtn");
const clearBtn = document.getElementById("clearBtn");

let videos = [];
let muted = true;
let observer;

const VIDEO_MIME_QUERY =
  "(mimeType contains 'video/') and trashed=false";

function openDrawer() {
  drawer.classList.add("open");
  drawer.setAttribute("aria-hidden", "false");
}

function closeDrawer() {
  drawer.classList.remove("open");
  drawer.setAttribute("aria-hidden", "true");
}

function toast(message) {
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = message;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2400);
}

function extractDriveFolderId(input) {
  const value = input.trim();
  if (!value) return "";
  const match = value.match(/\/folders\/([a-zA-Z0-9_-]+)/);
  return match ? match[1] : value;
}

function extractDriveFileId(input) {
  const value = input.trim();
  const match = value.match(/\/d\/([a-zA-Z0-9_-]+)/);
  return match ? match[1] : "";
}

function addFiles(fileList, sourceLabel) {
  const files = Array.from(fileList || []).filter((file) =>
    file.type.startsWith("video/")
  );

  if (!files.length) {
    toast("Không tìm thấy video.");
    return;
  }

  const newVideos = files.map((file) => ({
    id: crypto.randomUUID(),
    title: file.webkitRelativePath || file.name,
    source: sourceLabel,
    url: URL.createObjectURL(file),
  }));

  videos = [...videos, ...newVideos];
  render();
  closeDrawer();
  toast(`Đã thêm ${newVideos.length} video.`);
}

function addDirectVideo(rawUrl, title = "Video trực tiếp", source = "Link") {
  const value = rawUrl.trim();
  if (!value) return;

  const fileId = extractDriveFileId(value);
  const url = fileId
    ? `https://drive.google.com/uc?export=download&id=${fileId}`
    : value;

  videos = [
    ...videos,
    {
      id: crypto.randomUUID(),
      title,
      source,
      url,
    },
  ];

  render();
  closeDrawer();
}

async function loadDriveFolder() {
  const folderId = extractDriveFolderId(driveFolderInput.value);
  const apiKey = apiKeyInput.value.trim();

  if (!folderId || !apiKey) {
    toast("Cần Folder ID/link Drive và API Key.");
    return;
  }

  loadDriveBtn.disabled = true;
  loadDriveBtn.textContent = "Đang tải...";

  try {
    let pageToken = "";
    const result = [];

    do {
      const params = new URLSearchParams({
        key: apiKey,
        q: `'${folderId}' in parents and ${VIDEO_MIME_QUERY}`,
        fields: "nextPageToken,files(id,name,mimeType)",
        pageSize: "100",
      });

      if (pageToken) params.set("pageToken", pageToken);

      const res = await fetch(`https://www.googleapis.com/drive/v3/files?${params}`);
      if (!res.ok) throw new Error("Không đọc được Drive folder.");

      const data = await res.json();
      result.push(...(data.files || []));
      pageToken = data.nextPageToken || "";
    } while (pageToken);

    if (!result.length) {
      toast("Không tìm thấy video trong folder public.");
      return;
    }

    videos = [
      ...videos,
      ...result.map((file) => ({
        id: crypto.randomUUID(),
        title: file.name,
        source: "Google Drive",
        url: `https://www.googleapis.com/drive/v3/files/${file.id}?alt=media&key=${apiKey}`,
      })),
    ];

    render();
    closeDrawer();
    toast(`Đã thêm ${result.length} video từ Drive.`);
  } catch (error) {
    toast(error.message || "Lỗi tải Google Drive.");
  } finally {
    loadDriveBtn.disabled = false;
    loadDriveBtn.textContent = "Tải video từ Drive folder";
  }
}

function render() {
  emptyState.style.display = videos.length ? "none" : "grid";
  feed.innerHTML = "";

  if (observer) observer.disconnect();

  videos.forEach((item, index) => {
    const page = document.createElement("section");
    page.className = "videoPage";
    page.dataset.index = String(index);

    const video = document.createElement("video");
    video.src = item.url;
    video.playsInline = true;
    video.loop = true;
    video.muted = muted;
    video.preload = index < 2 ? "auto" : "metadata";
    video.controls = false;

    const info = document.createElement("div");
    info.className = "overlayInfo";
    info.innerHTML = `<h2>${escapeHtml(item.title)}</h2><p>${escapeHtml(item.source)}</p>`;

    const actions = document.createElement("div");
    actions.className = "actions";
    actions.innerHTML = `
      <button class="actionBtn" type="button">♡</button>
      <button class="actionBtn" type="button">💬</button>
      <button class="actionBtn" type="button">↗</button>
    `;

    const progress = document.createElement("div");
    progress.className = "progress";
    progress.innerHTML = "<span></span>";
    const bar = progress.querySelector("span");

    video.addEventListener("timeupdate", () => {
      if (video.duration) bar.style.width = `${(video.currentTime / video.duration) * 100}%`;
    });

    page.addEventListener("click", () => {
      if (video.paused) video.play().catch(() => {});
      else video.pause();
    });

    page.append(video, info, actions, progress);
    feed.appendChild(page);
  });

  observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const video = entry.target.querySelector("video");
        if (!video) return;

        if (entry.isIntersecting && entry.intersectionRatio >= 0.72) {
          document.querySelectorAll("video").forEach((v) => {
            if (v !== video) v.pause();
          });
          video.muted = muted;
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      });
    },
    { threshold: [0, 0.72, 1] }
  );

  document.querySelectorAll(".videoPage").forEach((page) => observer.observe(page));
}

function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

openMenuBtn.addEventListener("click", openDrawer);
startBtn.addEventListener("click", openDrawer);
closeMenuBtn.addEventListener("click", closeDrawer);

drawer.addEventListener("click", (e) => {
  if (e.target === drawer) closeDrawer();
});

fileInput.addEventListener("change", (e) => addFiles(e.target.files, "Điện thoại"));
folderInput.addEventListener("change", (e) => addFiles(e.target.files, "Thư mục điện thoại"));

loadDriveBtn.addEventListener("click", loadDriveFolder);

addDirectBtn.addEventListener("click", () => {
  addDirectVideo(directLinkInput.value, "Video trực tiếp", "Link");
  directLinkInput.value = "";
});

clearBtn.addEventListener("click", () => {
  document.querySelectorAll("video").forEach((v) => v.pause());
  videos.forEach((v) => {
    if (v.url.startsWith("blob:")) URL.revokeObjectURL(v.url);
  });
  videos = [];
  render();
  closeDrawer();
});

muteBtn.addEventListener("click", () => {
  muted = !muted;
  document.querySelectorAll("video").forEach((v) => (v.muted = muted));
  muteBtn.textContent = muted ? "🔇 Muted" : "🔊 Sound";
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

render();
