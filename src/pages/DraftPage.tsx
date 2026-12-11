import { SubPage } from '@/components/layout/SubPage';
import { DraftSection } from '@/components/draft/DraftSection';

/** /draft/ — tournament draft and counterpick simulator (Aeos Crown 2027). */
export function DraftPage() {
  return (
    <SubPage page="draft">
      <DraftSection page />
    </SubPage>
  );
}
