import { cn } from '@tabquest/ui/lib/cn';
import type { CSSProperties } from 'react';
import { updateLook } from '@/actions/applyChange';
import { paletteHues } from '@/features/appearance/look';
import { ridgePath } from '@/features/appearance/ridges';
import { PALETTES, type Palette } from '@/storage/records';
import { useAppState } from '@/storage/useAppState';

const THEME_NAMES: Record<Palette, string> = {
  violet: 'Violet',
  alpine: 'Alpine',
  forest: 'Forest',
  ember: 'Ember',
  rose: 'Rose',
  lagoon: 'Lagoon',
  dune: 'Dune',
  graphite: 'Graphite',
  custom: 'Your own',
};

const [FAR, NEAR] = [
  ridgePath([640, 420, 620, 200, 480, 640], 5),
  ridgePath([820, 660, 760, 560, 760, 700], 9),
];

/** Each choice is the wallpaper in that theme, drawn with the same colours as the page. */
export const ThemePicker = ({ withCustom = true }: { withCustom?: boolean }) => {
  const { look } = useAppState().settings;
  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      className={cn('grid gap-3', withCustom ? 'grid-cols-3' : 'grid-cols-4')}
    >
      {PALETTES.filter((palette) => withCustom || palette !== 'custom').map((palette) => {
        const { h, glow, c } = paletteHues({ palette, hue: look.hue });
        return (
          <label key={palette} className="press text-center text-[0.9375rem]">
            <input
              type="radio"
              name="theme"
              className="peer sr-only"
              checked={look.palette === palette}
              onChange={() => void updateLook({ palette })}
            />
            <span
              className="theme-preview mb-1.5 block h-17 overflow-hidden rounded-lg outline-2 outline-offset-2 outline-transparent transition-[outline-color] duration-200 peer-checked:outline-brand peer-focus-visible:outline-ring"
              style={{ '--h': h, '--glow': glow, '--c': c } as CSSProperties}
            >
              <svg aria-hidden="true" viewBox="0 0 1600 900" preserveAspectRatio="none" className="size-full">
                <path fill="var(--far)" d={FAR} />
                <path fill="var(--near)" d={NEAR} />
              </svg>
            </span>
            {THEME_NAMES[palette]}
          </label>
        );
      })}
    </div>
  );
};
