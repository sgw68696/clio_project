import DOMPurify from 'dompurify';

/**
 * Sanitizer for third-party Shopify product HTML (`descriptionHtml`).
 *
 * `descriptionHtml` originates from the Shopify Storefront API via the
 * `shopify-store-products` Edge Function and is injected with
 * dangerouslySetInnerHTML on the product page. It is external content, so it
 * must be sanitised at the render point and never trusted.
 *
 * The allowlist is intentionally narrow: it keeps the tags Shopify's rich-text
 * editor emits for product descriptions (paragraphs, headings, emphasis,
 * lists, quotes, links, images and simple tables) and drops everything that can
 * execute, load embedded content, or style via inline CSS. DOMPurify's default
 * URI policy additionally rejects `javascript:`, `data:` and `vbscript:`.
 */

const ALLOWED_TAGS = [
  'p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'sub', 'sup',
  'ul', 'ol', 'li', 'blockquote', 'hr',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'a', 'img',
  'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td',
  'span', 'div', 'pre', 'code',
];

const ALLOWED_ATTR = [
  'href', 'title', 'target', 'rel',
  'src', 'alt', 'width', 'height',
  'colspan', 'rowspan', 'class',
];

let hookInstalled = false;

/**
 * Force every surviving anchor to open in a new tab and carry a safe `rel`,
 * closing the reverse-tabnabbing gap. Installed once per page load.
 */
function installLinkHardening() {
  if (hookInstalled) return;
  hookInstalled = true;
  DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    if (node.tagName === 'A' && node.hasAttribute('href')) {
      node.setAttribute('target', '_blank');
      node.setAttribute('rel', 'noopener noreferrer nofollow');
    }
  });
}

/**
 * Return sanitised HTML safe to pass to `dangerouslySetInnerHTML`. Empty or
 * nullish input yields an empty string so callers can render unconditionally.
 */
export function sanitizeShopifyHtml(html: string | null | undefined): string {
  if (!html) return '';
  installLinkHardening();
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ALLOW_DATA_ATTR: false,
    ALLOW_ARIA_ATTR: false,
    FORBID_TAGS: ['style', 'script', 'iframe', 'object', 'embed', 'form'],
    FORBID_ATTR: ['style'],
  });
}
