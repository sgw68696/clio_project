import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Bell, CheckCheck } from 'lucide-react';
import { useNotifications } from './context';
import {
  localizedNotification,
  type NotificationLanguage,
  type NotificationRow,
} from '@/lib/notifications/types';

function formatNotificationTime(value: string, language: NotificationLanguage): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(language === 'es' ? 'es' : 'en', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function NotificationItem({
  notification,
  language,
  onOpen,
}: {
  notification: NotificationRow;
  language: NotificationLanguage;
  onOpen: (notification: NotificationRow) => void;
}) {
  const { title, body } = localizedNotification(notification, language);
  const unread = !notification.read_at;

  return (
    <button
      type="button"
      onClick={() => onOpen(notification)}
      className={`flex w-full gap-2.5 px-4 py-3 text-left transition-colors hover:bg-gray-50 cursor-pointer ${
        unread ? 'bg-[#00cfff]/5' : ''
      }`}
    >
      <span
        aria-hidden="true"
        className={`mt-1.5 h-2 w-2 flex-shrink-0 rounded-full ${
          unread ? 'bg-[#00cfff]' : 'bg-transparent'
        }`}
      />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold text-gray-900">{title}</span>
        <span className="mt-0.5 block text-xs leading-relaxed text-gray-600">{body}</span>
        <span className="mt-1 block text-[10px] font-bold uppercase tracking-wide text-gray-400">
          {formatNotificationTime(notification.created_at, language)}
        </span>
      </span>
    </button>
  );
}

export default function NotificationBell() {
  const {
    notifications,
    unreadCount,
    inAppEnabled,
    language,
    markRead,
    markAllRead,
  } = useNotifications();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const openNotification = (notification: NotificationRow) => {
    setOpen(false);
    void markRead(notification.id);
    navigate(notification.action_url);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={t('notifications.bell')}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="relative rounded-lg p-2 text-gray-500 transition-colors hover:bg-gray-50 hover:text-gray-900 cursor-pointer"
      >
        <Bell className="h-5 w-5" />
        {inAppEnabled && unreadCount > 0 && (
          <span className="absolute right-0.5 top-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-[#00cfff] px-1 text-[9px] font-black text-black">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={t('notifications.title')}
          className="absolute right-0 top-full z-50 mt-2 w-80 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl"
        >
          <div className="flex items-center justify-between gap-2 border-b border-gray-100 px-4 py-3">
            <h2 className="text-sm font-black text-gray-900">{t('notifications.title')}</h2>
            <button
              type="button"
              onClick={() => void markAllRead()}
              disabled={unreadCount === 0}
              className="flex items-center gap-1 text-[11px] font-bold text-gray-500 transition-colors hover:text-gray-900 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              {t('notifications.markAll')}
            </button>
          </div>

          <div className="max-h-96 overflow-y-auto">
            {notifications.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-gray-500">
                {t('notifications.empty')}
              </p>
            ) : (
              notifications.map((notification) => (
                <NotificationItem
                  key={notification.id}
                  notification={notification}
                  language={language}
                  onOpen={openNotification}
                />
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
