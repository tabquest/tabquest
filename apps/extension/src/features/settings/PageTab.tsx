import { cn } from '@tabquest/ui/lib/cn';
import { updateLook, updateSettings } from '@/actions/applyChange';
import type { Layout, Widget } from '@/storage/records';
import { useAppState } from '@/storage/useAppState';
import { Section } from './Section';
import { ToggleRow } from './SettingRow';

const LAYOUTS: { layout: Layout; name: string }[] = [
  { layout: 'left', name: 'Quest left' },
  { layout: 'right', name: 'Quest right' },
  { layout: 'centre', name: 'Big clock' },
];
const WIDGETS: { widget: Widget; name: string }[] = [
  { widget: 'clock', name: 'Clock and date' },
  { widget: 'weather', name: 'Weather' },
  { widget: 'quest', name: 'Quest' },
  { widget: 'tasks', name: 'Tasks and week' },
  { widget: 'favourites', name: 'Favourite sites' },
];

/** The page in miniature: the top row, then the two cards. */
const LayoutPreview = ({ layout }: { layout: Layout }) => (
  <span className="flex h-full flex-col gap-1.5 p-2 *:gap-1.5 [&_i]:rounded-[3px] [&_i]:bg-foreground/35">
    {layout === 'centre' ? (
      <span className="flex justify-center">
        <i className="h-3.5 w-10" />
      </span>
    ) : (
      <span className="flex">
        <i className="h-2 w-5" />
        <i className="h-2 flex-1" />
        <i className="h-2 w-3" />
      </span>
    )}
    <span className={cn('flex flex-1', layout === 'right' && 'flex-row-reverse')}>
      <i className="flex-3 !bg-brand" />
      <i className="flex-2" />
    </span>
  </span>
);

export const PageTab = () => {
  const { settings } = useAppState();
  const { look } = settings;
  const show = (widget: Widget, on: boolean) => {
    const others = look.hidden.filter((other) => other !== widget);
    void updateLook({ hidden: on ? others : [...others, widget] });
  };
  return (
    <div className="grid gap-6">
      <Section title="Layout">
        <div role="radiogroup" aria-label="Layout" className="grid grid-cols-3 gap-3">
          {LAYOUTS.map(({ layout, name }) => (
            <label key={layout} className="press text-center text-[0.9375rem]">
              <input
                type="radio"
                name="layout"
                className="peer sr-only"
                checked={look.layout === layout}
                onChange={() => void updateLook({ layout })}
              />
              <span className="mb-1.5 block h-17 rounded-lg bg-muted outline-2 outline-offset-2 outline-transparent transition-[outline-color] duration-200 peer-checked:outline-brand peer-focus-visible:outline-ring">
                <LayoutPreview layout={layout} />
              </span>
              {name}
            </label>
          ))}
        </div>
      </Section>
      <Section title="Show on the page">
        {WIDGETS.map(({ widget, name }) => (
          <ToggleRow
            key={widget}
            label={name}
            on={!look.hidden.includes(widget)}
            onChange={(on) => show(widget, on)}
          />
        ))}
        <ToggleRow
          label="Day and year in progress"
          on={settings.showProgress}
          onChange={(showProgress) => void updateSettings({ showProgress })}
        />
      </Section>
    </div>
  );
};
