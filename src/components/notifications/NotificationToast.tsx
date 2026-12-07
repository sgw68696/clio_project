import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Bell, X } from 'lucide-react';
import { useNotifications } from './context';
import {
  localizedNotification,
  type NotificationRow,
} from '@/lib/notifications/types';

const AUTO_DISMISS_MS = 6000;

function NotificationToastItem({ notification }: { notification: NotificationRow }) {
  const { language, dismissToast, markRead } = useNotifications();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { title, body } = localizedNotification(notification, language);

  useEffect(() => {
    const timer = window.setTimeout(
      () => dismissToast(notification.id),
      AUTO_DISMISS_MS,
    );
    return () => window.clearTimeout(timer);
  }, [dismissToast, notification.id]);

  const openNotification = () => {
    dismissToast(notification.id);
    void markRead(notification.id);
    navigate(notification.action_url);
  };

  return (
    <div
      role="status"
      className="pointer-events-auto relative w-full overflow-hidden rounded-xl border border-gray-200 bg-white p-3 pr-9 shadow-xl"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1 origin-left animate-notification-timer bg-[rgb(0_207_255)]"
      />
      <button
        type="button"
        onClick={() => dismissToast(notification.id)}
        aria-label={t('notifications.close')}
        className="absolute right-2 top-2 rounded-md p-1 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 cursor-pointer"
      >
        <X className="h-4 w-4" />
      </button>

      <button type="button" onClick={openNotification} className="flex w-full gap-2.5 text-left cursor-pointer">
        <span className="mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg bg-[#00cfff]/15 text-[#009ab8]">
          <Bell className="h-4 w-4" />
        </span>
        <span className="min-w-0">
          <span className="block text-sm font-black text-gray-900">{title}</span>
          <span className="mt-0.5 block text-xs leading-relaxed text-gray-600">{body}</span>
        </span>
      </button>
    </div>
  );
}

export default function NotificationToasts() {
  const { toasts } = useNotifications();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 top-4 z-[70] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2"
    >
      {toasts.map((notification) => (
        <NotificationToastItem key={notification.id} notification={notification} />
      ))}
    </div>
  );
}
