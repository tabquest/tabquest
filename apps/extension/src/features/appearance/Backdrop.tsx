import { useEffect, useState } from 'react';
import { useAppState } from '@/storage/useAppState';
import { Mountains } from './Mountains';
import { PhotoBackdrop } from './PhotoBackdrop';
import { loadPhoto } from './photoStore';

/** Mountains under the light of this hour, only the sky, or the person's own photo. */
export const Backdrop = () => {
  const { photo: usePhoto, look } = useAppState().settings;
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
      {look.mountains && <Mountains />}
    </div>
  );
};
