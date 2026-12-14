import { defineConfig, devices } from "@playwright/test";

const API = "http://localhost:5099";
const SITE = "http://localhost:5199/wellnest/";

export default defineConfig({
  testDir: ".",
  // One demo is shared by the tests that only look, so they run in order
  workers: 1,
  timeout: 90_000,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: SITE,
    trace: "retain-on-failure",
    // GitHub downloads Chromium; on a computer, the installed Chrome will do
    channel: process.env.CI ? undefined : "chrome",
    contextOptions: { reducedMotion: "reduce" },
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1280, height: 900 } } },
    // Only the page checks: the API allows 10 new demos an hour, and the other tests start one each
    { name: "desktop-dark", grep: /every page/, use: { viewport: { width: 1280, height: 900 }, colorScheme: "dark" } },
    { name: "phone", use: { ...devices["Pixel 5"], viewport: { width: 375, height: 760 } } },
  ],
  // Servers and a database of their own, so nothing real is touched
  webServer: [
    {
      command: "node src/server.js",
      cwd: "../Backend",
      url: `${API}/health`,
      env: {
        PORT: "5099",
        NODE_ENV: "development",
        MONGO_URI: process.env.E2E_MONGO_URI || "mongodb://127.0.0.1:27017/wellnest_e2e",
        JWT_SECRET: "only-for-tests-and-long-enough-for-the-check",
        RAZORPAY_KEY_ID: "rzp_test_dummy",
        RAZORPAY_KEY_SECRET: "dummy",
        BREVO_API_KEY: "",
      },
    },
    {
      command: "npx vite --port 5199 --strictPort",
      cwd: "../Frontend",
      url: SITE,
      env: { VITE_API_URL: `${API}/api`, VITE_RAZORPAY_KEY_ID: "rzp_test_dummy" },
    },
  ],
});
