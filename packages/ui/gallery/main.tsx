import { Pencil } from 'lucide-react';
import { type ReactNode, StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Kbd, NewLight } from '../src/components/badge';
import { Button, IconButton } from '../src/components/button';
import { Checkbox } from '../src/components/checkbox';
import { Dialog } from '../src/components/dialog';
import { Field } from '../src/components/field';
import { Input, NativeSelect, Textarea } from '../src/components/input';
import { Segmented } from '../src/components/segmented';
import { Slider } from '../src/components/slider';
import { Switch } from '../src/components/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../src/components/tabs';
import { TimeRuler } from '../src/components/time-ruler';
import './index.css';

const SCENES = ['day', 'dusk', 'night'];
const ACCENTS = ['', 'cyan', 'pink', 'rose', 'orange'];

const setData = (name: 'scene' | 'accent', value: string) => {
  if (value) document.documentElement.dataset[name] = value;
  else delete document.documentElement.dataset[name];
};

const Row = ({ name, children }: { name: string; children: ReactNode }) => (
  <section className="grid items-center gap-4 sm:grid-cols-[140px_1fr]">
    <h2 className="text-muted-foreground">{name}</h2>
    <div className="flex flex-wrap items-center gap-3">{children}</div>
  </section>
);

const Controls = () => (
  <div className="grid gap-7">
    <Row name="Button">
      <Button variant="default">Default</Button>
      <Button>Secondary</Button>
      <Button variant="ghost">Ghost</Button>
      <Button variant="destructive">Destructive</Button>
      <Button disabled>Disabled</Button>
      <IconButton label="Edit">
        <Pencil size={18} />
      </IconButton>
    </Row>
    <Row name="Sizes">
      <Button size="lg">Large</Button>
      <Button>Default</Button>
      <Button size="sm">Small</Button>
    </Row>
    <Row name="Field">
      <Field label="Quest" hint="Anything you want to finish">
        {(id) => <Input id={id} placeholder="Send the proposal" />}
      </Field>
      <Field label="List">
        {(id) => (
          <NativeSelect id={id}>
            <option>Inbox</option>
            <option>Home</option>
          </NativeSelect>
        )}
      </Field>
      <Field label="Notes">{(id) => <Textarea id={id} rows={1} />}</Field>
    </Row>
    <Row name="Choices">
      <Checkbox aria-label="Example tick" defaultChecked />
      <Switch aria-label="Example switch" defaultChecked />
      <NewLight />
      <Kbd>/</Kbd>
    </Row>
    <Row name="Pickers">
      <Segmented
        label="Example"
        value="a"
        options={[
          { value: 'a', name: 'First' },
          { value: 'b', name: 'Second' },
        ]}
        onChange={() => {}}
      />
      <Slider aria-label="Example slider" className="max-w-60" />
    </Row>
    <Row name="Tabs">
      <Tabs defaultValue="a">
        <TabsList>
          <TabsTrigger value="a">Quests</TabsTrigger>
          <TabsTrigger value="b">Notes</TabsTrigger>
        </TabsList>
        <TabsContent value="a">The first page</TabsContent>
        <TabsContent value="b">The second page</TabsContent>
      </Tabs>
    </Row>
    <Row name="Time ruler">
      <TimeRuler
        className="w-full"
        label="Year in progress"
        percent={62}
        ticks={52}
        describeTick={(index) => `Week ${index + 1}`}
      />
    </Row>
  </div>
);

const Gallery = () => {
  const [open, setOpen] = useState<'dialog' | 'sheet' | null>(null);
  return (
    <main className="mx-auto grid max-w-4xl gap-10 p-10">
      <header className="flex flex-wrap items-center gap-2">
        <h1 className="mr-auto text-4xl font-medium tracking-tight">TabQuest design system</h1>
        {SCENES.map((scene) => (
          <Button key={scene} size="sm" onClick={() => setData('scene', scene)}>
            {scene}
          </Button>
        ))}
        <NativeSelect aria-label="Colour" onChange={(event) => setData('accent', event.target.value)}>
          {ACCENTS.map((accent) => (
            <option key={accent} value={accent}>
              {accent || 'scene colour'}
            </option>
          ))}
        </NativeSelect>
      </header>
      <Controls />
      <Row name="Windows">
        <Button onClick={() => setOpen('dialog')}>Dialog</Button>
        <Button onClick={() => setOpen('sheet')}>Sheet</Button>
      </Row>
      <div className="glass rounded-2xl p-8">
        <p className="mb-7 text-muted-foreground">The same controls on glass</p>
        <Controls />
      </div>
      {open && (
        <Dialog title="A window" look={open} onClose={() => setOpen(null)}>
          <Controls />
        </Dialog>
      )}
    </main>
  );
};

const container = document.getElementById('root');
if (container)
  createRoot(container).render(
    <StrictMode>
      <Gallery />
    </StrictMode>,
  );
