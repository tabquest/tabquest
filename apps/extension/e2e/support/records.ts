/** Stored records as version 2 writes them. */
const base = (id: string) => ({ id, createdAt: Date.now(), updatedAt: Date.now() });

/** YYYY-MM-DDTHH:mm in local time, `minutes` from now. */
export const localTimeIn = (minutes: number): string => {
  const at = new Date(Date.now() + minutes * 60_000);
  return new Date(at.getTime() - at.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

export const makeTask = (id: string, fields: object) => ({
  ...base(id),
  title: id,
  listId: null,
  due: null,
  doneAt: null,
  reminded: false,
  ...fields,
});

export const makeQuest = (id: string, fields: object) => ({
  ...base(id),
  title: id,
  status: 'active',
  rank: 0,
  tabs: [],
  steps: [],
  note: '',
  doneAt: null,
  resumes: [],
  ...fields,
});

export const makeLink = (id: string, fields: object) => ({
  ...base(id),
  title: id,
  url: `https://${id}.example`,
  tags: [],
  collectionId: null,
  pinned: false,
  ...fields,
});
