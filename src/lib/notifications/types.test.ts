import { describe, expect, it } from 'vitest';
import {
  DEFAULT_NOTIFICATION_PREFERENCE,
  localizedNotification,
  normalizeLanguage,
  type NotificationRow,
} from './types';

const notification: NotificationRow = {
  id: '11111111-1111-1111-1111-111111111111',
  recipient_id: '22222222-2222-2222-2222-222222222222',
  recipient_role: 'client',
  event_type: 'journey_stage',
  title_en: 'Journey updated',
  body_en: 'A new stage was added.',
  title_es: 'Recorrido actualizado',
  body_es: 'Se agregó una nueva etapa.',
  action_url: '/client/journey',
  data: {},
  dedupe_key: 'journey_stage:matter:stage',
  read_at: null,
  created_at: '2026-10-26T12:00:00.000Z',
  expires_at: '2026-11-25T12:00:00.000Z',
};

describe('localizedNotification', () => {
  it('returns the Spanish copy for Spanish recipients', () => {
    expect(localizedNotification(notification, 'es')).toEqual({
      title: 'Recorrido actualizado',
      body: 'Se agregó una nueva etapa.',
    });
  });

  it('returns the English copy for English recipients', () => {
    expect(localizedNotification(notification, 'en')).toEqual({
      title: 'Journey updated',
      body: 'A new stage was added.',
    });
  });
});

describe('normalizeLanguage', () => {
  it('keeps a supported Spanish preference', () => {
    expect(normalizeLanguage('es')).toBe('es');
  });

  it('keeps English', () => {
    expect(normalizeLanguage('en')).toBe('en');
  });

  it('falls back to English when the value is missing or unknown', () => {
    expect(normalizeLanguage(null)).toBe('en');
    expect(normalizeLanguage(undefined)).toBe('en');
    expect(normalizeLanguage('fr')).toBe('en');
  });
});

describe('DEFAULT_NOTIFICATION_PREFERENCE', () => {
  it('enables in-app notifications by default', () => {
    expect(DEFAULT_NOTIFICATION_PREFERENCE).toEqual({
      in_app_enabled: true,
      language: null,
    });
  });
});
