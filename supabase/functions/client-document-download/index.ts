// POST { release_id } — a 60-second signed URL for one released document.
//
// Authorization is decided in the database with the CLIENT's own JWT:
// client_release_download() returns a path only for the caller's own,
// active, Owner-approved release whose file hash still matches. Unapproved,
// revoked or other clients' documents are never signed.
import {
  bearerToken, CASE_BUCKET, corsHeaders, isConfigured, isUuid, json, serviceClient,
  SIGNED_URL_SECONDS, userClient,
} from "../_shared/case-files.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  if (!isConfigured()) return json({ error: "server_not_configured" }, 500);

  const token = bearerToken(req);
  if (!token) return json({ error: "missing_bearer_token" }, 401);
  let body: { release_id?: unknown };
  try {
    body = await req.json();
  } catch {
    return json({ error: "invalid_json" }, 400);
  }
  if (!isUuid(body.release_id)) return json({ error: "invalid_release_id" }, 400);

  const { data, error } = await userClient(token).rpc("client_release_download", { p_release_id: body.release_id });
  if (error) return json({ error: "lookup_failed" }, 401);
  const row = Array.isArray(data) ? data[0] : null;
  if (!row?.storage_path) return json({ error: "not_found" }, 404);

  const { data: signed, error: signError } = await serviceClient().storage
    .from(CASE_BUCKET)
    .createSignedUrl(row.storage_path, SIGNED_URL_SECONDS, { download: row.file_name ?? true });
  if (signError || !signed?.signedUrl) return json({ error: "sign_failed" }, 500);
  return json({ url: signed.signedUrl, expires_in: SIGNED_URL_SECONDS, sha256: row.sha256 }, 200);
});
