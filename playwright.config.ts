import { defineConfig } from "@playwright/test";
export default defineConfig({
    testDir: "tests/e2e",
    workers: 1,
    timeout: 60000,
    expect: { timeout: 15000 },
    use: {
        baseURL: "http://127.0.0.1:8001",
        channel: "chrome",
        screenshot: "only-on-failure",
    },
    webServer: {
        command:
            "powershell -NoProfile -ExecutionPolicy Bypass -File tools/e2e-server.ps1",
        url: "http://127.0.0.1:8001/login",
        reuseExistingServer: false,
        timeout: 60000,
    },
});
