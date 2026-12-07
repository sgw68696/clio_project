/**
 * FAQs — condensed from /faqs (11 Q&As) and checkout FAQ (7 Q&As).
 * Answers stay faithful to published wording.
 */

export interface Faq {
  category: string;
  question: string;
  answer: string;
}

export const FAQS: Faq[] = [
  {
    category: "Who We Are",
    question: "Are you attorneys? Do you give legal advice?",
    answer:
      "No — and that's the point. We are a licensed, bonded Legal Document Assistant (LDA #2018007072) registered with Los Angeles County. We prepare the exact same court forms attorneys use, without the hourly price tag. If you need legal advice, contact your local bar association.",
  },
  {
    category: "Who We Are",
    question: "Why should I use The Legal Document Genie instead of an attorney?",
    answer:
      "Attorneys charge $3,000–$15,000+ for paperwork that takes us about 48 hours at a flat fee. We don't bill by the hour and we don't nickel-and-dime you. We prepare your documents, you file them, you keep your money.",
  },
  {
    category: "Who We Are",
    question: "Do you have Spanish-speaking staff?",
    answer:
      "Yes. Many team members are fully bilingual. We serve you in English or Español — no translator needed, no extra charge.",
  },
  {
    category: "How It Works",
    question: "What does the process actually look like?",
    answer:
      "Step 1: Choose your service and pay the flat fee. Step 2: Complete our intake form (about 10 minutes). Step 3: We prepare your documents within 48 hours. Step 4: You receive completed paperwork ready to file. No office visits, no back-and-forth.",
  },
  {
    category: "How It Works",
    question: "Do I have to come to your office?",
    answer:
      "No — it's 100% remote. Everything is done online; you never have to leave your house.",
  },
  {
    category: "How It Works",
    question: "I live outside of California — can you help me?",
    answer:
      "Not yet. We currently serve California only, but we're expanding to other states soon. You can join the early-access list to be notified when we launch in your state.",
  },
  {
    category: "Pricing & Fees",
    question: "Do you charge by the hour?",
    answer:
      "Never. One flat fee — you know exactly what you're paying before you start. No 'oh by the way' charges, no billing for every email.",
  },
  {
    category: "Pricing & Fees",
    question: "Are court filing fees included in your price?",
    answer:
      "No — court filing fees are paid directly to the court, not to us. They vary by county and case type. If you qualify for a fee waiver, we can help you prepare that paperwork too; many clients pay $0 in court fees.",
  },
  {
    category: "Pricing & Fees",
    question: "What's the cheapest way to get started?",
    answer:
      "Currently available packages start at $1,799. Uncontested divorce and child custody packages are $1,799, $2,600, or $3,400; restraining order packages are $1,997, $2,997, or $3,997. Other services are under development.",
    // Archived FAQ answer for future reference only: "Services start at $149."
  },
  {
    category: "Hours & Availability",
    question: "What are your hours?",
    answer:
      "We're available 24/7 online — no office hours. Order any time, any day.",
  },
  {
    category: "Hours & Availability",
    question: "How fast will I get my documents?",
    answer:
      "Standard turnaround is 48 hours from the time you complete your intake form. Need it faster? Contact us — we do our best to accommodate urgent situations.",
  },
  {
    category: "Checkout",
    question: "How long does the process take?",
    answer:
      "Most clients receive completed documents within 3–5 business days after submitting their intake form; VIP plans include priority 24–48 hour turnaround. You'll be updated on progress along the way.",
  },
  {
    category: "Checkout",
    question: "Can I make changes after submitting?",
    answer:
      "Absolutely. Nothing is filed without your explicit approval. You get a full review period to request edits, ask questions, or adjust details before we move forward.",
  },
  {
    category: "Checkout",
    question: "Is this the same as hiring a lawyer?",
    answer:
      "No — we're a licensed Legal Document Assistant (LDA #2018007072). We prepare official California Courts forms based on your inputs at a fraction of attorney costs, but we do not provide legal advice.",
  },
  {
    category: "Checkout",
    question: "What if my situation is complicated?",
    answer:
      "Our Confident and VIP plans are designed for complex asset division, custody arrangements, or contested elements. If we ever feel your situation requires an attorney, we'll tell you honestly rather than take your money.",
  },
  {
    category: "Checkout",
    question: "Is my personal information secure?",
    answer:
      "Yes. Data is transmitted over encrypted connections and stored securely; sensitive case details go into the secure client portal, not our website servers. We never sell or share your personal information.",
  },
];
