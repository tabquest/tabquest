import { NativeSelect } from '@tabquest/ui/input';
import { updateSettings } from '@/actions/applyChange';
import { SEARCH_ENGINES, type SearchEngine } from '@/storage/records';
import { useAppState } from '@/storage/useAppState';
import { SavedInput } from './SavedInput';
import { SettingRow, ToggleRow } from './SettingRow';

/** Chrome's store rules require its own default engine, so there is nothing to choose there. */
const CAN_CHOOSE_ENGINE = __BROWSER__ !== 'chrome';

export const PageSettings = () => {
  const { settings } = useAppState();
  return (
    <>
      <ToggleRow
        label="Day and year in progress"
        on={settings.showProgress}
        onChange={(showProgress) => void updateSettings({ showProgress })}
      />
      <ToggleRow
        label="12-hour clock"
        on={settings.use12Hour}
        onChange={(use12Hour) => void updateSettings({ use12Hour })}
      />
      <ToggleRow
        label="Seconds"
        on={settings.showSeconds}
        onChange={(showSeconds) => void updateSettings({ showSeconds })}
      />
      <SettingRow label="Weather city" hint="Only the city name is sent. Empty means no weather.">
        {(id) => (
          <SavedInput
            id={id}
            className="w-44"
            value={settings.city}
            placeholder="Chennai"
            onSave={(city) => updateSettings({ city })}
          />
        )}
      </SettingRow>
      {CAN_CHOOSE_ENGINE && (
        <SettingRow label="Search engine">
          {(id) => (
            <NativeSelect
              id={id}
              className="w-44"
              value={settings.engine}
              onChange={(event) => void updateSettings({ engine: event.target.value as SearchEngine })}
            >
              {SEARCH_ENGINES.map((engine) => (
                <option key={engine}>{engine}</option>
              ))}
            </NativeSelect>
          )}
        </SettingRow>
      )}
      <ToggleRow
        label="Icons for every site"
        hint="Popular sites have one already. Google is asked for the rest, so it sees those site names. Never for tabs in a quest."
        on={settings.siteIcons}
        onChange={(siteIcons) => void updateSettings({ siteIcons })}
      />
    </>
  );
};
