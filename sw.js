const CACHE_NAME = "minhas-financas-shell-v30";
const APP_SHELL = ["./", "./index.html", "./manifest.webmanifest", "./icon.svg", "./statement-importer.js", "./statement-import-ui.js", "./guri-assistant.js", "./guri-futuro.css", "./guri-painel.js", "./fonts/chakra-petch-latin-600-normal.woff2", "./fonts/chakra-petch-latin-700-normal.woff2", "./fonts/space-grotesk-latin-400-normal.woff2", "./fonts/space-grotesk-latin-500-normal.woff2", "./fonts/space-grotesk-latin-700-normal.woff2"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

/* Clique em um aviso local: abre a área da pessoa e destaca o lançamento. */
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const person = typeof data.person === "string" ? data.person : "";
  const txId = typeof data.txId === "string" ? data.txId : "";
  const target = new URL("./", self.registration.scope);
  if (person && txId) {
    target.searchParams.set("person", person);
    target.searchParams.set("tx", txId);
  }
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ("navigate" in client) {
          return client.navigate(target.href).then((windowClient) => windowClient ? windowClient.focus() : self.clients.openWindow(target.href));
        }
        return client.focus();
      }
      return self.clients.openWindow(target.href);
    })
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  // Nunca intercepta Firebase, autenticação ou APIs: os dados pessoais precisam de conexão.
  if (url.origin !== self.location.origin || request.method !== "GET") return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).then((response) => {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put("./index.html", copy));
        return response;
      }).catch(() => caches.match("./index.html"))
    );
    return;
  }

  if (["style", "script", "image", "font"].includes(request.destination) ||
      url.pathname.endsWith(".webmanifest") || url.pathname.endsWith(".svg")) {
    event.respondWith(
      caches.match(request).then((cached) => cached || fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      }))
    );
  }
});