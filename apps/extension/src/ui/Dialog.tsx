import { Dialog as BaseDialog, type DialogProps } from '@tabquest/ui/dialog';
import { Toasts } from './Toasts';

/** The shared dialog, able to show messages: an open dialog blocks the ones on the page behind it. */
export const Dialog = (props: DialogProps) => <BaseDialog {...props} overlay={<Toasts />} />;
