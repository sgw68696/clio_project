import { supabase } from '@/lib/supabase';
import { FunctionsFetchError, FunctionsHttpError, FunctionsRelayError } from '@supabase/supabase-js';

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

/** Error codes the personal-genie edge function can return (or the browser
 *  detects on its behalf). Mirrors supabase/functions/personal-genie/index.ts. */
export type PersonalGenieCode =
  | 'unauthenticated'
  | 'mfa_required'
  | 'no_access'
  | 'invalid_request'
  | 'message_too_long'
  | 'conversation_not_found'
  | 'conversation_closed'
  | 'rate_limited'
  | 'ai_unavailable'
  | 'server_error'
  | 'network';

export class PersonalGenieError extends Error {
  code: PersonalGenieCode;
  /** Present when the function already created a conversation for this send. */
  conversationId?: string;

  constructor(code: PersonalGenieCode, conversationId?: string) {
    super(code);
    this.code = code;
    this.conversationId = conversationId;
  }
}

export interface PersonalGenieResult {
  conversationId: string;
  reply: string;
  escalated: boolean;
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

/**
 * Personal Genie (signed-in client chat). Goes through the existing browser
 * Supabase client, which attaches the session token to the edge-function
 * request. The function creates the conversation server-side on first send,
 * so no conversation id is needed before the first round trip.
 */
export async function askPersonalGenie(
  message: string,
  conversationId: string | null = null
): Promise<PersonalGenieResult> {
  let response;
  try {
    response = await supabase.functions.invoke<{
      conversation_id: string;
      reply: string;
      escalated: boolean;
    }>('personal-genie', {
      body: conversationId ? { message, conversation_id: conversationId } : { message },
    });
  } catch {
    throw new PersonalGenieError('network');
  }

  if (response.error) {
    const mapped = await mapPersonalGenieError(response.error);
    throw new PersonalGenieError(mapped.code, mapped.conversationId);
  }

  const data = response.data;
  if (
    !data ||
    typeof data.reply !== 'string' ||
    data.reply.length === 0 ||
    typeof data.conversation_id !== 'string'
  ) {
    throw new PersonalGenieError('server_error');
  }

  return {
    conversationId: data.conversation_id,
    reply: data.reply,
    escalated: data.escalated === true,
  };
}

/** Map an invoke() failure to a PersonalGenieCode without trusting raw text. */
async function mapPersonalGenieError(
  err: unknown
): Promise<{ code: PersonalGenieCode; conversationId?: string }> {
  if (err instanceof FunctionsHttpError) {
    // The function returns `{ error: { code, message } }` on failure (see
    // personal-genie/index.ts). err.context is the Response object. Once the
    // function has created the conversation it also returns conversation_id so
    // a retry can resume the same thread instead of creating a new one.
    let code: string | undefined;
    let conversationId: string | undefined;
    try {
      const body = (await err.context.json()) as {
        error?: { code?: string };
        conversation_id?: string;
      };
      code = body?.error?.code;
      conversationId =
        typeof body?.conversation_id === 'string' ? body.conversation_id : undefined;
    } catch {
      // Non-JSON or unreadable body — fall back to the status code below.
    }
    if (isPersonalGenieCode(code)) return { code, conversationId };
    switch (err.context.status) {
      case 401:
        return { code: 'unauthenticated' };
      case 403:
        return { code: 'mfa_required' };
      case 400:
        return { code: 'invalid_request' };
      case 404:
        return { code: 'conversation_not_found' };
      case 409:
        return { code: 'conversation_closed' };
      case 429:
        return { code: 'rate_limited' };
      case 502:
        return { code: 'ai_unavailable' };
      default:
        return { code: 'server_error' };
    }
  }
  if (err instanceof FunctionsRelayError) {
    return { code: 'server_error' };
  }
  if (err instanceof FunctionsFetchError) {
    return { code: 'network' };
  }
  return { code: 'network' };
}

const PERSONAL_GENIE_CODES: readonly PersonalGenieCode[] = [
  'unauthenticated',
  'mfa_required',
  'no_access',
  'invalid_request',
  'message_too_long',
  'conversation_not_found',
  'conversation_closed',
  'rate_limited',
  'ai_unavailable',
  'server_error',
];

function isPersonalGenieCode(value: string | undefined): value is PersonalGenieCode {
  return !!value && (PERSONAL_GENIE_CODES as readonly string[]).includes(value);
}
