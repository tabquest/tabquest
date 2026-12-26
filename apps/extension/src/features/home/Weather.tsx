import { Button } from '@tabquest/ui/button';
import { CloudSun } from 'lucide-react';
import { useAppState } from '@/storage/useAppState';
import { useWeather } from './useWeather';

export const Weather = ({ onSetCity }: { onSetCity: () => void }) => {
  const { city } = useAppState().settings;
  const weather = useWeather(city);
  if (!city)
    return (
      <Button variant="ghost" size="sm" className="px-2 text-muted-foreground" onClick={onSetCity}>
        <CloudSun size={18} /> Set your city
      </Button>
    );
  const place = weather?.place || city;
  return (
    <p className="flex max-w-28 min-w-0 items-center gap-2 font-medium" title={place}>
      <CloudSun size={20} className="shrink-0" />
      <span className="grid min-w-0 leading-snug">
        <span>{weather ? `${weather.celsius}°` : '—'}</span>
        <span className="truncate text-sm text-muted-foreground">{place}</span>
      </span>
    </p>
  );
};
