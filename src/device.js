import { initializeApp } from "firebase/app";

import { extractInsideDeviceFrame } from "./ai.js";
let app;
window.addEventListener("message", async (event) => {
  if (
    event.origin !== location.origin ||
    event.source !== parent ||
    event.data?.kind !== "private-extraction"
  )
    return;
  const port = event.ports[0];
  if (!port) return;
  try {
    app ??= initializeApp(event.data.config, "isolated-device");
    const result = await extractInsideDeviceFrame(app, event.data.text, (v) =>
      port.postMessage({ progress: v }),
    );
    port.postMessage({ result });
  } catch (error) {
    port.postMessage({ error: error.message });
  } finally {
    port.close();
  }
});
