import { CloudSun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useDb } from '../../storage';
import { SOCIALS, type Settings } from '../../storage/schema';
import { useNow } from '../../ui/useNow';
import { isWebUrl } from '../../platform/browser';

export const Clock = () => {
  const { use12Hour, showSeconds } = useDb().settings;
  const now = useNow(showSeconds ? 'second' : 'minute');
  const [hour, ...rest] = now
    .toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', second: showSeconds ? '2-digit' : undefined, hourCycle: use12Hour ? 'h12' : 'h23' })
    .replace(/ ?[ap]m/i, '')
    .split(':');
  return (
    <div>
      <time className="flex items-baseline text-6xl leading-none font-bold tabular-nums tall:text-7xl">
        <span className="text-accent">{use12Hour ? Number(hour) : hour}</span>
        {rest.map((part, i) => (
          <span key={i} className={i ? 'text-[0.5em] text-soft' : ''}>
            :{part}
          </span>
        ))}
        {use12Hour && <span className="ml-2 text-xl font-semibold text-soft">{now.getHours() < 12 ? 'am' : 'pm'}</span>}
      </time>
      <p className="mt-1.5 text-lg font-semibold text-soft">{now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}</p>
    </div>
  );
};

const API = 'https://tabquest.val.run/weather?city=';
const CACHE = 'tq2:weather';
const FRESH = 3 * 60 * 60 * 1000;
interface Reading {
  city: string;
  at: number;
  celsius: number;
  place: string;
}

/** Contacts the weather server only when a city is set. */
export const Weather = () => {
  const { city } = useDb().settings;
  const [reading, setReading] = useState<Reading | null>(null);
  useEffect(() => {
    setReading(null);
    if (!city) return;
    let live = true;
    const load = async () => {
      let saved: Reading | null = null;
      try {
        saved = JSON.parse(localStorage.getItem(CACHE) ?? 'null');
      } catch {
        // A damaged cache is just a miss.
      }
      if (saved?.city === city) setReading(saved);
      if (saved?.city === city && Date.now() - saved.at < FRESH) return;
      const res = await fetch(API + encodeURIComponent(city));
      if (!res.ok) return;
      const data = await res.json();
      if (typeof data?.main?.temp !== 'number' || !live) return;
      const next = { city, at: Date.now(), celsius: Math.round(data.main.temp - 273.15), place: String(data.name ?? city) };
      localStorage.setItem(CACHE, JSON.stringify(next));
      setReading(next);
    };
    load().catch(() => {}); // Offline: weather is a nice-to-have, so stay quiet.
    return () => void (live = false);
  }, [city]);
  if (!reading) return null;
  return (
    <p className="flex items-center gap-2 font-semibold" title={reading.place}>
      <CloudSun size={20} /> {reading.celsius}°
    </p>
  );
};

const share = (now: Date) => {
  const part = (from: Date, to: Date) => Math.round(((now.getTime() - from.getTime()) / (to.getTime() - from.getTime())) * 100);
  const [y, m, d] = [now.getFullYear(), now.getMonth(), now.getDate()];
  return { Year: part(new Date(y, 0, 1), new Date(y + 1, 0, 1)), Day: part(new Date(y, m, d), new Date(y, m, d + 1)) };
};
export const Progress = () => {
  const now = useNow('minute');
  return (
    <div className="flex gap-5">
      {Object.entries(share(now)).map(([name, percent]) => (
        <div key={name} className="w-28 text-sm font-semibold">
          <div className="flex justify-between">
            <span>{name}</span>
            <span>{percent}%</span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line">
            <div className="h-full bg-accent" style={{ width: `${percent}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
};

export const SOCIAL_NAMES: Record<(typeof SOCIALS)[number], string> = {
  linkedin: 'LinkedIn',
  github: 'GitHub',
  twitter: 'X',
  instagram: 'Instagram',
  reddit: 'Reddit',
};
export const Profile = ({ settings }: { settings: Settings }) => {
  const { profile, name } = settings;
  const links = [
    ...(profile.site ? [['Website', profile.site] as const] : []),
    ...SOCIALS.flatMap((k) => (profile.socials[k] ? [[SOCIAL_NAMES[k], profile.socials[k]] as const] : [])),
  ]
    .map(([label, url]) => [label, /^https?:/i.test(url) ? url : `https://${url}`] as const)
    .filter(([, url]) => isWebUrl(url));
  return (
    <details className="relative">
      <summary className="grid min-h-10 list-none place-items-center rounded-lg px-3 font-semibold hover:bg-well">{name || 'My links'}</summary>
      <div className="absolute right-0 z-20 mt-2 w-56 rounded-xl bg-card p-2 shadow-xl">
        {profile.role && <p className="px-3 py-1 text-sm text-soft">{profile.role}</p>}
        {links.map(([label, url]) => (
          <div key={label} className="flex items-center rounded-lg hover:bg-well">
            <a href={url} className="flex-1 px-3 py-2 font-semibold">
              {label}
            </a>
            <button type="button" className="px-3 py-2 text-sm text-soft hover:text-ink" onClick={() => void navigator.clipboard.writeText(url)}>
              Copy
            </button>
          </div>
        ))}
      </div>
    </details>
  );
};
