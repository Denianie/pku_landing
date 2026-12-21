# Audio–visual sync & frame-rate report

Measured by `npx playwright test tests/e2e/av-sync.spec.ts` on 2026-12-21 · 5 cinematic spins at 1440×900 (first spin after 2.5 s idle) · production build · Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.8127.18 Safari/537.36 · AudioContext available; sampleRate 48000 Hz.

**Method.** Every sound is scheduled ahead of time on the AudioContext clock from the same timeline the AnimationEngine renders. For each paired event we compare *expected audio output time* (getOutputTimestamp mapping) with *visual presentation time* (rAF timestamp of the frame that drew the change + 16.7 ms).

## Offsets (|audio − visual|)

| events | mean | median | p95 | max | ≤ 50 ms |
|---:|---:|---:|---:|---:|---:|
| 245 | 9.9 ms | 9.4 ms | 18.1 ms | 34.3 ms | 100.0 % |

| event type | n | mean |
|---|---:|---:|
| reel:tick | 130 | 10.2 ms |
| reel:stop | 50 | 8.7 ms |
| pokemon:reveal | 50 | 9.4 ms |
| team:complete | 10 | 12.5 ms |
| spin:complete | 5 | 12.1 ms |

## Frame pacing (per spin)

| run | frames | median Δt | p95 Δt | max Δt | frames > 25 ms |
|---:|---:|---:|---:|---:|---:|
| 1 | 263 | 16.7 ms | 21.5 ms | 39.1 ms | 7 |
| 2 | 248 | 16.8 ms | 25.8 ms | 53.7 ms | 16 |
| 3 | 253 | 16.7 ms | 23.1 ms | 49.1 ms | 6 |
| 4 | 253 | 16.7 ms | 26.3 ms | 54.6 ms | 15 |
| 5 | 245 | 16.8 ms | 28.3 ms | 55.2 ms | 21 |

## Limits

- Headless/automated Chrome on a developer machine; real devices add display and Bluetooth/speaker latency the browser cannot observe.
- `getOutputTimestamp()` is what the engine itself uses, so this verifies scheduling coherence, not acoustic ground truth. A microphone + high-speed-camera test on target devices is still pending (see TASKS.md).
