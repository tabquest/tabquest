import { Badge } from '@tabquest/ui/badge';
import { type Feature, isNewFeature } from '@/domain/newFeatures';
import { useAppState } from '@/storage/useAppState';

/** Shown for a week after something new arrives, or until it is used. */
export const NewMark = ({ feature }: { feature: Feature }) =>
  isNewFeature(useAppState().meta, feature) ? <Badge>New</Badge> : null;
