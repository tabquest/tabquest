import type { SavedTab } from '@/storage/records';

export const webTab = (name: string): SavedTab => ({ url: `https://${name}.com`, title: name });

export const titles = (items: { title: string }[]): string[] => items.map((item) => item.title);
