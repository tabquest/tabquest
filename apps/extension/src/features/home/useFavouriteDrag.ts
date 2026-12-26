import { type DragEvent, useState } from 'react';
import { applyChange } from '@/actions/applyChange';
import { moveFavouriteSite } from '@/domain/favouriteSites';

/** Only accept drops from this list. The dock and its editor use the same ordering. */
export const useFavouriteDrag = () => {
  const [source, setSource] = useState<string | null>(null);
  const [target, setTarget] = useState<string | null>(null);
  const clear = () => {
    setSource(null);
    setTarget(null);
  };
  return (id: string, index: number) => ({
    draggable: true,
    'data-drop': target === id || undefined,
    onDragStart: (event: DragEvent) => {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', id);
      setSource(id);
    },
    onDragOver: (event: DragEvent) => {
      if (!source) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
      setTarget(source === id ? null : id);
    },
    onDrop: (event: DragEvent) => {
      event.preventDefault();
      if (source && source !== id) void applyChange(moveFavouriteSite(source, index));
      clear();
    },
    onDragEnd: clear,
  });
};
