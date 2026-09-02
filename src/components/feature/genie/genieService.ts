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
  { path: '/store', label: 'Store' },
  { path: '/faqs', label: 'FAQs' },
  { path: '/contact-us', label: 'Contact Us' },
  { path: '/about-us', label: 'About Us' },
  { path: '/what-we-do', label: 'What We Do' },
  { path: '/why-us', label: 'Why Us' },
  { path: '/what-to-expect', label: 'What to Expect' },
];

const ROUTE_PATTERN = new RegExp(
  `(${GENIE_ROUTES.map((r) => r.path.replace(/\//g, '\\/')).sort((a, b) => b.length - a.length).join('|')})(?=$|[\\s.,!?;)])`,
  'g'
);

export interface GenieContentPart {
  type: 'text' | 'link';
  value: string;
}

export function splitGenieContent(content: string): GenieContentPart[] {
  const parts: GenieContentPart[] = [];
  let last = 0;
  for (const match of content.matchAll(ROUTE_PATTERN)) {
    const index = match.index ?? 0;
    if (index > last) {
      parts.push({ type: 'text', value: content.slice(last, index) });
    }
    parts.push({ type: 'link', value: match[0] });
    last = index + match[0].length;
  }
  if (last < content.length) {
    parts.push({ type: 'text', value: content.slice(last) });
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
