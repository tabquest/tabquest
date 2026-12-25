import { Field } from '@tabquest/ui/field';
import { updateSettings } from '@/actions/applyChange';
import { SOCIAL_LABELS } from '@/domain/profile';
import { type Settings, SOCIAL_NETWORKS } from '@/storage/records';
import { useAppState } from '@/storage/useAppState';
import { SavedInput } from './SavedInput';
import { ToggleRow } from './SettingRow';

export const ProfileSettings = () => {
  const { name, showProfile, profile } = useAppState().settings;
  const updateProfile = (edit: Partial<Settings['profile']>) =>
    updateSettings({ profile: { ...profile, ...edit } });
  return (
    <>
      <ToggleRow
        label="Show on the page"
        hint="A small menu beside Save tabs, to open or copy your links."
        on={showProfile}
        onChange={(show) => void updateSettings({ showProfile: show })}
      />
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="Name">
          {(id) => <SavedInput id={id} value={name} onSave={(next) => updateSettings({ name: next })} />}
        </Field>
        <Field label="Role">
          {(id) => <SavedInput id={id} value={profile.role} onSave={(role) => updateProfile({ role })} />}
        </Field>
        <Field label="Website">
          {(id) => <SavedInput id={id} value={profile.site} onSave={(site) => updateProfile({ site })} />}
        </Field>
        {SOCIAL_NETWORKS.map((network) => (
          <Field key={network} label={SOCIAL_LABELS[network]}>
            {(id) => (
              <SavedInput
                id={id}
                value={profile.socials[network] ?? ''}
                onSave={(url) => updateProfile({ socials: { ...profile.socials, [network]: url } })}
              />
            )}
          </Field>
        ))}
      </div>
    </>
  );
};
