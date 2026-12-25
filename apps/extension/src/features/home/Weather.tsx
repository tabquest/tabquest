import { CloudSun } from 'lucide-react';
import { useAppState } from '@/storage/useAppState';
import { useWeather } from './useWeather';

export const Weather = () => {
  const weather = useWeather(useAppState().settings.city);
  if (!weather) return null;
  return (
    <p className="flex animate-rise items-center gap-2 text-[1.0625rem] font-medium" title={weather.place}>
      <CloudSun size={20} /> {weather.celsius}°
    </p>
  );
};
