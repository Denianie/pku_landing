import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

/**
 * Drives a youtube-nocookie embed with the player's postMessage protocol: no third-party script is
 * loaded, so the page's CSP only has to allow the frame. Keeps playback inside [start, end].
 */

const ORIGIN = 'https://www.youtube-nocookie.com';

export type ClipState = 'loading' | 'playing' | 'paused' | 'error';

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
  const [time, setTime] = useState(clip.start);
  const [rate, setRateState] = useState(1);
  const [loop, setLoop] = useState(true);
  const loopRef = useRef(true);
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

  useEffect(() => {
    let heard = false;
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
        setState('error');
        return;
      }
      const info = typeof msg.info === 'object' && msg.info ? msg.info : null;
      if (!info) return;
      if (info.playerState === 1) setState('playing');
      else if (info.playerState === 2 || info.playerState === 0) setState('paused');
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
    const giveUp = window.setTimeout(() => {
      if (!heard) setState('error');
    }, 12000);
    return () => {
      window.removeEventListener('message', onMessage);
      window.clearInterval(hello);
      window.clearTimeout(giveUp);
    };
  }, [clip.start, clip.end, frame, seek, send]);

  const setRate = (r: number) => {
    setRateState(r);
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
  return { state, time, rate, setRate, loop, setLoop, seek, toggle };
}
