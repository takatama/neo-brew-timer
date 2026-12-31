import { expect, it } from "vitest";
import { SHOP_ITEMS, shopUrl } from "./amazon";

it.each([
  ["ja", "www.amazon.co.jp", "tktm-22", "AN1VRQENFRJN5"],
  ["en", "www.amazon.com", "tktm-20", "ATVPDKIKX0DER"],
] as const)("builds localized Amazon searches for %s", (language, host, tag, seller) => {
  for (const item of SHOP_ITEMS) {
    const url = new URL(shopUrl(language, item));
    expect(url.origin + url.pathname).toBe(`https://${host}/s`);
    expect(url.searchParams.get("tag")).toBe(tag);
    expect(url.searchParams.get("rh")).toBe(
      item === "grinder" || item === "beans" ? null : `p_6:${seller}`,
    );
    if (item === "grinder") expect(url.searchParams.get("k")).toBe("1Zpresso");
  }
});
