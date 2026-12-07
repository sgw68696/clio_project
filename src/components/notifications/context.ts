import { createContext, useContext } from 'react';
import type {
  NotificationLanguage,
  NotificationRow,
} from '@/lib/notifications/types';

export interface NotificationContextValue {
  notifications: NotificationRow[];
  toasts: NotificationRow[];
  unreadCount: number;
  loading: boolean;
  language: NotificationLanguage;
  inAppEnabled: boolean;
  setInAppEnabled: (enabled: boolean) => Promise<void>;
  markRead: (notificationId: string) => Promise<void>;
  markAllRead: () => Promise<void>;
  dismissToast: (notificationId: string) => void;
  refresh: () => Promise<void>;
}

export const NotificationContext = createContext<NotificationContextValue | undefined>(
  undefined,
);

export function useNotifications(): NotificationContextValue {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used inside NotificationProvider');
  }
  return context;
}
