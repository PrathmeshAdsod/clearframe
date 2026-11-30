import { readdir, writeFile, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const assets = (await readdir("dist/assets")).map((s) => "/assets/" + s);
const samples = (await readdir("dist/samples")).map((s) => "/samples/" + s);
const urls = [
  "/",
  "/index.html",
  "/device.html",
  "/mark.svg",
  ...assets,
  ...samples,
];
const hash = createHash("sha256");
for (const path of urls.slice(1)) hash.update(await readFile("dist" + path));
const cache = "clearframe-shell-" + hash.digest("hex").slice(0, 12);
await writeFile(
  "dist/sw.js",
  `const cache=${JSON.stringify(cache)}, urls=${JSON.stringify(urls)};
self.addEventListener('install',e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(urls)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('clearframe-shell-')&&k!==cache).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==self.location.origin||e.request.headers.has('Range'))return;
 if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).catch(()=>caches.match(u.pathname==='/device.html'?'/device.html':'/index.html')));return}
 // Precached files use the same path-only request that populated the static cache.
 // Module requests may otherwise miss a Vary: Origin response while offline.
 if(urls.includes(u.pathname))e.respondWith(caches.open(cache).then(c=>c.match(u.pathname)).then(hit=>hit||fetch(e.request)));
});`,
);
