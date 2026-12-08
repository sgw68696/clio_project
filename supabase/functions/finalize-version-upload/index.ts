// POST { version_id } — computes the SHA-256 of the stored file on the
// server and records it once. The browser never supplies the hash.
//
// Authorization: the caller's own JWT must be able to read the version
// (RLS: case access) and must be the person who reserved the upload.
import {
  bearerToken, CASE_BUCKET, corsHeaders, isConfigured, isUuid, json, matchesDeclaredType,
  MAX_FILE_BYTES, serviceClient, sha256Hex, userClient,
} from "../_shared/case-files.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  if (!isConfigured()) return json({ error: "server_not_configured" }, 500);

  const token = bearerToken(req);
  if (!token) return json({ error: "missing_bearer_token" }, 401);
  let body: { version_id?: unknown };
  try {
    body = await req.json();
  } catch {
    return json({ error: "invalid_json" }, 400);
  }
  if (!isUuid(body.version_id)) return json({ error: "invalid_version_id" }, 400);

  const asUser = userClient(token);
  const { data: auth, error: authError } = await asUser.auth.getUser(token);
  if (authError || !auth.user) return json({ error: "user_token_rejected" }, 401);

  const { data: version, error: readError } = await asUser
    .from("case_document_versions")
    .select("id, storage_path, mime_type, prepared_by, sha256")
    .eq("id", body.version_id)
    .maybeSingle();
  if (readError) return json({ error: "version_lookup_failed" }, 500);
  if (!version) return json({ error: "version_not_found" }, 404);
  if (version.prepared_by !== auth.user.id) return json({ error: "not_the_uploader" }, 403);
  if (!version.storage_path) return json({ error: "no_stored_file" }, 409);
  if (version.sha256) return json({ sha256: version.sha256, already_finalized: true }, 200);

  const service = serviceClient();
  const { data: file, error: downloadError } = await service.storage.from(CASE_BUCKET).download(version.storage_path);
  if (downloadError || !file) return json({ error: "file_not_uploaded" }, 409);
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes.length === 0 || bytes.length > MAX_FILE_BYTES) return json({ error: "file_size_invalid" }, 422);
  if (!matchesDeclaredType(bytes, version.mime_type ?? "")) return json({ error: "file_type_mismatch" }, 422);

  const sha256 = await sha256Hex(bytes);
  const { error: finalizeError } = await service.rpc("internal_finalize_version", {
    p_version_id: version.id,
    p_sha256: sha256,
    p_size_bytes: bytes.length,
  });
  if (finalizeError) return json({ error: "finalize_failed" }, 409);
  return json({ sha256, size_bytes: bytes.length }, 200);
});
