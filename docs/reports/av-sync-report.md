# Audio–visual sync & frame-rate report

Measured by `npx playwright test tests/e2e/av-sync.spec.ts` on 2026-12-11 · 5 cinematic spins at 1440×900 (first spin after 2.5 s idle) · production build · Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.8127.18 Safari/537.36 · AudioContext available; sampleRate 48000 Hz.

**Method.** Every sound is scheduled ahead of time on the AudioContext clock from the same timeline the AnimationEngine renders. For each paired event we compare *expected audio output time* (getOutputTimestamp mapping) with *visual presentation time* (rAF timestamp of the frame that drew the change + 16.7 ms).

## Offsets (|audio − visual|)

| events | mean | median | p95 | max | ≤ 50 ms |
|---:|---:|---:|---:|---:|---:|
| 265 | 9.2 ms | 9.1 ms | 16.1 ms | 17.5 ms | 100.0 % |

| event type | n | mean |
|---|---:|---:|
| reel:tick | 150 | 9.1 ms |
| reel:stop | 50 | 8.7 ms |
| pokemon:reveal | 50 | 10.3 ms |
| team:complete | 10 | 7.8 ms |
| spin:complete | 5 | 9.3 ms |

## Frame pacing (per spin)

| run | frames | median Δt | p95 Δt | max Δt | frames > 25 ms |
|---:|---:|---:|---:|---:|---:|
| 1 | 272 | 16.7 ms | 17.2 ms | 20.3 ms | 0 |
| 2 | 272 | 16.6 ms | 17.3 ms | 18.2 ms | 0 |
| 3 | 273 | 16.6 ms | 17.3 ms | 19.9 ms | 0 |
| 4 | 270 | 16.7 ms | 17.3 ms | 19.3 ms | 0 |
| 5 | 272 | 16.7 ms | 17.4 ms | 21.1 ms | 0 |

## Limits

- Headless/automated Chrome on a developer machine; real devices add display and Bluetooth/speaker latency the browser cannot observe.
- `getOutputTimestamp()` is what the engine itself uses, so this verifies scheduling coherence, not acoustic ground truth. A microphone + high-speed-camera test on target devices is still pending (see TASKS.md).
