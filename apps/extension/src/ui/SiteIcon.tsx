import { cn } from '@tabquest/ui/lib/cn';
import { env } from '@/platform/env';
import { hostOf } from '@/platform/url';
import { brandIcon } from './brandIcons';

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

/** A white disc with the site's mark. Bundled for popular sites, else the first letter of the name. */
export const SiteIcon = ({ url, name, size = 32, askGoogle = false, className }: SiteIconProps) => {
  const host = hostOf(url);
  const brand = brandIcon(host);
  return (
    <span
      aria-hidden
      className={cn(
        'relative grid shrink-0 place-items-center overflow-hidden rounded-full bg-white font-semibold text-[#10151d] ring-1 ring-[#10151d]/8',
        className,
      )}
      style={{ width: rem(size), height: rem(size), fontSize: rem(size * 0.44), color: brand?.[0] }}
    >
      {brand ? (
        // biome-ignore lint/a11y/noSvgWithoutTitle: decoration inside an aria-hidden box; the name is beside it.
        <svg viewBox="0 0 24 24" className="size-[52%]" fill="currentColor">
          <path d={brand[1]} />
        </svg>
      ) : (
        (name || host).trim().charAt(0).toUpperCase()
      )}
      {askGoogle && !brand && (
        <img
          src={env.siteIconUrl + encodeURIComponent(host)}
          alt=""
          width={size}
          height={size}
          // The letter shows until the icon has arrived.
          className="absolute inset-0 size-full bg-white object-contain p-[22%] opacity-0"
          onLoad={(event) => event.currentTarget.classList.remove('opacity-0')}
          onError={(event) => event.currentTarget.remove()}
        />
      )}
    </span>
  );
};
