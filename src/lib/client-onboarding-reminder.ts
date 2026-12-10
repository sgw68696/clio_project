export function clientOnboardingReminderDismissedKey(userId: string): string {
  return `client-onboarding-reminder-dismissed:${userId}`;
}

/** Reset dismissal after a fresh successful client login. */
export function resetClientOnboardingReminder(userId: string): void {
  if (typeof window === 'undefined') return;
  window.sessionStorage.removeItem(clientOnboardingReminderDismissedKey(userId));
}
