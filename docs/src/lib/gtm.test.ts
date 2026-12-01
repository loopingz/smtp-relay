import { describe, expect, it } from "vitest";
import { gtmId } from "./gtm";

describe("gtmId", () => {
  it("accepts a container id", () => {
    expect(gtmId("GTM-K2QFHR44")).toBe("GTM-K2QFHR44");
  });
  it.each([undefined, "", "gtm-abc", "GTM-", "GTM-AB CD", 'GTM-A"B', "GTM-A&x=1", "UA-1234", "GTM-AB\n"])(
    "rejects %j",
    value => {
      expect(gtmId(value)).toBeUndefined();
    }
  );
});
