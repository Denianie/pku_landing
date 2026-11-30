# Audio–visual sync & frame-rate report

Measured by `npx playwright test tests/e2e/av-sync.spec.ts` on 2026-11-30 · 5 cinematic spins at 1440×900 (first spin after 2.5 s idle) · production build · Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.8127.18 Safari/537.36 · AudioContext available; sampleRate 48000 Hz.

**Method.** Every sound is scheduled ahead of time on the AudioContext clock from the same timeline the AnimationEngine renders. For each paired event we compare *expected audio output time* (getOutputTimestamp mapping) with *visual presentation time* (rAF timestamp of the frame that drew the change + 16.7 ms).

## Offsets (|audio − visual|)

| events | mean | median | p95 | max | ≤ 50 ms |
|---:|---:|---:|---:|---:|---:|
| 265 | 10.3 ms | 9.8 ms | 22.3 ms | 28.6 ms | 100.0 % |

| event type | n | mean |
|---|---:|---:|
| reel:tick | 150 | 10.9 ms |
| reel:stop | 50 | 11.0 ms |
| pokemon:reveal | 50 | 8.3 ms |
| team:complete | 10 | 8.9 ms |
| spin:complete | 5 | 8.0 ms |

## Frame pacing (per spin)

| run | frames | median Δt | p95 Δt | max Δt | frames > 25 ms |
|---:|---:|---:|---:|---:|---:|
| 1 | 245 | 16.8 ms | 26.2 ms | 144.0 ms | 18 |
| 2 | 233 | 18.8 ms | 26.0 ms | 30.1 ms | 16 |
| 3 | 239 | 17.2 ms | 30.5 ms | 47.9 ms | 28 |
| 4 | 255 | 16.9 ms | 23.3 ms | 35.7 ms | 10 |
| 5 | 242 | 17.1 ms | 28.9 ms | 39.2 ms | 21 |

## Limits

- Headless/automated Chrome on a developer machine; real devices add display and Bluetooth/speaker latency the browser cannot observe.
- `getOutputTimestamp()` is what the engine itself uses, so this verifies scheduling coherence, not acoustic ground truth. A microphone + high-speed-camera test on target devices is still pending (see TASKS.md).
