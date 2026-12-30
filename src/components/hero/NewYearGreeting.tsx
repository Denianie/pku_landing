import { useEffect, useState, type ComponentType } from 'react';
import { useSpin } from '@/stores/spinStore';
import { useUi } from '@/stores/uiStore';
import { markGreeted, setGreetingPending, wantsGreeting } from './greeting';
import { cardReady } from './cardArt';

/**
 * Brings the New Year card to whoever enters (greeting.ts says when). The card, its pictures and
 * its lettering are a chunk of their own, loaded after the page is usable; it opens once everything
 * in it is ready, and not at all if the visitor has already started something.
 */
export function NewYearGreeting() {
  const [Card, setCard] = useState<ComponentType | null>(null);
  useEffect(() => {
    if (!wantsGreeting()) return;
    let gone = false;
    setGreetingPending(true);
    // (its pictures come along with its code, not after it)
    void Promise.all([import('./NewYearCard'), cardReady()])
      .then(([{ NewYearCard }]) => {
        const ui = useUi.getState();
        const spin = useSpin.getState();
        if (gone || ui.panel || ui.cardActions || spin.busy) return;
        markGreeted();
        ui.open('greeting');
        setCard(() => NewYearCard);
      })
      .catch(() => undefined) // offline: the page goes on without it
      .finally(() => setGreetingPending(false));
    return () => {
      gone = true;
      setGreetingPending(false);
    };
  }, []);
  return Card && <Card />;
}
