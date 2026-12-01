import { afterEach, describe, expect, it } from "vitest";
import { trackEvent } from "./analytics";

const g = globalThis as { dataLayer?: unknown[] };

describe("trackEvent", () => {
  afterEach(() => {
    delete g.dataLayer;
  });

  it("does nothing without a dataLayer and does not create one", () => {
    delete g.dataLayer;
    expect(() => trackEvent("video_play")).not.toThrow();
    expect(g.dataLayer).toBeUndefined();
  });

  it("pushes the event", () => {
    g.dataLayer = [];
    trackEvent("video_play");
    expect(g.dataLayer).toEqual([{ event: "video_play" }]);
  });

  it("pushes params with the event", () => {
    g.dataLayer = [];
    trackEvent("routing_demo", { recipients: "2" });
    expect(g.dataLayer).toEqual([{ event: "routing_demo", recipients: "2" }]);
  });
});
