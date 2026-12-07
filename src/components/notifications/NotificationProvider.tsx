import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import i18n from '@/i18n';
import { NotificationContext, type NotificationContextValue } from './context';
import { useAuth } from '@/hooks/useAuth';
import {
  fetchClientNotificationLanguage,
  fetchNotificationPreference,
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  saveNotificationPreference,
} from '@/lib/notifications/queries';
import { subscribeToNotifications } from '@/lib/notifications/realtime';
import {
  DEFAULT_NOTIFICATION_PREFERENCE,
  normalizeLanguage,
  type NotificationLanguage,
  type NotificationPreference,
  type NotificationRole,
  type NotificationRow,
} from '@/lib/notifications/types';

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const role: NotificationRole = user?.app_metadata?.role === 'admin' ? 'admin' : 'client';

  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [toasts, setToasts] = useState<NotificationRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [language, setLanguage] = useState<NotificationLanguage>(() =>
    normalizeLanguage(i18n.language),
  );
  const [inAppEnabled, setInAppEnabledState] = useState(true);

  const seenIdsRef = useRef<Set<string>>(new Set());
  const inAppEnabledRef = useRef(true);
  const preferenceLoadedRef = useRef(false);

  const applyPreference = useCallback((preference: NotificationPreference | null) => {
    const nextInApp =
      preference?.in_app_enabled ?? DEFAULT_NOTIFICATION_PREFERENCE.in_app_enabled;

    inAppEnabledRef.current = nextInApp;
    preferenceLoadedRef.current = true;
    setInAppEnabledState(nextInApp);
  }, []);

  const reloadNotifications = useCallback(async () => {
    if (!userId) return;
    const rows = await fetchNotifications();
    rows.forEach((row) => seenIdsRef.current.add(row.id));
    setNotifications(rows);
  }, [userId]);

  useEffect(() => {
    if (!userId) {
      seenIdsRef.current.clear();
      inAppEnabledRef.current = true;
      preferenceLoadedRef.current = false;
      setNotifications([]);
      setToasts([]);
      setInAppEnabledState(true);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    const pushToast = (notification: NotificationRow) => {
      if (!inAppEnabledRef.current || !preferenceLoadedRef.current) return;
      setToasts((previous) =>
        [...previous.filter((item) => item.id !== notification.id), notification].slice(-3),
      );
    };

    const applyRows = (rows: NotificationRow[], toastNew: boolean) => {
      const fresh = rows.filter((row) => !seenIdsRef.current.has(row.id));
      fresh.forEach((row) => seenIdsRef.current.add(row.id));
      setNotifications(rows);

      if (!toastNew) return;
      fresh
        .slice()
        .sort((a, b) => a.created_at.localeCompare(b.created_at))
        .forEach(pushToast);
    };

    const load = async () => {
      try {
        const [rows, preference, clientLanguage] = await Promise.all([
          fetchNotifications(),
          fetchNotificationPreference(userId),
          role === 'client'
            ? fetchClientNotificationLanguage(userId)
            : Promise.resolve(null),
        ]);

        if (cancelled) return;

        applyRows(rows, false);
        applyPreference(preference);

        const displayLanguage =
          role === 'client'
            ? normalizeLanguage(clientLanguage ?? i18n.language)
            : normalizeLanguage(preference?.language ?? i18n.language);
        setLanguage(displayLanguage);

        // Admins have no clients.preferred_language, so persist their portal language.
        if (role === 'admin' && !preference?.language) {
          void saveNotificationPreference(userId, {
            language: displayLanguage,
          }).catch(() => undefined);
        }
      } catch {
        // The portal stays usable if notification loading fails. A later
        // Realtime event or reconnect will try again.
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();

    const sync = async () => {
      try {
        const rows = await fetchNotifications();
        if (!cancelled) applyRows(rows, true);
      } catch {
        return;
      }
    };

    const pollId = window.setInterval(() => {
      void sync();
    }, 20_000);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') void sync();
    };
    document.addEventListener('visibilitychange', handleVisibility);

    const unsubscribe = subscribeToNotifications(userId, {
      onInsert: (notification) => {
        if (seenIdsRef.current.has(notification.id)) return;
        seenIdsRef.current.add(notification.id);

        setNotifications((previous) => [
          notification,
          ...previous.filter((item) => item.id !== notification.id),
        ]);
        pushToast(notification);
      },
      onUpdate: (notification) => {
        setNotifications((previous) =>
          previous.map((item) => (item.id === notification.id ? notification : item)),
        );
      },
      onDelete: (notificationId) => {
        setNotifications((previous) =>
          previous.filter((item) => item.id !== notificationId),
        );
        setToasts((previous) => previous.filter((item) => item.id !== notificationId));
      },
      onStatus: (status) => {
        if (status === 'SUBSCRIBED') {
          void load();
        }
      },
    });

    return () => {
      cancelled = true;
      window.clearInterval(pollId);
      document.removeEventListener('visibilitychange', handleVisibility);
      unsubscribe();
    };
  }, [userId, role, applyPreference]);

  const setInAppEnabled = useCallback(
    async (enabled: boolean) => {
      if (!userId) return;

      const previous = inAppEnabledRef.current;
      inAppEnabledRef.current = enabled;
      setInAppEnabledState(enabled);
      if (!enabled) setToasts([]);

      try {
        await saveNotificationPreference(userId, { in_app_enabled: enabled });
      } catch (error) {
        inAppEnabledRef.current = previous;
        setInAppEnabledState(previous);
        throw error;
      }
    },
    [userId],
  );

  const markRead = useCallback(
    async (notificationId: string) => {
      const now = new Date().toISOString();
      setNotifications((previous) =>
        previous.map((item) =>
          item.id === notificationId && !item.read_at
            ? { ...item, read_at: now }
            : item,
        ),
      );

      try {
        await markNotificationRead(notificationId);
      } catch {
        await reloadNotifications();
      }
    },
    [reloadNotifications],
  );

  const markAllRead = useCallback(async () => {
    const now = new Date().toISOString();
    setNotifications((previous) =>
      previous.map((item) => (item.read_at ? item : { ...item, read_at: now })),
    );

    try {
      await markAllNotificationsRead();
    } catch {
      await reloadNotifications();
    }
  }, [reloadNotifications]);

  const dismissToast = useCallback((notificationId: string) => {
    setToasts((previous) => previous.filter((item) => item.id !== notificationId));
  }, []);

  const refresh = useCallback(async () => {
    await reloadNotifications();
  }, [reloadNotifications]);

  const unreadCount = useMemo(
    () => notifications.reduce((count, item) => (item.read_at ? count : count + 1), 0),
    [notifications],
  );

  const value = useMemo<NotificationContextValue>(
    () => ({
      notifications,
      toasts,
      unreadCount,
      loading,
      language,
      inAppEnabled,
      setInAppEnabled,
      markRead,
      markAllRead,
      dismissToast,
      refresh,
    }),
    [
      notifications,
      toasts,
      unreadCount,
      loading,
      language,
      inAppEnabled,
      setInAppEnabled,
      markRead,
      markAllRead,
      dismissToast,
      refresh,
    ],
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}
