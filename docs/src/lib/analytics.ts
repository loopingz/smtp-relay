// Analytics events for Google Tag Manager. dataLayer is created by Gtm.astro only when a container id is
// configured; without it this is a no-op, so a fork or local build never errors.
export type AnalyticsEvent = "video_play" | "routing_demo";

export function trackEvent(event: AnalyticsEvent, params: Record<string, string> = {}): void {
  const layer = (globalThis as { dataLayer?: unknown[] }).dataLayer;
  if (Array.isArray(layer)) layer.push({ event, ...params });
}
