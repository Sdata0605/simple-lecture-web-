import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { GST_RATE } from "@/lib/gst";

const GST_PERCENT = Math.round(GST_RATE * 100);

const FAQS = [
  {
    question: "Do course prices include GST?",
    answer: `Yes. Every course price on this page includes ${GST_PERCENT}% GST. The base price and the GST amount are shown separately, and they always add up to the price you pay.`,
  },
  {
    question: "What does \"Coming soon\" mean?",
    answer: "The course is announced but cannot be bought yet. The price shown is an expected price and may change. There is no buy button for these courses.",
  },
  {
    question: "Do promo codes change the prices on this page?",
    answer: "No. Prices on this page are the standard prices. Any promo code is applied at checkout.",
  },
];

/** Static "How pricing works" block. Holds no prices. */
export function PricingFaq() {
  return (
    <Accordion type="single" collapsible className="max-w-3xl">
      {FAQS.map((faq, i) => (
        <AccordionItem key={faq.question} value={`faq-${i}`}>
          <AccordionTrigger className="text-left">{faq.question}</AccordionTrigger>
          <AccordionContent className="text-muted-foreground">{faq.answer}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
