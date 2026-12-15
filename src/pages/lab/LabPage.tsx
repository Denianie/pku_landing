import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { rigDirector, type Actor } from '@/features/character-rig/director';
import { MeshActor } from '@/features/character-rig/MeshActor';
import { ReelChoreographer, type Cast } from '@/features/character-rig/choreography';
import { MOVES, type MoveName } from '@/features/character-rig/moves';
import { CHANNELS, LIMITS, type Pose } from '@/features/character-rig/pose';
import { STATES, type RigState } from '@/features/character-rig/states';
import type { RigSprings, RigToggles } from '@/features/character-rig/rig';
import type { SpinSpeed, Timeline, TimelineEvent } from '@/features/animation-engine/timeline';
import { artUrl } from '@/features/asset-manager/AssetManager';
import { SeededRandom } from '@/features/team-generator/SeededRandomGenerator';
import { systemPrefersReducedMotion } from '@/hooks/useReducedMotion';
import { catalog, compositionModel } from '@/services/data';
import { format } from '@/i18n';
import labEs from '@/i18n/locales/lab.es';
import labEn from '@/i18n/locales/lab.en';
import { SimMachine } from './simMachine';

/**
 * /laboratorio/ — developer test bench of the character rig (docs/design/CHARACTER-RIG.md § Lab).
 * Uses the page's real RigDirector, ReelChoreographer and buildTimeline; only the reel strip is
 * simulated (a striped placeholder while a reel "moves").
 */
const SLOTS = 10;
const CARD_LATTICE = { cols: 2, rows: 3 };
const CLOSE_LATTICE = { cols: 3, rows: 5 };
const EVENT_COLOURS: Partial<Record<TimelineEvent['type'], string>> = {
  'spin:start': '#94a3b8',
  'reel:accelerate': '#38bdf8',
  'reel:decelerate': '#f59e0b',
  'reel:stop': '#f97316',
  'pokemon:reveal': '#a3e635',
  'pokemon:accent': '#ffffff',
  'team:complete': '#e879f9',
  'spin:complete': '#94a3b8',
};

const t = typeof navigator !== 'undefined' && navigator.language.startsWith('en') ? labEn : labEs;

function pickCast(seed: string): string[] {
  const pool = catalog
    .enabled()
    .filter((p) => p.thumbnail)
    .map((p) => p.id);
  return new SeededRandom(seed).sample(pool, SLOTS);
}

const urlOf = (id: string) => {
  const p = catalog.get(id);
  return p ? artUrl(p, 'thumb') : null;
};

function loadNatural(url: string): Promise<{ w: number; h: number } | null> {
  const img = new Image();
  img.src = url;
  return img
    .decode()
    .then(() => ({ w: img.naturalWidth, h: img.naturalHeight }))
    .catch(() => null);
}

/** Lattice outline as an SVG path, in the art box's coordinates. */
function latticePath(mesh: MeshActor): string {
  const v = mesh.vertices();
  const { cols, rows } = mesh.spec;
  const { x, y } = mesh.rect();
  const P = (c: number, r: number) => {
    const i = (r * (cols + 1) + c) * 2;
    return `${(v[i]! + x).toFixed(1)},${(v[i + 1]! + y).toFixed(1)}`;
  };
  let d = '';
  for (let r = 0; r <= rows; r++) {
    d += `M${P(0, r)}`;
    for (let c = 1; c <= cols; c++) d += `L${P(c, r)}`;
  }
  for (let c = 0; c <= cols; c++) {
    d += `M${P(c, 0)}`;
    for (let r = 1; r <= rows; r++) d += `L${P(c, r)}`;
  }
  return d;
}

interface Readout {
  state: RigState;
  playing: MoveName[];
  pose: Pose;
  ms: number;
  driven: number;
  running: boolean;
  time: number;
}

export function LabPage() {
  const [seed, setSeed] = useState('lab');
  const cast = useMemo(() => pickCast(seed), [seed]);
  const castIds = useRef(cast);
  useEffect(() => {
    castIds.current = cast;
  }, [cast]);
  const [selected, setSelected] = useState(2);
  const [spinSpeed, setSpinSpeed] = useState<SpinSpeed>('cinematic');
  const [speed, setSpeed] = useState(1);
  const [paused, setPaused] = useState(false);
  const [intensity, setIntensity] = useState(1);
  const [reach, setReach] = useState(0.55);
  const [stepped, setStepped] = useState(false);
  const [showLattice, setShowLattice] = useState(true);
  const [toggles, setToggles] = useState<RigToggles>({ ...rigDirector.settings.toggles });
  const [springs, setSprings] = useState<RigSprings>(
    JSON.parse(JSON.stringify(rigDirector.settings.springs)) as RigSprings,
  );
  const [target, setTarget] = useState<'selected' | 'all'>('selected');
  const [moving, setMoving] = useState<boolean[]>(() => Array(SLOTS).fill(false));
  const [readout, setReadout] = useState<Readout | null>(null);
  const [beforeKey, setBeforeKey] = useState(0);

  const stageRef = useRef<HTMLDivElement>(null);
  const hostRefs = useRef<(HTMLDivElement | null)[]>([]);
  const closeRef = useRef<HTMLDivElement>(null);
  const overlayRefs = useRef<(SVGPathElement | null)[]>([]);
  const closeOverlay = useRef<SVGPathElement>(null);
  const actors = useRef<(Actor | null)[]>(Array(SLOTS).fill(null));
  const close = useRef<Actor | null>(null);
  const movingRef = useRef<boolean[]>(Array(SLOTS).fill(false));
  const sim = useRef<SimMachine | null>(null);
  const choreo = useRef<ReelChoreographer | null>(null);
  const reachRef = useRef(0.55);
  const selectedRef = useRef(selected);
  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);
  /** The timeline on screen (state: the bar re-renders when a spin starts). */
  const [tl, setTl] = useState<Timeline | null>(null);

  /* settings → director */
  useEffect(() => {
    const s = rigDirector.settings;
    s.intensity = intensity;
    s.toggles = { ...toggles };
    s.springs = JSON.parse(JSON.stringify(springs)) as RigSprings;
    rigDirector.stepped = stepped;
    rigDirector.speed = paused ? 0 : speed;
    reachRef.current = reach;
    for (const a of actors.current) if (a) a.rig.reach = reach;
    rigDirector.touchSettings();
  }, [intensity, toggles, springs, stepped, speed, paused, reach]);

  /* the ten cards: real MeshActors under the real director */
  useEffect(() => {
    const made: { actor: Actor; art: HTMLElement }[] = [];
    let alive = true;
    cast.forEach((id, i) => {
      const host = hostRefs.current[i];
      const url = urlOf(id);
      if (!host || !url) return;
      const art = document.createElement('div');
      art.className = 'rig-art';
      host.prepend(art);
      const mesh = new MeshActor(art, CARD_LATTICE);
      const actor = rigDirector.add(`lab:${i}`, mesh, 1000 + i);
      actor.rig.reach = reachRef.current;
      actors.current[i] = actor;
      made.push({ actor, art });
      void loadNatural(url).then((n) => {
        if (!alive) return;
        const r = host.getBoundingClientRect();
        mesh.resize(r.width * 0.88, r.height * 0.8);
        mesh.setImage(url, n);
        rigDirector.setActive(actor, !movingRef.current[i]);
      });
    });
    return () => {
      alive = false;
      for (const { actor, art } of made) {
        rigDirector.remove(actor.key);
        actor.mesh.dispose();
        art.remove();
      }
      actors.current = Array(SLOTS).fill(null);
    };
  }, [cast]);

  /* the close-up of the chosen Pokémon (hero-sized lattice) */
  const closeId = cast[selected] ?? cast[0]!;
  useEffect(() => {
    const host = closeRef.current;
    const url = urlOf(closeId);
    if (!host || !url) return;
    let alive = true;
    const art = document.createElement('div');
    art.className = 'rig-art lab-close-art';
    host.prepend(art);
    const mesh = new MeshActor(art, CLOSE_LATTICE);
    const actor = rigDirector.add('lab:close', mesh, 77);
    close.current = actor;
    void loadNatural(url).then((n) => {
      if (!alive) return;
      const r = host.getBoundingClientRect();
      mesh.resize(r.width, r.height);
      mesh.setImage(url, n);
      rigDirector.setActive(actor, true);
    });
    return () => {
      alive = false;
      rigDirector.remove(actor.key);
      mesh.dispose();
      art.remove();
      close.current = null;
    };
  }, [closeId]);

  /* choreography + simulated machine */
  useEffect(() => {
    const centres = () => {
      const base = stageRef.current?.getBoundingClientRect();
      return hostRefs.current.map((h) => {
        if (!h || !base) return null;
        const r = h.getBoundingClientRect();
        return { x: r.left - base.left + r.width / 2, y: r.top - base.top + r.height / 2 };
      });
    };
    const castApi: Cast = {
      slots: SLOTS,
      rig: (s) => {
        const a = actors.current[s];
        return a?.active ? a.rig : null;
      },
      centre: (s) => centres()[s] ?? null,
      // the lab has no lineup: each Pokémon's main functional role and its strength from the model
      role: (s) => compositionModel?.profile(castIds.current[s] ?? '')?.primary ?? null,
      power: (s) => compositionModel?.profile(castIds.current[s] ?? '')?.power ?? null,
    };
    const c = new ReelChoreographer(castApi);
    choreo.current = c;
    const setMove = (i: number, on: boolean) => {
      movingRef.current[i] = on;
      setMoving([...movingRef.current]);
      const a = actors.current[i];
      if (a && a.mesh.ready()) rigDirector.setActive(a, !on);
    };
    const m = new SimMachine((ev) => {
      if (ev.type === 'reel:accelerate' && ev.reel !== undefined) setMove(ev.reel, true);
      if (ev.type === 'pokemon:reveal' && ev.reel !== undefined) {
        setMove(ev.reel, false);
        if (ev.reel === selectedRef.current && !ev.skipped) setBeforeKey((k) => k + 1);
      }
      if (ev.type === 'spin:skip' || ev.type === 'spin:complete')
        for (let i = 0; i < SLOTS; i++) if (movingRef.current[i]) setMove(i, false);
      c.onEvent(ev);
      // the close-up behaves like the stage's hero
      const h = close.current?.rig;
      if (h && !ev.skipped) {
        if (ev.type === 'spin:start') {
          h.setState('watch');
          h.play('hop');
          h.look(0, 1, 1);
        } else if (ev.type === 'pokemon:accent') h.play('startle', { gain: 0.6 });
        else if (ev.type === 'spin:complete') {
          h.setState('idle');
          h.lookAway();
          h.play('cheer', { delay: 0.2 });
        }
      }
      rigDirector.wake();
    });
    sim.current = m;
    // dt is already scaled by the director's speed (and 0 while paused): one clock for both
    const off = rigDirector.onFrame((dt) => m.advance(dt));
    return () => {
      off();
      sim.current = null;
      choreo.current = null;
    };
  }, []);

  /* lattice overlay + read-outs */
  useEffect(() => {
    const off = rigDirector.onFrame(() => {
      if (!showLattice) return;
      actors.current.forEach((a, i) => {
        const el = overlayRefs.current[i];
        if (el) el.setAttribute('d', a?.active && i === selected ? latticePath(a.mesh) : '');
      });
      const c = close.current;
      if (c && closeOverlay.current) closeOverlay.current.setAttribute('d', latticePath(c.mesh));
    });
    const id = window.setInterval(() => {
      const a = actors.current[selected];
      const rig = a?.active ? a.rig : close.current?.rig;
      if (!rig) return;
      setReadout({
        state: rig.state,
        playing: rig.playing(),
        pose: { ...rig.pose },
        ms: rigDirector.stats.jsMs,
        driven: rigDirector.stats.driven,
        running: rigDirector.stats.running,
        time: sim.current?.time ?? 0,
      });
    }, 120);
    if (!showLattice) {
      overlayRefs.current.forEach((el) => el?.setAttribute('d', ''));
      closeOverlay.current?.setAttribute('d', '');
    }
    return () => {
      off();
      window.clearInterval(id);
    };
  }, [selected, showLattice]);

  /* keep the director awake while the lab is open (the budget governor stays off here: the lab is
     for testing, also on slow machines) */
  useEffect(() => {
    rigDirector.adaptive = false;
    const id = window.setInterval(() => rigDirector.wake(), 4000);
    rigDirector.wake();
    return () => window.clearInterval(id);
  }, []);

  const targets = useCallback((): Actor[] => {
    const list = target === 'all' ? actors.current : [actors.current[selected] ?? null];
    return [...list, close.current].filter((a): a is Actor => !!a && a.active);
  }, [target, selected]);

  const play = (name: MoveName, dir = 1) => {
    for (const a of targets()) a.rig.play(name, { dir });
    if (name === 'pop' || name === 'power') setBeforeKey((k) => k + 1);
    rigDirector.wake();
  };
  const setState = (s: RigState) => {
    for (const a of targets()) a.rig.setState(s);
    rigDirector.wake();
  };
  const fire = (ev: TimelineEvent) => {
    choreo.current?.onEvent(ev);
    rigDirector.wake();
  };
  const team = selected < 5 ? 'purple' : 'orange';
  const startSpin = (opts: { speed: SpinSpeed; reels?: number[]; accent?: number | null }) => {
    const m = sim.current;
    if (!m) return;
    m.start(opts);
    setTl(m.timeline);
    rigDirector.wake();
  };

  const onClosePointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height * 0.4);
    const s = r.width * 0.7;
    close.current?.rig.look(dx / (Math.abs(dx) + s), (dy / (Math.abs(dy) + s)) * 0.8, 0.9);
    rigDirector.wake();
  };

  const time = readout?.time ?? 0;
  const closeUrl = urlOf(closeId);
  const lang = t === labEn ? 'en' : 'es';

  return (
    <main className="lab">
      <header className="lab-head">
        <h1>{t.title}</h1>
        <p>{t.intro}</p>
        {systemPrefersReducedMotion() && <p className="lab-note">{t.reducedMotion}</p>}
        <a href="/">{t.back}</a>
      </header>

      <section className="lab-panel lab-machine" aria-labelledby="lab-machine">
        <h2 id="lab-machine">{t.machine}</h2>
        <div className="lab-bar">
          <button type="button" onClick={() => startSpin({ speed: spinSpeed, accent: selected })}>
            {t.spin}
          </button>
          <button type="button" onClick={() => startSpin({ speed: 'fast', reels: [selected] })}>
            {t.reroll}
          </button>
          <button type="button" onClick={() => setPaused((p) => !p)} aria-pressed={paused}>
            {paused ? t.resume : t.pause}
          </button>
          <button
            type="button"
            onClick={() => {
              sim.current?.skip();
              for (const a of [...actors.current, close.current]) a?.rig.snapToRest();
            }}
          >
            {t.restart}
          </button>
          <button type="button" onClick={() => setSeed(String(Math.random()))}>
            {t.shuffle}
          </button>
          <label>
            {t.spinSpeed}{' '}
            <select value={spinSpeed} onChange={(e) => setSpinSpeed(e.target.value as SpinSpeed)}>
              <option value="cinematic">{t.cinematic}</option>
              <option value="fast">{t.fast}</option>
            </select>
          </label>
          <label>
            {t.speed} {speed.toFixed(2)}×
            <input
              type="range"
              min={0.1}
              max={2}
              step={0.05}
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
            />
          </label>
        </div>
        <div className="lab-stage" ref={stageRef}>
          {cast.map((id, i) => (
            <button
              type="button"
              key={`${seed}:${i}`}
              className="lab-card"
              data-team={i < 5 ? 'purple' : 'orange'}
              data-selected={i === selected || undefined}
              data-moving={moving[i] || undefined}
              onClick={() => setSelected(i)}
              aria-label={`${format(t.reelLabel, { n: i + 1 })}: ${catalog.displayName(id, lang)}`}
            >
              <div
                className="lab-window"
                ref={(el) => {
                  hostRefs.current[i] = el;
                }}
              >
                <svg className="lab-lattice" aria-hidden="true">
                  <path
                    ref={(el) => {
                      overlayRefs.current[i] = el;
                    }}
                  />
                </svg>
                {moving[i] && <span className="lab-strip" aria-label={t.spinning} />}
              </div>
              <span className="lab-card-name">{catalog.displayName(id, lang)}</span>
            </button>
          ))}
        </div>
        <p className="lab-hint">{t.machineHint}</p>
        <div className="lab-timeline" aria-hidden="true">
          {tl?.events
            .filter((e) => e.type !== 'reel:tick' && EVENT_COLOURS[e.type])
            .map((e, i) => (
              <span
                key={i}
                className="lab-mark"
                title={`${e.type}${e.reel !== undefined ? ` #${e.reel + 1}` : ''} @ ${e.at.toFixed(2)} s`}
                style={
                  {
                    left: `${(e.at / tl.duration) * 100}%`,
                    background: EVENT_COLOURS[e.type],
                  } as CSSProperties
                }
              />
            ))}
          {tl && (
            <span
              className="lab-playhead"
              style={{ left: `${Math.min(100, (time / tl.duration) * 100)}%` }}
            />
          )}
        </div>
        <p className="lab-hint">
          {t.time}: {time.toFixed(2)} s {tl ? `/ ${tl.duration.toFixed(2)} s` : ''}
        </p>
      </section>

      <section className="lab-panel" aria-labelledby="lab-close">
        <h2 id="lab-close">{t.compare}</h2>
        <div className="lab-compare">
          <figure>
            <div className="lab-closeup lab-before" key={beforeKey}>
              {closeUrl && <img src={closeUrl} alt="" />}
            </div>
            <figcaption>{t.before}</figcaption>
          </figure>
          <figure>
            <div
              className="lab-closeup"
              ref={closeRef}
              onPointerMove={onClosePointer}
              onPointerLeave={() => close.current?.rig.lookAway()}
            >
              <svg className="lab-lattice" aria-hidden="true">
                <path ref={closeOverlay} />
              </svg>
            </div>
            <figcaption>{t.after}</figcaption>
          </figure>
        </div>
        <p className="lab-hint">{t.closeUpHint}</p>
      </section>

      <section className="lab-panel" aria-labelledby="lab-triggers">
        <h2 id="lab-triggers">{t.triggers}</h2>
        <div className="lab-bar">
          <span>{t.target}:</span>
          <label>
            <input
              type="radio"
              checked={target === 'selected'}
              onChange={() => setTarget('selected')}
            />{' '}
            {t.selected} ({selected + 1})
          </label>
          <label>
            <input type="radio" checked={target === 'all'} onChange={() => setTarget('all')} />{' '}
            {t.everyone}
          </label>
        </div>
        <h3>{t.moves}</h3>
        <div className="lab-bar">
          {(Object.keys(MOVES) as MoveName[]).map((name) =>
            name === 'flinch' ? (
              <span key={name}>
                <button type="button" onClick={() => play('flinch', -1)}>
                  flinch ←
                </button>
                <button type="button" onClick={() => play('flinch', 1)}>
                  flinch →
                </button>
              </span>
            ) : (
              <button type="button" key={name} onClick={() => play(name)}>
                {name}
              </button>
            ),
          )}
        </div>
        <h3>{t.states}</h3>
        <div className="lab-bar">
          {(Object.keys(STATES) as RigState[]).map((s) => (
            <button
              type="button"
              key={s}
              onClick={() => setState(s)}
              aria-pressed={readout?.state === s}
            >
              {s}
            </button>
          ))}
        </div>
        <h3>{t.events}</h3>
        <div className="lab-bar">
          <button type="button" onClick={() => fire({ type: 'spin:start', at: 0.01 })}>
            spin:start
          </button>
          <button
            type="button"
            onClick={() => fire({ type: 'reel:decelerate', at: 2, reel: selected })}
          >
            reel:decelerate #{selected + 1}
          </button>
          <button
            type="button"
            onClick={() => fire({ type: 'pokemon:reveal', at: 3.3, reel: selected })}
          >
            pokemon:reveal #{selected + 1}
          </button>
          <button
            type="button"
            onClick={() => fire({ type: 'pokemon:accent', at: 3.3, reel: selected })}
          >
            pokemon:accent #{selected + 1}
          </button>
          <button type="button" onClick={() => fire({ type: 'team:complete', at: 3.6, team })}>
            team:complete ({team})
          </button>
          <button type="button" onClick={() => fire({ type: 'spin:complete', at: 4 })}>
            spin:complete
          </button>
        </div>
      </section>

      <section className="lab-panel" aria-labelledby="lab-controls">
        <h2 id="lab-controls">{t.controls}</h2>
        <div className="lab-grid">
          <label>
            {t.intensity} {intensity.toFixed(2)}
            <input
              type="range"
              min={0}
              max={2}
              step={0.05}
              value={intensity}
              onChange={(e) => setIntensity(Number(e.target.value))}
            />
          </label>
          <label>
            {t.reach} {reach.toFixed(2)}
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={reach}
              onChange={(e) => setReach(Number(e.target.value))}
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={stepped}
              onChange={(e) => setStepped(e.target.checked)}
            />{' '}
            {t.stepped}
          </label>
          <label>
            <input
              type="checkbox"
              checked={showLattice}
              onChange={(e) => setShowLattice(e.target.checked)}
            />{' '}
            {t.lattice}
          </label>
        </div>
        <h3>{t.layers}</h3>
        <div className="lab-grid">
          {(Object.keys(toggles) as (keyof RigToggles)[]).map((k) => (
            <label key={k}>
              <input
                type="checkbox"
                checked={toggles[k]}
                onChange={(e) => setToggles({ ...toggles, [k]: e.target.checked })}
              />{' '}
              {t.toggles[k]}
            </label>
          ))}
        </div>
        <h3>{t.springs}</h3>
        <div className="lab-springs">
          {(Object.keys(springs) as (keyof RigSprings)[]).map((k) => (
            <fieldset key={k}>
              <legend>{t.springNames[k]}</legend>
              {(['f', 'z', 'r'] as const).map((p) => (
                <label key={p}>
                  {p} {springs[k][p].toFixed(2)}
                  <input
                    type="range"
                    min={p === 'f' ? 0.3 : p === 'z' ? 0 : -2}
                    max={p === 'f' ? 8 : p === 'z' ? 1.5 : 3}
                    step={0.05}
                    value={springs[k][p]}
                    onChange={(e) =>
                      setSprings({
                        ...springs,
                        [k]: { ...springs[k], [p]: Number(e.target.value) },
                      })
                    }
                  />
                </label>
              ))}
            </fieldset>
          ))}
        </div>
      </section>

      <section className="lab-panel" aria-labelledby="lab-inspector">
        <h2 id="lab-inspector">{t.inspector}</h2>
        {readout && (
          <>
            <p>
              {t.state}: <b>{readout.state}</b> · {t.playing}:{' '}
              <b>{readout.playing.join(', ') || t.none}</b>
            </p>
            <p>
              {t.perf}:{' '}
              {format(t.perfLine, {
                ms: readout.ms.toFixed(3),
                n: readout.driven,
                state: readout.running ? t.running : t.sleeping,
              })}
            </p>
            <h3>{t.channels}</h3>
            <div className="lab-channels">
              {CHANNELS.map((k) => {
                const v = readout.pose[k] / LIMITS[k];
                return (
                  <div key={k} className="lab-channel">
                    <span>{k}</span>
                    <span className="lab-meter">
                      <span
                        style={{
                          left: `${50 + Math.min(0, v) * 50}%`,
                          width: `${Math.abs(v) * 50}%`,
                        }}
                      />
                    </span>
                    <code>{readout.pose[k].toFixed(3)}</code>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>
    </main>
  );
}
