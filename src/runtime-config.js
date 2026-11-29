let config;
const cacheKey = "clearframe.firebase.web-config";
const validate = (value) => {
  if (!value?.projectId || !value?.appId || !value?.apiKey)
    throw Error("Firebase Hosting returned incomplete web configuration");
  return value;
};
export async function initRuntime() {
  if (import.meta.env.VITE_EMULATORS === "1") {
    config = {
      projectId: "demo-clearframe",
      appId: "demo-clearframe-web",
      apiKey: "demo-api-key",
      authDomain: "localhost",
    };
    return;
  }
  if (import.meta.env.VITE_FIREBASE_CONFIG) {
    config = validate(JSON.parse(import.meta.env.VITE_FIREBASE_CONFIG));
    return;
  }
  try {
    const response = await fetch(
      import.meta.env.VITE_FIREBASE_CONFIG_PATH || "/__/firebase/init.json",
      { cache: "no-store" },
    );
    if (!response.ok)
      throw Error("Firebase Hosting configuration is unavailable");
    config = validate(await response.json());
    localStorage.setItem(cacheKey, JSON.stringify(config));
  } catch (error) {
    const saved = localStorage.getItem(cacheKey);
    if (!saved || navigator.onLine) throw error;
    config = validate(JSON.parse(saved));
  }
}
export function webConfig() {
  if (!config) throw Error("Firebase is still initializing");
  return config;
}
