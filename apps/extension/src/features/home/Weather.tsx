import { CloudSun } from 'lucide-react';
import { useAppState } from '@/storage/useAppState';
import { useWeather } from './useWeather';

export const Weather = () => {
  const { city } = useAppState().settings;
  const weather = useWeather(city);
  if (!city) return null;
  const place = weather?.place || city;
  return (
    <p className="flex max-w-28 min-w-0 items-center gap-2 font-medium" title={place}>
      {weather?.fromOpenMeteo ? (
        <a
          href="https://open-meteo.com/"
          target="_blank"
          rel="noreferrer"
          aria-label="Weather by Open-Meteo"
          title="Weather by Open-Meteo"
          className="shrink-0"
        >
          <CloudSun size={20} />
        </a>
      ) : (
        <CloudSun size={20} className="shrink-0" />
      )}
      <span className="grid min-w-0 leading-snug">
        <span>{weather ? `${weather.celsius}°` : '—'}</span>
        <span className="truncate text-sm text-muted-foreground">{place}</span>
      </span>
    </p>
  );
};
