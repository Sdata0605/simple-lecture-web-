import { describe, it, expect } from "vitest";
import { buildWhatsAppInquiryUrl, SUPPORT_WHATSAPP_NUMBER } from "./whatsapp";

describe("buildWhatsAppInquiryUrl", () => {
  it("opens wa.me with digits-only number and a prefilled message", () => {
    const url = buildWhatsAppInquiryUrl("Class 10 (SSLC - Karnataka)");
    expect(url.startsWith(`https://wa.me/${SUPPORT_WHATSAPP_NUMBER}?text=`)).toBe(true);
    expect(SUPPORT_WHATSAPP_NUMBER).toMatch(/^\d+$/);
    const text = new URL(url).searchParams.get("text");
    expect(text).toBe("Hey SimpleLecture, I want to know about the Class 10 (SSLC - Karnataka) course. Can you help me?");
  });

  it("encodes special characters so the message survives", () => {
    const url = buildWhatsAppInquiryUrl("JEE & NEET");
    expect(new URL(url).searchParams.get("text")).toContain("JEE & NEET");
  });

  it("uses the given number when one is passed", () => {
    expect(buildWhatsAppInquiryUrl("X", "919999999999").startsWith("https://wa.me/919999999999?")).toBe(true);
  });
});
