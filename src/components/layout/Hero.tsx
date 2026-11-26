import { useT } from '@/hooks/useT';

export function Hero() {
  const t = useT();
  return (
    <section
      className="mx-auto max-w-[760px] px-2 pt-6 text-center sm:pt-8"
      aria-labelledby="hero-title"
    >
      <h1 id="hero-title" className="font-display font-bold tracking-[-0.02em] text-ink">
        <span className="block text-[clamp(30px,6.4vw,52px)] leading-[1.02]">{t.hero.line1}</span>
        <span className="mt-1 block text-[clamp(20px,3.6vw,30px)] font-medium leading-[1.15] text-ink-2">
          {t.hero.line2}
        </span>
      </h1>
      <p className="mt-3 font-display text-[13px] font-semibold uppercase tracking-[0.18em] text-purple-hi sm:text-[14px]">
        {t.hero.tagline}
      </p>
      <p className="mx-auto mt-2 max-w-[56ch] text-[14px] leading-relaxed text-ink-2 sm:text-[15px]">
        {t.hero.description}
      </p>
    </section>
  );
}
