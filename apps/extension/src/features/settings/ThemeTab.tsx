import { Button } from '@tabquest/ui/button';
import { Segmented } from '@tabquest/ui/segmented';
import { updateLook, updateSettings } from '@/actions/applyChange';
import { ACCENT_HUES } from '@/features/appearance/look';
import { clearPhoto, savePhoto } from '@/features/appearance/photoStore';
import { ACCENTS, type Accent, type Scene } from '@/storage/records';
import { useAppState } from '@/storage/useAppState';
import { FilePicker } from '@/ui/FilePicker';
import { attempt } from '@/ui/toastStore';
import { SavedSlider } from './SavedSlider';
import { Section } from './Section';
import { ThemePicker } from './ThemePicker';

const SCENES: { value: Scene; name: string }[] = [
  { value: 'auto', name: 'Auto' },
  { value: 'day', name: 'Day' },
  { value: 'dusk', name: 'Dusk' },
  { value: 'night', name: 'Night' },
];
const ACCENT_NAMES: Record<Accent, string> = {
  scene: 'From the theme',
  cyan: 'Cyan',
  green: 'Green',
  orange: 'Orange',
  rose: 'Rose',
  pink: 'Pink',
  custom: 'Your own',
};
const HUES = `linear-gradient(to right in oklch longer hue, oklch(0.72 0.14 0), oklch(0.72 0.14 360))`;
const EVERY_HUE = 'conic-gradient(in oklch longer hue, oklch(0.75 0.14 0), oklch(0.75 0.14 360))';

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

const accentPreview = (accent: Accent): string => {
  if (accent === 'custom') return EVERY_HUE;
  if (accent !== 'scene') return `oklch(0.75 0.14 ${ACCENT_HUES[accent]})`;
  return 'linear-gradient(135deg, var(--ridge-2) 50%, oklch(0.8 calc(0.13 * var(--c)) var(--glow)) 50%)';
};

const AccentPicker = () => {
  const { accent: chosen } = useAppState().settings;
  return (
    <div role="radiogroup" aria-label="Accent" className="-ml-1 flex justify-between">
      {ACCENTS.map((accent) => (
        <label key={accent} title={ACCENT_NAMES[accent]} className="press grid size-10 place-items-center">
          <input
            type="radio"
            name="accent"
            aria-label={ACCENT_NAMES[accent]}
            className="peer sr-only"
            checked={chosen === accent}
            onChange={() => void updateSettings({ accent })}
          />
          <span
            className="size-7 rounded-full outline-2 outline-offset-3 outline-transparent transition-[outline-color] duration-200 peer-checked:outline-foreground peer-focus-visible:outline-ring"
            style={{ background: accentPreview(accent) }}
          />
        </label>
      ))}
    </div>
  );
};

export const ThemeTab = () => {
  const { settings } = useAppState();
  const { look } = settings;
  return (
    <div className="grid gap-6">
      <Section title="Theme">
        <ThemePicker />
        {look.palette === 'custom' && (
          <div className="mt-4">
            <SavedSlider
              label="Theme colour"
              max={360}
              track={HUES}
              value={look.hue}
              onSave={(hue) => void updateLook({ hue })}
            />
          </div>
        )}
      </Section>
      <Section title="Light">
        <Segmented
          label="Light"
          value={settings.scene}
          options={SCENES}
          onChange={(scene) => void updateSettings({ scene })}
        />
      </Section>
      <Section title="Accent">
        <AccentPicker />
        {settings.accent === 'custom' && (
          <div className="mt-3">
            <SavedSlider
              label="Accent colour"
              max={360}
              track={HUES}
              value={look.accentHue}
              onSave={(accentHue) => void updateLook({ accentHue })}
            />
          </div>
        )}
      </Section>
      <Section title="Background">
        {!settings.photo && (
          <Segmented
            label="Background"
            className="mb-3"
            value={look.mountains ? 'mountains' : 'plain'}
            options={[
              { value: 'mountains', name: 'Mountains' },
              { value: 'plain', name: 'Plain sky' },
            ]}
            onChange={(choice) => void updateLook({ mountains: choice === 'mountains' })}
          />
        )}
        <div className="flex flex-wrap gap-2">
          <FilePicker
            label={settings.photo ? 'Change photo' : 'Use my photo'}
            accept="image/*"
            onPick={(file) => void attempt(changePhoto(file))}
          />
          {settings.photo && (
            <Button size="sm" onClick={() => void attempt(removePhoto())}>
              Remove photo
            </Button>
          )}
        </div>
        {settings.photo && (
          <div className="mt-4 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
            <span className="whitespace-nowrap">Blur</span>
            <SavedSlider
              label="Photo blur"
              max={40}
              value={look.photoBlur}
              onSave={(photoBlur) => void updateLook({ photoBlur })}
            />
            <span className="w-10 text-right text-sm whitespace-nowrap text-muted-foreground tabular-nums">
              {look.photoBlur} px
            </span>
          </div>
        )}
      </Section>
    </div>
  );
};
