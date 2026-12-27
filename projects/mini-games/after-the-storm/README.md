# After the Storm

A fictional city-recovery strategy puzzle for middle and high school players. Twelve handcrafted sectors progress from a basic forecast/battery decision to rotating essential services, route bottlenecks and limited mobile relays. Each scenario has a proven winning gold-medal strategy. The mechanics are abstract resource units, not a real-world electrical model or safety instructions.

- Supply plus stored battery energy covers total planned demand. Unused supply goes into a capped battery.
- Each district receives West, East or no power, with route availability and feeder capacities limiting each turn. Essential districts must receive power.
- Optional districts award community points; meet the mission target and aim for gold. A finite mobile relay adds two capacity to one feeder for only one turn.
- Strategy is untimed; optional Blitz gives 30 seconds per turn. Pause/resume, tab-hidden pause, restart, mission replay, route hints, mouse/touch buttons and keyboard shortcuts (1–8, P) supported.
- Best campaign medals and points are saved in the browser under `after-the-storm.v1` (bounded schema, separate Strategy/Blitz records). No personal data or server use. Clear medals from the game or Privacy & saved games.
- Original city map (SVG), generated and optimized local WebP cover; system fonts and local HTML/CSS/JS only. No third-party runtime dependencies, accounts, analytics, network services or tracking.
- Run `node --test projects/mini-games/after-the-storm/logic.test.cjs` from repository root. The solver proves all twelve gold strategies; local tests cover resource arithmetic, route/relay constraints, failed plans, scoring, timer, saved records, replay and bounds.
- Browser and portfolio checks run separately on the pull request. Check the actual CI results before any release.
