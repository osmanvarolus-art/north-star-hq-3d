/**
 * North Star HQ 3D — Sanitized Public Demo Telemetry & Architectural Floorplan Data
 *
 * Public static demo-only showcase data reflecting the 4-Tier Gated Agent
 * Architecture (100% sanitized: zero PII, zero private telemetry, zero internal paths).
 */

export const STATUS_COLORS = {
  working: 0x10b981,
  idle: 0x64748b,
  done: 0x64748b,
  awaiting_owner: 0xf59e0b,
  fail: 0xef4444,
};

export const STATUS_LABELS = {
  working: "Working",
  idle: "Idle",
  done: "Done",
  awaiting_owner: "Awaiting Owner",
  fail: "Fail",
};

/**
 * 6 distinct architectural wings + camera viewpoints + desk coordinates.
 * Coordinates use meters in a right-handed Three.js studio plane (Y up).
 */
export const ROOM_BLUEPRINTS = [
  {
    id: "tier1-chief",
    tier: "TIER 1 · COMMAND",
    name: "Tier 1 · Chief of Staff Desk",
    shortLabel: "TIER 1 · CHIEF OF STAFF",
    accent: 0xf59e0b,
    center: [0, 0, 5.4],
    size: [7.6, 5.2],
    elevation: 0.24,
    cameraPos: [0.4, 8.6, 14.8],
    cameraTarget: [0, 0.9, 5.2],
    style: "command",
    gateRule: "Single Coordinator Ledger · Zero Unverified Claims",
    description:
      "Executive command dais routing missions across tiers, tracking evidence receipts, and surfacing only actionable exceptions to the human owner.",
    bayMetrics: [
      { label: "Dispatch Policy", value: "Evidence-Backed Handoff" },
      { label: "Fence Authority", value: "Spend & Publish -> Human Gate" },
    ],
  },
  {
    id: "tier2-worktree",
    tier: "TIER 2 · EXECUTION",
    name: "Tier 2 · Isolated Worktree Lab",
    shortLabel: "TIER 2 · WORKTREE LAB",
    accent: 0x10b981,
    center: [-9.8, 0, 0.2],
    size: [8.4, 8.4],
    elevation: 0.14,
    cameraPos: [-18.4, 9.0, 3.6],
    cameraTarget: [-8.6, 1.0, 0.1],
    style: "worktree",
    gateRule: "Isolated Git Worktrees · Orca Caged Bay · bwrap Replay",
    description:
      "Glass-partitioned engineering wing where builders operate strictly inside isolated git worktrees and caged runners (Orca bay), never mutating integration branches directly.",
    bayMetrics: [
      { label: "Orca Caged Bay", value: "Isolated Worktree Pool · PASS" },
      { label: "Write Boundary", value: "Worktree Branch Only" },
    ],
  },
  {
    id: "tier3-council",
    tier: "TIER 3 · AUDIT",
    name: "Tier 3 · Blind Council Vault",
    shortLabel: "TIER 3 · BLIND COUNCIL VAULT",
    accent: 0x38bdf8,
    center: [0, 0, -6.2],
    size: [9.2, 6.4],
    elevation: 0.28,
    cameraPos: [0.0, 9.4, 3.6],
    cameraTarget: [0, 1.1, -6.2],
    style: "vault",
    gateRule: "EXECUTOR != EVALUATOR · 3 Independent Model Families",
    description:
      "Glass-walled independent verification chamber. Three isolated review lecterns evaluate diffs blindly without sharing reasoning traces, preventing self-grading and goalpost moves.",
    bayMetrics: [
      { label: "Independence Rule", value: "EXECUTOR != EVALUATOR" },
      { label: "Goalpost Check", value: "agent-release-gate v0.2" },
    ],
  },
  {
    id: "ops-skills",
    tier: "OPS · STEWARDSHIP",
    name: "Ops & Skills Studio",
    shortLabel: "OPS & SKILLS STUDIO",
    accent: 0x94a3b8,
    center: [9.8, 0, -2.6],
    size: [8.2, 7.2],
    elevation: 0.14,
    cameraPos: [16.8, 8.8, 4.8],
    cameraTarget: [9.6, 1.0, -2.6],
    style: "studio",
    gateRule: "Reversible Hygiene · Reusable Skill Specs",
    description:
      "Modular studio maintaining durable institutional knowledge, reusable procedural skills, and reversible workspace/disk hygiene with automatic rollback verification.",
    bayMetrics: [
      { label: "Hygiene Policy", value: "Closed-Loop Reversible" },
      { label: "Skill Registry", value: "Modular & Audited" },
    ],
  },
  {
    id: "research-loft",
    tier: "DISCOVERY · VOICE",
    name: "Research & Voice Loft",
    shortLabel: "RESEARCH & VOICE LOFT",
    accent: 0xa78bfa,
    center: [9.8, 0, 5.8],
    size: [8.2, 6.8],
    elevation: 0.34,
    cameraPos: [16.4, 9.6, 13.4],
    cameraTarget: [9.6, 1.1, 5.8],
    style: "loft",
    gateRule: "Zero-Spend Cloud Routing · Daytime Host Calm",
    description:
      "Elevated loft combining factory coordination, product discovery, zero-spend free-cloud experimentation, and voice/thought capture under strict daytime GPU calm rules.",
    bayMetrics: [
      { label: "Cloud Routing", value: "Free Cloud First · Zero Paid Fallback" },
      { label: "Host Calm", value: "Daytime GPU Guarded" },
    ],
  },
  {
    id: "approval-bridge",
    tier: "TIER 4 · HUMAN FENCE",
    name: "Human Approval Gate Bridge",
    shortLabel: "APPROVAL GATE BRIDGE",
    accent: 0xf59e0b,
    center: [-9.8, 0, 7.6],
    size: [7.6, 4.4],
    elevation: 0.36,
    cameraPos: [-14.2, 7.8, 15.2],
    cameraTarget: [-9.6, 1.1, 7.4],
    style: "bridge",
    gateRule: "Explicit Human Sign-Off for Spend, Publish & Submit",
    description:
      "Elevated amber-beacon security bridge. No external publish, live job submission, or paid API spend crosses this bridge without explicit owner confirmation.",
    bayMetrics: [
      { label: "Dual-Channel Gate", value: "Local Desktop + Mobile TOTP" },
      { label: "Auto-Bypass", value: "Disabled (Fail-Closed)" },
    ],
  },
];

/**
 * 11 canonical OpenBot agents mapped into the 6 architectural wings,
 * plus the Orca caged bay inside Tier 2.
 */
export function buildDemoState() {
  const agents = [
    {
      id: "deputy",
      name: "Deputy",
      roomId: "tier1-chief",
      deskOffset: [0, 0.2],
      role: "Chief of Staff & Ledger Coordinator",
      tier: "Tier 1",
      model: "Orchestration Tier",
      status: "working",
      mission:
        "Coordinating overnight verification sprints and consolidating SHA-256 handoff receipts across all wings.",
      artifacts: ["deputy-ledger.v1", "HANDOFF.md", "SHA256SUMS.txt"],
      gateStatus: "PASS · 0 Unverified Claims",
    },
    {
      id: "job",
      name: "Job",
      roomId: "tier2-worktree",
      deskOffset: [-2.1, -1.6],
      role: "Job Hub & W9 Deterministic Stage Engineer",
      tier: "Tier 2",
      model: "Code Execution Tier",
      status: "idle",
      mission:
        "Maintains the 8-state W9 application rehearsal FSM with in-RAM state hashing and fail-closed dual-channel submit gate.",
      artifacts: ["w9-fsm-12-tests-pass", "totp-anti-replay"],
      gateStatus: "PASS · Dual-Channel Armed",
    },
    {
      id: "graph",
      name: "Graph",
      roomId: "tier2-worktree",
      deskOffset: [2.0, -1.6],
      role: "Graph & Agentic Systems Engineer",
      tier: "Tier 2",
      model: "Systems & Graph Tier",
      status: "working",
      mission:
        "Building code-graph test-selection adapters, SSSF changeset guards, and the North Star HQ 3D spatial console.",
      artifacts: ["vibe_kanban_gate_hook.py", "changeset_guard.py", "north-star-hq-3d"],
      gateStatus: "PASS · 30/30 Unit Tests",
    },
    {
      id: "tom-blind-council",
      name: "Tom-Blind-Council",
      roomId: "tier3-council",
      deskOffset: [0, 0.2],
      role: "Independent Blind Council Auditor",
      tier: "Tier 3",
      model: "3-Family Blind Panel",
      status: "working",
      mission:
        "Auditing candidate diffs across three isolated model families with deterministic self-contradiction checks.",
      artifacts: ["verdict_consistent.v1", "bwrap-replay-seal"],
      gateStatus: "ENFORCED · EXECUTOR != EVALUATOR",
    },
    {
      id: "wisdom-for-openbot",
      name: "wisdom-for-openbot",
      roomId: "ops-skills",
      deskOffset: [-2.1, -1.2],
      role: "Memory & Operational Principles Steward",
      tier: "Ops",
      model: "Synthesis Tier",
      status: "done",
      mission:
        "Consolidates incident lessons into mechanical hooks and concise rules so repeated regressions stay closed.",
      artifacts: ["principles-index.md", "incident-postmortems"],
      gateStatus: "PASS · Drift 0",
    },
    {
      id: "skills",
      name: "Skills",
      roomId: "ops-skills",
      deskOffset: [2.1, -1.2],
      role: "Skill Architecture & Spec Auditor",
      tier: "Ops",
      model: "Specification Tier",
      status: "idle",
      mission:
        "Maintains clean procedural SKILL.md modules and verifies strict cross-agent handoff contracts.",
      artifacts: ["handoff-receipt/SKILL.md", "skills-spec-audit"],
      gateStatus: "PASS · Schema Valid",
    },
    {
      id: "cleaner",
      name: "cleaner",
      roomId: "ops-skills",
      deskOffset: [0, 1.5],
      role: "Reversible Workspace & Disk Hygiene",
      tier: "Ops",
      model: "Deterministic Hygiene",
      status: "done",
      mission:
        "Runs closed-loop workspace hygiene audits with protected keep-path guards and automatic rollback proofs.",
      artifacts: ["safe-clean-audit.json", "keep-paths-guard"],
      gateStatus: "PASS · Rollback Verified",
    },
    {
      id: "zoe-ns",
      name: "Zoe-NS",
      roomId: "research-loft",
      deskOffset: [-2.1, -1.3],
      role: "North Star Factory Coordinator",
      tier: "Factory",
      model: "Factory Coordinator",
      status: "working",
      mission:
        "Monitors autonomous goal queue, evaluator roster health, and merge seal progression on integration branches.",
      artifacts: ["eval-roster-check", "system-map-sync"],
      gateStatus: "ACTIVE · Awaiting Reset Window",
    },
    {
      id: "clara-ideaforge",
      name: "Clara-ideaForge",
      roomId: "research-loft",
      deskOffset: [2.1, -1.3],
      role: "Product Discovery & Demand Spec Lead",
      tier: "Discovery",
      model: "Research Tier",
      status: "idle",
      mission:
        "Curates evidence-backed product specs and competitor benchmarks while enforcing strict buildability criteria.",
      artifacts: ["demand-card-spec", "market-evidence.json"],
      gateStatus: "PASS · Ready for Build",
    },
    {
      id: "freecloud-lab",
      name: "FreeCloud-Lab",
      roomId: "research-loft",
      deskOffset: [-2.1, 1.4],
      role: "Free Cloud & Zero-Spend Routing Lab",
      tier: "Routing",
      model: "Free Cloud Pool",
      status: "done",
      mission:
        "Benchmarks zero-spend cloud relays for bulk classification and drafting while preserving daytime GPU calm.",
      artifacts: ["free-cloud-routing/SKILL.md", "zero-spend-bench"],
      gateStatus: "PASS · $0.00 Paid Spend",
    },
    {
      id: "lora-livethoughtmirror",
      name: "lora-liveThoughtMirror",
      roomId: "research-loft",
      deskOffset: [2.1, 1.4],
      role: "Voice & Thought Mirror Studio",
      tier: "Voice",
      model: "On-Demand Local Voice",
      status: "idle",
      mission:
        "Captures structured voice notes and live reflections on demand, unloading models immediately when idle.",
      artifacts: ["thought-mirror-service", "ondemand-idle-policy"],
      gateStatus: "PASS · VRAM 0% Idle",
    },
  ];

  const pendingApprovals = [
    {
      id: "appr-hq3d-pages",
      title: "Publish North Star HQ 3D to GitHub Pages",
      scope: "Public static showcase (zero PII, zero internal endpoints)",
      status: "awaiting_owner",
      recommended: "Review screenshots, then approve public publish",
    },
    {
      id: "appr-vk-pr",
      title: "Submit Vibe Kanban Release-Gate PR Proposal",
      scope: "Upstream opt-in cleanup_script env + EXECUTOR != EVALUATOR guard",
      status: "awaiting_owner",
      recommended: "Review PR-PROPOSAL.md before opening public PR",
    },
  ];

  return {
    mode: "demo",
    modeLabel: "DEMO SHOWCASE",
    sourceNote: "Sanitized public 4-Tier showcase telemetry",
    generatedAt: "Public Showcase · Zero-PII",
    gatePolicy: "EXECUTOR != EVALUATOR",
    gateHealthy: true,
    hostCalm: {
      status: "calm",
      label: "Host Calm · GPU 0% Idle",
      ramPct: 42,
      gpuPct: 0,
    },
    orcaBay: {
      label: "Orca Caged Worktree Bay",
      status: "working",
      detail: "Isolated worktree sandbox · bwrap 0.13.1 · 0 lock failures",
    },
    agents,
    pendingApprovals,
  };
}

export async function loadTelemetryState() {
  return buildDemoState();
}
