import {
  CalendarDays,
  Castle,
  Copy,
  Crosshair,
  Crown,
  Flame,
  GitCompare,
  Ghost,
  HeartHandshake,
  Scale,
  ScrollText,
  Shield,
  Shuffle,
  SlidersHorizontal,
  Swords,
  TrendingDown,
  TrendingUp,
  Trophy,
  Wind,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { MODE_META, type ModeId } from '@/features/team-generator/modes';

const ICONS: Record<string, LucideIcon> = {
  scale: Scale,
  shuffle: Shuffle,
  'trending-up': TrendingUp,
  'trending-down': TrendingDown,
  trophy: Trophy,
  ghost: Ghost,
  'git-compare': GitCompare,
  shield: Shield,
  'heart-handshake': HeartHandshake,
  crosshair: Crosshair,
  swords: Swords,
  zap: Zap,
  flame: Flame,
  castle: Castle,
  wind: Wind,
  copy: Copy,
  crown: Crown,
  'calendar-days': CalendarDays,
  'scroll-text': ScrollText,
  'sliders-horizontal': SlidersHorizontal,
};

export function ModeIcon({
  modeId,
  size = 18,
  className,
}: {
  modeId: ModeId;
  size?: number;
  className?: string;
}) {
  const icon = MODE_META.find((m) => m.id === modeId)?.icon ?? 'shuffle';
  const Icon = ICONS[icon] ?? Shuffle;
  return <Icon size={size} className={className} aria-hidden="true" />;
}
