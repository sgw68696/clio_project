import { beforeEach, describe, expect, it, vi } from "vitest";
import { shopifyAuthHeaders } from "./genie-checkout";
import { supabase } from "./supabase";

vi.mock("./supabase", () => ({
  supabase: {
    auth: {
      getSession: vi.fn(),
    },
  },
}));

describe("shopifyAuthHeaders", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns an empty object when there is no session", async () => {
    vi.mocked(supabase.auth.getSession).mockResolvedValue({
      data: { session: null },
    } as never);

    const headers = await shopifyAuthHeaders();
    expect(headers).toEqual({});
  });

  it("returns an empty object when the session has no access token", async () => {
    vi.mocked(supabase.auth.getSession).mockResolvedValue({
      data: { session: { access_token: "" } },
    } as never);

    const headers = await shopifyAuthHeaders();
    expect(headers).toEqual({});
  });

  it("returns an Authorization header with the access token", async () => {
    vi.mocked(supabase.auth.getSession).mockResolvedValue({
      data: { session: { access_token: "test-token-123" } },
    } as never);

    const headers = await shopifyAuthHeaders();
    expect(headers).toEqual({ Authorization: "Bearer test-token-123" });
  });
});
