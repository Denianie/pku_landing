# Audio–visual sync & frame-rate report

Measured by `npx playwright test tests/e2e/av-sync.spec.ts` on 2026-12-15 · 5 cinematic spins at 1440×900 (first spin after 2.5 s idle) · production build · Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.8127.18 Safari/537.36 · AudioContext available; sampleRate 48000 Hz.

**Method.** Every sound is scheduled ahead of time on the AudioContext clock from the same timeline the AnimationEngine renders. For each paired event we compare *expected audio output time* (getOutputTimestamp mapping) with *visual presentation time* (rAF timestamp of the frame that drew the change + 16.7 ms).

## Offsets (|audio − visual|)

| events | mean | median | p95 | max | ≤ 50 ms |
|---:|---:|---:|---:|---:|---:|
| 245 | 9.5 ms | 9.4 ms | 16.7 ms | 31.8 ms | 100.0 % |

| event type | n | mean |
|---|---:|---:|
| reel:tick | 130 | 9.4 ms |
| reel:stop | 50 | 9.1 ms |
| pokemon:reveal | 50 | 9.0 ms |
| team:complete | 10 | 13.1 ms |
| spin:complete | 5 | 12.3 ms |

## Frame pacing (per spin)

| run | frames | median Δt | p95 Δt | max Δt | frames > 25 ms |
|---:|---:|---:|---:|---:|---:|
| 1 | 264 | 16.7 ms | 22.5 ms | 40.8 ms | 8 |
| 2 | 257 | 16.7 ms | 24.3 ms | 47.8 ms | 9 |
| 3 | 249 | 16.8 ms | 26.4 ms | 48.0 ms | 18 |
| 4 | 265 | 16.7 ms | 19.9 ms | 85.6 ms | 5 |
| 5 | 265 | 16.6 ms | 18.8 ms | 61.0 ms | 2 |

## Limits

- Headless/automated Chrome on a developer machine; real devices add display and Bluetooth/speaker latency the browser cannot observe.
- `getOutputTimestamp()` is what the engine itself uses, so this verifies scheduling coherence, not acoustic ground truth. A microphone + high-speed-camera test on target devices is still pending (see TASKS.md).
