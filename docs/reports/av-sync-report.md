# Audio–visual sync & frame-rate report

Measured by `npx playwright test tests/e2e/av-sync.spec.ts` on 2026-12-15 · 5 cinematic spins at 1440×900 (first spin after 2.5 s idle) · production build · Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.8127.18 Safari/537.36 · AudioContext available; sampleRate 48000 Hz.

**Method.** Every sound is scheduled ahead of time on the AudioContext clock from the same timeline the AnimationEngine renders. For each paired event we compare *expected audio output time* (getOutputTimestamp mapping) with *visual presentation time* (rAF timestamp of the frame that drew the change + 16.7 ms).

## Offsets (|audio − visual|)

| events | mean | median | p95 | max | ≤ 50 ms |
|---:|---:|---:|---:|---:|---:|
| 245 | 13.6 ms | 9.3 ms | 17.5 ms | 323.9 ms | 98.0 % |

| event type | n | mean |
|---|---:|---:|
| reel:tick | 130 | 13.4 ms |
| reel:stop | 50 | 20.4 ms |
| pokemon:reveal | 50 | 9.0 ms |
| team:complete | 10 | 8.3 ms |
| spin:complete | 5 | 8.3 ms |

## Frame pacing (per spin)

| run | frames | median Δt | p95 Δt | max Δt | frames > 25 ms |
|---:|---:|---:|---:|---:|---:|
| 1 | 249 | 16.6 ms | 17.9 ms | 378.4 ms | 2 |
| 2 | 264 | 16.7 ms | 20.9 ms | 40.5 ms | 2 |
| 3 | 267 | 16.7 ms | 19.2 ms | 25.3 ms | 1 |
| 4 | 259 | 16.7 ms | 22.4 ms | 40.2 ms | 6 |
| 5 | 259 | 16.7 ms | 22.6 ms | 36.1 ms | 8 |

## Limits

- Headless/automated Chrome on a developer machine; real devices add display and Bluetooth/speaker latency the browser cannot observe.
- `getOutputTimestamp()` is what the engine itself uses, so this verifies scheduling coherence, not acoustic ground truth. A microphone + high-speed-camera test on target devices is still pending (see TASKS.md).
