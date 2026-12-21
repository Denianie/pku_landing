import { useEffect, useRef, useState } from 'react';
import { ExternalLink, Pause, Play, Repeat, RotateCcw } from 'lucide-react';
import type { Clip } from '@/features/clips/types';
import { clock, youtubeUrl } from '@/features/clips/select';
import { clips as clipData } from '@/components/clips/data';
import { useLocale } from '@/hooks/useT';
import { format } from '@/i18n';
import { catalog } from '@/services/data';
import { PokemonArtwork } from '@/components/pokemon/PokemonArtwork';
import { nameOf, useCoachT } from '@/components/teams/useCoachT';
import { useClipStore } from './clipStore';
import { embedUrl, useYouTubeClip } from './useYouTubeClip';

/** The Pokémon's clips, one at a time: a still poster until it is pressed, then the broadcast. */
export function ClipDeck({
  clips,
  deck,
  lead,
  autoOpen,
}: {
  clips: readonly Clip[];
  /** Unique name of this deck on the page. */
  deck: string;
  lead?: string;
  /** Not 0: the deck plays its first clip as soon as it mounts (the "watch" buttons remount it). */
  autoOpen?: number;
}) {
  const t = useCoachT();
  const locale = useLocale();
  const c = t.coach.clips;
  const [i, setI] = useState(0);
  const open = useClipStore((s) => s.open);
  const ref = useRef<HTMLDivElement>(null);
  const at = Math.min(i, clips.length - 1);
  const clip = clips[at];

  useEffect(() => {
    if (!autoOpen || !clips[0]) return;
    open(`${deck}:${clips[0].id}`);
    ref.current?.scrollIntoView({ block: 'center' });
    // Only when it mounts: not on a re-render with other clips.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!clip) return null;
  const lang = locale === 'en' ? 'en' : 'es';
  return (
    <div className="clip-deck" ref={ref} data-many={clips.length > 1 || undefined}>
      {lead && <p className="clip-lead">{lead}</p>}
      {clips.length > 1 && (
        <ol className="clip-list" aria-label={c.more}>
          {clips.map((x, k) => (
            <li key={x.id}>
              <button
                type="button"
                className="clip-item"
                data-kind={x.kind}
                aria-pressed={k === at}
                onClick={() => {
                  setI(k);
                  open(`${deck}:${x.id}`);
                }}
              >
                <span className="clip-item-head">
                  <span className="clip-kind" data-kind={x.kind}>
                    {c.kinds[x.kind]}
                  </span>
                  <span className="clip-item-event">
                    {c.eventsShort[x.event]} · {clock(x.end - x.start)}
                  </span>
                </span>
                <span className="clip-item-see">{x.see[lang]}</span>
              </button>
            </li>
          ))}
        </ol>
      )}
      <ClipPlayer key={clip.id} clip={clip} id={`${deck}:${clip.id}`} />
    </div>
  );
}

/** Players on the page, by clip key. */
const mounted = new Map<string, number>();

function ClipPlayer({ clip, id }: { clip: Clip; id: string }) {
  const t = useCoachT();
  const locale = useLocale();
  const c = t.coach.clips;
  const active = useClipStore((s) => s.active === id);
  const open = useClipStore((s) => s.open);
  const lang = locale === 'en' ? 'en' : 'es';
  const name = nameOf(clip.pokemon, locale);
  const match = `${c.events[clip.event]} · ${c.stages[clip.stage]}`;
  const where = `${clip.teams.join(' vs ')}${clip.game ? ` · ${format(c.game, { n: clip.game })}` : ''}`;

  // Leaving the tab or the team closes the frame and frees the connection.
  useEffect(() => {
    mounted.set(id, (mounted.get(id) ?? 0) + 1);
    return () => {
      mounted.set(id, (mounted.get(id) ?? 1) - 1);
      // Deferred: the same clip may be mounting again (a "watch" button, or React's double mount).
      window.setTimeout(() => {
        const s = useClipStore.getState();
        if (!mounted.get(id) && s.active === id) s.open(null);
      });
    };
  }, [id]);

  return (
    <figure className="clip" data-kind={clip.kind} data-active={active || undefined}>
      {active ? (
        <Playing clip={clip} title={`${name} · ${match}`} />
      ) : (
        <>
          <button type="button" className="clip-poster" onClick={() => open(id)}>
            {/* (the name is what it plays, then the visible event, place and length: label-in-name) */}
            <span className="sr-only">{format(c.playLabel, { name, what: clip.see[lang] })} </span>
            <span className="clip-poster-art" aria-hidden="true">
              <PokemonArtwork pokemon={catalog.get(clip.pokemon)} size={132} />
            </span>
            <span className="clip-play" aria-hidden="true">
              <Play size={26} fill="currentColor" />
            </span>
            <span className="clip-poster-text">
              <span className="clip-event">{match}</span>
              <span className="clip-match">{where}</span>
            </span>
            <span className="clip-len">{clock(clip.end - clip.start)}</span>
          </button>
          <ol className="clip-moments" aria-label={c.moments}>
            {clip.moments.map((m) => (
              <li key={m.t}>
                <span className="clip-time">{clock(m.t - clip.start)}</span>
                <span>{m[lang]}</span>
              </li>
            ))}
          </ol>
        </>
      )}
      <figcaption className="clip-caption">
        <span className="clip-kind" data-kind={clip.kind}>
          {c.kinds[clip.kind]}
        </span>
        <strong>{clip.see[lang]}</strong>
        <span className="clip-find" data-color={clip.color}>
          {format(c.find, { name, color: c.colors[clip.color], team: clip.team })}
        </span>
        {clip.confidence === 'medium' && <span className="text-ink-3">{c.medium}</span>}
        <span className="clip-credit">
          {clipData.videos[clip.video]?.channel ?? 'YouTube'} · {c.langs[clip.lang]}
          {clip.replay ? ` · ${c.replay}` : ''}
          {' · '}
          <a href={youtubeUrl(clip)} target="_blank" rel="noopener noreferrer">
            {c.full} <ExternalLink size={12} aria-hidden="true" className="inline" />
          </a>
        </span>
      </figcaption>
    </figure>
  );
}

function Playing({ clip, title }: { clip: Clip; title: string }) {
  const t = useCoachT();
  const locale = useLocale();
  const c = t.coach.clips;
  const lang = locale === 'en' ? 'en' : 'es';
  const frame = useRef<HTMLIFrameElement>(null);
  // The address must not change while it plays: a new one would reload the broadcast.
  const [src] = useState(() => embedUrl(clip.video, clip.start, window.location.origin));
  const p = useYouTubeClip(frame, clip);
  const span = clip.end - clip.start;
  const pos = Math.min(1, Math.max(0, (p.time - clip.start) / span));
  let current = -1;
  clip.moments.forEach((m, i) => {
    if (p.time >= m.t - 0.4) current = i;
  });

  return (
    <>
      <div className="clip-frame">
        <iframe
          key={p.frameKey}
          ref={frame}
          src={src}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
        {p.state === 'loading' && (
          <p className="clip-status" role="status">
            {p.retrying ? c.retrying : c.loading}
          </p>
        )}
      </div>
      {p.state === 'error' ? (
        <div className="clip-error" role="alert">
          <p>{c.errors[p.error]}</p>
          {p.error === 'stuck' && (
            <button type="button" className="clip-btn" onClick={p.retry}>
              <RotateCcw size={16} aria-hidden="true" />
              {c.retry}
            </button>
          )}
          {p.error !== 'gone' && (
            <a href={youtubeUrl(clip)} target="_blank" rel="noopener noreferrer">
              {c.full}
            </a>
          )}
        </div>
      ) : (
        <>
          <div className="clip-progress" aria-hidden="true">
            <span style={{ transform: `scaleX(${pos})` }} />
            {clip.moments.map((m) => (
              <i key={m.t} style={{ left: `${((m.t - clip.start) / span) * 100}%` }} />
            ))}
          </div>
          <div className="clip-controls">
            <button type="button" className="clip-btn" onClick={p.toggle}>
              {p.state === 'playing' ? <Pause size={16} /> : <Play size={16} />}
              {p.state === 'playing' ? c.pause : c.play}
            </button>
            <div className="clip-rates" role="group" aria-label={c.speed}>
              {[0.25, 0.5, 1].map((r) => (
                <button
                  key={r}
                  type="button"
                  className="clip-btn"
                  aria-pressed={p.rate === r}
                  onClick={() => p.setRate(r)}
                >
                  {r.toLocaleString(locale)}×
                </button>
              ))}
            </div>
            <button
              type="button"
              className="clip-btn"
              aria-pressed={p.loop}
              onClick={() => p.setLoop(!p.loop)}
            >
              <Repeat size={16} aria-hidden="true" />
              {c.loop}
            </button>
          </div>
        </>
      )}
      <ol className="clip-moments" aria-label={c.moments}>
        {clip.moments.map((m, i) => (
          <li key={m.t} data-now={i === current || undefined}>
            <button
              type="button"
              onClick={() => p.seek(Math.max(clip.start, m.t - 0.3))}
              aria-label={format(c.goTo, { t: clock(m.t - clip.start), what: m[lang] })}
            >
              <span className="clip-time">{clock(m.t - clip.start)}</span>
              <span>{m[lang]}</span>
            </button>
          </li>
        ))}
      </ol>
    </>
  );
}
