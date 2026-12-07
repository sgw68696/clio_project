/**
 * Accounts & login facts. The storefront requires no account;
 * clients get a Genie client portal after purchase.
 */

export const ACCOUNTS = {
  noAccountNeededToBuy:
    "You do NOT need to create an account on this website to purchase. Buying is guest-based through our Shopify store — add a package to your cart and check out securely.",
  noSiteLogin:
    "There is no username/password login for browsing or buying on thelegaldocumentgenie.com itself.",
  clientPortal: {
    purpose:
      "After purchase, you receive access to your secure Genie client portal where you can follow your case, exchange messages, and receive completed documents. Your written Client Agreement and intake steps are completed through secure links sent to you.",
    url: "thelegaldocumentgenie.com/client/login",
    accessInstructions:
      "Access instructions arrive by email after your order. If you cannot access the portal, contact info@thelegaldocumentgenie.com.",
    sensitiveData:
      "Sensitive information (Social Security numbers, dates of birth, financials) is entered directly into the secure client portal — never stored on our public website servers (Terms §8).",
  },
  newsletter:
    "Optional newsletter signup exists at the bottom of the site (email only, opt-in).",
} as const;
