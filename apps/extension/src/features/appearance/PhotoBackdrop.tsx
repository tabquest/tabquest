import { useEffect, useState } from 'react';
import { useAppState } from '@/storage/useAppState';
import { useNow } from '@/ui/useNow';
import { sceneAt } from './look';
import { washFor } from './photoWash';

const useObjectUrl = (blob: Blob): string => {
  const [url, setUrl] = useState('');
  useEffect(() => {
    const made = URL.createObjectURL(blob);
    setUrl(made);
    return () => URL.revokeObjectURL(made);
  }, [blob]);
  return url;
};

/** Measured again whenever the scene's colours change. */
const useWash = (photo: Blob, drawnScene: string): number => {
  const [wash, setWash] = useState(1);
  // biome-ignore lint/correctness/useExhaustiveDependencies: washFor reads the scene's colours from the page.
  useEffect(() => {
    let isCurrent = true;
    void washFor(photo).then((next) => isCurrent && setWash(next));
    return () => {
      isCurrent = false;
    };
  }, [photo, drawnScene]);
  return wash;
};

/** The person's own picture, under just enough of the scene's colour to keep text readable on it. */
export const PhotoBackdrop = ({ photo }: { photo: Blob }) => {
  const { scene, look } = useAppState().settings;
  const hour = useNow('minute').getHours();
  const url = useObjectUrl(photo);
  const wash = useWash(photo, scene === 'auto' ? sceneAt(hour) : scene);
  useEffect(() => {
    document.documentElement.dataset.photo = '';
    return () => {
      delete document.documentElement.dataset.photo;
    };
  }, []);
  return (
    <div aria-hidden className="fixed inset-0 -z-10 overflow-hidden">
      <div
        // Larger than the window, or the blur would show a pale edge.
        className="absolute -inset-10 bg-cover bg-center"
        style={{ backgroundImage: url && `url(${url})`, filter: `blur(${look.photoBlur}px)` }}
      />
      <div className="absolute inset-0 bg-background" style={{ opacity: wash }} />
    </div>
  );
};
