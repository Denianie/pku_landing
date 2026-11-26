# Audio–visual sync & frame-rate report

Measured by `npx playwright test tests/e2e/av-sync.spec.ts` on 2026-11-26 · 5 cinematic spins at 1440×900 (first spin after 2.5 s idle) · production build · Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.8127.18 Safari/537.36 · AudioContext available; sampleRate 48000 Hz.

**Method.** Every sound is scheduled ahead of time on the AudioContext clock from the same timeline the AnimationEngine renders. For each paired event we compare *expected audio output time* (getOutputTimestamp mapping) with *visual presentation time* (rAF timestamp of the frame that drew the change + 16.7 ms).

## Offsets (|audio − visual|)

| events | mean | median | p95 | max | ≤ 50 ms |
|---:|---:|---:|---:|---:|---:|
| 265 | 8.9 ms | 8.6 ms | 16.5 ms | 33.5 ms | 100.0 % |

| event type | n | mean |
|---|---:|---:|
| reel:tick | 150 | 8.8 ms |
| reel:stop | 50 | 8.2 ms |
| pokemon:reveal | 50 | 9.2 ms |
| team:complete | 10 | 12.0 ms |
| spin:complete | 5 | 8.6 ms |

## Frame pacing (per spin)

| run | frames | median Δt | p95 Δt | max Δt | frames > 25 ms |
|---:|---:|---:|---:|---:|---:|
| 1 | 257 | 16.6 ms | 19.3 ms | 52.7 ms | 5 |
| 2 | 263 | 16.7 ms | 21.2 ms | 36.2 ms | 4 |
| 3 | 265 | 16.7 ms | 19.5 ms | 38.2 ms | 6 |
| 4 | 271 | 16.6 ms | 17.7 ms | 21.9 ms | 0 |
| 5 | 268 | 16.6 ms | 18.4 ms | 32.9 ms | 2 |

## Limits

- Headless/automated Chrome on a developer machine; real devices add display and Bluetooth/speaker latency the browser cannot observe.
- `getOutputTimestamp()` is what the engine itself uses, so this verifies scheduling coherence, not acoustic ground truth. A microphone + high-speed-camera test on target devices is still pending (see TASKS.md).
