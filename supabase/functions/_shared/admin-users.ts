import { createClient, type User } from "npm:@supabase/supabase-js@2.57.4";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const SUPABASE_PUBLIC_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? "";

export const ADMIN_USER_CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, apikey, content-type, x-client-info, x-supabase-api-version, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
};

export type OwnerAuth =
  | { user: User; error: null }
  | { user: null; error: "missing_bearer_token" | "user_token_rejected" | "not_owner" | "aal2_required" | "not_configured" };

export function adminUserJson(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...ADMIN_USER_CORS_HEADERS, "Content-Type": "application/json" },
  });
}

export function getServiceClient() {
  return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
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
    return (JSON.parse(atob(padded)) as { aal?: string }).aal ?? null;
  } catch {
    return null;
  }
}

export function isConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY && SUPABASE_PUBLIC_KEY);
}

export async function requireActiveOwner(req: Request): Promise<OwnerAuth> {
  if (!isConfigured()) return { user: null, error: "not_configured" };
  const accessToken = getAccessToken(req);
  if (!accessToken) return { user: null, error: "missing_bearer_token" };
  const publicApiKey = req.headers.get("apikey") || SUPABASE_PUBLIC_KEY;
  const authClient = createClient(SUPABASE_URL, publicApiKey, { auth: { persistSession: false } });
  const { data, error } = await authClient.auth.getUser(accessToken);
  if (error || !data.user) return { user: null, error: "user_token_rejected" };
  if (getAal(accessToken) !== "aal2") return { user: null, error: "aal2_required" };

  const service = getServiceClient();
  const { data: access } = await service
    .from("staff_access")
    .select("access_level,is_active")
    .eq("user_id", data.user.id)
    .eq("access_level", "owner")
    .eq("is_active", true)
    .maybeSingle();
  const role = data.user.app_metadata?.role;
  if (!access || !["admin", "staff"].includes(String(role))) {
    return { user: null, error: "not_owner" };
  }
  return { user: data.user, error: null };
}

export function normalizeEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  if (!email || email.length > 320 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return email;
}

export function normalizeName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const name = value.trim().replace(/\s+/g, " ");
  if (!name) return null;
  if (name.length > 120) return null;
  return name;
}

export function isStrongEnoughPassword(value: unknown): value is string {
  return typeof value === "string" && value.length >= 8 && value.length <= 200;
}

export const STAFF_ROLE_KEYS = ["operations", "intake", "preparation", "qc", "gold_review"] as const;
export type StaffRoleKey = typeof STAFF_ROLE_KEYS[number];

export function normalizeStaffRole(value: unknown): StaffRoleKey | null {
  return typeof value === "string" && (STAFF_ROLE_KEYS as readonly string[]).includes(value)
    ? value as StaffRoleKey
    : null;
}

export async function ensureAdminAppRole(service: ReturnType<typeof getServiceClient>, userId: string) {
  const { data, error } = await service.auth.admin.getUserById(userId);
  if (error || !data.user) throw new Error("user_not_found");
  const role = data.user.app_metadata?.role;
  if (role === "admin" || role === "staff") return data.user;
  const { error: updateError } = await service.auth.admin.updateUserById(userId, {
    app_metadata: { ...(data.user.app_metadata ?? {}), role: "admin" },
  });
  if (updateError) throw new Error("set_admin_role_failed");
  return data.user;
}

export async function applyRole(
  service: ReturnType<typeof getServiceClient>,
  userId: string,
  role: StaffRoleKey,
  actorUserId: string,
  email: string,
  displayName: string,
) {
  // Clear managed department roles/access, then apply the selected one.
  const { error: delOps } = await service.from("staff_ops_roles").delete().eq("user_id", userId)
    .in("role", ["intake_agent", "preparer", "qc_reviewer", "approver"]);
  if (delOps) throw new Error("clear_roles_failed");
  const { error: delAccess } = await service.from("staff_access").delete().eq("user_id", userId)
    .eq("access_level", "ops_manager");
  if (delAccess) throw new Error("clear_access_failed");

  if (role === "operations") {
    const { error } = await service.from("staff_access").insert({
      user_id: userId, access_level: "ops_manager", is_active: true, granted_by: actorUserId,
    });
    if (error) throw new Error("set_operations_failed");
    return;
  }
  const map: Record<Exclude<StaffRoleKey, "operations">, string> = {
    intake: "intake_agent",
    preparation: "preparer",
    qc: "qc_reviewer",
    gold_review: "approver",
  };
  const { error } = await service.from("staff_ops_roles").insert({
    user_id: userId, role: map[role], is_active: true, email, display_name: displayName, assigned_by: actorUserId,
  });
  if (error) throw new Error("set_role_failed");
}

export async function syncRoleIdentityFields(service: ReturnType<typeof getServiceClient>, userId: string, email: string, displayName: string) {
  await service.from("staff_ops_roles").update({ email, display_name: displayName }).eq("user_id", userId);
}

export function roleFromRow(accessLevel: string | null, opsRoles: string[] | null): StaffRoleKey | null {
  if (accessLevel === "owner") return null; // owner is not managed as a department role
  if (accessLevel === "ops_manager") return "operations";
  const roles = (opsRoles ?? []).filter(Boolean);
  if (roles.includes("intake_agent")) return "intake";
  if (roles.includes("preparer")) return "preparation";
  if (roles.includes("qc_reviewer")) return "qc";
  if (roles.includes("approver")) return "gold_review";
  return null;
}
