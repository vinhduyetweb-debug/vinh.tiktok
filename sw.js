self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open("video-swipe-v1").then((cache) =>
      cache.addAll(["./", "./index.html", "./style.css", "./app.js", "./manifest.json"])
    )
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  event.respondWith(
    caches.match(request).then((cached) => cached || fetch(request))
  );
});
