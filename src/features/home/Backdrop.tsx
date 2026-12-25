import { useEffect, useState } from 'react';
import { useDb } from '../../storage';
import { useNow } from '../../ui/useNow';
import { loadPhoto } from '../settings/photo';
import { washFor } from './wash';

/** The mountains from the logo. The tall peak stands in the gap between the columns, clear of the text. */
const Mountains = () => (
  <div aria-hidden className="fixed inset-0 -z-10 overflow-hidden" style={{ background: 'var(--sky)' }}>
    <svg className="absolute inset-x-0 bottom-0 h-1/2 w-full lg:h-[72%]" viewBox="0 0 1600 560" preserveAspectRatio="xMidYMax slice">
      <circle className="max-lg:hidden" fill="var(--sun)" cx="556" cy="284" r="34" />
      <path fill="var(--far)" d="M0 345 130 285 250 335 400 262 520 312 745 100 905 268 985 238 1110 318 1260 262 1400 322 1520 272 1600 305V560H0Z" />
      <path
        fill="var(--far-lit)"
        d="M745 100 905 268 832 246 862 350 792 262 730 360 752 210ZM400 262 520 312 458 306 470 360 414 318ZM985 238 1110 318 1040 308 1022 370 996 306ZM1260 262 1400 322 1322 312 1330 370 1272 316ZM130 285 250 335 186 328 172 370Z"
      />
      <path fill="var(--near)" d="M0 420 190 345 340 408 560 318 760 412 930 362 1090 425 1260 345 1420 412 1600 338V560H0Z" />
      <path fill="var(--near-lit)" d="M560 318 760 412 660 388 650 470 582 386 530 460 548 372ZM1260 345 1420 412 1336 398 1310 480 1268 408ZM190 345 340 408 256 396 220 460Z" />
    </svg>
  </div>
);

/** The person's own picture, under just enough of the scene's colour to keep text readable on it. */
const Photo = ({ blob }: { blob: Blob }) => {
  const { scene } = useDb().settings;
  const hour = useNow('minute').getHours(); // "Auto" changes scene with the hour
  const [url, setUrl] = useState('');
  const [wash, setWash] = useState(1);
  useEffect(() => {
    const made = URL.createObjectURL(blob);
    setUrl(made);
    return () => URL.revokeObjectURL(made);
  }, [blob]);
  useEffect(() => {
    let live = true;
    void washFor(blob)
      .then((a) => live && setWash(a))
      .catch(() => live && setWash(0.8));
    return () => {
      live = false;
    };
  }, [blob, scene, hour]);
  useEffect(() => {
    document.documentElement.dataset.photo = '';
    return () => void delete document.documentElement.dataset.photo;
  }, []);
  return (
    <div aria-hidden className="fixed inset-0 -z-10 bg-cover bg-center" style={{ backgroundImage: url && `url(${url})` }}>
      <div className="size-full bg-card" style={{ opacity: wash }} />
    </div>
  );
};

export const Backdrop = () => {
  const { photo } = useDb().settings;
  const [blob, setBlob] = useState<Blob | null>(null);
  useEffect(() => {
    let live = true;
    if (!photo) setBlob(null);
    else
      loadPhoto()
        .then((b) => live && setBlob(b ?? null))
        .catch(() => {});
    return () => {
      live = false;
    };
  }, [photo]);
  return blob ? <Photo blob={blob} /> : <Mountains />;
};
