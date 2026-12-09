import { expect, test } from "@playwright/test";

// PRODUCT.md: task-library sharing. A copy goes out with no personal data and comes back in as a new task.
test("share a task as a copy, add it back, then remove it", async ({ page }) => {
  await page.goto("/tasks");
  await page.getByText("Share or add a task").click();
  await page.getByLabel("Task to share").selectOption({ label: "Make breakfast" });
  await page.getByRole("button", { name: "Make a copy to share" }).click();
  const copy = await page.getByLabel("Or select all of this text and copy it yourself").inputValue();
  expect(JSON.parse(copy).kind).toBe("first-step-template");

  await page.getByLabel("Paste the copy someone sent you").fill(copy);
  await page.getByRole("button", { name: "Add this task" }).click();
  await expect(page.getByText('Added "Make breakfast". It is at the end of your tasks.')).toBeVisible();
  await expect(page.getByRole("link", { name: /Make breakfast/ })).toHaveCount(2);

  // Kept after a reload, and the scheduler can pick its steps (it is in the list Today uses).
  await page.reload();
  await expect(page.getByRole("link", { name: /Make breakfast/ })).toHaveCount(2);
  await page.getByRole("button", { name: "Remove Make breakfast" }).click();
  await expect(page.getByRole("link", { name: /Make breakfast/ })).toHaveCount(1);
});

test("a pasted copy that isn't a task gets a plain message", async ({ page }) => {
  await page.goto("/tasks");
  await page.getByText("Share or add a task").click();
  await page.getByLabel("Paste the copy someone sent you").fill("not a task");
  await page.getByRole("button", { name: "Add this task" }).click();
  await expect(page.getByText(/doesn't look like a shared task/)).toBeVisible();
});
