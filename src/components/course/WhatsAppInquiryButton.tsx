import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { buildWhatsAppInquiryUrl } from "@/lib/whatsapp";

interface WhatsAppInquiryButtonProps {
  courseName: string;
  size?: "sm" | "lg" | "default";
  variant?: "default" | "secondary" | "outline";
  className?: string;
}

// Shown to logged-in and logged-out visitors. Opens WhatsApp with the question prefilled.
export function WhatsAppInquiryButton({ courseName, size = "default", variant = "outline", className }: WhatsAppInquiryButtonProps) {
  return (
    <Button size={size} variant={variant} className={className} asChild>
      <a href={buildWhatsAppInquiryUrl(courseName)} target="_blank" rel="noopener noreferrer">
        <MessageCircle className="h-4 w-4 mr-2" />
        Ask on WhatsApp
      </a>
    </Button>
  );
}
