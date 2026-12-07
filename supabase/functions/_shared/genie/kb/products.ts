/**
 * Store / products — from /store pages and Shopify integration.
 */

export const STORE = {
  path: "/store",
  description:
    "An online store (powered by Shopify) where visitors browse and buy legal document packages directly — no appointment and no account needed.",
  url: "https://puzzfn-jt.myshopify.com/",
  categories: [
    { name: "Divorce documents", path: "/store/divorces" },
    { name: "Child custody documents", path: "/child-custody" },
    { name: "Restraining order documents", path: "/restraining-order" },
    /* Archived categories for possible future reactivation; not current offers:
    { name: "Eviction documents", path: "/store/evictions" },
    { name: "Mediation documents", path: "/store/mediations" },
    { name: "Small claims documents", path: "/store/small-claims" },
    { name: "Business formation documents", path: "/store/business-formation" },
    */
  ],
  features: [
    "Keyword search and filtering across all document packages",
    "Product detail pages with descriptions and related documents",
    "Add-to-cart with a slide-out cart drawer",
    "Secure checkout hosted by Shopify (opens in a new tab)",
  ],
  availabilityNote:
    "For currently available services, use the package prices listed in the knowledge base and on their service pages. Do not direct visitors to old store categories for services under development.",
} as const;
