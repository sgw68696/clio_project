export type GenieRole = 'user' | 'assistant';

export interface GenieChatMessage {
  role: GenieRole;
  content: string;
}

export type GenieErrorCode = 'network' | 'rate_limited' | 'server';

export class GenieServiceError extends Error {
  code: GenieErrorCode;

  constructor(code: GenieErrorCode) {
    super(code);
    this.code = code;
  }
}

export const MAX_INPUT_LENGTH = 1000;
export const MAX_HISTORY_MESSAGES = 10;

const SUPABASE_URL = import.meta.env.VITE_PUBLIC_SUPABASE_URL as string | undefined;

export interface GenieRoute {
  path: string;
  label: string;
}

export const GENIE_ROUTES: GenieRoute[] = [
  { path: '/services', label: 'Services' },
  { path: '/divorces', label: 'Divorce Services' },
  { path: '/evictions', label: 'Eviction Services' },
  { path: '/mediations', label: 'Mediation Services' },
  { path: '/small-claims', label: 'Small Claims' },
  { path: '/business-formation', label: 'Business Formation' },
  { path: '/restraining-order', label: 'Restraining Order' },
  { path: '/other-legal-services', label: 'Other Legal Services' },
  { path: '/divorce-assistant', label: 'Divorce Assistant' },
  { path: '/eviction-assistant', label: 'Eviction Assistant' },
  { path: '/eviction-quiz', label: 'Eviction Quiz' },
  { path: '/restraining-order-quiz', label: 'Restraining Order Quiz' },
  { path: '/store', label: 'Store' },
  { path: '/store/evictions', label: 'Eviction Store' },
  { path: '/store/divorces', label: 'Divorce Store' },
  { path: '/store/mediations', label: 'Mediation Store' },
  { path: '/store/small-claims', label: 'Small Claims Store' },
  { path: '/store/business-formation', label: 'Business Store' },
  { path: '/faqs', label: 'FAQs' },
  { path: '/contact-us', label: 'Contact Us' },
  { path: '/about-us', label: 'About Us' },
  { path: '/what-we-do', label: 'What We Do' },
  { path: '/why-us', label: 'Why Us' },
  { path: '/what-to-expect', label: 'What to Expect' },
  { path: '/coming-soon', label: 'Coming Soon' },
  { path: '/privacy-policy', label: 'Privacy Policy' },
  { path: '/terms-and-conditions', label: 'Terms & Conditions' },
  { path: '/disclaimer', label: 'Disclaimer' },
  { path: '/cookies-policy', label: 'Cookies Policy' },
];

const ROUTE_PATTERN = new RegExp(
  `\\[?(${GENIE_ROUTES.map((r) => r.path.replace(/\//g, '\\/')).sort((a, b) => b.length - a.length).join('|')})\\]?(?=$|[\\s.,!?;)\\]]|(?<=\\]))`,
  'g'
);

export interface GenieContentPart {
  type: 'text' | 'link';
  value: string;
  bold?: boolean;
}

const BOLD_PATTERN = /\*\*(.+?)\*\*/;

function splitTextSegments(text: string): GenieContentPart[] {
  const parts: GenieContentPart[] = [];
  let remaining = text;
  let match: RegExpMatchArray | null;
  while ((match = remaining.match(BOLD_PATTERN)) !== null) {
    const index = match.index ?? 0;
    if (index > 0) {
      parts.push({ type: 'text', value: remaining.slice(0, index) });
    }
    parts.push({ type: 'text', value: match[1], bold: true });
    remaining = remaining.slice(index + match[0].length);
  }
  if (remaining.length > 0) {
    parts.push({ type: 'text', value: remaining });
  }
  return parts.length > 0 ? parts : [{ type: 'text', value: text }];
}

export function splitGenieContent(content: string): GenieContentPart[] {
  const parts: GenieContentPart[] = [];
  let last = 0;
  for (const match of content.matchAll(ROUTE_PATTERN)) {
    const index = match.index ?? 0;
    if (index > last) {
      parts.push(...splitTextSegments(content.slice(last, index)));
    }
    // match[0] may include surrounding [ ] — strip them so only the bare path
    // is used for the link and its label
    let value = match[0];
    if (value.startsWith('[') && value.endsWith(']')) {
      value = value.slice(1, -1);
    }
    else if (value.startsWith('[')) {
      value = value.slice(1);
    }
    else if (value.endsWith(']')) {
      value = value.slice(0, -1);
    }
    parts.push({ type: 'link', value });
    last = index + match[0].length;
  }
  if (last < content.length) {
    parts.push(...splitTextSegments(content.slice(last)));
  }
  return parts;
}

export function getRouteLabel(path: string): string {
  return GENIE_ROUTES.find((r) => r.path === path)?.label ?? path;
}

export async function askGenie(history: GenieChatMessage[]): Promise<string> {
  if (!SUPABASE_URL) {
    throw new GenieServiceError('server');
  }

  const trimmed = history.slice(-MAX_HISTORY_MESSAGES);

  let res: Response;
  try {
    res = await fetch(`${SUPABASE_URL}/functions/v1/ask-the-genie`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: trimmed }),
    });
  } catch {
    throw new GenieServiceError('network');
  }

  if (res.status === 429) {
    throw new GenieServiceError('rate_limited');
  }

  if (!res.ok) {
    throw new GenieServiceError('server');
  }

  try {
    const data = await res.json();
    if (typeof data.reply !== 'string' || data.reply.length === 0) {
      throw new GenieServiceError('server');
    }
    return data.reply;
  } catch (err) {
    if (err instanceof GenieServiceError) {
      throw err;
    }
    throw new GenieServiceError('server');
  }
}
