import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

/**
 * Drives a youtube-nocookie embed with the player's postMessage protocol: no third-party script is
 * loaded, so the page's CSP only has to allow the frame. Keeps playback inside [start, end].
 */

const ORIGIN = 'https://www.youtube-nocookie.com';

export type ClipState = 'loading' | 'playing' | 'paused' | 'error';
/** Why a clip did not open: the page's address, the broadcast itself, or YouTube not answering. */
export type ClipError = 'address' | 'blocked' | 'gone' | 'stuck';

/**
 * How long each try may take to start. About one start in eight gets stuck on YouTube's side (it keeps
 * polling for media that never comes) and a new player fixes it.
 */
export const START_WAIT = [6000, 8000, 10000] as const;

/** An address made of numbers (IPv4, or IPv6 as `location.hostname` writes it). */
export const isIpHost = (host: string) => /^(\d{1,3}\.){3}\d{1,3}$|^\[/.test(host);

/** The player's error codes: 100 gone, 101 / 150 / 153 embedding refused; the rest may be temporary. */
export function errorReason(code: unknown, host: string): ClipError {
  if (code === 100) return 'gone';
  // YouTube refuses many broadcasts when the page has a bare IP address, and plays them on a name.
  if (code === 101 || code === 150 || code === 153) return isIpHost(host) ? 'address' : 'blocked';
  return 'stuck';
}

export function embedUrl(video: string, start: number, origin: string): string {
  const q = new URLSearchParams({
    enablejsapi: '1',
    autoplay: '1',
    mute: '1',
    playsinline: '1',
    rel: '0',
    iv_load_policy: '3',
    start: String(Math.max(0, Math.floor(start))),
    origin,
  });
  return `${ORIGIN}/embed/${video}?${q.toString()}`;
}

/** Where to go when the playhead is at `t`: nothing, back to the start, or stop at the end. */
export function boundary(
  t: number,
  start: number,
  end: number,
  loop: boolean,
): 'ok' | 'restart' | 'stop' {
  if (t >= end) return loop ? 'restart' : 'stop';
  if (t < start - 3) return 'restart';
  return 'ok';
}

interface Info {
  currentTime?: number;
  playerState?: number;
}

export function useYouTubeClip(
  frame: RefObject<HTMLIFrameElement | null>,
  clip: { start: number; end: number },
) {
  const [state, setState] = useState<ClipState>('loading');
  const [error, setError] = useState<ClipError>('stuck');
  // Each try is a new frame (`id` is its React key); `auto` counts the tries since the last press.
  const [run, setRun] = useState({ id: 0, auto: 0 });
  const [time, setTime] = useState(clip.start);
  const [rate, setRateState] = useState(1);
  const [loop, setLoop] = useState(true);
  const loopRef = useRef(true);
  const rateRef = useRef(1);
  // A seek takes a moment to land: ignore the old playhead meanwhile.
  const seeking = useRef(0);
  const stopped = useRef(false);

  const send = useCallback(
    (func: string, args: unknown[] = []) =>
      frame.current?.contentWindow?.postMessage(
        JSON.stringify({ event: 'command', func, args }),
        ORIGIN,
      ),
    [frame],
  );
  const seek = useCallback(
    (t: number) => {
      seeking.current = Date.now();
      stopped.current = false;
      setTime(t);
      send('seekTo', [t, true]);
      send('playVideo');
    },
    [send],
  );

  useEffect(() => {
    loopRef.current = loop;
  }, [loop]);

  const reopen = useCallback(
    (auto: number) => {
      setState('loading');
      setTime(clip.start);
      setRun((r) => ({ id: r.id + 1, auto }));
    },
    [clip.start],
  );

  useEffect(() => {
    let heard = false;
    let started = false;
    let timer = 0;
    const fail = (reason: ClipError) => {
      window.clearTimeout(timer);
      if (reason === 'stuck' && run.auto < START_WAIT.length - 1) {
        reopen(run.auto + 1);
        return;
      }
      setError(reason);
      setState('error');
    };
    const watch = () => {
      // A hidden tab does not play: wait until somebody is looking.
      timer = window.setTimeout(
        () => (document.hidden ? watch() : fail('stuck')),
        START_WAIT[run.auto],
      );
    };
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== ORIGIN || e.source !== frame.current?.contentWindow) return;
      let msg: { event?: string; info?: Info | number };
      try {
        msg = JSON.parse(String(e.data)) as typeof msg;
      } catch {
        return;
      }
      heard = true;
      if (msg.event === 'onError') {
        fail(errorReason(msg.info, window.location.hostname));
        return;
      }
      const info = typeof msg.info === 'object' && msg.info ? msg.info : null;
      if (!info) return;
      if (info.playerState === 1) {
        if (!started && rateRef.current !== 1) send('setPlaybackRate', [rateRef.current]);
        started = true;
        window.clearTimeout(timer);
        setState('playing');
      } else if (info.playerState === 2 || info.playerState === 0) {
        window.clearTimeout(timer);
        setState('paused');
      }
      const t = info.currentTime;
      if (typeof t !== 'number' || Date.now() - seeking.current < 900) return;
      setTime(t);
      const move = boundary(t, clip.start, clip.end, loopRef.current);
      if (move === 'restart') seek(clip.start);
      else if (move === 'stop' && !stopped.current) {
        stopped.current = true;
        send('pauseVideo');
      }
    };
    window.addEventListener('message', onMessage);
    // The player answers once it has been told somebody is listening.
    const hello = window.setInterval(() => {
      if (heard) return;
      frame.current?.contentWindow?.postMessage(
        JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }),
        ORIGIN,
      );
    }, 400);
    watch();
    return () => {
      window.removeEventListener('message', onMessage);
      window.clearInterval(hello);
      window.clearTimeout(timer);
    };
  }, [clip.start, clip.end, frame, reopen, run, seek, send]);

  const setRate = (r: number) => {
    setRateState(r);
    rateRef.current = r;
    send('setPlaybackRate', [r]);
  };
  const toggle = () => {
    if (state === 'playing') send('pauseVideo');
    else if (time >= clip.end - 0.3) seek(clip.start);
    else {
      stopped.current = false;
      send('playVideo');
    }
  };
  return {
    state,
    error,
    /** React key of the frame, and whether this is an automatic new try. */
    frameKey: run.id,
    retrying: run.auto > 0,
    retry: () => reopen(0),
    time,
    rate,
    setRate,
    loop,
    setLoop,
    seek,
    toggle,
  };
}
