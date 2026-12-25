import { NativeSelect } from '@tabquest/ui/input';
import { Segmented } from '@tabquest/ui/segmented';
import { updateLook } from '@/actions/applyChange';
import { FONT_NAMES } from '@/features/appearance/look';
import { FONTS, type Font, type Look } from '@/storage/records';
import { useAppState } from '@/storage/useAppState';
import { SavedInput } from './SavedInput';
import { Section } from './Section';
import { SettingRow } from './SettingRow';

const GLASS: { value: Look['glass']; name: string }[] = [
  { value: 'clear', name: 'Clear' },
  { value: 'frosted', name: 'Frosted' },
  { value: 'solid', name: 'Solid' },
];
const CORNERS: { value: Look['corners']; name: string }[] = [
  { value: 'sharp', name: 'Sharp' },
  { value: 'soft', name: 'Soft' },
  { value: 'round', name: 'Round' },
];
const TEXT_SIZES: { value: Look['textSize']; name: string }[] = [
  { value: 'normal', name: 'Normal' },
  { value: 'large', name: 'Large' },
  { value: 'larger', name: 'Larger' },
];

const nameFont = (font: Font): string => (font === 'own' ? 'A font on my computer' : FONT_NAMES[font].name);

const fontOptions = FONTS.map((font) => (
  <option key={font} value={font}>
    {nameFont(font)}
  </option>
));

export const StyleTab = () => {
  const { look } = useAppState().settings;
  const usesOwnFont = look.font === 'own' || look.headingFont === 'own';
  return (
    <div className="grid gap-6">
      <Section title="Font">
        <SettingRow label="Text">
          {(id) => (
            <NativeSelect
              id={id}
              className="w-46"
              value={look.font}
              onChange={(event) => void updateLook({ font: event.target.value as Font })}
            >
              {fontOptions}
            </NativeSelect>
          )}
        </SettingRow>
        <SettingRow label="Clock, titles">
          {(id) => (
            <NativeSelect
              id={id}
              className="w-46"
              value={look.headingFont}
              onChange={(event) =>
                void updateLook({ headingFont: event.target.value as Look['headingFont'] })
              }
            >
              <option value="same">Same as text</option>
              {fontOptions}
            </NativeSelect>
          )}
        </SettingRow>
        {usesOwnFont && (
          <SettingRow label="Font name">
            {(id) => (
              <SavedInput
                id={id}
                className="w-46"
                value={look.ownFont}
                placeholder="Avenir Next"
                onSave={(ownFont) => updateLook({ ownFont })}
              />
            )}
          </SettingRow>
        )}
      </Section>
      <Section title="Text size">
        <Segmented
          label="Text size"
          value={look.textSize}
          options={TEXT_SIZES}
          onChange={(textSize) => void updateLook({ textSize })}
        />
      </Section>
      <Section title="Glass">
        <Segmented
          label="Glass"
          value={look.glass}
          options={GLASS}
          onChange={(glass) => void updateLook({ glass })}
        />
      </Section>
      <Section title="Corners">
        <Segmented
          label="Corners"
          value={look.corners}
          options={CORNERS}
          onChange={(corners) => void updateLook({ corners })}
        />
      </Section>
    </div>
  );
};
