import { expect, test } from "@playwright/test";

const SETUPS = [
  { title: "Local debug inbox", config: "fake-smtp-docker.jsonc", page: "/outputs/file/" },
  { title: "Relay to Amazon SES", config: "aws-smtp-relay.jsonc", page: "/outputs/aws/" },
  { title: "Inbound to cloud storage and events", config: "mail2gcp.jsonc", page: "/outputs/gcp/" },
  { title: "SMTP login from the environment", config: "fake-smtp-with-auth.jsonc", page: "/filters/static-auth/" }
];

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("hero shows the title, Get started and GitHub", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("One SMTP server, any destination");
    const start = page.getByRole("link", { name: "Get started" });
    await expect(start).toBeVisible();
    await expect(start).toHaveAttribute("href", "/getting-started/");
    await expect(page.locator('main a[href="https://github.com/loopingz/smtp-relay"]').first()).toBeVisible();
  });

  test("journey, routing demo and setups are visible in their final state", async ({ page }) => {
    await page.goto("/");
    const journey = page.locator("#journey");
    for (const [step, text] of [
      ["session", "MAIL FROM"],
      ["flows", "Every flow sees every email"],
      ["filters", "refused"],
      ["outputs", "S3"]
    ]) {
      const el = journey.locator(`[data-step="${step}"]`);
      await expect(el).toBeVisible();
      await expect(el).toContainText(text);
      expect(await el.evaluate(e => getComputedStyle(e).opacity)).toBe("1");
    }

    const demo = page.locator("#routing-demo");
    await expect(demo.locator("[data-recipient]")).toHaveCount(4);
    for (const flow of ["support", "billing", "archive"]) {
      await expect(demo.locator(`[data-flow="${flow}"]`)).toBeVisible();
    }
    await expect(demo.locator('[data-flow="support"]')).toHaveAttribute("data-state", "accepted");
    await expect(demo.locator('[data-flow="billing"]')).toHaveAttribute("data-state", "idle");
    await expect(demo.locator('[data-flow="archive"]')).toHaveAttribute("data-state", "accepted");
    await expect(demo.locator("[data-output]")).toHaveCount(3);
    for (const output of await demo.locator("[data-output]").all()) await expect(output).toBeVisible();

    for (const setup of SETUPS) {
      const card = page.locator(".setup-card", { has: page.getByRole("heading", { name: setup.title }) });
      await expect(card).toBeVisible();
      await expect(card.locator(`a[href="${setup.page}"]`)).toHaveCount(1);
      await expect(card.locator(`a[href$="/configs/${setup.config}"]`)).toHaveCount(1);
    }
  });
});

test("the video loads only on click, from youtube-nocookie", async ({ page }) => {
  const youtube: string[] = [];
  page.on("request", r => {
    if (/(^|\.)youtube(-nocookie)?\.com$/.test(new URL(r.url()).hostname)) youtube.push(r.url());
  });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  expect(youtube).toEqual([]);
  const video = page.locator("#video");
  await expect(video.getByRole("link")).toHaveAttribute("href", "https://youtu.be/SvAvkW9fNxY");
  await video.locator("button[data-video-play]").click();
  const iframe = video.locator("iframe");
  await expect(iframe).toHaveAttribute("src", /^https:\/\/www\.youtube-nocookie\.com\/embed\/SvAvkW9fNxY/);
  await expect(video.locator("img")).toHaveCount(0);
  await expect(page.getByText("The narration is an AI-generated voice.")).toBeVisible();
});

test("no horizontal scroll at 375 px", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
});

const STEPS = ["session", "flows", "filters", "outputs"];

test.describe("life of an email animation", () => {
  test("scrolling to a step makes it the active one", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#journey")).toHaveClass(/js-motion/);
    for (const step of STEPS) {
      const el = page.locator(`#journey [data-step="${step}"]`);
      await el.evaluate(e => e.scrollIntoView({ block: "center" }));
      await expect(el).toHaveAttribute("data-active", "");
      await expect(page.locator("#journey [data-step][data-active]")).toHaveCount(1);
    }
    await expect(page.locator('#journey [data-journey-part="outputs"]')).toHaveCSS("opacity", "1");
  });

  test.describe("on a phone", () => {
    test.use({ viewport: { width: 375, height: 812 } });

    test("scrolling reaches the filter gate then the outputs, with verdicts shown", async ({ page }) => {
      await page.goto("/");
      const journey = page.locator("#journey");
      for (const step of ["filters", "outputs"]) {
        await journey.locator(`[data-step="${step}"]`).evaluate(e => e.scrollIntoView({ block: "center" }));
        await expect(journey).toHaveAttribute("data-current", step);
        await expect(journey.locator(`[data-step="${step}"]`)).toHaveAttribute("data-active", "");
        for (const verdict of await journey.locator(".j-verdict").all()) await expect(verdict).toHaveCSS("opacity", "1");
      }
    });

    test("a deep link below the journey shows its final state, and scrolling up follows", async ({ page }) => {
      await page.goto("/#routing-demo");
      const journey = page.locator("#journey");
      await expect(journey).toHaveAttribute("data-current", "outputs");
      for (const verdict of await journey.locator(".j-verdict").all()) await expect(verdict).toHaveCSS("opacity", "1");
      await journey.locator('[data-step="session"]').evaluate(e => e.scrollIntoView({ block: "center" }));
      await expect(journey).toHaveAttribute("data-current", "session");
      await expect(journey.locator("[data-step][data-active]")).toHaveCount(1);
    });
  });

  test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("nothing animates and every step is fully visible", async ({ page }) => {
      await page.goto("/");
      await page.locator("#journey").scrollIntoViewIfNeeded();
      await expect(page.locator("#journey")).not.toHaveClass(/js-motion/);
      const running = await page.evaluate(() => document.querySelector("#journey")!.getAnimations({ subtree: true }).length);
      expect(running).toBe(0);
      for (const step of STEPS) {
        const el = page.locator(`#journey [data-step="${step}"]`);
        await expect(el).toBeVisible();
        await expect(el).toHaveCSS("opacity", "1");
      }
      for (const part of await page.locator("#journey [data-journey-part]").all()) {
        await expect(part).toHaveCSS("opacity", "1");
      }
    });
  });
});

test.describe("routing demo", () => {
  const demo = (page: import("@playwright/test").Page) => page.locator("#routing-demo");
  const pick = (page: import("@playwright/test").Page, address: string) =>
    demo(page).locator(`[data-recipient="${address}"]`).click();

  test("selecting only an unknown recipient shows the refusal and no active flow", async ({ page }) => {
    await page.goto("/");
    await pick(page, "support@mydomain.com");
    await pick(page, "someone@elsewhere.org");
    await expect(demo(page).locator("[data-routing-summary]")).toContainText("refused at RCPT TO");
    await expect(demo(page).locator('[data-flow][data-state="accepted"]')).toHaveCount(0);
    await expect(demo(page).locator('[data-output][data-state="accepted"]')).toHaveCount(0);
  });

  test("selecting nothing shows the hint", async ({ page }) => {
    await page.goto("/");
    await pick(page, "support@mydomain.com");
    await expect(demo(page).locator("[data-routing-summary]")).toContainText("Pick a recipient");
    await expect(demo(page).locator('[data-flow][data-state="accepted"]')).toHaveCount(0);
  });

  test("two recipients light up support, billing and archive", async ({ page }) => {
    await page.goto("/");
    await pick(page, "billing@mydomain.com");
    for (const flow of ["support", "billing", "archive"]) {
      await expect(demo(page).locator(`[data-flow="${flow}"]`)).toHaveAttribute("data-state", "accepted");
    }
    await expect(demo(page).locator('[data-output][data-state="accepted"]')).toHaveCount(3);
  });

  test.describe("without JavaScript", () => {
    test.use({ javaScriptEnabled: false });
    test("the recipient buttons are disabled", async ({ page }) => {
      await page.goto("/");
      await expect(demo(page).locator("[data-recipient]:disabled")).toHaveCount(4);
    });
  });
});

test.describe("Google Tag Manager", () => {
  const id = process.env.PUBLIC_GTM_ID;

  if (id) {
    test(`the loader for ${id} is in the home page and the docs pages`, async () => {
      const { readFileSync } = await import("node:fs");
      for (const file of ["index.html", "getting-started/index.html"]) {
        const html = readFileSync(new URL(`../dist/${file}`, import.meta.url), "utf8");
        expect(html, file).toContain(id);
        expect(html, file).toContain("googletagmanager.com/gtm.js");
        expect(html, file).toContain("googletagmanager.com/ns.html");
      }
    });

    test("clicking play pushes video_play", async ({ page }) => {
      await page.route(/googletagmanager\.com/, route => route.abort());
      await page.route(/youtube-nocookie\.com/, route => route.abort());
      await page.goto("/");
      await page.locator("#video button[data-video-play]").click();
      const layer = await page.evaluate(() => (window as unknown as { dataLayer: { event?: string }[] }).dataLayer);
      expect(layer.some(e => e.event === "video_play")).toBe(true);
    });

    test("a routing selection pushes routing_demo with a count and no address", async ({ page }) => {
      await page.route(/googletagmanager\.com/, route => route.abort());
      await page.goto("/");
      await page.locator('#routing-demo [data-recipient="billing@mydomain.com"]').click();
      const layer = await page.evaluate(() => (window as unknown as { dataLayer: object[] }).dataLayer);
      const events = layer.filter(e => (e as { event?: string }).event === "routing_demo");
      expect(events).toEqual([{ event: "routing_demo", recipients: "2" }]);
    });
  } else {
    test("no request to googletagmanager.com and no dataLayer errors", async ({ page }) => {
      const requests: string[] = [];
      const errors: string[] = [];
      page.on("request", r => {
        if (/googletagmanager\.com/.test(r.url())) requests.push(r.url());
      });
      page.on("pageerror", e => errors.push(e.message));
      await page.route(/youtube-nocookie\.com/, route => route.abort());
      await page.goto("/");
      await page.waitForLoadState("networkidle");
      await page.locator("#video button[data-video-play]").click();
      await page.locator('#routing-demo [data-recipient="billing@mydomain.com"]').click();
      await page.goto("/getting-started/");
      await page.waitForLoadState("networkidle");
      expect(requests).toEqual([]);
      expect(errors).toEqual([]);
      expect(await page.evaluate(() => "dataLayer" in window)).toBe(false);
    });
  }
});
