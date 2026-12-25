import { cn } from '@tabquest/ui/lib/cn';
import { lazy, Suspense } from 'react';
import { hostOf } from '@/platform/url';

// Keep the catalogue of SVG paths out of the new tab's first paint.
const SiteMark = lazy(async () => ({ default: (await import('./SiteMark')).SiteMark }));

export interface SiteIconProps {
  url: string;
  name: string;
  /** In pixels at the normal text size. */
  size?: number;
  /** Ask Google for the icon of a site we have none for. Opt-in, and never used for saved tabs. */
  askGoogle?: boolean;
  className?: string;
}

const rem = (pixels: number) => `${pixels / 16}rem`;

/** A white tile with the site's mark. Bundled for popular sites, else the first letter of the name. */
export const SiteIcon = ({ url, name, size = 32, askGoogle = false, className }: SiteIconProps) => {
  const host = hostOf(url);
  const letter = (name || host).trim().charAt(0).toUpperCase();
  return (
    <span
      aria-hidden
      className={cn(
        'relative grid shrink-0 place-items-center overflow-hidden rounded-md bg-white font-semibold text-[#10151d] ring-1 ring-[#10151d]/8',
        className,
      )}
      style={{ width: rem(size), height: rem(size), fontSize: rem(Math.max(14, size * 0.44)) }}
    >
      <Suspense fallback={letter}>
        <SiteMark host={host} letter={letter} askGoogle={askGoogle} />
      </Suspense>
    </span>
  );
};
