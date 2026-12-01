import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { DEMO_FLOWS, route } from "./routing";
import { DEMO_CONFIG } from "./routing-demo-config";

const names = (r: ReturnType<typeof route>) => r.flows.map(f => f.name);

describe("route", () => {
  it("is order independent and lists support, billing and archive", () => {
    const pair = ["support@mydomain.com", "billing@mydomain.com"];
    const a = route(pair, DEMO_FLOWS);
    const b = route([...pair].reverse(), DEMO_FLOWS);
    expect(names(a)).toEqual(["support", "billing", "archive"]);
    expect(names(b)).toEqual(names(a));
    expect(a.refused).toEqual([]);
    expect(b.flows.map(f => [f.name, [...f.recipients].sort()])).toEqual(
      a.flows.map(f => [f.name, [...f.recipients].sort()])
    );
  });
  it("refuses a recipient no flow accepts", () => {
    expect(route(["someone@elsewhere.org"], DEMO_FLOWS)).toEqual({ refused: ["someone@elsewhere.org"], flows: [] });
  });
  it("has nothing to route without recipients", () => {
    expect(route([], DEMO_FLOWS)).toEqual({ refused: [], flows: [] });
  });
  it("compares plain entries ignoring case, like the whitelist", () => {
    expect(names(route(["SUPPORT@mydomain.com"], DEMO_FLOWS))).toEqual(["support", "archive"]);
  });
  it("matches regexp entries case-sensitively, anchored", () => {
    // regexp: is case-sensitive: the archive flow does not take an upper-case domain
    expect(route(["alice@MYDOMAIN.com"], DEMO_FLOWS).refused).toEqual(["alice@MYDOMAIN.com"]);
    // anchored: no partial match
    expect(route(["alice@mydomain.com.evil.org"], DEMO_FLOWS).refused).toEqual(["alice@mydomain.com.evil.org"]);
  });
  it("sends a domain address to archive only", () => {
    const r = route(["alice@mydomain.com"], DEMO_FLOWS);
    expect(r.flows).toEqual([{ name: "archive", recipients: ["alice@mydomain.com"], outputs: ["S3 archive"] }]);
  });
  it("keeps a mixed email: accepted recipients route, the others are refused", () => {
    const r = route(["billing@mydomain.com", "someone@elsewhere.org"], DEMO_FLOWS);
    expect(names(r)).toEqual(["billing", "archive"]);
    expect(r.refused).toEqual(["someone@elsewhere.org"]);
  });
});

describe("demo configuration", () => {
  it("shows the flows the demo routes with", () => {
    const config = parse(DEMO_CONFIG) as { flows: Record<string, { filters: { type: string; to: string[] }[] }> };
    expect(Object.keys(config.flows)).toEqual(DEMO_FLOWS.map(f => f.name));
    for (const flow of DEMO_FLOWS) {
      const whitelist = config.flows[flow.name].filters.find(f => f.type === "whitelist")!;
      expect(whitelist.to, flow.name).toEqual(flow.to);
    }
  });
});
