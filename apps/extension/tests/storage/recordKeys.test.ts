import { expect, it } from 'vitest';
import { parseRecordKey, recordKey } from '@/storage/recordKeys';

it('reads back the key it wrote, whatever is in the id', () => {
  expect(parseRecordKey(recordKey('note', 'a:b'))).toEqual({ kind: 'note', id: 'a:b' });
});

it.each(['settings', 'meta', 'notes', 'v1:raw', 'other:x', ':x', ''])('"%s" is not a record', (key) => {
  expect(parseRecordKey(key)).toBeNull();
});
