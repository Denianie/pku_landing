import { LazyMotion, domAnimation } from 'motion/react';
import { GameModeModal } from '@/components/modes/GameModeModal';
import { SettingsModal } from '@/components/settings/SettingsModal';
import { HistoryPanel, FavoritesPanel } from '@/components/feedback/LibraryPanels';
import { ShareModal } from '@/components/feedback/ShareModal';
import { BansModal, InfoModal, StatsModal } from '@/components/settings/MiscModals';
import { CardActionsSheet } from '@/components/pokemon/CardActionsSheet';
import { BalanceExplainer } from '@/components/teams/BalanceExplainer';

/** Every dialog, code-split out of the critical path (loaded on idle or on first open). */
export default function Panels() {
  return (
    <LazyMotion features={domAnimation} strict>
      <GameModeModal />
      <SettingsModal />
      <HistoryPanel />
      <FavoritesPanel />
      <ShareModal />
      <BansModal />
      <StatsModal />
      <InfoModal />
      <CardActionsSheet />
      <BalanceExplainer />
    </LazyMotion>
  );
}
