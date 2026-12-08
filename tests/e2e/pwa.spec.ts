import { test, expect, Page } from "@playwright/test";
import { readFileSync } from "node:fs";

async function signIn(page: Page) {
    const owner = JSON.parse(readFileSync(".local/e2e.json", "utf8"));
    await page.goto("/login");
    await page.getByLabel("Email address").fill(owner.email);
    await page.getByLabel("Password", { exact: true }).fill(owner.password);
    await page.getByRole("button", { name: "Sign in to LifeOS" }).click();
    await expect(
        page.getByRole("heading", { name: "Overview", exact: true }),
    ).toBeVisible();
}

test("installation offers browser help and a prompt; offline mode caches only public assets", async ({
    page,
    context,
}) => {
    await signIn(page);
    const manifest = await (
        await page.request.get("/manifest.webmanifest")
    ).json();
    expect(manifest.display).toBe("standalone");
    for (const size of [192, 512]) {
        const icon = manifest.icons.find(
            (item: { sizes: string; purpose: string }) =>
                item.sizes === `${size}x${size}` && item.purpose === "any",
        );
        const dimensions = await page.evaluate(async (src) => {
            const image = await createImageBitmap(
                await (await fetch(src)).blob(),
            );
            return [image.width, image.height];
        }, icon.src);
        expect(dimensions).toEqual([size, size]);
    }
    await page
        .getByRole("button", { name: "Install LifeOS", exact: true })
        .click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(
        dialog.getByText(/internet connection is needed/),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).not.toBeVisible();
    await expect(
        page.getByRole("button", { name: "Install LifeOS", exact: true }),
    ).toBeFocused();
    // Exercise our prompt handoff without invoking an OS installation dialog.
    await page.evaluate(() => {
        const event = new Event("beforeinstallprompt", { cancelable: true });
        Object.assign(event, {
            prompt: async () => {
                document.documentElement.dataset.installPromptCalled = "true";
            },
            userChoice: Promise.resolve({ outcome: "dismissed" }),
        });
        window.dispatchEvent(event);
    });
    await page
        .getByRole("button", { name: "Install LifeOS", exact: true })
        .click();
    await dialog
        .getByRole("button", { name: "Install LifeOS", exact: true })
        .click();
    await expect(page.locator("html")).toHaveAttribute(
        "data-install-prompt-called",
        "true",
    );
    await expect(dialog.getByRole("status")).toContainText("install later");
    await page.getByRole("button", { name: "Close installation" }).click();
    await page.evaluate(() => window.dispatchEvent(new Event("appinstalled")));
    await expect(
        page.getByRole("button", { name: "Install LifeOS", exact: true }),
    ).toContainText("App installed");
    await page.evaluate(async () => {
        await navigator.serviceWorker.ready;
    });
    await page.goto("/fitness");
    await expect
        .poll(() =>
            page.evaluate(() => Boolean(navigator.serviceWorker.controller)),
        )
        .toBe(true);
    await page.goto("/manage/private-journal-entries");
    const cachedPaths = await page.evaluate(async () => {
        const keys = await caches.keys();
        return (
            await Promise.all(
                keys
                    .filter((key) => key.startsWith("lifeos-"))
                    .map(async (key) =>
                        (await (await caches.open(key)).keys()).map(
                            (request) => new URL(request.url).pathname,
                        ),
                    ),
            )
        ).flat();
    });
    expect(cachedPaths).toContain("/offline.html");
    expect(
        cachedPaths.every(
            (path) => path === "/offline.html" || path.startsWith("/icons/"),
        ),
    ).toBe(true);
    await context.setOffline(true);
    await expect(page.getByRole("status")).toContainText(
        "Reconnect before loading or saving",
    );
    await page.goto("/fitness", { waitUntil: "domcontentloaded" });
    await expect(
        page.getByRole("heading", { name: "A moment to reconnect." }),
    ).toBeVisible();
    await expect(
        page.getByText("Your private records are not stored", { exact: false }),
    ).toBeVisible();
    await context.setOffline(false);
    await page.getByRole("link", { name: "Try again" }).click();
    await expect(
        page.getByRole("heading", { name: "Overview", exact: true }),
    ).toBeVisible();
});

test("mobile pages fit narrow screens and navigation closes accessibly", async ({
    page,
}) => {
    test.setTimeout(120000);
    await signIn(page);
    await page.screenshot({ path: ".local/reference-overview-desktop.png" });
    for (const width of [320, 390, 768]) {
        await page.setViewportSize({ width, height: 844 });
        for (const route of [
            "/",
            "/fitness",
            "/planner",
            "/finance",
            "/manage/units",
            "/settings",
        ]) {
            await page.goto(route);
            await expect(page.locator("main")).toBeVisible();
            await expect(async () => {
                const overflow = await page.evaluate(
                    () =>
                        document.documentElement.scrollWidth -
                        document.documentElement.clientWidth,
                );
                expect(overflow, `${route} at ${width}px`).toBeLessThanOrEqual(
                    1,
                );
            }).toPass();
        }
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await expect(
        page.getByRole("heading", { name: "Overview", exact: true }),
    ).toBeVisible();
    await expect(page.locator(".focus-chart .recharts-wrapper")).toBeVisible();
    await page.screenshot({ path: ".local/reference-overview-mobile.png" });
    const menu = page.getByRole("button", { name: "Toggle navigation" });
    await menu.click();
    await expect(menu).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("main")).toHaveAttribute("inert", "");
    await page.keyboard.press("Escape");
    await expect(menu).toHaveAttribute("aria-expanded", "false");
    await expect(menu).toBeFocused();
    await menu.click();
    await page.setViewportSize({ width: 1024, height: 844 });
    await expect(page.locator("main")).not.toHaveAttribute("inert", "");
    await expect
        .poll(() => page.evaluate(() => document.body.style.overflow))
        .not.toBe("hidden");
    await page.setViewportSize({ width: 390, height: 844 });
    await menu.click();
    await page
        .getByRole("button", { name: "Close navigation" })
        .click({ position: { x: 365, y: 400 } });
    await expect(menu).toHaveAttribute("aria-expanded", "false");
    await page
        .getByRole("navigation", { name: "Mobile quick access" })
        .getByRole("link", { name: "Activity" })
        .click();
    await expect(
        page.getByRole("heading", { name: "Activity", exact: true }),
    ).toBeVisible();
    await page.screenshot({ path: ".local/reference-activity-mobile.png" });
    await page.getByRole("button", { name: "Toggle theme" }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.screenshot({ path: ".local/reference-activity-dark.png" });
});

test("iPhone users get home-screen installation instructions", async ({
    page,
}) => {
    await page.addInitScript(() =>
        Object.defineProperty(navigator, "userAgent", {
            value: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile Safari/604.1",
        }),
    );
    await signIn(page);
    await page
        .getByRole("button", { name: "Install LifeOS", exact: true })
        .click();
    await expect(
        page
            .getByRole("dialog")
            .getByText("Open LifeOS in Safari.", { exact: true }),
    ).toBeVisible();
    await expect(
        page
            .getByRole("dialog")
            .getByText("Add to Home Screen", { exact: true }),
    ).toBeVisible();
});
