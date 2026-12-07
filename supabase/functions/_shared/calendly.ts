import {
  createClient,
  type SupabaseClient,
  type User,
} from "npm:@supabase/supabase-js@2.57.4";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ??
  "";
const SUPABASE_PUBLIC_KEY = Deno.env.get("SUPABASE_ANON_KEY") ??
  Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? "";

export type StaffAuthorization =
  | { user: User; error: null }
  | {
    user: null;
    error:
      | "missing_bearer_token"
      | "user_token_rejected"
      | "staff_role_required"
      | "aal2_required";
  };

export function getServiceClient(): SupabaseClient {
  return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });
}

function getAccessToken(req: Request): string | null {
  const header = req.headers.get("authorization");
  if (!header?.startsWith("Bearer ")) return null;
  return header.slice("Bearer ".length);
}

function getAal(accessToken: string): string | null {
  try {
    const payload = accessToken.split(".")[1];
    if (!payload) return null;
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
    const decoded = atob(padded);
    return (JSON.parse(decoded) as { aal?: string }).aal ??
      null;
  } catch {
    return null;
  }
}

export async function requireStaffMfa(
  req: Request,
): Promise<StaffAuthorization> {
  const accessToken = getAccessToken(req);
  if (!accessToken) return { user: null, error: "missing_bearer_token" };
  const publicApiKey = req.headers.get("apikey") || SUPABASE_PUBLIC_KEY;
  if (!SUPABASE_URL || !publicApiKey) {
    console.error(
      "Calendly staff authorization is missing Supabase URL or public API key",
    );
    return { user: null, error: "user_token_rejected" };
  }

  const supabase = createClient(SUPABASE_URL, publicApiKey, {
    auth: { persistSession: false },
  });
  const { data, error } = await supabase.auth.getUser(accessToken);
  if (error || !data.user) {
    const safeMessage = error?.message.replace(
      /[A-Za-z0-9_-]{20,}/g,
      "[redacted]",
    ).slice(0, 200);
    console.warn(
      "Calendly staff authorization rejected the Supabase access token",
      JSON.stringify({
        status: error?.status ?? null,
        code: error?.code ?? null,
        message: safeMessage ?? "user_not_found",
      }),
    );
    return { user: null, error: "user_token_rejected" };
  }

  const role = data.user.app_metadata?.role;
  if (!["admin", "staff"].includes(role)) {
    console.warn(
      "Calendly staff authorization requires an admin or staff role",
    );
    return { user: null, error: "staff_role_required" };
  }
  if (getAal(accessToken) !== "aal2") {
    console.warn("Calendly staff authorization requires an aal2 session");
    return { user: null, error: "aal2_required" };
  }
  return { user: data.user, error: null };
}

export function isServerConfigured(): boolean {
  return Boolean(
    SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY && SUPABASE_PUBLIC_KEY,
  );
}
