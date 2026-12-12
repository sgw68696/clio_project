import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import {
  ADMIN_USER_CORS_HEADERS,
  adminUserJson,
  applyRole,
  ensureAdminAppRole,
  getServiceClient,
  isStrongEnoughPassword,
  normalizeEmail,
  normalizeName,
  normalizeStaffRole,
  requireActiveOwner,
  syncRoleIdentityFields,
} from "../_shared/admin-users.ts";

type Action = "create" | "update" | "set_status" | "set_role";

function bad(message: string, status = 400) {
  return adminUserJson({ ok: false, error: message }, status);
}

async function findAuthUserByEmail(service: ReturnType<typeof getServiceClient>, email: string) {
  let page = 1;
  for (;;) {
    const { data, error } = await service.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error("list_users_failed");
    const found = data.users.find((u) => (u.email ?? "").toLowerCase() === email);
    if (found) return found;
    if (data.users.length < 200 || page > 20) return null;
    page += 1;
  }
}

async function getManagedUser(service: ReturnType<typeof getServiceClient>, userId: string) {
  const { data, error } = await service.auth.admin.getUserById(userId);
  if (error || !data.user) return null;
  return data.user;
}

async function isOwnerAccess(service: ReturnType<typeof getServiceClient>, userId: string) {
  const { data } = await service.from("staff_access").select("user_id")
    .eq("user_id", userId).eq("access_level", "owner").eq("is_active", true).maybeSingle();
  return !!data;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: ADMIN_USER_CORS_HEADERS });
  if (req.method !== "POST") return bad("method_not_allowed", 405);

  const auth = await requireActiveOwner(req);
  if (auth.error || !auth.user) {
    const status = auth.error === "aal2_required" || auth.error === "not_owner" ? 403 : (auth.error === "not_configured" ? 500 : 401);
    return bad(auth.error ?? "unauthorized", status);
  }

  let payload: Record<string, unknown>;
  try { payload = await req.json(); } catch { return bad("invalid_json"); }
  const action = payload.action as Action;
  const service = getServiceClient();

  try {
    if (action === "create") {
      const email = normalizeEmail(payload.email);
      const displayName = normalizeName(payload.name);
      const role = normalizeStaffRole(payload.role);
      const password = payload.password;
      if (!email) return bad("invalid_email");
      if (!displayName) return bad("invalid_name");
      if (!role) return bad("invalid_role");
      if (!isStrongEnoughPassword(password)) return bad("invalid_password");

      const existing = await findAuthUserByEmail(service, email);
      if (existing) return bad("email_already_exists", 409);
      const { data, error } = await service.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        app_metadata: { role: "admin" },
        user_metadata: { display_name: displayName, name: displayName },
      });
      if (error || !data.user) {
        const msg = (error?.message ?? "").toLowerCase();
        if (msg.includes("already") || msg.includes("exists")) return bad("email_already_exists", 409);
        return bad("create_failed", 500);
      }
      await applyRole(service, data.user.id, role, auth.user.id, email, displayName);
      await syncRoleIdentityFields(service, data.user.id, email, displayName);
      return adminUserJson({ ok: true, user_id: data.user.id });
    }

    const userId = typeof payload.user_id === "string" ? payload.user_id : "";
    if (!/^[0-9a-f-]{36}$/i.test(userId)) return bad("invalid_user_id");
    if (userId === auth.user.id) return bad("self_target", 403);
    if (await isOwnerAccess(service, userId)) return bad("owner_immutable", 403);
    const target = await getManagedUser(service, userId);
    if (!target) return bad("user_not_found", 404);
    const roleMeta = target.app_metadata?.role;
    if (roleMeta !== "admin" && roleMeta !== "staff") return bad("not_staff_account", 400);

    if (action === "update") {
      const email = payload.email === undefined ? undefined : normalizeEmail(payload.email);
      const displayName = payload.name === undefined ? undefined : normalizeName(payload.name);
      const role = payload.role === undefined ? undefined : normalizeStaffRole(payload.role);
      if (payload.email !== undefined && !email) return bad("invalid_email");
      if (payload.name !== undefined && !displayName) return bad("invalid_name");
      if (payload.role !== undefined && !role) return bad("invalid_role");

      const attrs: Record<string, unknown> = {};
      if (email && email !== (target.email ?? "").toLowerCase()) {
        const other = await findAuthUserByEmail(service, email);
        if (other && other.id !== userId) return bad("email_already_exists", 409);
        attrs.email = email;
        attrs.email_confirm = true;
      }
      if (displayName) {
        attrs.user_metadata = { ...(target.user_metadata ?? {}), display_name: displayName, name: displayName };
      }
      if (Object.keys(attrs).length > 0) {
        const { error } = await service.auth.admin.updateUserById(userId, attrs);
        if (error) return bad("update_failed", 500);
      }
      await ensureAdminAppRole(service, userId);
      const finalEmail = email ?? (target.email ?? "");
      const finalName = displayName ?? (typeof target.user_metadata?.display_name === "string" ? target.user_metadata.display_name : finalEmail);
      if (role) await applyRole(service, userId, role, auth.user.id, finalEmail, finalName);
      await syncRoleIdentityFields(service, userId, finalEmail, finalName);
      return adminUserJson({ ok: true });
    }

    if (action === "set_status") {
      const disabled = payload.disabled === true;
      const { error } = await service.auth.admin.updateUserById(userId, { ban_duration: disabled ? "876000h" : "none" });
      if (error) return bad("status_update_failed", 500);
      if (disabled) {
        await service.from("staff_ops_roles").update({ is_active: false }).eq("user_id", userId);
        await service.from("staff_access").update({ is_active: false }).eq("user_id", userId).eq("access_level", "ops_manager");
      } else {
        // Reactivation does not restore roles/access automatically; Owner must assign explicitly.
      }
      return adminUserJson({ ok: true });
    }

    if (action === "set_role") {
      const role = normalizeStaffRole(payload.role);
      if (!role) return bad("invalid_role");
      await ensureAdminAppRole(service, userId);
      const displayName = typeof target.user_metadata?.display_name === "string" ? target.user_metadata.display_name : (target.email ?? "");
      await applyRole(service, userId, role, auth.user.id, target.email ?? "", displayName);
      await syncRoleIdentityFields(service, userId, target.email ?? "", displayName);
      return adminUserJson({ ok: true });
    }

    return bad("invalid_action");
  } catch (e) {
    console.error("admin-manage-user error", e instanceof Error ? e.message : "error");
    return bad("server_error", 500);
  }
});
