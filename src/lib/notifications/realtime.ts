import { supabase } from '@/lib/supabase';
import type { NotificationRow } from './types';

interface NotificationRealtimeHandlers {
  onInsert: (notification: NotificationRow) => void;
  onUpdate: (notification: NotificationRow) => void;
  onDelete: (notificationId: string) => void;
  onStatus: (status: string) => void;
}

export function subscribeToNotifications(
  userId: string,
  handlers: NotificationRealtimeHandlers,
): () => void {
  const filter = `recipient_id=eq.${userId}`;

  const channel = supabase
    .channel(`notifications:${userId}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'notifications', filter },
      (payload) => handlers.onInsert(payload.new as NotificationRow),
    )
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'notifications', filter },
      (payload) => handlers.onUpdate(payload.new as NotificationRow),
    )
    .on(
      'postgres_changes',
      { event: 'DELETE', schema: 'public', table: 'notifications', filter },
      (payload) => {
        const id = (payload.old as { id?: string }).id;
        if (id) handlers.onDelete(id);
      },
    )
    .subscribe((status) => handlers.onStatus(status));

  return () => {
    void supabase.removeChannel(channel);
  };
}
