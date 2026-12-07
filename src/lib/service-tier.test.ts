import { describe, expect, it } from 'vitest';
import {
  getServiceTierDisplayName,
  normalizeServiceTier,
  SERVICE_TIERS,
} from './service-tier';

describe('service tier normalization', () => {
  it('keeps canonical internal tier identifiers', () => {
    expect(SERVICE_TIERS).toEqual(['Essential', 'Plus', 'Signature']);
    expect(normalizeServiceTier('Essential')).toBe('Essential');
    expect(normalizeServiceTier('Plus')).toBe('Plus');
    expect(normalizeServiceTier('Signature')).toBe('Signature');
  });

  it('normalizes the client-facing package names to internal identifiers', () => {
    expect(normalizeServiceTier("Genie, Let's Get Started")).toBe('Essential');
    expect(normalizeServiceTier('Genie Take This Off My Hands')).toBe('Plus');
    expect(normalizeServiceTier('Genie VIP')).toBe('Signature');
  });

  it('returns the client-facing package name for display', () => {
    expect(getServiceTierDisplayName('Essential')).toBe("Genie, Let's Get Started");
    expect(getServiceTierDisplayName('Plus')).toBe('Genie Take This Off My Hands');
    expect(getServiceTierDisplayName('Signature')).toBe('Genie VIP');
  });

  it('normalizes unambiguous legacy names', () => {
    expect(normalizeServiceTier('Basic')).toBe('Essential');
    expect(normalizeServiceTier('Standard')).toBe('Essential');
    expect(normalizeServiceTier('Mid-Tier')).toBe('Plus');
    expect(normalizeServiceTier('Concierge')).toBe('Signature');
  });

  it('normalizes database tier values across capitalization and separators', () => {
    expect(normalizeServiceTier('ENTRY')).toBe('Essential');
    expect(normalizeServiceTier(' essential ')).toBe('Essential');
    expect(normalizeServiceTier('ESSENTIAL')).toBe('Essential');
    expect(normalizeServiceTier(' genie_lets_get_started ')).toBe('Essential');
    expect(normalizeServiceTier('Mid-Level')).toBe('Plus');
    expect(normalizeServiceTier('mid_level')).toBe('Plus');
    expect(normalizeServiceTier('PLUS')).toBe('Plus');
    expect(normalizeServiceTier('GENIE_TAKE_THIS_OFF_MY_HANDS')).toBe('Plus');
    expect(normalizeServiceTier('SIGNATURE')).toBe('Signature');
    expect(normalizeServiceTier('genie_vip')).toBe('Signature');
  });

  it('does not classify unknown or non-string values', () => {
    expect(normalizeServiceTier('')).toBeNull();
    expect(normalizeServiceTier('VIP')).toBeNull();
    expect(normalizeServiceTier(null)).toBeNull();
    expect(normalizeServiceTier(999)).toBeNull();
  });
});
