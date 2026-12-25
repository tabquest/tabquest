import { useRef, useState } from 'react';
import { appVersion } from '../../platform/browser';
import { useDb } from '../../storage';
import { SOCIALS, type Accent, type Engine, type Scene, type Settings as S } from '../../storage/schema';
import { Button, Dialog, Field, Input, Select, Toggle } from '../../ui/kit';
import { act, attempt, say } from '../../ui/toast';
import { SOCIAL_NAMES } from '../home/Header';
import { downloadBackup, downloadRaw, importBrowserBookmarks, restoreFrom } from './data';
import { usageSummary } from './usage';
import { clearPhoto, savePhoto } from './photo';

const set = (edit: Partial<S>) => act((s) => ({ settings: { ...s.settings, ...edit } }));

const SCENES: [Scene, string, string][] = [
  ['auto', 'Auto', 'linear-gradient(100deg,#cbdafb 33%,#96415f 33% 66%,#1d1645 66%)'],
  ['day', 'Day', 'linear-gradient(#a9c4f7,#eae9fd 60%,#a79ee9 60% 78%,#2f2264 78%)'],
  ['dusk', 'Dusk', 'linear-gradient(#54275f,#a04a62 60%,#4d2450 60% 78%,#26133b 78%)'],
  ['night', 'Night', 'linear-gradient(#100c26,#57408f 60%,#291d57 60% 78%,#150f30 78%)'],
];

const COLOURS: [Accent, string, string][] = [
  ['scene', 'Scene', 'linear-gradient(120deg,#5232c4 33%,#ffc15e 33% 66%,#3ddc97 66%)'],
  ['cyan', 'Cyan', '#22d3ee'],
  ['pink', 'Pink', '#d946ef'],
  ['rose', 'Rose', '#f43f5e'],
  ['orange', 'Orange', '#f97316'],
];

/** Saves when you leave the field, so there is no Save button to forget. Shows the saved value until you type. */
const SavedInput = ({ id, value, onSave, ...p }: { id?: string; value: string; onSave: (v: string) => Promise<boolean> } & Omit<React.ComponentProps<'input'>, 'onChange'>) => {
  const [typed, setTyped] = useState<string | null>(null);
  const save = async () => {
    if (typed !== null && (typed.trim() === value || (await onSave(typed.trim())))) setTyped(null);
  };
  return <Input {...p} id={id} value={typed ?? value} onChange={(e) => setTyped(e.target.value)} onBlur={() => void save()} onKeyDown={(e) => e.key === 'Enter' && void save()} />;
};

const STORE = {
  chrome: 'https://chromewebstore.google.com/detail/tabquest-new-tab-for-prod/ccghcponodnglklmafecngphpilfijpd/reviews',
  edge: 'https://microsoftedge.microsoft.com/addons/detail/tabquest-new-tab-for-pr/hjholpkdddnhaimhjmcfllmfmcihnhdb',
  firefox: 'https://addons.mozilla.org/firefox/addon/tabquest-productivity-tool/',
}[__BROWSER__];

const LinkButton = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center rounded-lg border border-line px-4 text-[15px] font-semibold hover:bg-well">
    {children}
  </a>
);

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
  const state = useDb();
  const { settings: s, meta, unreadable } = state;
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
        <div role="radiogroup" aria-label="Colour" className="mt-3 grid grid-cols-5 gap-2">
          {COLOURS.map(([key, name, bg]) => (
            <label key={key} className="grid cursor-pointer justify-items-center gap-1 rounded-xl border-2 border-transparent p-1.5 text-sm font-semibold has-checked:border-accent">
              <input type="radio" name="accent" className="sr-only" checked={s.accent === key} onChange={() => void set({ accent: key })} />
              <span className="size-7 rounded-full" style={{ background: bg }} />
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
        <Toggle label="Icons for every site" hint="Popular sites have one already. This asks Google for the rest, so Google sees those site names. Never done for tabs in a quest." on={s.siteIcons} onChange={(siteIcons) => void set({ siteIcons })} />
        <div className="mt-2 grid gap-4">
          <Field label="Weather city" hint="Leave empty for no weather. Only the city name is sent.">
            {(id) => <SavedInput id={id} value={s.city} placeholder="Chennai" onSave={(city) => set({ city })} />}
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
          <Field label="Name">{(id) => <SavedInput id={id} value={s.name} onSave={(name) => set({ name })} />}</Field>
          <Field label="Role">{(id) => <SavedInput id={id} value={s.profile.role} onSave={(role) => set({ profile: { ...s.profile, role } })} />}</Field>
          <Field label="Website">{(id) => <SavedInput id={id} value={s.profile.site} onSave={(site) => set({ profile: { ...s.profile, site } })} />}</Field>
          {SOCIALS.map((k) => (
            <Field key={k} label={SOCIAL_NAMES[k]}>
              {(id) => (
                <SavedInput id={id} value={s.profile.socials[k] ?? ''} onSave={(url) => set({ profile: { ...s.profile, socials: { ...s.profile.socials, [k]: url } } })} />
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
      <Section title="Help TabQuest">
        <p className="mb-3 text-soft">TabQuest does not track you, so it only knows what you tell it.</p>
        <div className="flex flex-wrap gap-2">
          <LinkButton href="https://github.com/tabquest/tabquest/issues/new">Report a problem</LinkButton>
          <LinkButton href={STORE}>Rate TabQuest</LinkButton>
          <Button onClick={() => void attempt(navigator.clipboard.writeText(usageSummary(state)), 'Copied. It holds counts only, no names or addresses.')}>Copy my usage counts</Button>
        </div>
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
