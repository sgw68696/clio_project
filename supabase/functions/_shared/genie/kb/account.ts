/**
 * Accounts & login facts. The storefront requires no account;
 * clients get a Clio portal after purchase.
 */

export const ACCOUNTS = {
  noAccountNeededToBuy:
    "You do NOT need to create an account on this website to purchase. Buying is guest-based through our Shopify store — add a package to your cart and check out securely.",
  noSiteLogin:
    "There is no username/password login for browsing or buying on thelegaldocumentgenie.com itself.",
  clioClientPortal: {
    purpose:
      "After purchase, you receive access to a secure Clio client portal where you sign your written Client Agreement, complete intake, exchange messages, and receive completed documents.",
    url: "clients.clio.com/login",
    accessInstructions:
      "Access instructions arrive by email after your order. If you cannot access the portal, contact info@thelegaldocumentgenie.com.",
    sensitiveData:
      "Sensitive information (Social Security numbers, dates of birth, financials) is entered directly into the Clio portal — never stored on our website servers (Terms §8).",
  },
  newsletter:
    "Optional newsletter signup exists at the bottom of the site (email only, opt-in).",
} as const;
