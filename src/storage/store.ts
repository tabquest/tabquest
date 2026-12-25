import { openArea } from './area';
import { Database } from './database';

/** The one database each page and the background worker use. */
export const db = new Database(openArea());
