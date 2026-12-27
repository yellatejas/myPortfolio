# Orbital Rescue: Signal Lost

An original real-time arcade rescue adventure that introduces momentum, gravity, braking, resource management and risk/reward. Recover stranded crew and dock safely through six handcrafted sectors, three spacecraft and three difficulty settings. Replay for higher session medals and scores.

- **Steer:** WASD, arrows, on-screen direction buttons, or hold/drag in the starfield.
- **Brake:** Space or Brake. Pods require slow approach and the docking ring requires lower speed. **Boost:** Shift or Boost; it consumes fuel and raises reactor heat.
- Avoid moving asteroid debris and planet surfaces. Watch gravity, the predicted coast path, fuel, hull integrity, and rescue timer. Recover supply cells or make a slow refueling stop at the station.
- All graphics are original SVG and procedurally rendered Canvas; optional sound effects are synthesized on-device only after toggling Sound. No music, third-party assets, network calls, accounts, tracking or persistent storage.
- Desktop and touch controls, reduced-motion preference, pause on hidden tab, and session-only achievements.

## Test

From the repository root, run `node --test projects/mini-games/orbital-rescue/logic.test.cjs`. The tests verify six complete simulation flights, all 54 configurations, physics, resource bounds, heat, collision handling, collection, failure and scoring. GitHub Actions also runs full portfolio checks and Chromium/WebKit browser checks; do not merge until all review gates are met.
