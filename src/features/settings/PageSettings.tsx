import { updateSettings } from '@/actions/applyChange';
import { SEARCH_ENGINES, type SearchEngine } from '@/storage/records';
import { useAppState } from '@/storage/useAppState';
import { Field } from '@/ui/Field';
import { Select } from '@/ui/inputs';
import { Toggle } from '@/ui/Toggle';
import { SavedInput } from './SavedInput';
import { SettingsSection } from './SettingsSection';

/** Chrome's store rules require its own default engine, so there is nothing to choose there. */
const CAN_CHOOSE_ENGINE = __BROWSER__ !== 'chrome';

export const PageSettings = () => {
  const { settings } = useAppState();
  return (
    <SettingsSection title="Page">
      <Toggle
        label="12-hour clock"
        on={settings.use12Hour}
        onChange={(use12Hour) => void updateSettings({ use12Hour })}
      />
      <Toggle
        label="Show seconds"
        on={settings.showSeconds}
        onChange={(showSeconds) => void updateSettings({ showSeconds })}
      />
      <Toggle
        label="Year and day progress"
        on={settings.showProgress}
        onChange={(showProgress) => void updateSettings({ showProgress })}
      />
      <Toggle
        label="Icons for every site"
        hint="Popular sites have one already. This asks Google for the rest, so Google sees those site names. Never done for tabs in a quest."
        on={settings.siteIcons}
        onChange={(siteIcons) => void updateSettings({ siteIcons })}
      />
      <div className="mt-2 grid gap-4">
        <Field label="Weather city" hint="Leave empty for no weather. Only the city name is sent.">
          {(id) => (
            <SavedInput
              id={id}
              value={settings.city}
              placeholder="Chennai"
              onSave={(city) => updateSettings({ city })}
            />
          )}
        </Field>
        {CAN_CHOOSE_ENGINE && (
          <Field label="Search engine">
            {(id) => (
              <Select
                id={id}
                value={settings.engine}
                onChange={(event) => void updateSettings({ engine: event.target.value as SearchEngine })}
              >
                {SEARCH_ENGINES.map((engine) => (
                  <option key={engine}>{engine}</option>
                ))}
              </Select>
            )}
          </Field>
        )}
      </div>
    </SettingsSection>
  );
};
