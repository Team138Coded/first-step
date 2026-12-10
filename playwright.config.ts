import { defineConfig, devices } from "@playwright/test";

// PORT moves the test server off 3000 when another program holds it (PORT=3100 npx playwright test).
const port = process.env.PORT ?? "3000";
const url = `http://localhost:${port}`;

export default defineConfig({
  testDir: "tests/e2e",
  use: { baseURL: url },
  projects: [
    { name: "mobile", use: { ...devices["Desktop Chrome"], viewport: { width: 390, height: 844 } } },
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } } },
  ],
  webServer: {
    command: `npm run build && npm run start -- -p ${port}`,
    url,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
