// Shared membership FAQ content — single source of truth consumed by both the
// server page (for FAQPage JSON-LD) and the client content component (for the
// rendered accordion). Edit the copy here.

export const MEMBERSHIP_FAQS = [
  {
    question: "Can I use my credits on any service?",
    answer:
      "Membership credits bank 1:1 into your personal wallet each month. Spend them on any service or treatment, with exclusive member discounts applied on top.",
  },
  {
    question: "What if I want to upgrade mid-term?",
    answer:
      "You can upgrade anytime in your term. We collect the join-fee difference, your monthly adjusts at the next billing cycle, and all Refine perks activate immediately. Your original term end date stays the same.",
  },
  {
    question: "Do my wallet credits expire?",
    answer:
      "No. Credits roll over month to month and stay active for as long as your membership is in good standing.",
  },
  {
    question: "Is there a minimum commitment?",
    answer: "Yes, memberships have a 12-month minimum commitment.",
  },
  {
    question: "How do the complimentary Mini Peels work?",
    answer:
      "Rejuvenate includes one each quarter, Refine includes one each month. They must be used within that period and cannot be banked or rolled over.",
  },
] as const;
