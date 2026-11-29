// An optional deployment-specific Web configuration can be supplied outside Git.
// The fields are public client identifiers. Service account credentials are never accepted.
import { readFile, writeFile, mkdir } from "node:fs/promises";
const path = ".work/hosting-web-config.json";
let config;
try {
  config = JSON.parse(await readFile(path, "utf8"));
} catch (e) {
  if (e.code !== "ENOENT") throw e;
}
if (config) {
  const allowed = [
    "apiKey",
    "projectId",
    "appId",
    "authDomain",
    "messagingSenderId",
    "storageBucket",
  ];
  if (
    Object.keys(config).some((k) => !allowed.includes(k)) ||
    !config.projectId ||
    !config.apiKey ||
    !config.appId
  )
    throw Error("Expected only Firebase Web SDK identifiers");
  await mkdir("dist/runtime", { recursive: true });
  await writeFile("dist/runtime/firebase.json", JSON.stringify(config));
}
