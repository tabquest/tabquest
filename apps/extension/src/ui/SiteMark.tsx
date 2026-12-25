import { env } from '@/platform/env';
import { brandIcon } from './brandIcons';

interface SiteMarkProps {
  host: string;
  letter: string;
  askGoogle: boolean;
}

export const SiteMark = ({ host, letter, askGoogle }: SiteMarkProps) => {
  const brand = brandIcon(host);
  if (brand)
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[56%]" fill={brand[0]}>
        <path d={brand[1]} />
      </svg>
    );
  return (
    <>
      {letter}
      {askGoogle && (
        <img
          src={env.siteIconUrl + encodeURIComponent(host)}
          alt=""
          className="absolute inset-0 size-full bg-white object-contain p-[22%] opacity-0"
          onLoad={(event) => event.currentTarget.classList.remove('opacity-0')}
        />
      )}
    </>
  );
};
