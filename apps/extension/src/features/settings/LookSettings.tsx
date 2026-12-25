import { Button } from '@tabquest/ui/button';
import { updateSettings } from '@/actions/applyChange';
import { clearPhoto, savePhoto } from '@/features/appearance/photoStore';
import type { Accent } from '@/storage/records';
import { useAppState } from '@/storage/useAppState';
import { FilePicker } from '@/ui/FilePicker';
import { attempt } from '@/ui/toastStore';
import { ScenePicker } from './ScenePicker';

const ACCENTS: { accent: Accent; name: string; preview: string }[] = [
  {
    accent: 'scene',
    name: 'Match the light',
    preview: 'conic-gradient(#1f5f7d 33%,#ffbe92 33% 66%,#9bb8ff 66%)',
  },
  { accent: 'cyan', name: 'Cyan', preview: '#22d3ee' },
  { accent: 'pink', name: 'Pink', preview: '#d946ef' },
  { accent: 'rose', name: 'Rose', preview: '#f43f5e' },
  { accent: 'orange', name: 'Orange', preview: '#f97316' },
];

/** Turned off first, so a second photo replaces the one already on the page. */
const changePhoto = async (file: File) => {
  await savePhoto(file);
  await updateSettings({ photo: false });
  await updateSettings({ photo: true });
};
const removePhoto = async () => {
  await updateSettings({ photo: false });
  await clearPhoto();
};

export const LookSettings = () => {
  const { settings } = useAppState();
  return (
    <div className="grid gap-7">
      <section>
        <h3 className="mb-3 font-medium">Light</h3>
        <ScenePicker />
      </section>
      <section className="flex items-center justify-between gap-6">
        <h3 className="font-medium">Colour</h3>
        <div role="radiogroup" aria-label="Colour" className="flex gap-1.5">
          {ACCENTS.map(({ accent, name, preview }) => (
            <label key={accent} title={name} className="press grid size-10 place-items-center">
              <input
                type="radio"
                name="accent"
                aria-label={name}
                className="peer sr-only"
                checked={settings.accent === accent}
                onChange={() => void updateSettings({ accent })}
              />
              <span
                className="size-7 rounded-full outline-2 outline-offset-3 outline-transparent transition-[outline-color] duration-200 peer-checked:outline-foreground peer-focus-visible:outline-ring"
                style={{ background: preview }}
              />
            </label>
          ))}
        </div>
      </section>
      <section className="flex items-center justify-between gap-6">
        <h3 className="font-medium">Your own photo</h3>
        <div className="flex gap-2">
          <FilePicker
            label={settings.photo ? 'Change photo' : 'Choose photo'}
            accept="image/*"
            onPick={(file) => void attempt(changePhoto(file))}
          />
          {settings.photo && (
            <Button size="sm" onClick={() => void attempt(removePhoto())}>
              Remove photo
            </Button>
          )}
        </div>
      </section>
    </div>
  );
};
