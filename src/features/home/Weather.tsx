import { CloudSun } from 'lucide-react';
import { useAppState } from '@/storage/useAppState';
import { useWeather } from './useWeather';

export const Weather = () => {
  const weather = useWeather(useAppState().settings.city);
  if (!weather) return null;
  return (
    <p className="flex items-center gap-2 font-semibold" title={weather.place}>
      <CloudSun size={20} /> {weather.celsius}°
    </p>
  );
};
