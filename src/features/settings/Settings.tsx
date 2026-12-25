import { useRef, useState } from 'react';
import { appVersion } from '../../platform/browser';
import { useDb } from '../../storage';
import { SOCIALS, type Engine, type Scene, type Settings as S } from '../../storage/schema';
import { Button, Dialog, Field, Input, Select, Toggle } from '../../ui/kit';
import { act, attempt, say } from '../../ui/toast';
import { SOCIAL_NAMES } from '../home/Header';
import { downloadBackup, downloadRaw, importBrowserBookmarks, restoreFrom } from './data';
import { clearPhoto, savePhoto } from './photo';

const set = (edit: Partial<S>) => act((s) => ({ settings: { ...s.settings, ...edit } }));

const SCENES: [Scene, string, string][] = [
  ['auto', 'Auto', 'linear-gradient(100deg,#cbdafb 33%,#96415f 33% 66%,#1d1645 66%)'],
  ['day', 'Day', 'linear-gradient(#a9c4f7,#eae9fd 60%,#a79ee9 60% 78%,#2f2264 78%)'],
  ['dusk', 'Dusk', 'linear-gradient(#54275f,#a04a62 60%,#4d2450 60% 78%,#26133b 78%)'],
  ['night', 'Night', 'linear-gradient(#100c26,#57408f 60%,#291d57 60% 78%,#150f30 78%)'],
];

/** Saves when you leave the field, so there is no Save button to forget. */
const SavedInput = ({ id, value, onSave, ...p }: { id?: string; value: string; onSave: (v: string) => void } & Omit<React.ComponentProps<'input'>, 'onChange'>) => {
  const [text, setText] = useState(value);
  const save = () => text.trim() !== value && onSave(text.trim());
  return <Input {...p} id={id} value={text} onChange={(e) => setText(e.target.value)} onBlur={save} onKeyDown={(e) => e.key === 'Enter' && save()} />;
};

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="border-t border-line py-5 first:border-0 first:pt-0">
    <h3 className="mb-3 text-lg font-extrabold">{title}</h3>
    {children}
  </section>
);

const FilePick = ({ label, accept, onFile }: { label: string; accept: string; onFile: (f: File) => void }) => {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button onClick={() => ref.current?.click()}>{label}</Button>
      <input
        ref={ref}
        type="file"
        accept={accept}
        hidden
        aria-label={label}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) onFile(file);
        }}
      />
    </>
  );
};

export const Settings = ({ onClose }: { onClose: () => void }) => {
  const { settings: s, meta, unreadable } = useDb();
  return (
    <Dialog title="Settings" onClose={onClose}>
      <Section title="Look">
        <div role="radiogroup" aria-label="Scene" className="grid grid-cols-4 gap-2">
          {SCENES.map(([key, name, bg]) => (
            <label key={key} className="cursor-pointer rounded-xl border-2 border-transparent p-1 text-center text-sm font-semibold has-checked:border-accent">
              <input type="radio" name="scene" className="sr-only" checked={s.scene === key} onChange={() => void set({ scene: key })} />
              <span className="mb-1 block h-14 rounded-lg border border-line" style={{ background: bg }} />
              {name}
            </label>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <FilePick
            label={s.photo ? 'Change photo' : 'Use my own photo'}
            accept="image/*"
            onFile={(f) => void attempt(savePhoto(f).then(() => set({ photo: false })).then(() => set({ photo: true })))}
          />
          {s.photo && <Button onClick={() => void attempt(set({ photo: false }).then(clearPhoto))}>Remove photo</Button>}
        </div>
      </Section>
      <Section title="Page">
        <Toggle label="12-hour clock" on={s.use12Hour} onChange={(use12Hour) => void set({ use12Hour })} />
        <Toggle label="Show seconds" on={s.showSeconds} onChange={(showSeconds) => void set({ showSeconds })} />
        <Toggle label="Year and day progress" on={s.showProgress} onChange={(showProgress) => void set({ showProgress })} />
        <Toggle label="Icons for every site" hint="Popular sites have one already. This asks Google for the rest, so Google sees those site names." on={s.siteIcons} onChange={(siteIcons) => void set({ siteIcons })} />
        <div className="mt-2 grid gap-4">
          <Field label="Weather city" hint="Leave empty for no weather. Only the city name is sent.">
            {(id) => <SavedInput id={id} value={s.city} placeholder="Chennai" onSave={(city) => void set({ city })} />}
          </Field>
          {__BROWSER__ !== 'chrome' && (
            <Field label="Search engine">
              {(id) => (
                <Select id={id} value={s.engine} onChange={(e) => void set({ engine: e.target.value as Engine })}>
                  <option>Google</option>
                  <option>DuckDuckGo</option>
                  <option>Bing</option>
                </Select>
              )}
            </Field>
          )}
        </div>
      </Section>
      <Section title="My links">
        <Toggle label="Show on the page" on={s.showProfile} onChange={(showProfile) => void set({ showProfile })} />
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          <Field label="Name">{(id) => <SavedInput id={id} value={s.name} onSave={(name) => void set({ name })} />}</Field>
          <Field label="Role">{(id) => <SavedInput id={id} value={s.profile.role} onSave={(role) => void set({ profile: { ...s.profile, role } })} />}</Field>
          <Field label="Website">{(id) => <SavedInput id={id} value={s.profile.site} onSave={(site) => void set({ profile: { ...s.profile, site } })} />}</Field>
          {SOCIALS.map((k) => (
            <Field key={k} label={SOCIAL_NAMES[k]}>
              {(id) => (
                <SavedInput id={id} value={s.profile.socials[k] ?? ''} onSave={(url) => void set({ profile: { ...s.profile, socials: { ...s.profile.socials, [k]: url } } })} />
              )}
            </Field>
          ))}
        </div>
      </Section>
      <Section title="Your data">
        <p className="mb-3 text-soft">Everything is stored in this browser only. Removing the extension deletes it, so keep a backup.</p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={downloadBackup}>Download backup</Button>
          <FilePick label="Restore backup" accept="application/json,.json" onFile={(f) => void attempt(restoreFrom(f).then((m) => say(m)))} />
          <Button onClick={() => void attempt(importBrowserBookmarks().then((m) => say(m)))}>Import browser bookmarks</Button>
          {meta.migration?.fromV1 && <Button onClick={() => void downloadRaw()}>Download original v1 data</Button>}
        </div>
        <p className="mt-2 text-sm text-soft">Backups do not include your photo.</p>
        {unreadable.length > 0 && (
          <p className="mt-3 text-warn">
            {unreadable.length} saved {unreadable.length === 1 ? 'item' : 'items'} cannot be read. Nothing was deleted. Please report it.
          </p>
        )}
      </Section>
      <p className="border-t border-line pt-4 text-sm text-soft">
        TabQuest {appVersion()}.{' '}
        <a className="underline underline-offset-2" href="https://github.com/tabquest/tabquest" target="_blank" rel="noreferrer">
          Open source on GitHub
        </a>
      </p>
    </Dialog>
  );
};
