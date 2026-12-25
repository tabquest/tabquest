import { useEffect, useState } from 'react';
import { isObject } from '@/storage/guards';

const WEATHER_API = 'https://tabquest.val.run/weather?city=';
const CACHE_KEY = 'tq2:weather';
const CACHE_MS = 3 * 60 * 60 * 1000;
const KELVIN_OFFSET = 273.15;

export interface WeatherReading {
  city: string;
  at: number;
  celsius: number;
  place: string;
}

const readCache = (city: string): WeatherReading | null => {
  try {
    const saved: WeatherReading | null = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null');
    return saved?.city === city ? saved : null;
  } catch {
    return null; // A damaged cache is just a miss.
  }
};

const fetchWeather = async (city: string): Promise<WeatherReading | null> => {
  const response = await fetch(WEATHER_API + encodeURIComponent(city));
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

/** Contacts the weather server only when a city is set. */
export const useWeather = (city: string): WeatherReading | null => {
  const [reading, setReading] = useState<WeatherReading | null>(null);
  useEffect(() => {
    setReading(null);
    if (!city) return;
    let isCurrent = true;
    const load = async () => {
      const cached = readCache(city);
      if (cached) setReading(cached);
      if (cached && Date.now() - cached.at < CACHE_MS) return;
      const fresh = await fetchWeather(city);
      if (!fresh || !isCurrent) return;
      localStorage.setItem(CACHE_KEY, JSON.stringify(fresh));
      setReading(fresh);
    };
    load().catch(() => {}); // Offline: weather is a nice-to-have, so stay quiet.
    return () => {
      isCurrent = false;
    };
  }, [city]);
  return reading;
};
