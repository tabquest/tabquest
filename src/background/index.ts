/**
 * Background worker: reminders, the toolbar badge, right-click saving and address bar search.
 * It cannot read localStorage, so it never runs the v1 move; a new tab or the popup does that.
 *
 * Listeners must be added while this file first runs, or the browser will not wake the worker for them.
 */
import { ext } from '@/platform/browser';
import { db } from '@/storage/store';
import { startAddressBar } from './addressBar';
import { startBadge } from './badge';
import { startContextMenu } from './contextMenu';

if (!ext) throw new Error('The background worker needs the extension API.');

const ready = db.load();
startBadge(ext, ready);
startContextMenu(ext, ready);
startAddressBar(ext, ready);
