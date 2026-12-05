import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
test("owner can sign in, manage units, create an exam, and use the mobile layout", async ({
    page,
}) => {
    const credentials = JSON.parse(readFileSync(".local/e2e.json", "utf8"));
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/login");
    await page.getByLabel("Email address").fill(credentials.email);
    await page
        .getByLabel("Password", { exact: true })
        .fill(credentials.password);
    await page.getByRole("button", { name: "Sign in to LifeOS" }).click();
    await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
    await page.screenshot({
        path: ".local/dashboard-desktop.png",
        fullPage: true,
    });
    await page.getByRole("link", { name: "Academics", exact: true }).click();
    await expect(
        page.getByRole("cell", {
            name: "Human Interaction Design",
            exact: true,
        }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Add unit", exact: true }).click();
    await page
        .getByLabel("Name", { exact: false })
        .fill("Browser workflow unit");
    await page.getByLabel("Semester").selectOption({ index: 1 });
    await page.getByRole("button", { name: "Save record" }).click();
    await expect(
        page.getByRole("cell", { name: "Browser workflow unit", exact: true }),
    ).toBeVisible();
    await page
        .getByRole("button", {
            name: "Edit Browser workflow unit",
            exact: true,
        })
        .click();
    await page
        .getByLabel("Name", { exact: false })
        .fill("Updated browser unit");
    await page.getByRole("button", { name: "Save record" }).click();
    await expect(
        page.getByRole("cell", { name: "Updated browser unit", exact: true }),
    ).toBeVisible();
    const row = page
        .getByRole("row")
        .filter({ hasText: "Updated browser unit" });
    await row.getByRole("button", { name: "Archive unit" }).click();
    await expect(row.getByText("archived", { exact: true })).toBeVisible();
    await row.getByRole("button", { name: "Restore unit" }).click();
    await expect(row.getByText("active", { exact: true })).toBeVisible();
    await page.goto("/manage/examinations");
    await page
        .getByRole("button", { name: "Add examination", exact: true })
        .click();
    await page.getByLabel("Unit", { exact: false }).selectOption({ index: 1 });
    await page.getByLabel("Title", { exact: false }).fill("Browser exam");
    await page.getByLabel("Starts At").fill("2026-12-20T09:00");
    await page.getByLabel("Ends At").fill("2026-12-20T11:00");
    await page.getByLabel("Venue").fill("Main hall");
    await page.getByRole("button", { name: "Save record" }).click();
    await expect(
        page.getByRole("cell", { name: "Browser exam", exact: true }),
    ).toBeVisible();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.getByRole("button", { name: "Toggle navigation" }).click();
    await page.getByRole("link", { name: "My planner", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Planner" })).toBeVisible();
    await page.screenshot({
        path: ".local/planner-mobile.png",
        fullPage: true,
    });
    await page.getByRole("button", { name: "Toggle theme" }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.screenshot({ path: ".local/planner-dark.png", fullPage: true });
    expect(errors).toEqual([]);
});

test("manual finance, private journal and explicit export work in the browser", async ({
    page,
}) => {
    const credentials = JSON.parse(readFileSync(".local/e2e.json", "utf8"));
    await page.goto("/login");
    await page.getByLabel("Email address").fill(credentials.email);
    await page
        .getByLabel("Password", { exact: true })
        .fill(credentials.password);
    await page.getByRole("button", { name: "Sign in to LifeOS" }).click();
    await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
    await page.goto("/finance");
    await page.getByRole("button", { name: "Add transaction" }).click();
    await page.getByLabel("Amount (KES)").fill("123.45");
    await page
        .getByRole("combobox", { name: "Account", exact: true })
        .selectOption({ label: "Cash" });
    await page
        .getByRole("combobox", { name: "Category", exact: true })
        .selectOption({ label: "Food" });
    await page
        .getByLabel("Description / counterparty")
        .fill("Browser lunch expense");
    await page.getByRole("button", { name: "Save transaction" }).click();
    await expect(
        page.getByRole("cell", { name: "Browser lunch expense", exact: true }),
    ).toBeVisible();
    await page.goto("/manage/private-journal-entries");
    await page
        .getByRole("button", { name: /Add private journal entr/ })
        .click();
    await page
        .getByLabel("Title", { exact: false })
        .fill("Private browser note");
    await page.getByLabel("Date", { exact: false }).fill("2026-12-05");
    await page
        .getByLabel("Body", { exact: false })
        .fill("Confidential browser journal body");
    await page.getByRole("button", { name: "Save record" }).click();
    await expect(
        page.getByRole("cell", { name: "Private browser note", exact: true }),
    ).toBeVisible();
    await page.goto("/");
    await expect(
        page.getByText("Confidential browser journal body"),
    ).toHaveCount(0);
    await expect(page.getByText("Private browser note")).toHaveCount(0);
    await page.goto("/settings");
    await page.getByLabel("Current password").fill(credentials.password);
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download export" }).click();
    const download = await downloadPromise;
    await download.saveAs(".local/browser-export.json");
    const exported = JSON.parse(
        readFileSync(".local/browser-export.json", "utf8"),
    );
    expect(exported["private-journal-entries"]).toBeUndefined();
    expect(
        exported.financial_transactions.some(
            (t: any) => t.description === "Browser lunch expense",
        ),
    ).toBe(true);
    await page.goto("/planner?view=month");
    await expect(
        page.getByRole("heading", { name: "Month of 2026-12" }),
    ).toBeVisible();
    expect(await page.locator(".calendar-day").count()).toBeGreaterThanOrEqual(
        28,
    );
});

test("watch totals can be entered and corrected without pairing a device", async ({
    page,
}) => {
    const c = JSON.parse(readFileSync(".local/e2e.json", "utf8"));
    await page.goto("/login");
    await page.getByLabel("Email address").fill(c.email);
    await page.getByLabel("Password", { exact: true }).fill(c.password);
    await page.getByRole("button", { name: "Sign in to LifeOS" }).click();
    await expect(
        page.getByRole("heading", { name: "Overview", exact: true }),
    ).toBeVisible();
    await page.goto("/fitness");
    await page.getByLabel("Steps", { exact: true }).fill("8200");
    await page.getByRole("button", { name: "Save daily steps" }).click();
    await expect(
        page.getByText("8,200", { exact: true }).first(),
    ).toBeVisible();
    await page.getByLabel("Steps", { exact: true }).fill("9300");
    await page.getByRole("button", { name: "Save daily steps" }).click();
    await expect(
        page.getByText("9,300", { exact: true }).first(),
    ).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(page.locator(".recharts-area-dot").last()).toBeVisible();
    await page.screenshot({
        path: ".local/walking-desktop.png",
        fullPage: true,
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
        path: ".local/walking-mobile.png",
        fullPage: true,
    });
    await expect(page.getByText("Connect a device")).toHaveCount(0);
});

test("strength, hydration, meals and personal targets work together", async ({
    page,
}) => {
    const c = JSON.parse(readFileSync(".local/e2e.json", "utf8"));
    await page.goto("/login");
    await page.getByLabel("Email address").fill(c.email);
    await page.getByLabel("Password", { exact: true }).fill(c.password);
    await page.getByRole("button", { name: "Sign in to LifeOS" }).click();
    await expect(
        page.getByRole("heading", { name: "Overview", exact: true }),
    ).toBeVisible();
    await page.goto("/fitness");
    await page
        .getByLabel("Total push-ups (all sets)", { exact: true })
        .fill("80");
    await page.getByLabel("Best single set", { exact: true }).fill("25");
    await page.getByLabel("Squats / sit-to-stands", { exact: true }).fill("20");
    await page
        .getByLabel("Moderate aerobic movement (minutes)", { exact: true })
        .fill("30");
    await page.getByRole("button", { name: "Save strength check-in" }).click();
    await expect(page.getByRole("status")).toContainText("Check-in saved.");
    await page.getByLabel("Water so far (ml)", { exact: true }).fill("750");
    await page.getByRole("button", { name: "Save water total" }).click();
    await expect(
        page.getByLabel("Water so far (ml)", { exact: true }),
    ).toHaveValue("750");
    await page
        .getByLabel("Breakfast", { exact: true })
        .fill("2 eggs, oats and milk");
    await page
        .getByLabel("Body weight (kg, optional)", { exact: true })
        .fill("58");
    await page.getByRole("button", { name: "Save meals & weight" }).click();
    await expect(
        page.getByText("81\u2013116 g/day", { exact: true }),
    ).toBeVisible();
    await page
        .getByText("Personal targets & water-break times", { exact: true })
        .click();
    await page
        .getByLabel("Starting best set (push-ups)", { exact: true })
        .fill("25");
    await page
        .getByLabel("Personal best-set target", { exact: true })
        .fill("30");
    await page.getByRole("button", { name: "Save personal targets" }).click();
    await expect(page.getByRole("status")).toContainText(
        "Personal targets saved.",
    );
    await page.reload();
    await expect(
        page.getByLabel("Total push-ups (all sets)", { exact: true }),
    ).toHaveValue("80");
    await expect(
        page.getByLabel("Best single set", { exact: true }),
    ).toHaveValue("25");
    await expect(
        page.getByRole("textbox", { name: "Breakfast", exact: true }),
    ).toHaveValue("2 eggs, oats and milk");
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
        path: ".local/health-desktop.png",
        fullPage: false,
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(async () => {
        const arc = page.locator(".personal-gauge .recharts-pie-sector path").first();
        const box = await arc.boundingBox();
        expect(box?.width).toBeGreaterThan(70);
    }).toPass();
    await page.screenshot({ path: ".local/health-mobile.png", fullPage: false });
});
