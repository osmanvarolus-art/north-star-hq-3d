/**
 * North Star HQ 3D — Interactive Three.js Architectural Scene & HUD Controller
 */

import * as THREE from "three";
import { OrbitControls } from "./vendor/OrbitControls.js";
import {
  ROOM_BLUEPRINTS,
  STATUS_COLORS,
  STATUS_LABELS,
  loadTelemetryState,
} from "./data.js";

const OVERVIEW_CAMERA = {
  pos: new THREE.Vector3(0.5, 22.5, 25.5),
  target: new THREE.Vector3(0, 0.6, 0.8),
};

class NorthStarHQApp {
  constructor() {
    this.params = new URLSearchParams(window.location.search);
    this.requestedMode = "demo";
    this.state = null;
    this.selectedRoomId = null;
    this.selectedAgentId = null;
    this.webglReady = false;

    this.roomMeshes = new Map();
    this.agentMeshes = new Map();
    this.interactiveObjects = [];
    this.animatedPulses = [];
    this.dataPackets = [];
    this.bridgeBeacon = null;

    this.cameraTween = null;
    this.pointer = new THREE.Vector2();
    this.pointerDownPos = { x: 0, y: 0 };
    this.raycaster = new THREE.Raycaster();
    this.hoveredTarget = null;
    this.clock = new THREE.Clock();

    this.dom = {
      viewport: document.getElementById("viewport"),
      modePill: document.getElementById("mode-pill"),
      modeLabel: document.getElementById("mode-label"),
      kpiTotal: document.getElementById("kpi-total"),
      kpiActive: document.getElementById("kpi-active"),
      kpiIdle: document.getElementById("kpi-idle"),
      kpiGate: document.getElementById("kpi-gate"),
      kpiApprovals: document.getElementById("kpi-approvals"),
      kpiCalm: document.getElementById("kpi-calm"),
      roomsBtn: document.getElementById("rooms-btn"),
      roomsMenu: document.getElementById("rooms-menu"),
      overviewBtn: document.getElementById("overview-btn"),
      drawer: document.getElementById("detail-drawer"),
      drawerTier: document.getElementById("drawer-tier"),
      drawerTitle: document.getElementById("drawer-title"),
      drawerDesc: document.getElementById("drawer-desc"),
      drawerGateBox: document.getElementById("drawer-gate-box"),
      drawerContent: document.getElementById("drawer-content"),
      drawerClose: document.getElementById("drawer-close"),
      drawerPrev: document.getElementById("drawer-prev"),
      drawerNext: document.getElementById("drawer-next"),
      drawerReset: document.getElementById("drawer-reset"),
      tooltip: document.getElementById("hover-tooltip"),
      fallback: document.getElementById("webgl-fallback"),
      fallbackGrid: document.getElementById("fallback-grid"),
    };
  }

  async init() {
    this.state = await loadTelemetryState();
    this.bindUI();
    this.renderHUD();
    this.renderRoomsMenu();

    try {
      this.initThree();
      this.buildCampus();
      this.applyStateToScene();
      this.webglReady = true;
      this.animate();
    } catch (err) {
      this.showGracefulFallback(err);
    }


    // Expose deterministic handle for automated verification & keyboard shortcuts.
    window.__NORTH_STAR_HQ__ = {
      isWebGLReady: () => this.webglReady,
      getMode: () => this.state.mode,
      getSelectedRoom: () => this.selectedRoomId,
      getRooms: () => ROOM_BLUEPRINTS.map((r) => r.id),
      focusRoom: (roomId, immediate = false) => this.focusRoom(roomId, null, immediate),
      resetCamera: (immediate = false) => this.resetOverview(immediate),
      getStats: () => ({
        webglReady: this.webglReady,
        mode: this.state.mode,
        agentCount: this.state.agents.length,
        roomCount: ROOM_BLUEPRINTS.length,
        selectedRoomId: this.selectedRoomId,
        selectedAgentId: this.selectedAgentId,
        meshCount: this.scene ? this.scene.children.length : 0,
      }),
    };
  }

  bindUI() {
    this.dom.roomsBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      this.dom.roomsMenu.classList.toggle("open");
    });

    document.addEventListener("click", (e) => {
      if (!this.dom.roomsMenu.contains(e.target) && e.target !== this.dom.roomsBtn) {
        this.dom.roomsMenu.classList.remove("open");
      }
    });

    this.dom.overviewBtn.addEventListener("click", () => this.resetOverview(false));
    this.dom.drawerClose.addEventListener("click", () => this.closeDrawer());
    this.dom.drawerReset.addEventListener("click", () => this.resetOverview(false));

    this.dom.drawerPrev.addEventListener("click", () => this.stepRoom(-1));
    this.dom.drawerNext.addEventListener("click", () => this.stepRoom(1));


    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" || e.key === "0") {
        this.resetOverview(false);
      } else if (e.key >= "1" && e.key <= "6") {
        const idx = Number(e.key) - 1;
        if (ROOM_BLUEPRINTS[idx]) this.focusRoom(ROOM_BLUEPRINTS[idx].id);
      }
    });
  }

  initThree() {
    const width = this.dom.viewport.clientWidth || window.innerWidth;
    const height = this.dom.viewport.clientHeight || window.innerHeight;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x070b14);
    this.scene.fog = new THREE.FogExp2(0x070b14, 0.0115);

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.2, 160);
    this.camera.position.copy(OVERVIEW_CAMERA.pos);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
      preserveDrawingBuffer: true,
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;

    this.dom.viewport.innerHTML = "";
    this.dom.viewport.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.target.copy(OVERVIEW_CAMERA.target);
    this.controls.minDistance = 7;
    this.controls.maxDistance = 48;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.08;
    this.controls.update();

    // Studio lighting rig
    const hemi = new THREE.HemisphereLight(0xe2e8f0, 0x111827, 1.15);
    hemi.position.set(0, 26, 0);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 1.55);
    keyLight.position.set(16, 28, 18);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.left = -24;
    keyLight.shadow.camera.right = 24;
    keyLight.shadow.camera.top = 20;
    keyLight.shadow.camera.bottom = -20;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 65;
    keyLight.shadow.bias = -0.0005;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.55);
    rimLight.position.set(-20, 14, -18);
    this.scene.add(rimLight);

    const warmFill = new THREE.PointLight(0xf59e0b, 1.3, 30, 1.6);
    warmFill.position.set(0, 6.5, 5.5);
    this.scene.add(warmFill);

    window.addEventListener("resize", () => this.onResize());

    const canvas = this.renderer.domElement;
    canvas.addEventListener("pointermove", (e) => this.onPointerMove(e));
    canvas.addEventListener("pointerdown", (e) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
    });
    canvas.addEventListener("pointerup", (e) => this.onPointerUp(e));
  }

  buildCampus() {
    // Ground studio floor + subtle architectural grid
    const floorGeo = new THREE.PlaneGeometry(96, 96);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x090f1d,
      roughness: 0.92,
      metalness: 0.08,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.02;
    floor.receiveShadow = true;
    this.scene.add(floor);

    const grid = new THREE.GridHelper(64, 64, 0x1e293b, 0x111a2e);
    grid.position.y = 0.005;
    this.scene.add(grid);

    // Architectural outer base deck
    const deckGeo = new THREE.BoxGeometry(31.5, 0.14, 24.5);
    const deckMat = new THREE.MeshStandardMaterial({
      color: 0x0e1627,
      roughness: 0.78,
      metalness: 0.2,
    });
    const deck = new THREE.Mesh(deckGeo, deckMat);
    deck.position.set(0, 0.05, 0.8);
    deck.receiveShadow = true;
    this.scene.add(deck);

    // Glowing walkways connecting the 6 wings
    this.buildWalkways();

    // Build all 6 wings
    for (const room of ROOM_BLUEPRINTS) {
      this.buildRoom(room);
    }

    // Build all 11 agent workstations inside their respective wings
    for (const agent of this.state.agents) {
      const room = ROOM_BLUEPRINTS.find((r) => r.id === agent.roomId);
      if (room) this.buildAgentStation(agent, room);
    }
  }

  buildWalkways() {
    const routes = [
      // Deputy -> Blind Council Vault (central spine)
      { from: [0, 2.8], to: [0, -3.0], color: 0x38bdf8 },
      // Deputy -> Tier 2 Worktree Lab
      { from: [-3.8, 4.4], to: [-5.6, 1.2], color: 0x10b981 },
      // Tier 2 Worktree Lab -> Blind Council Vault
      { from: [-5.6, -2.0], to: [-4.6, -5.2], color: 0x38bdf8 },
      // Tier 2 Worktree Lab -> Human Approval Gate Bridge
      { from: [-9.8, 4.4], to: [-9.8, 5.4], color: 0xf59e0b },
      // Deputy -> Human Approval Gate Bridge
      { from: [-3.8, 6.6], to: [-6.0, 7.6], color: 0xf59e0b },
      // Deputy -> Research & Voice Loft
      { from: [3.8, 5.6], to: [5.7, 5.8], color: 0xa78bfa },
      // Ops & Skills Studio -> Blind Council Vault
      { from: [5.7, -3.6], to: [4.6, -5.2], color: 0x94a3b8 },
      // Ops & Skills Studio -> Research & Voice Loft
      { from: [9.8, 1.0], to: [9.8, 2.4], color: 0x94a3b8 },
    ];

    const walkwayMat = new THREE.MeshStandardMaterial({
      color: 0x172236,
      roughness: 0.65,
      metalness: 0.3,
    });

    for (const route of routes) {
      const p1 = new THREE.Vector3(route.from[0], 0.14, route.from[1]);
      const p2 = new THREE.Vector3(route.to[0], 0.14, route.to[1]);
      const dist = p1.distanceTo(p2);
      const mid = p1.clone().add(p2).multiplyScalar(0.5);
      const angle = Math.atan2(p2.x - p1.x, p2.z - p1.z);

      const bridge = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.08, dist + 0.35),
        walkwayMat
      );
      bridge.position.copy(mid);
      bridge.rotation.y = angle;
      bridge.receiveShadow = true;
      this.scene.add(bridge);

      const railMat = new THREE.MeshBasicMaterial({
        color: route.color,
        transparent: true,
        opacity: 0.72,
      });
      for (const side of [-0.52, 0.52]) {
        const rail = new THREE.Mesh(
          new THREE.BoxGeometry(0.05, 0.04, dist + 0.25),
          railMat
        );
        rail.position.copy(mid);
        rail.rotation.y = angle;
        rail.translateX(side);
        rail.position.y = 0.19;
        this.scene.add(rail);
      }

      // Animated data packet orb gliding along each walkway
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 10, 10),
        new THREE.MeshBasicMaterial({ color: route.color })
      );
      this.scene.add(orb);
      this.dataPackets.push({
        mesh: orb,
        from: p1.clone().setY(0.28),
        to: p2.clone().setY(0.28),
        speed: 0.22 + Math.random() * 0.14,
        phase: Math.random(),
      });
    }
  }

  buildRoom(room) {
    const group = new THREE.Group();
    const [cx, , cz] = room.center;
    const [w, d] = room.size;
    const elev = room.elevation;
    group.position.set(cx, 0, cz);

    // Floor slab
    const slabMat = new THREE.MeshStandardMaterial({
      color: 0x162238,
      roughness: 0.68,
      metalness: 0.24,
    });
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w, elev + 0.14, d), slabMat);
    slab.position.y = (elev + 0.14) / 2;
    slab.receiveShadow = true;
    slab.castShadow = true;
    slab.userData = { type: "room", roomId: room.id, label: room.name, sub: room.tier };
    group.add(slab);
    this.interactiveObjects.push(slab);

    // Subtle glowing accent perimeter trim
    const trimMat = new THREE.MeshStandardMaterial({
      color: room.accent,
      emissive: room.accent,
      emissiveIntensity: 0.55,
      roughness: 0.3,
    });
    const rimThickness = 0.07;
    const rimY = elev + 0.15;
    const rimSegments = [
      [w, rimThickness, 0, -d / 2 + rimThickness / 2],
      [w, rimThickness, 0, d / 2 - rimThickness / 2],
      [rimThickness, d, -w / 2 + rimThickness / 2, 0],
      [rimThickness, d, w / 2 - rimThickness / 2, 0],
    ];
    const trimMeshes = [];
    for (const [rw, rd, rx, rz] of rimSegments) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.04, rd), trimMat.clone());
      m.position.set(rx, rimY, rz);
      group.add(m);
      trimMeshes.push(m);
    }

    // Translucent glass partitions & corner columns
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: room.style === "vault" ? 0x38bdf8 : 0x94a3b8,
      transparent: true,
      opacity: room.style === "vault" ? 0.18 : 0.11,
      roughness: 0.15,
      metalness: 0.1,
      side: THREE.DoubleSide,
    });
    const postMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.45,
      metalness: 0.65,
    });

    const wallH = room.style === "vault" ? 2.5 : room.style === "bridge" ? 1.8 : 2.1;
    const baseY = elev + 0.14;

    // Back glass wall + side glass fins (front kept open for clear camera sightlines)
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(w - 0.2, wallH, 0.07), glassMat);
    backWall.position.set(0, baseY + wallH / 2, -d / 2 + 0.08);
    group.add(backWall);

    for (const side of [-1, 1]) {
      const sideWall = new THREE.Mesh(
        new THREE.BoxGeometry(0.07, wallH, d * 0.56),
        glassMat
      );
      sideWall.position.set(side * (w / 2 - 0.08), baseY + wallH / 2, -d * 0.2);
      group.add(sideWall);
    }

    // Corner mullions
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, wallH + 0.1, 0.14), postMat);
        post.position.set(
          sx * (w / 2 - 0.1),
          baseY + (wallH + 0.1) / 2,
          sz * (d / 2 - 0.1)
        );
        post.castShadow = true;
        group.add(post);
      }
    }

    // Signature architectural props per room
    this.addRoomProps(group, room, baseY, w, d);

    // Crisp floating room sign sprite above back edge
    const sign = this.createRoomSignSprite(room.shortLabel, room.accent);
    sign.position.set(0, baseY + wallH + 0.95, -d / 2 + 0.35);
    group.add(sign);

    this.scene.add(group);
    this.roomMeshes.set(room.id, { group, slab, trimMeshes, room });
  }

  addRoomProps(group, room, baseY, w, d) {
    const metalMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.45,
      metalness: 0.6,
    });

    if (room.style === "command") {
      // Holographic mission ledger pedestal
      const holo = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 0.85, 0.14, 24),
        new THREE.MeshStandardMaterial({
          color: 0xf59e0b,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.45,
        })
      );
      holo.position.set(0, baseY + 0.07, 1.55);
      group.add(holo);
    } else if (room.style === "worktree") {
      // Orca Caged Bay on the south side of Tier 2
      const cageGroup = new THREE.Group();
      cageGroup.position.set(0, baseY, 2.25);

      const bayPad = new THREE.Mesh(
        new THREE.BoxGeometry(5.6, 0.1, 2.1),
        new THREE.MeshStandardMaterial({
          color: 0x0b1f1a,
          emissive: 0x10b981,
          emissiveIntensity: 0.22,
          roughness: 0.6,
        })
      );
      bayPad.position.y = 0.05;
      bayPad.userData = {
        type: "room",
        roomId: room.id,
        label: "Orca Caged Worktree Bay",
        sub: "Tier 2 · Isolated Sandbox Runner",
      };
      cageGroup.add(bayPad);
      this.interactiveObjects.push(bayPad);

      // 3 miniature git-worktree container cubes inside the Orca cage
      const cubeMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        emissive: 0x10b981,
        emissiveIntensity: 0.28,
        roughness: 0.4,
        metalness: 0.5,
      });
      for (const ox of [-1.7, 0, 1.7]) {
        const pod = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.72, 1.0), cubeMat);
        pod.position.set(ox, 0.46, 0);
        pod.castShadow = true;
        cageGroup.add(pod);
      }

      // Wireframe security cage frame
      const cageEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(5.5, 1.35, 2.0));
      const cageWire = new THREE.LineSegments(
        cageEdges,
        new THREE.LineBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.65 })
      );
      cageWire.position.y = 0.72;
      cageGroup.add(cageWire);

      const orcaTag = this.createMiniLabel("ORCA CAGED BAY", 0x10b981);
      orcaTag.position.set(0, 1.75, 0);
      cageGroup.add(orcaTag);
      group.add(cageGroup);
    } else if (room.style === "vault") {
      // Three isolated Blind Council review lecterns + golden seal ring
      const sealRing = new THREE.Mesh(
        new THREE.TorusGeometry(2.45, 0.055, 12, 48),
        new THREE.MeshStandardMaterial({
          color: 0xf59e0b,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.7,
        })
      );
      sealRing.rotation.x = Math.PI / 2;
      sealRing.position.set(0, baseY + 0.06, 0.1);
      group.add(sealRing);

      for (const lx of [-2.8, 2.8]) {
        const lectern = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.05, 0.7), metalMat);
        lectern.position.set(lx, baseY + 0.52, -0.8);
        lectern.castShadow = true;
        group.add(lectern);

        const screen = new THREE.Mesh(
          new THREE.BoxGeometry(0.76, 0.46, 0.05),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
        );
        screen.position.set(lx, baseY + 1.28, -0.95);
        screen.rotation.x = -0.22;
        group.add(screen);
      }
    } else if (room.style === "studio") {
      // Vertical Skill-Rack server towers along back wall
      for (const sx of [-2.4, 0, 2.4]) {
        const rack = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.7, 0.55), metalMat);
        rack.position.set(sx, baseY + 0.85, -d / 2 + 0.55);
        rack.castShadow = true;
        group.add(rack);
      }
    } else if (room.style === "loft") {
      // Acoustic voice-waveform pillar in the center of the loft
      for (let i = 0; i < 5; i++) {
        const barH = 0.45 + Math.sin(i * 1.1 + 0.5) * 0.45 + 0.35;
        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(0.16, barH, 0.16),
          new THREE.MeshStandardMaterial({
            color: 0xa78bfa,
            emissive: 0xa78bfa,
            emissiveIntensity: 0.55,
          })
        );
        bar.position.set((i - 2) * 0.3, baseY + barH / 2 + 0.08, 0);
        group.add(bar);
      }
    } else if (room.style === "bridge") {
      // Amber Human Approval Gate Arch + pulsing beacon sphere
      const archMat = new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.35,
        metalness: 0.75,
      });
      for (const px of [-2.3, 2.3]) {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.3, 0.32), archMat);
        pillar.position.set(px, baseY + 1.15, 0);
        pillar.castShadow = true;
        group.add(pillar);
      }
      const header = new THREE.Mesh(new THREE.BoxGeometry(4.95, 0.28, 0.36), archMat);
      header.position.set(0, baseY + 2.35, 0);
      group.add(header);

      const beaconMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.1,
      });
      const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), beaconMat);
      beacon.position.set(0, baseY + 3.0, 0);
      beacon.userData = {
        type: "room",
        roomId: room.id,
        label: "Human Approval Gate Bridge",
        sub: "Click to inspect pending owner approvals",
      };
      group.add(beacon);
      this.interactiveObjects.push(beacon);
      this.bridgeBeacon = { mesh: beacon, material: beaconMat };

      // Dual-channel terminal pedestal
      const terminal = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.0, 0.75), metalMat);
      terminal.position.set(0, baseY + 0.5, 0.2);
      group.add(terminal);
    }
  }

  buildAgentStation(agent, room) {
    const station = new THREE.Group();
    const [cx, , cz] = room.center;
    const [ox, oz] = agent.deskOffset;
    const baseY = room.elevation + 0.14;
    station.position.set(cx + ox, baseY, cz + oz);

    // Desk slab + legs
    const deskMat = new THREE.MeshStandardMaterial({
      color: 0x26354d,
      roughness: 0.52,
      metalness: 0.35,
    });
    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.1, 1.05), deskMat);
    deskTop.position.set(0, 0.72, -0.1);
    deskTop.castShadow = true;
    deskTop.receiveShadow = true;
    deskTop.userData = {
      type: "agent",
      roomId: room.id,
      agentId: agent.id,
      label: agent.name,
      sub: agent.role,
    };
    station.add(deskTop);
    this.interactiveObjects.push(deskTop);

    for (const lx of [-0.9, 0.9]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.7, 0.9), deskMat);
      leg.position.set(lx, 0.35, -0.1);
      station.add(leg);
    }

    // Dual subtle emissive monitors
    const monMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: STATUS_COLORS[agent.status] || 0x64748b,
      emissiveIntensity: 0.38,
      roughness: 0.25,
    });
    for (const [mx, rot] of [
      [-0.42, 0.15],
      [0.42, -0.15],
    ]) {
      const mon = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.42, 0.05), monMat);
      mon.position.set(mx, 1.06, -0.4);
      mon.rotation.y = rot;
      station.add(mon);
    }

    // Stylized low-poly agent avatar behind desk
    const statusColor = STATUS_COLORS[agent.status] || 0x64748b;
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.5,
      metalness: 0.3,
    });
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.62, 8), bodyMat);
    torso.position.set(0, 0.85, 0.58);
    torso.castShadow = true;
    torso.userData = deskTop.userData;
    station.add(torso);
    this.interactiveObjects.push(torso);

    const head = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.21, 1),
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.35,
        metalness: 0.15,
      })
    );
    head.position.set(0, 1.38, 0.58);
    head.castShadow = true;
    head.userData = deskTop.userData;
    station.add(head);
    this.interactiveObjects.push(head);

    // Floating status halo ring + activity orb above avatar
    const haloMat = new THREE.MeshBasicMaterial({
      color: statusColor,
      transparent: true,
      opacity: 0.85,
    });
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.035, 10, 24), haloMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 1.72, 0.58);
    station.add(halo);

    // Compact nameplate floating above workstation
    const badge = this.createMiniLabel(agent.name, statusColor);
    badge.position.set(0, 2.18, 0.25);
    station.add(badge);

    this.scene.add(station);
    const record = {
      station,
      agent,
      monMat,
      halo,
      haloMat,
      head,
      badge,
      phase: Math.random() * Math.PI * 2,
    };
    this.agentMeshes.set(agent.id, record);
    this.animatedPulses.push(record);
  }

  createRoomSignSprite(text, accentHex) {
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 104;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "rgba(8, 13, 24, 0.88)";
    ctx.beginPath();
    ctx.roundRect(8, 10, 624, 84, 16);
    ctx.fill();

    const hexStr = "#" + accentHex.toString(16).padStart(6, "0");
    ctx.strokeStyle = hexStr;
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = hexStr;
    ctx.fillRect(26, 28, 10, 48);

    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 32px Inter, system-ui, sans-serif";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 52, 53);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(5.2, 0.84, 1);
    sprite.renderOrder = 10;
    return sprite;
  }

  createMiniLabel(text, colorHex) {
    const canvas = document.createElement("canvas");
    canvas.width = 440;
    canvas.height = 68;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "rgba(9, 14, 26, 0.86)";
    ctx.beginPath();
    ctx.roundRect(6, 6, 428, 56, 12);
    ctx.fill();

    const hexStr = "#" + colorHex.toString(16).padStart(6, "0");
    ctx.strokeStyle = hexStr;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = hexStr;
    ctx.beginPath();
    ctx.arc(28, 34, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#e2e8f0";
    ctx.font = "600 22px ui-monospace, monospace";
    ctx.textBaseline = "middle";
    ctx.fillText(text.slice(0, 26), 48, 35);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(2.55, 0.4, 1);
    sprite.renderOrder = 11;
    return sprite;
  }

  applyStateToScene() {
    for (const agent of this.state.agents) {
      const rec = this.agentMeshes.get(agent.id);
      if (!rec) continue;
      rec.agent = agent;
      const col = STATUS_COLORS[agent.status] || 0x64748b;
      rec.monMat.emissive.setHex(col);
      rec.monMat.emissiveIntensity = agent.status === "working" ? 0.55 : 0.25;
      rec.haloMat.color.setHex(col);
    }

    if (this.bridgeBeacon) {
      const pendingCount = this.getPendingApprovalCount();
      const col = pendingCount > 0 ? 0xf59e0b : 0x10b981;
      this.bridgeBeacon.material.color.setHex(col);
      this.bridgeBeacon.material.emissive.setHex(col);
    }
  }

  getPendingApprovalCount() {
    if (typeof this.state.pendingApprovalCountOverride === "number") {
      return this.state.pendingApprovalCountOverride;
    }
    return (this.state.pendingApprovals || []).length;
  }

  renderHUD() {
    const agents = this.state.agents;
    const active = agents.filter((a) => a.status === "working").length;
    const idle = agents.length - active;
    const pending = this.getPendingApprovalCount();

    this.dom.modeLabel.textContent = this.state.modeLabel;
    this.dom.modePill.classList.toggle("is-live", this.state.mode === "live");
    this.dom.modePill.classList.toggle("is-demo", this.state.mode !== "live");
    this.dom.modePill.title = this.state.sourceNote;

    this.dom.kpiTotal.textContent = String(agents.length);
    this.dom.kpiActive.textContent = String(active);
    this.dom.kpiIdle.textContent = String(idle);
    this.dom.kpiGate.textContent = this.state.gatePolicy;
    this.dom.kpiApprovals.textContent = String(pending);
    this.dom.kpiCalm.textContent = this.state.hostCalm.label;
  }

  renderRoomsMenu() {
    this.dom.roomsMenu.innerHTML = "";
    for (const room of ROOM_BLUEPRINTS) {
      const roomAgents = this.state.agents.filter((a) => a.roomId === room.id);
      const status = this.computeRoomStatus(room.id, roomAgents);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "room-option" + (this.selectedRoomId === room.id ? " active" : "");
      btn.dataset.roomId = room.id;

      const countText =
        room.id === "approval-bridge"
          ? `${this.getPendingApprovalCount()} pending gate(s)`
          : `${roomAgents.length} agent(s)`;

      btn.innerHTML = `
        <span class="room-option-meta">
          <strong>${room.name}</strong>
          <small>${room.tier} · ${countText}</small>
        </span>
        <span class="status-dot status-${status}"></span>
      `;
      btn.addEventListener("click", () => {
        this.dom.roomsMenu.classList.remove("open");
        this.focusRoom(room.id);
      });
      this.dom.roomsMenu.appendChild(btn);
    }
  }

  computeRoomStatus(roomId, roomAgents) {
    if (roomId === "approval-bridge") {
      return this.getPendingApprovalCount() > 0 ? "awaiting_owner" : "done";
    }
    if (roomAgents.some((a) => a.status === "fail")) return "fail";
    if (roomAgents.some((a) => a.status === "awaiting_owner")) return "awaiting_owner";
    if (roomAgents.some((a) => a.status === "working")) return "working";
    return "idle";
  }

  focusRoom(roomId, agentId = null, immediate = false) {
    const room = ROOM_BLUEPRINTS.find((r) => r.id === roomId);
    if (!room) return;
    this.selectedRoomId = roomId;
    this.selectedAgentId = agentId;

    if (this.webglReady) {
      const targetPos = new THREE.Vector3(...room.cameraPos);
      const targetLook = new THREE.Vector3(...room.cameraTarget);
      if (immediate) {
        this.camera.position.copy(targetPos);
        this.controls.target.copy(targetLook);
        this.controls.update();
        this.cameraTween = null;
      } else {
        this.cameraTween = {
          startPos: this.camera.position.clone(),
          endPos: targetPos,
          startTarget: this.controls.target.clone(),
          endTarget: targetLook,
          elapsed: 0,
          duration: 0.72,
        };
      }
      this.highlightSelectedRoom();
    }

    this.renderRoomsMenu();
    this.renderDrawer();
    this.dom.drawer.classList.add("open");
  }

  highlightSelectedRoom() {
    for (const [id, entry] of this.roomMeshes.entries()) {
      const isSelected = id === this.selectedRoomId;
      for (const m of entry.trimMeshes) {
        m.material.emissiveIntensity = isSelected ? 1.35 : 0.55;
      }
    }
  }

  resetOverview(immediate = false) {
    this.selectedRoomId = null;
    this.selectedAgentId = null;
    this.closeDrawer();
    this.renderRoomsMenu();
    if (this.webglReady) {
      this.highlightSelectedRoom();
      if (immediate) {
        this.camera.position.copy(OVERVIEW_CAMERA.pos);
        this.controls.target.copy(OVERVIEW_CAMERA.target);
        this.controls.update();
        this.cameraTween = null;
      } else {
        this.cameraTween = {
          startPos: this.camera.position.clone(),
          endPos: OVERVIEW_CAMERA.pos.clone(),
          startTarget: this.controls.target.clone(),
          endTarget: OVERVIEW_CAMERA.target.clone(),
          elapsed: 0,
          duration: 0.72,
        };
      }
    }
  }

  closeDrawer() {
    this.dom.drawer.classList.remove("open");
  }

  stepRoom(delta) {
    const idx = ROOM_BLUEPRINTS.findIndex((r) => r.id === this.selectedRoomId);
    const nextIdx = (idx + delta + ROOM_BLUEPRINTS.length) % ROOM_BLUEPRINTS.length;
    this.focusRoom(ROOM_BLUEPRINTS[nextIdx].id);
  }

  renderDrawer() {
    const room = ROOM_BLUEPRINTS.find((r) => r.id === this.selectedRoomId);
    if (!room) return;
    const roomAgents = this.state.agents.filter((a) => a.roomId === room.id);

    this.dom.drawerTier.textContent = room.tier;
    this.dom.drawerTitle.textContent = room.name;
    this.dom.drawerDesc.textContent = room.description;

    // Gate & bay posture box
    const metrics = [...room.bayMetrics];
    if (room.id === "tier2-worktree" && this.state.orcaBay) {
      metrics[0] = { label: this.state.orcaBay.label, value: this.state.orcaBay.detail };
    }
    this.dom.drawerGateBox.innerHTML =
      `<div class="drawer-gate-row"><span>Gate Policy</span><code>${room.gateRule}</code></div>` +
      metrics
        .map(
          (m) =>
            `<div class="drawer-gate-row"><span>${m.label}</span><code>${m.value}</code></div>`
        )
        .join("");

    // Agents OR Pending Approvals
    if (room.id === "approval-bridge") {
      const approvals = this.state.pendingApprovals || [];
      this.dom.drawerContent.innerHTML = `
        <div>
          <div class="section-heading">Pending Human Approvals (${approvals.length})</div>
          <div class="agent-list">
            ${
              approvals.length === 0
                ? `<div class="agent-card"><div class="agent-name">No Pending Approvals</div><div class="agent-mission">All owner spend, publish, and submit gates are clear.</div></div>`
                : approvals
                    .map(
                      (ap) => `
                <div class="agent-card">
                  <div class="agent-card-top">
                    <span class="agent-name">${ap.title}</span>
                    <span class="status-pill awaiting_owner">Owner Gate</span>
                  </div>
                  <div class="agent-role">${ap.scope}</div>
                  <div class="agent-mission">${ap.recommended}</div>
                </div>`
                    )
                    .join("")
            }
          </div>
        </div>
      `;
    } else {
      this.dom.drawerContent.innerHTML = `
        <div>
          <div class="section-heading">Assigned Agents (${roomAgents.length})</div>
          <div class="agent-list">
            ${roomAgents
              .map(
                (ag) => `
              <div class="agent-card ${this.selectedAgentId === ag.id ? "selected" : ""}" data-agent-id="${ag.id}">
                <div class="agent-card-top">
                  <span class="agent-name">${ag.name}</span>
                  <span class="status-pill ${ag.status}">${STATUS_LABELS[ag.status] || ag.status}</span>
                </div>
                <div class="agent-role">${ag.role} · ${ag.model}</div>
                <div class="agent-mission">${ag.mission}</div>
                <div class="drawer-gate-row"><span>Gate</span><code>${ag.gateStatus}</code></div>
                <div class="artifact-tags">
                  ${(ag.artifacts || [])
                    .map((art) => `<span class="artifact-tag">${art}</span>`)
                    .join("")}
                </div>
              </div>`
              )
              .join("")}
          </div>
        </div>
      `;
      this.dom.drawerContent.querySelectorAll(".agent-card").forEach((card) => {
        card.addEventListener("click", () => {
          this.selectedAgentId = card.dataset.agentId;
          this.renderDrawer();
        });
      });
    }
  }

  onPointerMove(event) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.interactiveObjects, false);
    if (hits.length > 0) {
      const hit = hits[0].object.userData;
      this.hoveredTarget = hit;
      this.renderer.domElement.style.cursor = "pointer";
      this.dom.tooltip.innerHTML = `<strong>${hit.label}</strong><small>${hit.sub}</small>`;
      this.dom.tooltip.style.left = `${event.clientX}px`;
      this.dom.tooltip.style.top = `${event.clientY}px`;
      this.dom.tooltip.classList.add("visible");
    } else {
      this.hoveredTarget = null;
      this.renderer.domElement.style.cursor = "grab";
      this.dom.tooltip.classList.remove("visible");
    }
  }

  onPointerUp(event) {
    const dx = event.clientX - this.pointerDownPos.x;
    const dy = event.clientY - this.pointerDownPos.y;
    if (Math.hypot(dx, dy) > 6) return; // Dragged orbit, not click

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.interactiveObjects, false);
    if (hits.length > 0) {
      const data = hits[0].object.userData;
      this.focusRoom(data.roomId, data.agentId || null);
    }
  }

  onResize() {
    if (!this.webglReady) return;
    const width = this.dom.viewport.clientWidth || window.innerWidth;
    const height = this.dom.viewport.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.getElapsedTime();

    // Smooth camera focus tween
    if (this.cameraTween) {
      this.cameraTween.elapsed += dt;
      const rawT = Math.min(this.cameraTween.elapsed / this.cameraTween.duration, 1);
      const t = 1 - Math.pow(1 - rawT, 3); // cubic ease-out
      this.camera.position.lerpVectors(
        this.cameraTween.startPos,
        this.cameraTween.endPos,
        t
      );
      this.controls.target.lerpVectors(
        this.cameraTween.startTarget,
        this.cameraTween.endTarget,
        t
      );
      if (rawT >= 1) this.cameraTween = null;
    }

    // Subtle per-agent status pulse
    for (const rec of this.animatedPulses) {
      const st = rec.agent.status;
      if (st === "working") {
        const pulse = 1 + Math.sin(elapsed * 3.1 + rec.phase) * 0.12;
        rec.halo.scale.set(pulse, pulse, 1);
        rec.halo.position.y = 1.72 + Math.sin(elapsed * 2.2 + rec.phase) * 0.06;
      } else if (st === "awaiting_owner") {
        const pulse = 1 + Math.sin(elapsed * 4.5 + rec.phase) * 0.16;
        rec.halo.scale.set(pulse, pulse, 1);
      } else if (st === "fail") {
        const pulse = 1 + Math.sin(elapsed * 7.5 + rec.phase) * 0.2;
        rec.halo.scale.set(pulse, pulse, 1);
      } else {
        rec.halo.scale.set(0.95, 0.95, 1);
        rec.halo.position.y = 1.7;
      }
    }

    // Approval Gate Bridge beacon rotation + pulse
    if (this.bridgeBeacon) {
      this.bridgeBeacon.mesh.rotation.y = elapsed * 1.15;
      this.bridgeBeacon.mesh.position.y = 3.5 + Math.sin(elapsed * 2.4) * 0.12;
      this.bridgeBeacon.material.emissiveIntensity =
        0.95 + Math.sin(elapsed * 3.5) * 0.35;
    }

    // Walkway telemetry packets
    for (const pkt of this.dataPackets) {
      const t = (elapsed * pkt.speed + pkt.phase) % 1;
      pkt.mesh.position.lerpVectors(pkt.from, pkt.to, t);
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  showGracefulFallback(err) {
    this.webglReady = false;
    this.dom.fallback.classList.add("visible");
    this.dom.fallbackGrid.innerHTML = ROOM_BLUEPRINTS.map((room) => {
      const agents = this.state.agents.filter((a) => a.roomId === room.id);
      return `
        <div class="agent-card" data-room-id="${room.id}">
          <div class="drawer-tier">${room.tier}</div>
          <div class="agent-name">${room.name}</div>
          <div class="agent-mission">${room.description}</div>
          <div class="agent-role">${agents.map((a) => a.name).join(" · ") || "Human Approval Gate"}</div>
        </div>
      `;
    }).join("");
    this.dom.fallbackGrid.querySelectorAll(".agent-card").forEach((el) => {
      el.addEventListener("click", () => this.focusRoom(el.dataset.roomId));
    });
    const note = document.getElementById("fallback-note");
    if (note) {
      note.textContent = `WebGL unavailable in this browser (${err.message}); showing interactive 2D architectural overview.`;
    }
  }
}

const app = new NorthStarHQApp();
app.init();
