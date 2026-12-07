export type NotificationRole = 'client' | 'admin';

export type NotificationEventType =
  | 'ai_escalation'
  | 'callback_request'
  | 'journey_stage'
  | 'missing_information'
  | 'callback_status'
  | 'document_ready';

export type NotificationLanguage = 'en' | 'es';

export interface NotificationRow {
  id: string;
  recipient_id: string;
  recipient_role: NotificationRole;
  event_type: NotificationEventType;
  title_en: string;
  body_en: string;
  title_es: string;
  body_es: string;
  action_url: string;
  data: Record<string, unknown>;
  dedupe_key: string;
  read_at: string | null;
  created_at: string;
  expires_at: string;
}

export interface NotificationPreference {
  user_id: string;
  in_app_enabled: boolean;
  language: NotificationLanguage | null;
  created_at?: string;
  updated_at?: string;
}

export const DEFAULT_NOTIFICATION_PREFERENCE: Omit<NotificationPreference, 'user_id'> = {
  in_app_enabled: true,
  language: null,
};

export function localizedNotification(
  notification: NotificationRow,
  language: NotificationLanguage,
): { title: string; body: string } {
  return language === 'es'
    ? { title: notification.title_es, body: notification.body_es }
    : { title: notification.title_en, body: notification.body_en };
}

export function normalizeLanguage(value: string | null | undefined): NotificationLanguage {
  return value === 'es' ? 'es' : 'en';
}
