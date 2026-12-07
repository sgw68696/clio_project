export const SERVICE_TIERS = ['Essential', 'Plus', 'Signature'] as const;

export type ServiceTier = (typeof SERVICE_TIERS)[number];

export const SERVICE_TIER_LABELS: Record<ServiceTier, string> = {
  Essential: "Genie, Let's Get Started",
  Plus: 'Genie Take This Off My Hands',
  Signature: 'Genie VIP',
};

export function normalizeServiceTier(value: unknown): ServiceTier | null {
  if (typeof value !== 'string') return null;

  // Database values have appeared as display labels and legacy names, with
  // inconsistent capitalization and separators (spaces, hyphens, underscores).
  const normalized = value.trim().toLowerCase().replace(/[^a-z0-9]/g, '');

  switch (normalized) {
    case 'entry':
    case 'basic':
    case 'standard':
    case 'essential':
    case 'genieletsgetstarted':
    case 'Genie, Let\'s Get Started':
      return 'Essential';
    case 'midlevel':
    case 'midtier':
    case 'plus':
    case 'genietakethisoffmyhands':
    case 'Genie,Take this off my Hands':
    case 'Take this off my Hands':
      return 'Plus';
    case 'concierge':
    case 'signature':
    case 'genievip':
      return 'Signature';
    default:
      return null;
  }
}

export function getServiceTierDisplayName(value: unknown): string | null {
  const tier = normalizeServiceTier(value);
  return tier ? SERVICE_TIER_LABELS[tier] : null;
}
