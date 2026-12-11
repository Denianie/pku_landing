import { useT } from '@/hooks/useT';
import { Users } from 'lucide-react';
import { LazySection } from '@/components/draft/LazySection';

const loadLab = () => import('./TeamsLab');

/** Competitive teams + coach: shell only; the finder, its worker and the texts load on demand. */
export function TeamsSection({ page = false }: { page?: boolean }) {
  const t = useT();
  return (
    <LazySection
      id="equipos"
      titleId="teams-title"
      load={loadLab}
      labels={{ ...t.trainer, openLabel: t.trainer.open }}
      icon={<Users size={16} aria-hidden="true" />}
      page={page}
    />
  );
}
