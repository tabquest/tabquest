import { hostOf } from '@/platform/url';
import { brandIcon } from './brandIcons';
import { classNames } from './classNames';

export interface SiteIconProps {
  url: string;
  name: string;
  size?: number;
  /** Ask Google for the icon of a site we have none for. Opt-in, and never used for saved tabs. */
  askGoogle?: boolean;
}

/** A bundled icon for popular sites, else the first letter of the name. */
export const SiteIcon = ({ url, name, size = 32, askGoogle = false }: SiteIconProps) => {
  const host = hostOf(url);
  const brand = brandIcon(host);
  return (
    <span
      aria-hidden
      className={classNames(
        'relative grid shrink-0 place-items-center overflow-hidden rounded-[22%] font-bold',
        brand ? 'text-white' : 'bg-well text-ink',
      )}
      style={{ width: size, height: size, fontSize: size * 0.48, background: brand?.[0] }}
    >
      {brand ? (
        // biome-ignore lint/a11y/noSvgWithoutTitle: decoration inside an aria-hidden box; the name is beside it.
        <svg viewBox="0 0 24 24" className="size-[56%]" fill="currentColor">
          <path d={brand[1]} />
        </svg>
      ) : (
        (name || host).trim().charAt(0).toUpperCase()
      )}
      {askGoogle && !brand && (
        <img
          src={`https://www.google.com/s2/favicons?sz=64&domain=${encodeURIComponent(host)}`}
          alt=""
          width={size}
          height={size}
          // The letter shows until the icon has arrived.
          className="absolute inset-0 size-full bg-white object-contain p-1 opacity-0"
          onLoad={(event) => event.currentTarget.classList.remove('opacity-0')}
          onError={(event) => event.currentTarget.remove()}
        />
      )}
    </span>
  );
};
