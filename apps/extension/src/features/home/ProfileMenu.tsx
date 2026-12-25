import { profileLinks } from '@/domain/profile';
import { useAppState } from '@/storage/useAppState';

export const ProfileMenu = () => {
  const { profile, name } = useAppState().settings;
  return (
    <details className="relative">
      <summary className="press grid h-11 list-none place-items-center rounded-control px-5 text-[0.9375rem] font-medium hover:bg-muted">
        {name || 'My links'}
      </summary>
      <div className="absolute right-0 z-20 mt-2 w-56 animate-rise rounded-lg bg-popover p-2 shadow-lift">
        {profile.role && <p className="px-3 py-1 text-sm text-muted-foreground">{profile.role}</p>}
        {profileLinks(profile).map(({ label, url }) => (
          <div key={label} className="flex items-center rounded-sm hover:bg-muted">
            <a href={url} className="flex-1 px-3 py-2 font-semibold">
              {label}
            </a>
            <button
              type="button"
              className="px-3 py-2 text-sm text-muted-foreground hover:text-foreground"
              onClick={() => void navigator.clipboard.writeText(url)}
            >
              Copy
            </button>
          </div>
        ))}
      </div>
    </details>
  );
};
