import { SubPage } from '@/components/layout/SubPage';
import { TeamsSection } from '@/components/teams/TeamsSection';

/** /equipos/ — competitive team finder, solo-top ranking, coach and tournament clips. */
export function TeamsPage() {
  return (
    <SubPage page="teams">
      <TeamsSection page />
    </SubPage>
  );
}
