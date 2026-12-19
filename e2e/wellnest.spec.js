import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const API = "http://localhost:5099/api";

const PAGES = {
  patient: ["dashboard", "doctors", "appointments", "prescriptions", "records", "bills", "queue", "reminders", "family", "profile"],
  doctor: ["dashboard", "appointments", "queue", "prescriptions", "records", "billing", "earnings", "leave", "reviews", "settings"],
  moderator: ["overview", "approvals", "users", "appointments", "leave", "billing", "announcements", "activity"],
};

// Buttons that make a PDF, by the page they are on
const PDFS = {
  "patient/bills": async (page) => {
    await page.getByRole("button", { name: /^Invoice from/ }).first().click();
    await page.getByRole("button", { name: "Download PDF" }).click();
  },
  "patient/prescriptions": (page) => page.getByRole("button", { name: "Download" }).first().click(),
  "doctor/earnings": (page) => page.getByRole("button", { name: /Monthly Report/ }).click(),
};

const checkPage = async (page) => {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "best-practice"]).analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0].html}`)).toEqual([]);
  const sideways = await page.evaluate(() => {
    const main = document.querySelector("main");
    return document.documentElement.scrollWidth > window.innerWidth + 1 || main.scrollWidth > main.clientWidth + 1;
  });
  expect(sideways, "scrolls sideways").toBe(false);
};

const startDemo = async (page, role) => {
  await page.goto("login");
  await page.getByRole("button", { name: `Try the demo as a ${role}` }).click();
  await page.waitForURL(`**/${role}/**`);
};
const viewAs = (page, role) =>
  page.getByRole("group", { name: "View the demo as" }).getByRole("button", { name: role }).click();

test.describe("every page opens, fits the screen and is accessible", () => {
  let demo;

  test.beforeAll(async ({ request }) => {
    const res = await request.post(`${API}/demo`);
    expect(res.status()).toBe(201);
    demo = (await res.json()).data;
  });

  for (const path of ["login", "register", "forgot-password", "reset-password#not-a-real-token-123"]) {
    test(path.split("#")[0], async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await checkPage(page);
    });
  }

  for (const [role, paths] of Object.entries(PAGES)) {
    test(`${role} pages`, async ({ page }) => {
      const problems = [];
      page.on("pageerror", (err) => problems.push(err.message));
      page.on("response", (res) => res.status() >= 400 && problems.push(`${res.status()} ${res.url()}`));

      await page.addInitScript(
        ({ saved, as }) => {
          localStorage.setItem("wellnest.demo", JSON.stringify(saved));
          localStorage.setItem("wellnest.token", saved.logins[as].token);
          localStorage.setItem("wellnest.user", JSON.stringify(saved.logins[as].user));
        },
        { saved: demo, as: role }
      );
      for (const path of paths) {
        await test.step(path, async () => {
          await page.goto(`${role}/${path}`);
          await expect(page).toHaveURL(new RegExp(`/${role}/${path}$`));
          await page.waitForLoadState("networkidle").catch(() => {});
          await expect(page.getByText("Loading...")).toHaveCount(0);
          await checkPage(page);

          const makePdf = PDFS[`${role}/${path}`];
          if (makePdf) {
            const [download] = await Promise.all([page.waitForEvent("download"), makePdf(page)]);
            expect(download.suggestedFilename()).toMatch(/\.pdf$/);
            expect((await readFile(await download.path())).subarray(0, 5).toString()).toBe("%PDF-");
          }
        });
      }
      expect(problems).toEqual([]);
    });
  }
});

test("a patient books, the doctor accepts, the patient sees it", async ({ page }) => {
  await startDemo(page, "patient");
  await page.goto("patient/doctors");
  await page.getByRole("button", { name: "Book an appointment with Dr. Asha Rao" }).click();

  const inTwelveDays = new Date(Date.now() + 12 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  await page.getByLabel("Date").fill(inTwelveDays);
  await page.getByRole("button", { name: "12:00 PM" }).click();
  await page.getByPlaceholder("Reason for visit").fill("Booked by a test");
  await page.getByRole("button", { name: "Confirm Booking" }).click();
  await expect(page.getByText("Appointment requested")).toBeVisible();

  await viewAs(page, "Doctor");
  await page.waitForURL("**/doctor/**");
  await page.goto("doctor/appointments");
  const request = page.getByRole("listitem").filter({ hasText: "12:00 PM" });
  await expect(request).toContainText("Ravi Kumar");
  await request.getByRole("button", { name: "Approve" }).click();
  await expect(request).toContainText("Confirmed");

  await viewAs(page, "Patient");
  await page.waitForURL("**/patient/**");
  await page.goto("patient/appointments");
  await expect(page.getByRole("listitem").filter({ hasText: "12:00 PM" }).first()).toContainText("Confirmed");
});

test("a moderator approves a doctor, deletes an account and posts an announcement", async ({ page }) => {
  await startDemo(page, "moderator");
  await page.goto("moderator/approvals");
  await page.getByRole("row").filter({ hasText: "Neel Desai" }).getByRole("button", { name: "Approve" }).click();
  await expect(page.getByText("No pending doctors.")).toBeVisible();

  await page.goto("moderator/users");
  // Neel was just approved. The other roles in this demo are still needed.
  await page.getByRole("group", { name: "Role" }).getByRole("button", { name: "Doctors" }).click();
  const remove = page.getByRole("button", { name: "Delete Neel Desai" });
  await remove.click();
  await page.getByRole("button", { name: "Go Back" }).click();
  // Focus goes back to the button that opened the dialog, and to the page once that button is gone
  await expect(remove).toBeFocused();
  await remove.click();
  await page.getByRole("button", { name: "Delete Account" }).click();
  await expect(page.getByText("Neel Desai deleted")).toBeVisible();
  await expect(remove).toHaveCount(0);
  await expect(page.locator("#main")).toBeFocused();

  await page.goto("moderator/announcements");
  await page.getByLabel("Title").fill("Closed on Friday");
  await page.getByLabel("Message").fill("See you on Saturday.");
  await page.getByRole("button", { name: "Post Announcement" }).click();
  await expect(page.getByText(/Announcement sent to \d+ people/)).toBeVisible();

  await viewAs(page, "Patient");
  await page.waitForURL("**/patient/**");
  await page.getByRole("button", { name: /^Notifications/ }).click();
  await expect(page.getByText("Closed on Friday")).toBeVisible();
});

test("leaving the demo logs out", async ({ page }) => {
  await startDemo(page, "doctor");
  await page.getByRole("button", { name: "Leave", exact: true }).click();
  await page.waitForURL("**/login");
  await page.goto("doctor/dashboard");
  await page.waitForURL("**/login");
});
