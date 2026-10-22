import { describe, expect, it } from 'vitest';
import { sanitizeShopifyHtml } from './sanitize-html';

/** Parse sanitized HTML into a detached node so DOM/attribute assertions are exact. */
function toDom(html: string): HTMLDivElement {
  const host = document.createElement('div');
  host.innerHTML = html;
  return host;
}

describe('sanitizeShopifyHtml — malicious input', () => {
  // Payload 1
  it('strips event-handler attributes from an img', () => {
    const out = sanitizeShopifyHtml('<img src=x onerror=alert(1)>');
    expect(out).not.toMatch(/onerror/i);
    expect(out).not.toMatch(/alert\(1\)/);
    expect(toDom(out).querySelector('img')?.getAttribute('onerror')).toBeNull();
  });

  // Payload 2
  it('removes script elements and their contents', () => {
    const out = sanitizeShopifyHtml('<script>alert(1)</script>');
    expect(out).not.toMatch(/<script/i);
    expect(out).not.toMatch(/alert\(1\)/);
    expect(toDom(out).querySelector('script')).toBeNull();
  });

  // Payload 3
  it('removes javascript: URLs from links but keeps the label', () => {
    const out = sanitizeShopifyHtml('<a href="javascript:alert(1)">click</a>');
    expect(out).not.toMatch(/javascript:/i);
    expect(out).not.toMatch(/alert\(1\)/);
    const anchor = toDom(out).querySelector('a');
    expect(anchor?.hasAttribute('href')).toBe(false);
    expect(anchor?.textContent).toBe('click');
  });

  // Payload 4
  it('removes svg elements and their handlers', () => {
    const out = sanitizeShopifyHtml('<svg onload=alert(1)></svg>');
    expect(out).not.toMatch(/<svg/i);
    expect(out).not.toMatch(/onload/i);
    expect(out).not.toMatch(/alert\(1\)/);
  });

  // Payload 5
  it('removes iframe elements', () => {
    const out = sanitizeShopifyHtml('<iframe src="https://evil.example"></iframe>');
    expect(out).not.toMatch(/<iframe/i);
    expect(out).not.toMatch(/evil\.example/);
  });

  // Payload 6
  it('rejects mixed-case, entity-encoded and control-character javascript: URLs', () => {
    const payloads = [
      '<a href="JaVaScRiPt:alert(1)">x</a>',
      '<a href="&#106;avascript:alert(1)">x</a>',
      '<a href="jav&#x09;ascript:alert(1)">x</a>',
      '<a href="java\tscript:alert(1)">x</a>',
    ];
    for (const payload of payloads) {
      const out = sanitizeShopifyHtml(payload);
      expect(out, payload).not.toMatch(/javascript:/i);
      expect(out, payload).not.toMatch(/alert\(1\)/);
      expect(toDom(out).querySelector('a')?.hasAttribute('href'), payload).toBe(false);
    }
  });

  it('strips inline style attributes (including url() CSS)', () => {
    const out = sanitizeShopifyHtml('<p style="background:url(javascript:alert(1))">x</p>');
    expect(out).not.toMatch(/style=/i);
    expect(toDom(out).querySelector('p')?.hasAttribute('style')).toBe(false);
  });

  it('never leaves an executable handler attribute behind', () => {
    const out = sanitizeShopifyHtml(
      '<img src=x onerror=alert(1) onload=alert(2)><body onpageshow=alert(3)>'
    );
    expect(toDom(out).querySelectorAll('[onerror],[onload],[onpageshow]')).toHaveLength(0);
    expect(out).not.toMatch(/alert\([123]\)/);
  });
});

describe('sanitizeShopifyHtml — safe formatting', () => {
  const safe = [
    '<h2>How it works</h2>',
    '<p>Filed in <strong>3 steps</strong> with <em>care</em>.</p>',
    '<ul><li>One</li><li>Two</li></ul>',
    '<blockquote>Quote</blockquote>',
    '<table><thead><tr><th>H</th></tr></thead><tbody><tr><td>D</td></tr></tbody></table>',
    '<a href="https://example.com/docs">Guide</a>',
    '<img src="https://cdn.shopify.com/x.png" alt="Document" width="600" height="400">',
  ].join('');

  it('retains paragraphs, headings, lists, emphasis and tables', () => {
    const dom = toDom(sanitizeShopifyHtml(safe));
    expect(dom.querySelector('h2')?.textContent).toBe('How it works');
    expect(dom.querySelector('strong')?.textContent).toBe('3 steps');
    expect(dom.querySelector('em')?.textContent).toBe('care');
    expect(dom.querySelectorAll('ul > li')).toHaveLength(2);
    expect(dom.querySelector('blockquote')?.textContent).toBe('Quote');
    expect(dom.querySelectorAll('table th, table td')).toHaveLength(2);
  });

  it('retains safe HTTPS links, Shopify images and their attributes', () => {
    const dom = toDom(sanitizeShopifyHtml(safe));
    const anchor = dom.querySelector('a');
    expect(anchor?.getAttribute('href')).toBe('https://example.com/docs');
    const img = dom.querySelector('img');
    expect(img?.getAttribute('src')).toBe('https://cdn.shopify.com/x.png');
    expect(img?.getAttribute('alt')).toBe('Document');
    expect(img?.getAttribute('width')).toBe('600');
    expect(img?.getAttribute('height')).toBe('400');
  });

  it('hardens every link with target=_blank and a safe rel', () => {
    const dom = toDom(sanitizeShopifyHtml('<a href="https://example.com">x</a>'));
    const anchor = dom.querySelector('a');
    expect(anchor?.getAttribute('target')).toBe('_blank');
    expect(anchor?.getAttribute('rel')).toBe('noopener noreferrer nofollow');
  });

  it('returns an empty string for nullish/empty input', () => {
    expect(sanitizeShopifyHtml('')).toBe('');
    expect(sanitizeShopifyHtml(null)).toBe('');
    expect(sanitizeShopifyHtml(undefined)).toBe('');
  });
});
