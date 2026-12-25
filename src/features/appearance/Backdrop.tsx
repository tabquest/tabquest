import { useEffect, useState } from 'react';
import { useAppState } from '@/storage/useAppState';
import { Mountains } from './Mountains';
import { PhotoBackdrop } from './PhotoBackdrop';
import { loadPhoto } from './photoStore';

export const Backdrop = () => {
  const { photo: usePhoto } = useAppState().settings;
  const [photo, setPhoto] = useState<Blob | null>(null);
  useEffect(() => {
    let isCurrent = true;
    if (!usePhoto) setPhoto(null);
    else
      loadPhoto()
        .then((saved) => isCurrent && setPhoto(saved ?? null))
        .catch(() => {}); // The mountains are a fine answer.
    return () => {
      isCurrent = false;
    };
  }, [usePhoto]);
  return photo ? <PhotoBackdrop photo={photo} /> : <Mountains />;
};
