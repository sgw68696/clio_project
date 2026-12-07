import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Bell, BellOff } from 'lucide-react';
import { useNotifications } from './context';

export default function NotificationPreferences() {
  const { inAppEnabled, setInAppEnabled, loading } = useNotifications();
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const toggle = async () => {
    setBusy(true);
    setError('');
    try {
      await setInAppEnabled(!inAppEnabled);
    } catch {
      setError(t('notifications.preferences.error'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-100">
        <h2 className="text-sm font-black text-gray-900">
          {t('notifications.preferences.title')}
        </h2>
      </div>
      <div className="px-5 py-5 flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-[#00cfff]/15 text-[#009ab8]">
            {inAppEnabled ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
          </span>
          <div>
            <p className="text-sm font-black text-gray-900">
              {t('notifications.preferences.inAppTitle')}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-gray-500">
              {t('notifications.preferences.inAppDescription')}
            </p>
            {error && <p className="mt-2 text-xs font-bold text-red-600">{error}</p>}
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={inAppEnabled}
          aria-label={t('notifications.preferences.inAppTitle')}
          onClick={toggle}
          disabled={busy || loading}
          className={`relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors disabled:opacity-50 cursor-pointer ${
            inAppEnabled ? 'bg-[#00cfff]' : 'bg-gray-200'
          }`}
        >
          <span
            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
              inAppEnabled ? 'translate-x-5' : 'translate-x-0.5'
            }`}
          />
        </button>
      </div>
    </div>
  );
}
