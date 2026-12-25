import { updateSettings } from '@/actions/applyChange';
import type { Scene } from '@/storage/records';
import { useAppState } from '@/storage/useAppState';

const SCENES: { scene: Scene; name: string; preview: string }[] = [
  {
    scene: 'auto',
    name: 'Auto',
    preview: 'linear-gradient(105deg,#a9cbd9 34%,#7c3f52 34% 67%,#13275f 67%)',
  },
  { scene: 'day', name: 'Day', preview: 'linear-gradient(168deg,#9dc3d3,#e9edf2 80%)' },
  { scene: 'dusk', name: 'Dusk', preview: 'linear-gradient(#17122a,#67364a 70%,#a65a4a)' },
  { scene: 'night', name: 'Night', preview: 'linear-gradient(#04060c,#13275f 70%,#3a63cc)' },
];

/** Each choice is a small page in that light. */
export const ScenePicker = () => {
  const { settings } = useAppState();
  return (
    <div role="radiogroup" aria-label="Light" className="grid grid-cols-4 gap-3">
      {SCENES.map(({ scene, name, preview }) => (
        <label key={scene} className="press text-center text-[0.9375rem]">
          <input
            type="radio"
            name="scene"
            className="peer sr-only"
            checked={settings.scene === scene}
            onChange={() => void updateSettings({ scene })}
          />
          <span
            className="mb-2 grid h-20 place-items-end rounded-lg px-[18%] outline-2 outline-offset-3 outline-transparent transition-[outline-color] duration-200 peer-checked:outline-foreground peer-focus-visible:outline-ring"
            style={{ background: preview }}
          >
            <span className="h-1/2 w-full rounded-t-md bg-white/90" />
          </span>
          {name}
        </label>
      ))}
    </div>
  );
};
