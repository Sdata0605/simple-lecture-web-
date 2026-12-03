// WhatsApp inquiry link for course pages.
// wa.me opens the chat in the WhatsApp app on a phone and in WhatsApp Web on a laptop.
// The message is prefilled in the text box; the user only taps send.

// Support number for course inquiries (91 + 9087427477).
// Country code + number, digits only (India: 91 + 10-digit number).
export const SUPPORT_WHATSAPP_NUMBER = "919087427477";

export function buildWhatsAppInquiryUrl(courseName: string, number: string = SUPPORT_WHATSAPP_NUMBER): string {
  const name = courseName.trim() || "your";
  const text = `Hey SimpleLecture, I want to know about the ${name} course. Can you help me?`;
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}
