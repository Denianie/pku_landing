# Audio–visual sync & frame-rate report

Measured by `npx playwright test tests/e2e/av-sync.spec.ts` on 2026-12-17 · 5 cinematic spins at 1440×900 (first spin after 2.5 s idle) · production build · Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.8127.18 Safari/537.36 · AudioContext available; sampleRate 48000 Hz.

**Method.** Every sound is scheduled ahead of time on the AudioContext clock from the same timeline the AnimationEngine renders. For each paired event we compare *expected audio output time* (getOutputTimestamp mapping) with *visual presentation time* (rAF timestamp of the frame that drew the change + 16.7 ms).

## Offsets (|audio − visual|)

| events | mean | median | p95 | max | ≤ 50 ms |
|---:|---:|---:|---:|---:|---:|
| 245 | 9.7 ms | 9.6 ms | 16.9 ms | 41.4 ms | 100.0 % |

| event type | n | mean |
|---|---:|---:|
| reel:tick | 130 | 9.5 ms |
| reel:stop | 50 | 9.0 ms |
| pokemon:reveal | 50 | 10.9 ms |
| team:complete | 10 | 10.4 ms |
| spin:complete | 5 | 8.2 ms |

## Frame pacing (per spin)

| run | frames | median Δt | p95 Δt | max Δt | frames > 25 ms |
|---:|---:|---:|---:|---:|---:|
| 1 | 255 | 16.6 ms | 23.6 ms | 54.4 ms | 11 |
| 2 | 260 | 16.7 ms | 22.6 ms | 46.0 ms | 7 |
| 3 | 260 | 16.6 ms | 18.7 ms | 51.0 ms | 6 |
| 4 | 264 | 16.7 ms | 19.1 ms | 54.8 ms | 3 |
| 5 | 235 | 16.8 ms | 31.0 ms | 78.0 ms | 19 |

## Limits

- Headless/automated Chrome on a developer machine; real devices add display and Bluetooth/speaker latency the browser cannot observe.
- `getOutputTimestamp()` is what the engine itself uses, so this verifies scheduling coherence, not acoustic ground truth. A microphone + high-speed-camera test on target devices is still pending (see TASKS.md).
