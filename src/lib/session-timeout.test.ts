import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CLIENT_SESSION_TTL_MS,
  ADMIN_SESSION_TTL_MS,
  recordSessionStart,
  getSessionStart,
  getSessionAgeStatus,
  isSessionExpired,
  clearSessionStart,
  getSessionKey,
} from './session-timeout';

const USER = 'user-123';
const NOW = new Date('2026-10-14T12:00:00Z').getTime();

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('session-timeout — record / get / clear', () => {
  it('records a session start with the current time and role', () => {
    recordSessionStart(USER, 'client');
    expect(getSessionStart(USER)).toEqual({ signedInAt: NOW, role: 'client' });
  });

  it('defaults the role to client when not provided', () => {
    recordSessionStart(USER, undefined);
    expect(getSessionStart(USER)?.role).toBe('client');
  });

  it('returns null when no record exists', () => {
    expect(getSessionStart(USER)).toBeNull();
  });

  it('clears the record', () => {
    recordSessionStart(USER, 'client');
    clearSessionStart(USER);
    expect(getSessionStart(USER)).toBeNull();
  });
});

describe('session-timeout — isSessionExpired', () => {
  it('returns false for a valid, non-expired session', () => {
    recordSessionStart(USER, 'client');
    vi.setSystemTime(NOW + CLIENT_SESSION_TTL_MS - 1000);
    expect(isSessionExpired(USER)).toBe(false);
    expect(getSessionAgeStatus(USER)).toBe('valid');
  });

  it('returns true once the client TTL elapses', () => {
    recordSessionStart(USER, 'client');
    vi.setSystemTime(NOW + CLIENT_SESSION_TTL_MS);
    expect(isSessionExpired(USER)).toBe(true);
    expect(getSessionAgeStatus(USER)).toBe('expired');
  });

  it('fails closed when the timestamp is missing', () => {
    expect(isSessionExpired(USER)).toBe(true);
    expect(getSessionAgeStatus(USER)).toBe('invalid');
  });

  it('fails closed when the timestamp is malformed', () => {
    localStorage.setItem(
      getSessionKey(USER),
      JSON.stringify({ signedInAt: 'not-a-number' })
    );
    expect(isSessionExpired(USER)).toBe(true);
    expect(getSessionAgeStatus(USER)).toBe('invalid');
  });

  it('fails closed when the stored value is not valid JSON', () => {
    localStorage.setItem(getSessionKey(USER), 'not json');
    expect(isSessionExpired(USER)).toBe(true);
    expect(getSessionAgeStatus(USER)).toBe('invalid');
  });

  it('fails closed when the timestamp is in the future', () => {
    recordSessionStart(USER, 'client');
    // Device clock moved backwards, so the stored value is now ahead of now.
    vi.setSystemTime(NOW - 60 * 60 * 1000);
    expect(isSessionExpired(USER)).toBe(true);
    expect(getSessionAgeStatus(USER)).toBe('invalid');
  });

  it('uses a longer TTL for the admin role', () => {
    recordSessionStart(USER, 'admin');
    vi.setSystemTime(NOW + CLIENT_SESSION_TTL_MS + 1000);
    expect(isSessionExpired(USER)).toBe(false);
    vi.setSystemTime(NOW + ADMIN_SESSION_TTL_MS);
    expect(isSessionExpired(USER)).toBe(true);
  });

  it('treats staff like admin', () => {
    recordSessionStart(USER, 'staff');
    vi.setSystemTime(NOW + ADMIN_SESSION_TTL_MS - 1000);
    expect(isSessionExpired(USER)).toBe(false);
    vi.setSystemTime(NOW + ADMIN_SESSION_TTL_MS);
    expect(isSessionExpired(USER)).toBe(true);
  });
});
