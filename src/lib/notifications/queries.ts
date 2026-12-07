import { supabase } from '@/lib/supabase';
import type {
  NotificationLanguage,
  NotificationPreference,
  NotificationRow,
} from './types';
import { normalizeLanguage } from './types';

const DEFAULT_LIMIT = 50;

export async function fetchNotifications(limit = DEFAULT_LIMIT): Promise<NotificationRow[]> {
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw error;
  return (data ?? []) as NotificationRow[];
}

export async function fetchNotificationPreference(
  userId: string,
): Promise<NotificationPreference | null> {
  const { data, error } = await supabase
    .from('notification_preferences')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  return (data as NotificationPreference | null) ?? null;
}

export async function saveNotificationPreference(
  userId: string,
  patch: Partial<Pick<NotificationPreference, 'in_app_enabled' | 'language'>>,
): Promise<NotificationPreference | null> {
  const { data, error } = await supabase
    .from('notification_preferences')
    .upsert({ user_id: userId, ...patch }, { onConflict: 'user_id' })
    .select()
    .maybeSingle();

  if (error) throw error;
  return (data as NotificationPreference | null) ?? null;
}

export async function fetchClientNotificationLanguage(
  userId: string,
): Promise<NotificationLanguage> {
  const { data, error } = await supabase
    .from('clients')
    .select('preferred_language')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  return normalizeLanguage((data as { preferred_language?: string | null } | null)?.preferred_language);
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  const { error } = await supabase.rpc('mark_notification_read', {
    p_notification_id: notificationId,
  });
  if (error) throw error;
}

export async function markAllNotificationsRead(): Promise<void> {
  const { error } = await supabase.rpc('mark_all_notifications_read');
  if (error) throw error;
}
