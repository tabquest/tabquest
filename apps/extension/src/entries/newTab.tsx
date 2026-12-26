import { mountPage } from '@/app/mountPage';
import { NewTabPage } from '@/features/home/NewTabPage';

void mountPage((migrationProblem) => <NewTabPage migrationProblem={migrationProblem} />);
