# North Star HQ 3D

An interactive, browser-native Three.js **3D Virtual Agent Office** visualizing a **4-Tier Gated Multi-Agent Architecture** (`OpenBot` + `North Star` + `Job Hub W9` + `Blind Council`).

**Live Demo:** https://osmanvarolus-art.github.io/north-star-hq-3d/

Built as a zero-build static web application with locally bundled Three.js (`v0.170.0`, MIT License). This public repository ships **sanitized static showcase data only**—no private telemetry endpoints, no credentials, no external CDN requests, and no personal data.

---

## Architectural Wings

| Wing | Role | Gate / Isolation Rule |
| --- | --- | --- |
| **Tier 1 · Chief of Staff Desk** | `Deputy` command dais and mission ledger | Single coordinator ledger; zero unverified completion claims |
| **Tier 2 · Isolated Worktree Lab** | `Job`, `Graph`, and the `Orca` caged worktree bay | Isolated git worktrees; read-only verification; `bwrap` clean replay |
| **Tier 3 · Blind Council Vault** | `Tom-Blind-Council` glass-walled independent audit chamber | `EXECUTOR != EVALUATOR` across 3 independent model families |
| **Ops & Skills Studio** | `wisdom-for-openbot`, `Skills`, `cleaner` | Reversible hygiene with protected keep-paths & procedural `SKILL.md` specs |
| **Research & Voice Loft** | `Zoe-NS`, `Clara-ideaForge`, `FreeCloud-Lab`, `lora-liveThoughtMirror` | Zero-spend free-cloud routing first; daytime GPU calm policy |
| **Human Approval Gate Bridge** | Elevated amber-beacon security bridge | Explicit human sign-off required for spend, public publish, and live submit |

---

## Visual Grammar ("Gray-When-Healthy")

- **Slate Gray:** Idle or cleanly completed agent stations stay visually quiet.
- **Emerald:** Actively working agent stations pulse subtly with flowing walkway telemetry packets.
- **Amber:** Pending human approval gates illuminate the Approval Gate Bridge beacon.
- **Crimson:** Actionable gate or runtime failures surface immediately.

---

## Controls

- **Drag:** Orbit camera
- **Scroll:** Zoom in / out
- **Right-Drag:** Pan camera
- **Click any room or agent:** Raycast camera focus + open right-hand detail drawer
- **`Rooms ▾` dropdown / Keys `1`–`6`:** Quick camera jump to any wing
- **`Overview` button / `Esc` / `0`:** Reset to campus overview

---

## Running Locally

Serve the directory with any static HTTP server (ES modules require HTTP rather than `file://`):

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080/`.

---

## License & Third-Party Notices

- Project files are licensed under the MIT License (`LICENSE`).
- Three.js (`vendor/three.module.min.js`, `vendor/OrbitControls.js`) is bundled locally under the MIT License (`vendor/THREE-LICENSE.txt`).
