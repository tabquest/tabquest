import { isWebUrl } from '@/platform/url';
import { type Settings, SOCIAL_NETWORKS, type SocialNetwork } from '@/storage/records';

export const SOCIAL_LABELS: Record<SocialNetwork, string> = {
  linkedin: 'LinkedIn',
  github: 'GitHub',
  twitter: 'X',
  instagram: 'Instagram',
  reddit: 'Reddit',
};

export interface ProfileLink {
  label: string;
  url: string;
}

/** The person's own website and social pages. Anything that is not a web address is left out. */
export const profileLinks = ({ site, socials }: Settings['profile']): ProfileLink[] =>
  [
    { label: 'Website', url: site },
    ...SOCIAL_NETWORKS.map((network) => ({ label: SOCIAL_LABELS[network], url: socials[network] ?? '' })),
  ]
    .filter(({ url }) => url)
    .map(({ label, url }) => ({ label, url: /^https?:/i.test(url) ? url : `https://${url}` }))
    .filter(({ url }) => isWebUrl(url));
