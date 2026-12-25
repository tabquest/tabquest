import { updateSettings } from '@/actions/applyChange';
import { clearPhoto, savePhoto } from '@/features/appearance/photoStore';
import type { Accent, Scene } from '@/storage/records';
import { useAppState } from '@/storage/useAppState';
import { Button } from '@/ui/Button';
import { FilePicker } from '@/ui/FilePicker';
import { attempt } from '@/ui/toastStore';
import { SettingsSection } from './SettingsSection';

const SCENE_OPTIONS: { scene: Scene; name: string; preview: string }[] = [
  {
    scene: 'auto',
    name: 'Auto',
    preview: 'linear-gradient(100deg,#cbdafb 33%,#96415f 33% 66%,#1d1645 66%)',
  },
  {
    scene: 'day',
    name: 'Day',
    preview: 'linear-gradient(#a9c4f7,#eae9fd 60%,#a79ee9 60% 78%,#2f2264 78%)',
  },
  {
    scene: 'dusk',
    name: 'Dusk',
    preview: 'linear-gradient(#54275f,#a04a62 60%,#4d2450 60% 78%,#26133b 78%)',
  },
  {
    scene: 'night',
    name: 'Night',
    preview: 'linear-gradient(#100c26,#57408f 60%,#291d57 60% 78%,#150f30 78%)',
  },
];

const ACCENT_OPTIONS: { accent: Accent; name: string; preview: string }[] = [
  {
    accent: 'scene',
    name: 'Scene',
    preview: 'linear-gradient(120deg,#5232c4 33%,#ffc15e 33% 66%,#3ddc97 66%)',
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
    <SettingsSection title="Look">
      <div role="radiogroup" aria-label="Scene" className="grid grid-cols-4 gap-2">
        {SCENE_OPTIONS.map(({ scene, name, preview }) => (
          <label
            key={scene}
            className="cursor-pointer rounded-xl border-2 border-transparent p-1 text-center text-sm font-semibold has-checked:border-accent"
          >
            <input
              type="radio"
              name="scene"
              className="sr-only"
              checked={settings.scene === scene}
              onChange={() => void updateSettings({ scene })}
            />
            <span className="mb-1 block h-14 rounded-lg border border-line" style={{ background: preview }} />
            {name}
          </label>
        ))}
      </div>
      <div role="radiogroup" aria-label="Colour" className="mt-3 grid grid-cols-5 gap-2">
        {ACCENT_OPTIONS.map(({ accent, name, preview }) => (
          <label
            key={accent}
            className="grid cursor-pointer justify-items-center gap-1 rounded-xl border-2 border-transparent p-1.5 text-sm font-semibold has-checked:border-accent"
          >
            <input
              type="radio"
              name="accent"
              className="sr-only"
              checked={settings.accent === accent}
              onChange={() => void updateSettings({ accent })}
            />
            <span className="size-7 rounded-full" style={{ background: preview }} />
            {name}
          </label>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <FilePicker
          label={settings.photo ? 'Change photo' : 'Use my own photo'}
          accept="image/*"
          onPick={(file) => void attempt(changePhoto(file))}
        />
        {settings.photo && <Button onClick={() => void attempt(removePhoto())}>Remove photo</Button>}
      </div>
    </SettingsSection>
  );
};
