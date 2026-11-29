import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests/browser",
  workers: 1,
  timeout: 150000,
  expect: { timeout: process.env.CLEARFRAME_URL ? 60000 : 20000 },
  use: {
    baseURL: process.env.CLEARFRAME_URL || "http://127.0.0.1:5173",
    channel: "chrome",
    viewport: { width: 1440, height: 1000 },
    screenshot: "only-on-failure",
    trace: "off",
  },
  reporter: "list",
});
