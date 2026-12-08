import { assert, assertEquals } from "jsr:@std/assert@1";
import { isUuid, matchesDeclaredType, sha256Hex } from "./case-files.ts";

const PDF = "application/pdf";
const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

Deno.test("sha256Hex matches the known digest of 'abc'", async () => {
  assertEquals(
    await sha256Hex(new TextEncoder().encode("abc")),
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
  );
});

Deno.test("matchesDeclaredType checks magic numbers", () => {
  assert(matchesDeclaredType(new TextEncoder().encode("%PDF-1.7 ..."), PDF));
  assert(!matchesDeclaredType(new TextEncoder().encode("<html>"), PDF));
  assert(matchesDeclaredType(new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0]), DOCX));
  assert(!matchesDeclaredType(new TextEncoder().encode("%PDF-"), DOCX));
  assert(!matchesDeclaredType(new TextEncoder().encode("%PDF-"), "text/html"));
});

Deno.test("isUuid rejects non-UUID input", () => {
  assert(isUuid("10000000-0000-4000-8000-000000000001"));
  assert(!isUuid("../../etc/passwd"));
  assert(!isUuid(42));
});
