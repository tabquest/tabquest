import { profileLinks } from '@/domain/profile';
import { useAppState } from '@/storage/useAppState';

export const ProfileMenu = () => {
  const { profile, name } = useAppState().settings;
  return (
    <details className="relative">
      <summary className="grid min-h-10 list-none place-items-center rounded-lg px-3 font-semibold hover:bg-well">
        {name || 'My links'}
      </summary>
      <div className="absolute right-0 z-20 mt-2 w-56 rounded-xl bg-card p-2 shadow-xl">
        {profile.role && <p className="px-3 py-1 text-sm text-soft">{profile.role}</p>}
        {profileLinks(profile).map(({ label, url }) => (
          <div key={label} className="flex items-center rounded-lg hover:bg-well">
            <a href={url} className="flex-1 px-3 py-2 font-semibold">
              {label}
            </a>
            <button
              type="button"
              className="px-3 py-2 text-sm text-soft hover:text-ink"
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
