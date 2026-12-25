import { useEffect, useState } from 'react';
import { useAppState } from '@/storage/useAppState';
import { sceneAt } from './look';
import { Mountains } from './Mountains';
import { PhotoBackdrop } from './PhotoBackdrop';
import { loadPhoto } from './photoStore';

/** Mountains under the light of this hour, only the sky, or the person's own photo. */
export const Backdrop = ({ hour }: { hour: number }) => {
  const { photo: usePhoto, look, scene } = useAppState().settings;
  const light = scene === 'auto' ? sceneAt(hour) : scene;
  const [photo, setPhoto] = useState<Blob | null>(null);
  useEffect(() => {
    let isCurrent = true;
    if (!usePhoto) setPhoto(null);
    else
      loadPhoto()
        .then((saved) => isCurrent && setPhoto(saved ?? null))
        .catch(() => {}); // The sky is a fine answer.
    return () => {
      isCurrent = false;
    };
  }, [usePhoto]);
  if (photo) return <PhotoBackdrop photo={photo} />;
  return (
    <div aria-hidden className="fixed inset-0 -z-10" style={{ background: 'var(--sky)' }}>
      {look.mountains && (
        <>
          <div className="sky-light" data-light={light} />
          <Mountains />
        </>
      )}
    </div>
  );
};
