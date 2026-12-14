# Audio–visual sync & frame-rate report

Measured by `npx playwright test tests/e2e/av-sync.spec.ts` on 2026-12-14 · 5 cinematic spins at 1440×900 (first spin after 2.5 s idle) · production build · Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.8127.18 Safari/537.36 · AudioContext available; sampleRate 48000 Hz.

**Method.** Every sound is scheduled ahead of time on the AudioContext clock from the same timeline the AnimationEngine renders. For each paired event we compare *expected audio output time* (getOutputTimestamp mapping) with *visual presentation time* (rAF timestamp of the frame that drew the change + 16.7 ms).

## Offsets (|audio − visual|)

| events | mean | median | p95 | max | ≤ 50 ms |
|---:|---:|---:|---:|---:|---:|
| 265 | 39.9 ms | 9.7 ms | 182.6 ms | 975.6 ms | 93.6 % |

| event type | n | mean |
|---|---:|---:|
| reel:tick | 150 | 63.6 ms |
| reel:stop | 50 | 8.9 ms |
| pokemon:reveal | 50 | 8.5 ms |
| team:complete | 10 | 13.5 ms |
| spin:complete | 5 | 5.4 ms |

## Frame pacing (per spin)

| run | frames | median Δt | p95 Δt | max Δt | frames > 25 ms |
|---:|---:|---:|---:|---:|---:|
| 1 | 177 | 16.6 ms | 24.0 ms | 1018.8 ms | 8 |
| 2 | 267 | 16.7 ms | 18.8 ms | 42.0 ms | 2 |
| 3 | 266 | 16.7 ms | 18.0 ms | 42.1 ms | 4 |
| 4 | 264 | 16.6 ms | 23.8 ms | 37.0 ms | 9 |
| 5 | 251 | 16.7 ms | 23.6 ms | 95.9 ms | 10 |

## Limits

- Headless/automated Chrome on a developer machine; real devices add display and Bluetooth/speaker latency the browser cannot observe.
- `getOutputTimestamp()` is what the engine itself uses, so this verifies scheduling coherence, not acoustic ground truth. A microphone + high-speed-camera test on target devices is still pending (see TASKS.md).
