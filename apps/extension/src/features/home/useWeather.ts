import { useEffect, useState } from 'react';
import { env } from '@/platform/env';
import { isObject } from '@/storage/guards';

const CACHE_KEY = 'tq2:weather';
const CACHE_MS = 3 * 60 * 60 * 1000;
const KELVIN_OFFSET = 273.15;

export interface WeatherReading {
  city: string;
  at: number;
  celsius: number;
  place: string;
  fromOpenMeteo?: boolean;
}

const readCache = (city: string): WeatherReading | null => {
  try {
    const saved: WeatherReading | null = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null');
    return saved?.city === city && Number.isFinite(saved.celsius) && typeof saved.place === 'string'
      ? saved
      : null;
  } catch {
    return null; // A damaged cache is just a miss.
  }
};

const fetchWeather = async (city: string, signal: AbortSignal): Promise<WeatherReading | null> => {
  const response = await fetch(`${env.weatherApiUrl}?city=${encodeURIComponent(city)}`, { signal });
  if (!response.ok) return null;
  const data: unknown = await response.json();
  if (!isObject(data) || !isObject(data.main) || typeof data.main.temp !== 'number') return null;
  return {
    city,
    at: Date.now(),
    celsius: Math.round(data.main.temp - KELVIN_OFFSET),
    place: String(data.name ?? city),
  };
};

/** Only the fixed coordinates of the starter city go to the fallback provider. */
const chennaiWeather = async (signal: AbortSignal): Promise<WeatherReading | null> => {
  const response = await fetch(
    'https://api.open-meteo.com/v1/forecast?latitude=13.08&longitude=80.27&current=temperature_2m',
    { signal },
  );
  if (!response.ok) return null;
  const data: unknown = await response.json();
  if (!isObject(data) || !isObject(data.current) || typeof data.current.temperature_2m !== 'number')
    return null;
  return {
    city: 'Chennai',
    at: Date.now(),
    celsius: Math.round(data.current.temperature_2m),
    place: 'Chennai',
    fromOpenMeteo: true,
  };
};

/** Contacts the weather server only when a city is set. */
export const useWeather = (city: string): WeatherReading | null => {
  const [reading, setReading] = useState<WeatherReading | null>(null);
  useEffect(() => {
    setReading(null);
    if (!city) return;
    const controller = new AbortController();
    const { signal } = controller;
    const load = async () => {
      const cached = readCache(city);
      if (cached) setReading(cached);
      if (cached && Date.now() - cached.at < CACHE_MS) return;
      let fresh = await fetchWeather(city, signal).catch(() => null);
      if (!fresh && !signal.aborted && city === 'Chennai') fresh = await chennaiWeather(signal);
      if (!fresh || signal.aborted) return;
      setReading(fresh);
      localStorage.setItem(CACHE_KEY, JSON.stringify(fresh));
    };
    load().catch(() => {}); // Offline: weather is a nice-to-have, so stay quiet.
    return () => controller.abort();
  }, [city]);
  return reading?.city === city ? reading : null;
};
