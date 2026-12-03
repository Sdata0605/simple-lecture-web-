// WhatsApp inquiry link for course pages.
// wa.me opens the chat in the WhatsApp app on a phone and in WhatsApp Web on a laptop.
// The message is prefilled in the text box; the user only taps send.

// TESTING NUMBER. Replace with the real support number before launch.
// Country code + number, digits only (India: 91 + 10-digit number).
export const SUPPORT_WHATSAPP_NUMBER = "917038997834";

export function buildWhatsAppInquiryUrl(courseName: string, number: string = SUPPORT_WHATSAPP_NUMBER): string {
  const name = courseName.trim() || "your";
  const text = `Hey SimpleLecture, I want to know about the ${name} course. Can you help me?`;
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}
