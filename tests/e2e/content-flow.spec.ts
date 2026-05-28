import { expect, test } from "@playwright/test";

test("user generates, approves, schedules, and fake-publishes a draft", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await page.getByRole("button", { name: "Generate draft" }).click();
  await expect(page.getByText("NeedsReview").first()).toBeVisible();

  await page.getByRole("link", { name: "Drafts", exact: true }).click();

  const draftCard = page.locator("article").first();
  await expect(draftCard).toContainText("NeedsReview");

  await draftCard.getByRole("button", { name: "Approve" }).click();
  await expect(draftCard).toContainText("Approved");

  await draftCard.getByLabel("Scheduled time").fill("2030-01-01T09:30");
  await draftCard.getByRole("button", { name: "Schedule" }).click();
  await expect(draftCard).toContainText("Scheduled");

  await draftCard.getByRole("button", { name: /^(Fake publish now|Publish now)$/ }).click();
  await expect(draftCard).toContainText("Published");

  await page.getByRole("link", { name: "Schedule", exact: true }).click();

  await expect(page.getByText(/^fake-instagram-/).first()).toBeVisible();
  await expect(page.getByText(/^fake-tiktok-/).first()).toBeVisible();
  await expect(page.getByText(/^fake-youtube-/).first()).toBeVisible();
});
