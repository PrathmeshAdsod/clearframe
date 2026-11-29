import { initRuntime } from "./runtime-config.js";
initRuntime()
  .then(() => import("./main.jsx"))
  .catch(() => {
    const root = document.getElementById("root");
    const info = document.createElement("p");
    info.textContent =
      "Clearframe could not load its Firebase configuration. Reconnect and try again.";
    const retry = document.createElement("button");
    retry.textContent = "Retry";
    retry.addEventListener("click", () => location.reload());
    root.replaceChildren(info, retry);
  });
