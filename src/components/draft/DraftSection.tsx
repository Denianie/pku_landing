import { Swords } from 'lucide-react';
import { useT } from '@/hooks/useT';
import { LazySection } from './LazySection';

const loadLab = () => import('./DraftLab');

/**
 * Tournament draft section. Only this shell is in the main bundle and the prerendered HTML; the
 * simulator, its engine and its data load when the section nears the viewport, when #draft is
 * opened, or on the button.
 */
export function DraftSection({ page = false }: { page?: boolean }) {
  const t = useT();
  return (
    <LazySection
      id="draft"
      titleId="draft-title"
      load={loadLab}
      labels={{ ...t.draft, openLabel: t.draft.open }}
      icon={<Swords size={16} aria-hidden="true" />}
      page={page}
    />
  );
}
