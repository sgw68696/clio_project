import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render } from '@testing-library/react';
import { AuthProvider } from './auth-context';
import { supabase } from './supabase';
import {
  recordSessionStart,
  getSessionStart,
  CLIENT_SESSION_TTL_MS,
  ADMIN_SESSION_TTL_MS,
} from './session-timeout';

vi.mock('./supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn(),
      onAuthStateChange: vi.fn(() => ({
        data: { subscription: { unsubscribe: vi.fn() } },
      })),
      signOut: vi.fn(async () => ({ error: null })),
    },
  },
}));

vi.mock('./genie-checkout', () => ({
  clearPendingCheckout: vi.fn(),
  clearPersistedCart: vi.fn(),
}));

const USER = 'user-1';
const NOW = new Date('2026-10-14T12:00:00Z').getTime();
const assignMock = vi.fn();

function makeToken(aal: string) {
  const payload = btoa(JSON.stringify({ aal }));
  return `h.${payload}.s`;
}

function makeSession(userId: string, role: string) {
  return {
    access_token: makeToken('aal2'),
    user: { id: userId, app_metadata: { role } },
  };
}

function sessionFor(role: string) {
  return { data: { session: makeSession(USER, role) } } as never;
}

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  vi.mocked(supabase.auth.getSession).mockResolvedValue(sessionFor('client'));
  vi.mocked(supabase.auth.signOut).mockResolvedValue({ error: null } as never);
  vi.stubGlobal('location', { ...window.location, assign: assignMock });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

async function flush() {
  await act(async () => {});
}

function renderProvider() {
  return render(
    <AuthProvider>
      <div>child</div>
    </AuthProvider>
  );
}

describe('AuthProvider session timeout', () => {
  it('redirects to the client login when a client session is expired on initial load', async () => {
    recordSessionStart(USER, 'client');
    vi.setSystemTime(NOW + CLIENT_SESSION_TTL_MS);

    renderProvider();
    await flush();

    expect(supabase.auth.signOut).toHaveBeenCalled();
    expect(assignMock).toHaveBeenCalledWith('/client/login?expired=1');
    expect(getSessionStart(USER)).toBeNull();
  });

  it('redirects to the admin login when an admin session is expired', async () => {
    vi.mocked(supabase.auth.getSession).mockResolvedValue(sessionFor('admin'));
    recordSessionStart(USER, 'admin');
    vi.setSystemTime(NOW + ADMIN_SESSION_TTL_MS);

    renderProvider();
    await flush();

    expect(supabase.auth.signOut).toHaveBeenCalled();
    expect(assignMock).toHaveBeenCalledWith('/admin/login?expired=1');
  });

  it('re-records the clock and does not redirect when the timestamp is missing', async () => {
    renderProvider();
    await flush();

    expect(getSessionStart(USER)).not.toBeNull();
    expect(supabase.auth.signOut).not.toHaveBeenCalled();
    expect(assignMock).not.toHaveBeenCalled();
  });

  it('does not redirect for a valid, non-expired session', async () => {
    recordSessionStart(USER, 'client');

    renderProvider();
    await flush();

    await act(async () => {
      vi.advanceTimersByTime(CLIENT_SESSION_TTL_MS - 1000);
    });

    expect(supabase.auth.signOut).not.toHaveBeenCalled();
    expect(assignMock).not.toHaveBeenCalled();
  });

  it('redirects when an already-open tab passes the timeout', async () => {
    recordSessionStart(USER, 'client');

    renderProvider();
    await flush();

    expect(supabase.auth.signOut).not.toHaveBeenCalled();

    await act(async () => {
      vi.advanceTimersByTime(CLIENT_SESSION_TTL_MS + 1000);
    });
    await flush();

    expect(supabase.auth.signOut).toHaveBeenCalled();
    expect(assignMock).toHaveBeenCalledWith('/client/login?expired=1');
  });

  it('uses the longer admin TTL before expiring', async () => {
    vi.mocked(supabase.auth.getSession).mockResolvedValue(sessionFor('admin'));
    recordSessionStart(USER, 'admin');

    renderProvider();
    await flush();

    await act(async () => {
      vi.advanceTimersByTime(CLIENT_SESSION_TTL_MS + 1000);
    });
    expect(supabase.auth.signOut).not.toHaveBeenCalled();

    await act(async () => {
      vi.advanceTimersByTime(ADMIN_SESSION_TTL_MS - CLIENT_SESSION_TTL_MS);
    });
    await flush();

    expect(supabase.auth.signOut).toHaveBeenCalled();
    expect(assignMock).toHaveBeenCalledWith('/admin/login?expired=1');
  });
});
