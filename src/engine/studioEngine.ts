import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  BODY_CAT,
  CarConfig,
  MODELS,
  PAL,
  ScenarioId,
  STEP_META,
  baseCfg,
  clamp,
  lerp,
  rivalCfgFromPlayer,
} from '../types/car';
import {
  Accessories,
  AssemblyPart,
  BuiltCar,
  Bumpers,
  CarBody,
  CarChassis,
  PlateKit,
  Suspension,
  Wheels,
  buildCar,
} from './carBuilder';
import { ClayKit, Ease, V3 } from './clay';
import { Decals } from './decals';
import { SceneryRig, buildScenario } from './scenery';
import { SoundKit } from './sound';

export interface EngineCallbacks {
  onBuildProgress?: (step: number, progress: number) => void;
  onBuildFinish?: () => void;
  onDriveChange?: (state: {
    driving: boolean;
    isRace: boolean;
    countdown: number | null;
    lap: number;
    totalLaps: number;
    turbo: boolean;
    status: string;
    winner: 'player' | 'rival' | null;
  }) => void;
  onPartLand?: (key: string) => void;
  onContextLost?: () => void;
  onVideoProgress?: (info: {
    recording: boolean;
    pct: number;
    elapsed: number;
    dur: number;
    stage: string;
    url?: string;
    sizeMb?: string;
    error?: string;
  }) => void;
}

export interface VideoExportOpts {
  fmt: '16:9' | '9:16' | '1:1';
  res: '1080' | '2160';
  cam: 'orbit' | 'close' | 'fixed';
  dur: number;
  drive: boolean;
  sound: boolean;
}

interface TweenItem {
  tag?: string;
  start: number;
  dur: number;
  step: (k: number) => void;
  done?: () => void;
}

// Wider track constants — big enough for 2 Monster Trucks side-by-side!
const TRACK_RX = 13.5;
const TRACK_RZ = 9.5;
const TRACK_HALF_W = 3.4; // total track width = 6.8 units!
const BRIDGE_U = 0.5; // scenic elevated bridge on back straight!

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

// Reusable scratch math objects (zero GC in hot loop!)
const _m4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scale = new THREE.Vector3();
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vC = new THREE.Vector3();

export class StudioEngine {
  container: HTMLElement;
  callbacks: EngineCallbacks;
  isSoftwareGl: boolean;
  renderer!: THREE.WebGLRenderer;
  scene!: THREE.Scene;
  camera!: THREE.PerspectiveCamera;
  controls!: OrbitControls;
  hemiLight!: THREE.HemisphereLight;
  keyLight!: THREE.DirectionalLight;
  fillLight!: THREE.DirectionalLight;
  rimLight!: THREE.DirectionalLight;
  envTex!: THREE.Texture;

  carRoot!: THREE.Group;
  rivalRoot!: THREE.Group;
  turntable!: THREE.Group;
  scenery: SceneryRig | null = null;
  trackGroup: THREE.Group | null = null;
  trackCurve!: THREE.CatmullRomCurve3;
  trackLen = 1;
  cones: { g: THREE.Group; pos: THREE.Vector3; wob: number }[] = [];

  playerCar: BuiltCar | null = null;
  rivalCar: BuiltCar | null = null;
  cfg: CarConfig = baseCfg();
  step = 8;

  // Showcase states
  showcase = { rotate: false, spin: false, bounce: false };
  private hornPulse = 0;
  private driverWaveBoost = 0;

  // Assembly animation
  private windows = new Map<string, [number, number]>();
  playingBuild = false;
  private buildP = 0;
  private buildDur = 24;
  private tweens: TweenItem[] = [];

  // Drive / Race state
  driving = false;
  animatingDrive = false;
  isRace = false;
  private countdownTimer = -1;
  private lastCountdownInt = 99;
  private playerU = 0;
  private rivalU = 0;
  private playerDist = 0;
  private rivalDist = 0;
  private playerLane = 0;
  private rivalLane = 0;
  private turboActive = false;
  private turboTriggered = false;
  private raceWinner: 'player' | 'rival' | null = null;
  private puffT = 0;
  private exporting = false;

  // Particles
  private dust: { sp: THREE.Sprite; life: number; vel: THREE.Vector3; size: number }[] = [];
  private confetti!: THREE.InstancedMesh;
  private confData: { p: THREE.Vector3; v: THREE.Vector3; r: number; vr: number; life: number }[] = [];

  // Camera
  scriptedCam = false;
  private camPresetTarget: THREE.Vector3 | null = null;
  private camLookTarget = new THREE.Vector3(0, 1.3, 0);

  // Lifecycle
  private frameId = 0;
  private disposed = false;
  private lastTime = 0;
  private ro: ResizeObserver | null = null;

  // Video export
  private vid = {
    recording: false,
    rec: null as MediaRecorder | null,
    chunks: [] as Blob[],
    renderer: null as THREE.WebGLRenderer | null,
    cam: null as THREE.PerspectiveCamera | null,
    comp: null as HTMLCanvasElement | null,
    ctx: null as CanvasRenderingContext2D | null,
    t0: 0,
    dur: 45,
    opts: null as VideoExportOpts | null,
    snapCfg: null as CarConfig | null,
    snapStep: 8,
    phase: { ready: false, drive: false, engine: false, horn: false },
    url: null as string | null,
    envTex: null as THREE.Texture | null,
    dest: null as MediaStreamAudioDestinationNode | null,
    caption: '',
    tt: 0,
  };

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();
    this.initScene();
    this.buildTrack();
    this.applyScenario(this.cfg.scenario);
    this.rebuildCar(this.cfg, this.step);
    this.startLoop();
  }

  private initScene() {
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.domElement.className = 'block w-full h-full touch-none';
    this.container.innerHTML = '';
    this.container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.callbacks.onContextLost?.();
    });

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#BEEBFF');
    this.scene.fog = new THREE.Fog('#BEEBFF', 38, 92);

    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 160);
    this.camera.position.set(6.8, 4.1, 7.6);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTex;
    pmrem.dispose();

    // Warm / cool 3-point lighting rig
    this.hemiLight = new THREE.HemisphereLight('#DFF5FF', '#A8C890', 0.85);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#FFF5DC', 1.6);
    this.keyLight.position.set(14, 22, 10);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.left = -26;
    this.keyLight.shadow.camera.right = 26;
    this.keyLight.shadow.camera.top = 26;
    this.keyLight.shadow.camera.bottom = -26;
    this.keyLight.shadow.camera.far = 65;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.fillLight = new THREE.DirectionalLight('#BFE3FF', 0.5);
    this.fillLight.position.set(-14, 10, -8);
    this.scene.add(this.fillLight);

    this.rimLight = new THREE.DirectionalLight('#FFE6B8', 0.55);
    this.rimLight.position.set(-8, 12, -16);
    this.scene.add(this.rimLight);

    // Center showcase turntable platform inside the oval track
    this.turntable = new THREE.Group();
    const base = ClayKit.mesh(ClayKit.cyl(3.8, 4.05, 0.34, 48), ClayKit.mat('#FFFDF7', { rough: 0.68 }));
    base.position.y = 0.17;
    this.turntable.add(base);

    const bandC = document.createElement('canvas');
    bandC.width = 128;
    bandC.height = 32;
    const bx = bandC.getContext('2d')!;
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 2; j++) {
        bx.fillStyle = (i + j) % 2 ? PAL.ink : '#FFC93C';
        bx.fillRect(i * 16, j * 16, 16, 16);
      }
    }
    const bandT = new THREE.CanvasTexture(bandC);
    bandT.wrapS = THREE.RepeatWrapping;
    bandT.repeat.set(10, 1);
    bandT.colorSpace = THREE.SRGBColorSpace;
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(3.96, 4.0, 0.16, 48, 1, true),
      new THREE.MeshStandardMaterial({ map: bandT, roughness: 0.65 })
    );
    band.position.y = 0.1;
    this.turntable.add(band);

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const st = new THREE.Mesh(
        ClayKit.star(0.16, 0.07, 5, 0.06),
        ClayKit.mat([PAL.red, PAL.blue, PAL.pink, PAL.lime][i])
      );
      st.position.set(Math.cos(a) * 3.55, 0.37, Math.sin(a) * 3.55);
      st.rotation.x = -Math.PI / 2;
      this.turntable.add(st);
    }
    this.scene.add(this.turntable);

    // Player & Rival roots
    this.carRoot = new THREE.Group();
    this.carRoot.position.set(0, 0.34, 0);
    this.carRoot.rotation.order = 'YXZ';
    this.scene.add(this.carRoot);

    const blob = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 3.8),
      new THREE.MeshBasicMaterial({
        map: ClayKit.radialTex('blob', 'rgba(51,39,42,0.34)', 'rgba(51,39,42,0)'),
        transparent: true,
        depthWrite: false,
      })
    );
    blob.rotation.x = -Math.PI / 2;
    blob.position.y = 0.02;
    this.carRoot.add(blob);

    this.rivalRoot = new THREE.Group();
    this.rivalRoot.visible = false;
    this.rivalRoot.rotation.order = 'YXZ';
    this.scene.add(this.rivalRoot);

    // Dust sprite pool
    const dustTex = ClayKit.radialTex('dust', 'rgba(255,244,225,0.9)', 'rgba(255,244,225,0)');
    for (let i = 0; i < 48; i++) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: dustTex, transparent: true, opacity: 0, depthWrite: false })
      );
      sp.visible = false;
      this.scene.add(sp);
      this.dust.push({ sp, life: 0, vel: V3(), size: 1 });
    }

    // Confetti instanced mesh
    this.confetti = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(0.18, 0.28),
      new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
      180
    );
    this.confetti.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.confetti.count = 0;
    this.confetti.frustumCulled = false;
    this.scene.add(this.confetti);
    const cCols = [PAL.red, PAL.yellow, PAL.turqL, PAL.blue, PAL.pink, PAL.lime, PAL.orange, PAL.purple];
    for (let i = 0; i < 180; i++) {
      this.confData.push({ p: V3(), v: V3(), r: Math.random() * 7, vr: (Math.random() - 0.5) * 8, life: 0 });
      this.confetti.setColorAt(i, new THREE.Color(cCols[i % 8]));
    }
    if (this.confetti.instanceColor) this.confetti.instanceColor.needsUpdate = true;

    // Controls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 1.35, 0);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = false;
    this.controls.minDistance = 4.4;
    this.controls.maxDistance = 24;
    this.controls.maxPolarAngle = 1.44;
    this.controls.minPolarAngle = 0.14;
    this.controls.autoRotateSpeed = 1.7;
    this.controls.addEventListener('start', () => {
      this.camPresetTarget = null;
    });

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(this.container);
    this.resize();
  }

  private buildTrack() {
    if (this.trackGroup) {
      this.scene.remove(this.trackGroup);
    }
    const g = new THREE.Group();
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      pts.push(V3(Math.cos(a) * TRACK_RX, 0, Math.sin(a) * TRACK_RZ));
    }
    this.trackCurve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.5);
    this.trackLen = this.trackCurve.getLength();

    // Wide extruded ribbon track surface (6.8 units wide!)
    const shape = new THREE.Shape();
    shape.absellipse(0, 0, TRACK_RX + TRACK_HALF_W, TRACK_RZ + TRACK_HALF_W, 0, Math.PI * 2, false, 0);
    const hole = new THREE.Path();
    hole.absellipse(0, 0, TRACK_RX - TRACK_HALF_W, TRACK_RZ - TRACK_HALF_W, 0, Math.PI * 2, true, 0);
    shape.holes.push(hole);

    const roadMat = ClayKit.mat('#4B5563', { rough: 0.9, bump: 0.015 });
    roadMat.userData.trackRole = 'road';
    const roadMesh = new THREE.Mesh(
      new THREE.ExtrudeGeometry(shape, {
        depth: 0.16,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.04,
        bevelSegments: 2,
        curveSegments: 64,
      }),
      roadMat
    );
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.receiveShadow = true;
    g.add(roadMesh);

    // Center dashed lane divider (splits inner lane & outer lane clearly for 2-car races!)
    const dashMat = ClayKit.mat('#FFE047', { rough: 0.65 });
    for (let i = 0; i < 56; i++) {
      const u = i / 56;
      const p = this.trackCurve.getPointAt(u);
      const tan = this.trackCurve.getTangentAt(u);
      const d = ClayKit.mesh(ClayKit.box(0.82, 0.04, 0.18, 0.01, 0), dashMat);
      d.position.set(p.x, 0.19 + this.bridgeHeight(u), p.z);
      d.rotation.y = Math.atan2(-tan.z, tan.x);
      g.add(d);
    }

    // Alternating curbs along inner AND outer boundaries (clear visual track edge!)
    const curbAMat = ClayKit.mat(PAL.red, { rough: 0.7 });
    curbAMat.userData.trackRole = 'curbA';
    const curbBMat = ClayKit.mat('#FFFDF7', { rough: 0.7 });
    curbBMat.userData.trackRole = 'curbB';
    const railMat = ClayKit.mat('#E2E8F0', { rough: 0.55, metal: 0.25 });

    for (let i = 0; i < 84; i++) {
      const u = i / 84;
      const p = this.trackCurve.getPointAt(u);
      const tan = this.trackCurve.getTangentAt(u);
      const n = V3(-tan.z, 0, tan.x).normalize();
      const rotY = Math.atan2(-tan.z, tan.x);
      const by = this.bridgeHeight(u);

      for (const s of [-1, 1]) {
        const curb = ClayKit.mesh(ClayKit.box(0.62, 0.18, 0.42, 0.03, 0), i % 2 ? curbAMat : curbBMat);
        const pp = p.clone().addScaledVector(n, s * (TRACK_HALF_W + 0.08));
        curb.position.set(pp.x, 0.21 + by, pp.z);
        curb.rotation.y = rotY;
        g.add(curb);

        // Low safety barrier posts along the outer edge & bridge
        if (i % 3 === 0 || (by > 0.08 && i % 2 === 0)) {
          const post = ClayKit.mesh(ClayKit.cyl(0.06, 0.06, by > 0.08 ? 0.9 : 0.45), railMat);
          const rp = p.clone().addScaledVector(n, s * (TRACK_HALF_W + 0.36));
          post.position.set(rp.x, by + (by > 0.08 ? 0.58 : 0.36), rp.z);
          g.add(post);
        }
      }
    }

    // Scenic Elevated Rainbow Suspense Bridge at u = 0.5 (adds thrilling race drama!)
    const bridgeSegs = 16;
    const bridgeCols = [PAL.red, PAL.orange, PAL.yellow, PAL.lime, PAL.turqL, PAL.blue];
    for (let i = 0; i <= bridgeSegs; i++) {
      const u = BRIDGE_U - 0.1 + (i / bridgeSegs) * 0.2;
      const p = this.trackCurve.getPointAt((u + 1) % 1);
      const tan = this.trackCurve.getTangentAt((u + 1) % 1);
      const n = V3(-tan.z, 0, tan.x).normalize();
      const y = this.bridgeHeight(u);
      const deck = ClayKit.mesh(
        ClayKit.box(1.1, 0.26, TRACK_HALF_W * 2 + 0.4, 0.04, 0),
        ClayKit.mat(bridgeCols[i % bridgeCols.length], { rough: 0.65 })
      );
      deck.position.set(p.x, y + 0.06, p.z);
      deck.rotation.y = Math.atan2(-tan.z, tan.x);
      g.add(deck);

      // Bridge arches along both sides
      if (i % 2 === 0) {
        for (const s of [-1, 1]) {
          const bp = p.clone().addScaledVector(n, s * (TRACK_HALF_W + 0.25));
          const beam = ClayKit.mesh(
            ClayKit.box(1.6, 0.14, 0.14, 0.03, 0),
            ClayKit.mat('#FFFDF7', { rough: 0.45 })
          );
          beam.position.set(bp.x, y + 1.05, bp.z);
          beam.rotation.y = Math.atan2(-tan.z, tan.x);
          g.add(beam);
        }
      }
    }

    // Start / Finish Checkered Arch spanning the FULL wide track!
    const p0 = this.trackCurve.getPointAt(0);
    const t0 = this.trackCurve.getTangentAt(0);
    const n0 = V3(-t0.z, 0, t0.x).normalize();
    const archRot = Math.atan2(-t0.z, t0.x);
    const arch = new THREE.Group();
    for (const s of [-1, 1]) {
      const post = ClayKit.mesh(ClayKit.cyl(0.2, 0.24, 4.3), ClayKit.mat(PAL.red));
      const pp = p0.clone().addScaledVector(n0, s * (TRACK_HALF_W + 0.45));
      post.position.set(pp.x, 2.15, pp.z);
      arch.add(post);
      const cap = ClayKit.mesh(ClayKit.sph(0.28), ClayKit.mat(PAL.yellow));
      cap.position.set(pp.x, 4.45, pp.z);
      arch.add(cap);
    }
    const topBar = ClayKit.mesh(ClayKit.box(0.55, 0.88, TRACK_HALF_W * 2 + 1.4, 0.12), ClayKit.mat('#FFFDF7'));
    topBar.position.set(p0.x, 4.2, p0.z);
    topBar.rotation.y = archRot;
    arch.add(topBar);
    const ban = new THREE.Mesh(
      new THREE.PlaneGeometry(TRACK_HALF_W * 2 + 0.9, 0.72),
      new THREE.MeshStandardMaterial({ map: PlateKit.flagTex(), side: THREE.DoubleSide, roughness: 0.55 })
    );
    ban.position.set(p0.x, 4.2, p0.z);
    ban.rotation.y = archRot + Math.PI / 2;
    arch.add(ban);

    // Painted finish line checkered strip on the road
    const fStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(TRACK_HALF_W * 2 - 0.1, 1.3),
      new THREE.MeshStandardMaterial({ map: PlateKit.flagTex(), roughness: 0.75 })
    );
    fStrip.rotation.x = -Math.PI / 2;
    fStrip.rotation.z = archRot + Math.PI / 2;
    fStrip.position.set(p0.x, 0.21, p0.z);
    arch.add(fStrip);
    g.add(arch);

    // Cones placed safely on the outer shoulder
    this.cones = [];
    for (let i = 0; i < 8; i++) {
      const u = (i / 8 + 0.08) % 1;
      if (Math.abs(u - BRIDGE_U) < 0.12) continue;
      const p = this.trackCurve.getPointAt(u);
      const tan = this.trackCurve.getTangentAt(u);
      const n = V3(-tan.z, 0, tan.x).normalize();
      const pp = p.clone().addScaledVector(n, (i % 2 ? 1 : -1) * (TRACK_HALF_W + 0.9));
      const cone = new THREE.Group();
      cone.add(ClayKit.mesh(ClayKit.box(0.36, 0.08, 0.36, 0.02), ClayKit.mat('#E86A2A')));
      const cc = ClayKit.mesh(ClayKit.cone(0.18, 0.52), ClayKit.mat(PAL.orange));
      cc.position.y = 0.3;
      cone.add(cc);
      const stripe = ClayKit.mesh(ClayKit.tor(0.13, 0.03), ClayKit.mat('#FFFDF7'));
      stripe.rotation.x = Math.PI / 2;
      stripe.position.y = 0.28;
      cone.add(stripe);
      cone.position.set(pp.x, 0.05, pp.z);
      g.add(cone);
      this.cones.push({ g: cone, pos: pp, wob: 0 });
    }

    this.scene.add(g);
    this.trackGroup = g;
  }

  bridgeHeight(u: number): number {
    let d = Math.abs((((u % 1) + 1) % 1) - BRIDGE_U);
    d = Math.min(d, 1 - d);
    if (d > 0.095) return 0;
    const t = d / 0.095;
    return Math.cos(t * Math.PI * 0.5) ** 2 * 1.45;
  }

  applyScenario(id: ScenarioId) {
    if (this.scenery) {
      this.scene.remove(this.scenery.group);
      ClayKit.disposeTree(this.scenery.group);
      this.scenery = null;
    }
    const rig = buildScenario(id);
    this.scenery = rig;
    this.scene.add(rig.group);
    this.scene.background = new THREE.Color(rig.skyColor);
    this.scene.fog = new THREE.Fog(rig.fogColor, rig.fogNear, rig.fogFar);
    this.hemiLight.color.set(rig.hemiSky);
    this.hemiLight.groundColor.set(rig.hemiGround);
    this.keyLight.color.set(rig.keyColor);
    this.keyLight.intensity = rig.keyIntensity;

    // Retint road & curbs to harmonize with the chosen scenario!
    if (this.trackGroup) {
      this.trackGroup.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) {
          const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial;
          if (m.userData.trackRole === 'road') m.color.set(rig.trackColor);
          if (m.userData.trackRole === 'curbA') m.color.set(rig.curbA);
          if (m.userData.trackRole === 'curbB') m.color.set(rig.curbB);
        }
      });
    }
  }

  private addTween(t: Omit<TweenItem, 'start'> & { delay?: number }) {
    this.tweens.push({ ...t, start: performance.now() + (t.delay || 0) });
  }

  private killTweens(tagPrefix: string) {
    this.tweens = this.tweens.filter((tw) => !tw.tag || !tw.tag.startsWith(tagPrefix));
  }

  rebuildCar(cfg: CarConfig, step: number, hintKey?: string) {
    this.cfg = cfg;
    this.step = step;

    if (this.playerCar) {
      this.killTweens('part_');
      ClayKit.disposeTree(this.playerCar.root);
      this.carRoot.remove(this.playerCar.root);
    }

    const built = buildCar(cfg);
    this.playerCar = built;
    this.carRoot.add(built.root);
    this.attachParts(built.parts);
    this.applyStepInstant(step);

    if (hintKey) {
      const part = built.parts.find((p) => p.key === hintKey);
      if (part && step >= part.step) {
        this.setPartT(part, 0, true);
        this.addTween({
          tag: 'part_' + part.key,
          dur: 580,
          step: (k) => this.setPartT(part, k),
        });
      }
    }
  }

  private attachParts(parts: AssemblyPart[]) {
    const total = parts.reduce((s, p) => s + p.weight, 0) + 0.06;
    let acc = 0;
    this.windows.clear();
    for (const p of parts) {
      this.windows.set(p.key, [acc / total, (acc + p.weight) / total]);
      acc += p.weight;
    }
  }

  private setPartT(part: AssemblyPart, t: number, instant = false) {
    t = clamp(t, 0, 1);
    if (part.handler) {
      part.handler(t);
      if (!instant && part.lastT < 0.8 && t >= 0.8) {
        this.onPartLand(part);
      }
      part.t = t;
      part.lastT = t;
      return;
    }
    const g = part.group;
    if (!g) return;
    if (t <= 0.001) {
      g.visible = false;
      part.t = 0;
      part.lastT = t;
      return;
    }
    g.visible = true;
    const b = part.base;
    const br = part.baseRot;
    g.rotation.set(br.x, br.y, br.z);
    g.scale.set(1, 1, 1);
    if (part.entry === 'drop' || part.entry === 'lower') {
      const e = Ease.outBack(t);
      g.position.set(b.x, b.y + (1 - e) * (part.entry === 'drop' ? 4.8 : 4.0), b.z);
      g.rotation.z = br.z + (1 - t) * 0.22;
      const k = clamp((t - 0.72) / 0.28, 0, 1);
      const sq = 1 - Math.sin(k * Math.PI) * 0.07;
      g.scale.set(1 + (1 - sq) * 0.5, sq, 1 + (1 - sq) * 0.5);
    } else if (part.entry === 'roll') {
      const e = Ease.outCubic(t);
      const dx = Math.sign(b.x) || 1;
      g.position.set(b.x + (1 - e) * dx * 4.0, b.y + Math.sin(t * Math.PI) * 0.24, b.z + (1 - e) * Math.sign(b.z) * 1.0);
      const spin = g.getObjectByName('spin');
      if (spin) spin.rotation.z = (1 - e) * -dx * Math.PI * 3;
    } else if (part.entry === 'slide') {
      const e = Ease.outBack(t);
      g.position.copy(b).addScaledVector(part.off, 1 - e);
    } else {
      g.scale.setScalar(Math.max(0.001, Ease.outBack(t)));
      g.position.copy(b);
    }
    if (!instant && part.lastT < 0.8 && t >= 0.8) {
      this.onPartLand(part);
    }
    part.t = t;
    part.lastT = t;
  }

  private onPartLand(part: AssemblyPart) {
    if (!this.playerCar) return;
    let pos = V3(0, 1.3, 0);
    if (part.group) {
      pos = new THREE.Box3().setFromObject(part.group).getCenter(new THREE.Vector3());
    }
    this.puff(pos, 4, 0.5, 0.65);
    if (part.key === 'body' || part.key === 'frame') SoundKit.thud();
    else SoundKit.pop();
    this.callbacks.onPartLand?.(part.key);
  }

  applyStepInstant(step: number) {
    this.step = step;
    if (!this.playerCar) return;
    for (const part of this.playerCar.parts) {
      this.setPartT(part, part.step <= step ? 1 : 0, true);
    }
  }

  installStep(k: number, delayBase = 0) {
    if (!this.playerCar) return;
    const list = this.playerCar.parts.filter((p) => p.step === k);
    list.forEach((part, i) => {
      const t0 = part.t;
      this.addTween({
        tag: 'part_' + part.key,
        dur: 600,
        delay: delayBase + i * 90,
        step: (t) => this.setPartT(part, lerp(t0, 1, t)),
      });
    });
  }

  uninstallStep(k: number, delayBase = 0) {
    if (!this.playerCar) return;
    const list = this.playerCar.parts.filter((p) => p.step === k).reverse();
    list.forEach((part, i) => {
      const t0 = part.t;
      this.addTween({
        tag: 'part_' + part.key,
        dur: 280,
        delay: delayBase + i * 40,
        step: (t) => this.setPartT(part, lerp(t0, 0, t)),
      });
    });
  }

  jumpToStep(k: number) {
    if (this.playingBuild) return;
    k = clamp(k, 0, 8);
    if (k === this.step) return;
    if (k > this.step) {
      for (let s = this.step + 1; s <= k; s++) this.installStep(s, (s - this.step - 1) * 340);
    } else {
      for (let s = this.step; s > k; s--) this.uninstallStep(s, (this.step - s) * 160);
    }
    this.step = k;
    SoundKit.whoosh();
    if (k === 8) {
      setTimeout(() => this.triggerRevealReward(), 900);
    }
  }

  replayStep(k: number) {
    if (!this.playerCar) return;
    const s = Math.max(1, k);
    this.playerCar.parts.filter((p) => p.step === s).forEach((p) => this.setPartT(p, 0, true));
    this.installStep(s);
    SoundKit.whoosh();
  }

  playAssembly(dur = 18) {
    if (this.driving || this.animatingDrive) this.stopDrive();
    this.killTweens('part_');
    this.playingBuild = true;
    this.buildP = 0;
    this.buildDur = dur;
    this.setBuildProgress(0);
    this.step = 0;
    this.scriptedCam = true;
    this.controls.enabled = false;
    this.controls.autoRotate = false;
    SoundKit.whoosh();
    this.callbacks.onBuildProgress?.(1, 0);
  }

  skipAssembly() {
    if (this.playingBuild) this.finishAssembly();
  }

  private setBuildProgress(p: number) {
    this.buildP = p;
    if (!this.playerCar) return;
    for (const part of this.playerCar.parts) {
      const w = this.windows.get(part.key);
      if (w) this.setPartT(part, clamp((p - w[0]) / (w[1] - w[0]), 0, 1));
    }
  }

  private currentBuildStep(): number {
    if (!this.playerCar) return 1;
    let s = 1;
    for (const part of this.playerCar.parts) {
      const w = this.windows.get(part.key);
      if (w && this.buildP >= w[0]) s = Math.max(s, part.step);
    }
    return s;
  }

  private finishAssembly() {
    this.playingBuild = false;
    this.setBuildProgress(1);
    this.step = 8;
    this.scriptedCam = false;
    this.controls.enabled = true;
    this.goCamera('hero');
    this.triggerRevealReward();
    this.callbacks.onBuildFinish?.();
  }

  /** Playful reveal reward: Horn "BI-BII!" + bright flashing headlights + wave + bounce + confetti! */
  triggerRevealReward() {
    this.hornPulse = 1.6;
    this.driverWaveBoost = 4.2;
    this.confettiBurst(150);
    SoundKit.horn();
    setTimeout(() => SoundKit.lightsChime(), 160);
    setTimeout(() => SoundKit.fanfare(), 320);
  }

  /** Manual honk button ("BI-BII!") */
  honk() {
    this.hornPulse = 1.1;
    this.driverWaveBoost = Math.max(this.driverWaveBoost, 2.5);
    SoundKit.horn();
    if (this.playerCar) {
      const wp = V3();
      this.carRoot.getWorldPosition(wp);
      wp.y += 1.4;
      this.puff(wp, 3, 0.4, 0.55);
    }
  }

  updatePaint(cfg: CarConfig) {
    this.cfg = cfg;
    if (!this.playerCar) return;
    this.playerCar.applyPaint(cfg);
    const pp = this.playerCar.parts.find((p) => p.key === 'paint');
    this.playerCar.setPaintReveal(pp ? pp.t : 1);
    this.updateFinal();
  }

  updateFinal(cfg?: CarConfig) {
    if (cfg) this.cfg = cfg;
    if (!this.playerCar) return;
    const fp = this.playerCar.parts.find((p) => p.key === 'final');
    if (fp && fp.handler) fp.handler(fp.t);
    this.playerCar.plate.upd();
    // Refresh number decal live if present
    const dp = this.playerCar.parts.find((p) => p.key === 'decal_number');
    if (dp && dp.group && dp.group.children[0]) {
      const me = dp.group.children[0] as THREE.Mesh;
      const mat = me.material as THREE.MeshStandardMaterial;
      mat.map = Decals.tex('number', this.cfg.final.number);
      mat.needsUpdate = true;
    }
  }

  goCamera(preset: 'hero' | 'front' | 'side' | 'rear' | 'top') {
    const map = {
      hero: V3(6.8, 4.1, 7.6),
      front: V3(9.4, 2.7, 0.05),
      side: V3(0.05, 2.7, 9.8),
      rear: V3(-9.4, 2.9, 0.05),
      top: V3(0.05, 11.8, 0.05),
    };
    this.camPresetTarget = map[preset];
    this.camLookTarget.set(0, 1.35, 0);
    SoundKit.click();
  }

  zoomCamera(factor: number) {
    const d = _vA.copy(this.camera.position).sub(this.controls.target);
    const len = clamp(d.length() * factor, 4.4, 24);
    this.camera.position.copy(this.controls.target).addScaledVector(d.normalize(), len);
  }

  // Strictly clamped track pose so neither car EVER leaves the wide road!
  private trackPose(u: number, laneOffset: number, carHalfW: number) {
    u = ((u % 1) + 1) % 1;
    const maxSafe = Math.max(0, TRACK_HALF_W - carHalfW - 0.25);
    const clampedLane = clamp(laneOffset, -maxSafe, maxSafe);
    const p = this.trackCurve.getPointAt(u);
    const tan = this.trackCurve.getTangentAt(u);
    const n = _vB.set(-tan.z, 0, tan.x).normalize();
    const y = 0.2 + this.bridgeHeight(u);
    const rotY = Math.atan2(-tan.z, tan.x);
    const t2 = this.trackCurve.getTangentAt((u + 0.01) % 1);
    let dA = Math.atan2(-t2.z, t2.x) - rotY;
    if (dA > Math.PI) dA -= Math.PI * 2;
    if (dA < -Math.PI) dA += Math.PI * 2;
    const bank = clamp(-dA * 4.5, -0.22, 0.22);
    const slope = (this.bridgeHeight(u + 0.004) - this.bridgeHeight(u - 0.004)) / (0.008 * this.trackLen);
    const pitch = clamp(Math.atan(slope) * 0.85, -0.45, 0.45);
    return {
      pos: V3(p.x + n.x * clampedLane, y, p.z + n.z * clampedLane),
      tan: tan.clone(),
      rotY,
      bank,
      pitch,
      dA,
    };
  }

  private applyCarMotion(
    root: THREE.Group,
    car: BuiltCar,
    pose: ReturnType<StudioEngine['trackPose']>,
    distDelta: number,
    t: number,
    exciting: boolean
  ) {
    root.position.set(pose.pos.x, pose.pos.y + Math.sin(t * (exciting ? 14 : 9)) * 0.03, pose.pos.z);
    root.rotation.set(pose.bank, pose.rotY, pose.pitch);
    // Exact wheel rotation tied to travel distance!
    const dTheta = distDelta / Math.max(0.25, car.wheelR);
    for (const s of car.spins) {
      s.rotation.z -= dTheta * (s.userData.flip ? -1 : 1);
    }
    for (const st of car.steers) {
      if (st.front) st.node.rotation.y = clamp(pose.dA * 12, -0.45, 0.45);
    }
    for (let i = 0; i < car.springs.length; i++) {
      car.springs[i].scale.y = 1 + Math.sin(t * 10 + i) * 0.08;
    }
    car.driver.update(t, true, exciting);
  }

  startDrive(forceRace?: boolean) {
    if (this.driving || this.animatingDrive || this.playingBuild || !this.playerCar) return;
    if (this.step < 8) {
      this.applyStepInstant(8);
    }
    const mode = this.cfg.raceMode;
    this.isRace =
      forceRace !== undefined
        ? forceRace
        : mode === 'race'
          ? true
          : mode === 'solo'
            ? false
            : Math.random() < 0.58; // Surprise rival race ~58% of the time!

    // Prepare rival car for Corrida Final
    if (this.isRace) {
      if (this.rivalCar) {
        ClayKit.disposeTree(this.rivalCar.root);
        this.rivalRoot.remove(this.rivalCar.root);
      }
      const rCfg = rivalCfgFromPlayer(this.cfg);
      this.rivalCar = buildCar(rCfg, false);
      this.rivalCar.parts.forEach((p) => {
        if (p.group) p.group.visible = true;
      });
      this.rivalCar.setLightsIntensity(1);
      this.rivalRoot.add(this.rivalCar.root);
      this.rivalRoot.visible = true;
      this.playerLane = -1.55;
      this.rivalLane = 1.55;
    } else {
      this.rivalRoot.visible = false;
      this.playerLane = 0;
    }

    this.playerU = 0;
    this.rivalU = 0;
    this.playerDist = 0;
    this.rivalDist = 0;
    this.turboActive = false;
    this.turboTriggered = false;
    this.raceWinner = null;
    this.turntable.visible = false;

    const ps = this.trackPose(0, this.playerLane, this.playerCar.halfWidth);
    const rs = this.rivalCar ? this.trackPose(0, this.rivalLane, this.rivalCar.halfWidth) : null;
    if (rs) {
      this.rivalRoot.position.copy(rs.pos);
      this.rivalRoot.rotation.set(0, rs.rotY, 0);
    }

    const from = this.carRoot.position.clone();
    const fromR = this.carRoot.rotation.y;
    this.scriptedCam = true;
    this.controls.enabled = false;
    this.controls.autoRotate = false;
    this.animatingDrive = true;
    SoundKit.whoosh();

    this.addTween({
      tag: 'driveIn',
      dur: 720,
      step: (k) => {
        const e = Ease.inOutCubic(k);
        this.carRoot.position.lerpVectors(from, ps.pos, e);
        this.carRoot.rotation.set(0, lerp(fromR, ps.rotY, e), 0);
      },
      done: () => {
        this.animatingDrive = false;
        this.driving = true;
        this.countdownTimer = this.isRace ? 3.2 : 0;
        this.lastCountdownInt = 4;
        if (!this.isRace) SoundKit.engineStart();
        this.callbacks.onDriveChange?.({
          driving: true,
          isRace: this.isRace,
          countdown: this.isRace ? 3 : null,
          lap: 1,
          totalLaps: 2,
          turbo: false,
          status: this.isRace ? 'Prepare-se para a Corrida Final!' : 'Volta livre com motorista acenando!',
          winner: null,
        });
      },
    });
  }

  stopDrive() {
    if (!this.driving && !this.animatingDrive) return;
    this.driving = false;
    this.animatingDrive = true;
    this.countdownTimer = -1;
    this.turboActive = false;
    SoundKit.engineStop();
    this.rivalRoot.visible = false;
    this.turntable.visible = true;

    const from = this.carRoot.position.clone();
    const fromR = this.carRoot.rotation.y;
    const toR = Math.round(fromR / (Math.PI * 2)) * Math.PI * 2;
    this.addTween({
      tag: 'driveOut',
      dur: 800,
      step: (k) => {
        const e = Ease.inOutCubic(k);
        this.carRoot.position.lerpVectors(from, V3(0, 0.34, 0), e);
        this.carRoot.rotation.set(0, lerp(fromR, toR, e), 0);
      },
      done: () => {
        this.carRoot.rotation.set(0, 0, 0);
        this.animatingDrive = false;
        this.scriptedCam = false;
        this.controls.enabled = true;
        this.goCamera('hero');
      },
    });
    if (this.playerCar) {
      for (const st of this.playerCar.steers) st.node.rotation.y = 0;
      for (const s of this.playerCar.springs) s.scale.y = 1;
    }
    this.callbacks.onDriveChange?.({
      driving: false,
      isRace: this.isRace,
      countdown: null,
      lap: 0,
      totalLaps: 2,
      turbo: false,
      status: '',
      winner: this.raceWinner,
    });
  }

  puff(pos: THREE.Vector3, n = 4, spread = 0.5, size = 0.65) {
    let c = 0;
    for (const d of this.dust) {
      if (d.life > 0) continue;
      d.life = 1;
      d.sp.visible = true;
      d.sp.position.copy(pos).add(V3((Math.random() - 0.5) * spread, Math.random() * spread * 0.4, (Math.random() - 0.5) * spread));
      d.vel.set((Math.random() - 0.5) * 1.1, 0.7 + Math.random() * 0.7, (Math.random() - 0.5) * 1.1);
      d.size = size * (0.65 + Math.random() * 0.7);
      if (++c >= n) break;
    }
  }

  confettiBurst(n = 140) {
    let c = 0;
    for (const d of this.confData) {
      if (c >= n) break;
      d.life = 2.6 + Math.random() * 0.8;
      d.p.set(this.carRoot.position.x + (Math.random() - 0.5) * 7, this.carRoot.position.y + 4 + Math.random() * 3.5, this.carRoot.position.z + (Math.random() - 0.5) * 7);
      d.v.set((Math.random() - 0.5) * 2.4, -0.8 - Math.random() * 1.4, (Math.random() - 0.5) * 2.4);
      c++;
    }
    this.confetti.count = this.confData.length;
  }

  private resize() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync && gl.deleteSync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop() {
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
    this.lastTime = performance.now();
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const dt = Math.min((now - this.lastTime) / 1000, 0.05);
      this.lastTime = now;
      const t = now / 1000;
      this.updateFrame(dt, t, now);
      this.renderer.render(this.scene, this.camera);
      this.updateVideo();
      if (this.isSoftwareGl) this.afterDraw(tick);
      else this.frameId = requestAnimationFrame(tick);
    };
    this.frameId = requestAnimationFrame(tick);
  }

  private updateFrame(dt: number, t: number, now: number) {
    // Tweens
    const keep: TweenItem[] = [];
    for (const tw of this.tweens) {
      if (now < tw.start) {
        keep.push(tw);
        continue;
      }
      const k = clamp((now - tw.start) / tw.dur, 0, 1);
      tw.step(k);
      if (k >= 1) tw.done?.();
      else keep.push(tw);
    }
    this.tweens = keep;

    // Assembly animation
    if (this.playingBuild) {
      this.buildP = Math.min(this.buildP + dt / this.buildDur, 1);
      this.setBuildProgress(this.buildP);
      const az = 0.75 + this.buildP * 2.4;
      const r = 9.0 - 1.8 * Math.sin(this.buildP * Math.PI);
      const h = 4.6 - 1.3 * this.buildP;
      this.camera.position.set(Math.cos(az) * r, h, Math.sin(az) * r);
      this.camera.lookAt(0, 1.3, 0);
      this.callbacks.onBuildProgress?.(this.currentBuildStep(), this.buildP);
      if (this.buildP >= 1) this.finishAssembly();
    }

    // Drive / Race update
    if (this.driving && !this.exporting && this.playerCar) {
      if (this.countdownTimer > 0) {
        this.countdownTimer -= dt;
        const cInt = Math.ceil(this.countdownTimer);
        if (cInt < this.lastCountdownInt && cInt >= 1) {
          this.lastCountdownInt = cInt;
          SoundKit.countdownBeep(false);
          this.hornPulse = 0.35;
          this.callbacks.onDriveChange?.({
            driving: true,
            isRace: true,
            countdown: cInt,
            lap: 1,
            totalLaps: 2,
            turbo: false,
            status: 'Na largada!',
            winner: null,
          });
        }
        // Frame both cars side-by-side at the start arch!
        const ps = this.trackPose(0, this.playerLane, this.playerCar.halfWidth);
        _vC.copy(ps.pos).addScaledVector(ps.tan, 8.2).add(V3(0, 3.2, 4.4));
        this.camera.position.lerp(_vC, 0.08);
        this.camera.lookAt(ps.pos.x, ps.pos.y + 1.2, ps.pos.z);
        this.playerCar.driver.update(t, true, false);
        this.rivalCar?.driver.update(t, true, false);

        if (this.countdownTimer <= 0) {
          SoundKit.countdownBeep(true);
          SoundKit.engineStart();
          this.callbacks.onDriveChange?.({
            driving: true,
            isRace: true,
            countdown: 0,
            lap: 1,
            totalLaps: 2,
            turbo: false,
            status: 'LARGADA!',
            winner: null,
          });
        }
      } else {
        // Active driving or 2-car suspense race!
        const baseSpeed = 0.125; // laps per second (~8s per lap)
        let pSpd = baseSpeed;
        let rSpd = baseSpeed;

        if (this.isRace && this.rivalCar) {
          // Dramatic suspense pacing!
          if (this.playerU < 0.72) {
            // Lap 1: Rival pulls slightly ahead so kids cheer!
            rSpd = baseSpeed * 1.045;
            pSpd = baseSpeed * 1.01;
          } else if (this.playerU < 1.35) {
            // Bridge overtake suspense: neck-and-neck!
            rSpd = baseSpeed * 1.0;
            pSpd = baseSpeed * 1.032;
          } else if (this.playerU < 1.65) {
            // Final back-straight drama!
            rSpd = baseSpeed * 1.02;
            pSpd = baseSpeed * 1.02;
          } else {
            // TURBO BOOST finish!
            if (!this.turboTriggered) {
              this.turboTriggered = true;
              this.turboActive = true;
              SoundKit.turboBoost();
              this.hornPulse = 0.9;
            }
            pSpd = baseSpeed * 1.19;
            rSpd = baseSpeed * 1.03;
          }
          const dR = rSpd * dt;
          this.rivalU += dR;
          this.rivalDist += dR * this.trackLen;
          const rPose = this.trackPose(this.rivalU, this.rivalLane, this.rivalCar.halfWidth);
          this.applyCarMotion(this.rivalRoot, this.rivalCar, rPose, dR * this.trackLen, t, true);
        }

        const dP = pSpd * dt;
        this.playerU += dP;
        this.playerDist += dP * this.trackLen;
        const pPose = this.trackPose(this.playerU, this.playerLane, this.playerCar.halfWidth);
        this.applyCarMotion(this.carRoot, this.playerCar, pPose, dP * this.trackLen, t, this.turboActive || this.isRace);

        SoundKit.engineSet(this.turboActive ? 0.95 : 0.55 + Math.sin(t * 2.2) * 0.12);

        // Dynamic camera choreography: dramatic side angle on the bridge, chase cam elsewhere!
        const onBridge = this.bridgeHeight(this.playerU) > 0.35;
        if (onBridge && this.isRace) {
          const n = _vB.set(-pPose.tan.z, 0, pPose.tan.x).normalize();
          _vC.copy(pPose.pos).addScaledVector(n, -8.8).add(V3(0, 3.8, 0));
          this.camera.position.lerp(_vC, 0.08);
          this.camera.lookAt(pPose.pos.x, pPose.pos.y + 1.1, pPose.pos.z);
        } else {
          _vC.copy(pPose.pos).addScaledVector(pPose.tan, -7.8).add(V3(0, 3.6, 0));
          this.camera.position.lerp(_vC, 0.09);
          this.camera.lookAt(pPose.pos.x + pPose.tan.x * 2.0, pPose.pos.y + 1.0, pPose.pos.z + pPose.tan.z * 2.0);
        }

        // Exhaust puffs
        this.puffT += dt;
        if (this.puffT > (this.turboActive ? 0.06 : 0.13)) {
          this.puffT = 0;
          for (const nm of ['exhaustTipL', 'exhaustTipR']) {
            const mk = this.playerCar.root.getObjectByName(nm);
            if (mk) {
              mk.getWorldPosition(_vA);
              this.puff(_vA, 1, 0.15, this.turboActive ? 0.7 : 0.45);
            }
          }
        }

        const lap = Math.min(2, Math.floor(this.playerU) + 1);
        let status = this.isRace ? 'Disputa acirrada!' : 'Test drive na pista larga!';
        if (this.isRace && onBridge) status = 'Lado a lado na ponte!';
        if (this.turboActive) status = 'TURBO FINAL!';
        this.callbacks.onDriveChange?.({
          driving: true,
          isRace: this.isRace,
          countdown: null,
          lap,
          totalLaps: 2,
          turbo: this.turboActive,
          status,
          winner: null,
        });

        if (this.playerU >= 2) {
          this.raceWinner = this.isRace ? (this.playerU >= this.rivalU ? 'player' : 'rival') : null;
          this.confettiBurst(160);
          SoundKit.horn();
          SoundKit.fanfare();
          this.stopDrive();
        }
      }
    }

    // Idle turntable showcase animation
    if (this.playerCar && !this.driving && !this.exporting && !this.animatingDrive) {
      if (this.showcase.spin && this.step >= 3) {
        for (const s of this.playerCar.spins) {
          s.rotation.z -= 5.8 * dt * (s.userData.flip ? -1 : 1);
        }
      }
      const bounceOn = this.showcase.bounce && this.step >= 2;
      const hornBounce = this.hornPulse > 0 ? Math.abs(Math.sin(t * 22)) * 0.11 * Math.min(1, this.hornPulse) : 0;
      this.carRoot.position.y = 0.34 + (bounceOn ? Math.sin(t * 7) * 0.06 : 0) + hornBounce;
      this.playerCar.springs.forEach((s, i) => {
        s.scale.y = bounceOn ? 1 + Math.sin(t * 7 + i) * 0.12 : 1;
      });
      this.playerCar.driver.update(t, this.driverWaveBoost > 0 || bounceOn, this.hornPulse > 0);
    }

    // Horn & Headlight flash reward pulse!
    if (this.hornPulse > 0) {
      this.hornPulse = Math.max(0, this.hornPulse - dt);
      if (this.playerCar && this.step >= 8) {
        const flash = 1 + Math.sin(t * 24) * 0.65;
        this.playerCar.setLightsIntensity(this.cfg.final.lights ? flash : Math.max(0, flash - 0.5));
      }
    } else if (this.playerCar && this.step >= 8) {
      this.playerCar.setLightsIntensity(this.cfg.final.lights ? 1 : 0);
    }
    if (this.driverWaveBoost > 0) this.driverWaveBoost = Math.max(0, this.driverWaveBoost - dt);

    // Smooth camera preset damping
    if (this.camPresetTarget && !this.scriptedCam) {
      const k = 1 - Math.exp(-5.5 * dt);
      this.camera.position.lerp(this.camPresetTarget, k);
      this.controls.target.lerp(this.camLookTarget, k);
      if (this.camera.position.distanceTo(this.camPresetTarget) < 0.05) {
        this.camPresetTarget = null;
      }
    }

    // Auto-rotate
    this.controls.autoRotate = this.showcase.rotate && !this.scriptedCam && !this.driving;
    if (this.controls.enabled && !this.scriptedCam) {
      this.controls.update();
    }

    // Accessories motion (siren, antenna flag, pennants, sparkles)
    if (this.playerCar) {
      const dyn = this.playerCar.root;
      const sr = dyn.getObjectByName('sirenR') as THREE.Mesh | undefined;
      const sb = dyn.getObjectByName('sirenB') as THREE.Mesh | undefined;
      if (sr && sb) {
        (sr.material as THREE.MeshStandardMaterial).emissiveIntensity = 1 + Math.sin(t * 9) * 0.9;
        (sb.material as THREE.MeshStandardMaterial).emissiveIntensity = 1 + Math.sin(t * 9 + Math.PI) * 0.9;
      }
      const af = dyn.getObjectByName('antFlag');
      if (af) af.rotation.y = Math.sin(t * 3) * 0.4;
      for (let i = 0; i < 5; i++) {
        const pen = dyn.getObjectByName('pennant_' + i);
        if (pen) pen.rotation.z = Math.sin(t * 3 + i) * 0.18;
      }
      const rf = dyn.getObjectByName('raceFlag');
      if (rf) rf.rotation.y = Math.sin(t * 2.8) * 0.28;
      if (this.playerCar.sparkG.visible) {
        this.playerCar.sparkG.rotation.y = t * 0.6;
        this.playerCar.sparkG.children.forEach((s, i) => {
          s.scale.setScalar(0.75 + Math.sin(t * 4 + i * 1.7) * 0.3);
          s.rotation.z = t * 2 + i;
        });
      }
    }

    // Scenery animated elements (clouds, ocean waves, falling snow, twinkling lights)
    this.scenery?.update(dt, t);

    // Dust & Confetti
    for (const d of this.dust) {
      if (d.life <= 0) continue;
      d.life -= dt * 1.35;
      if (d.life <= 0) {
        d.sp.visible = false;
        continue;
      }
      d.sp.position.addScaledVector(d.vel, dt);
      d.vel.y -= dt * 0.4;
      d.sp.scale.setScalar(d.size * (1.6 - d.life));
      d.sp.material.opacity = d.life * 0.72;
    }

    let anyConf = false;
    for (let i = 0; i < this.confData.length; i++) {
      const d = this.confData[i];
      if (d.life > 0) {
        anyConf = true;
        d.life -= dt;
        d.v.y -= dt * 2.1;
        d.p.addScaledVector(d.v, dt);
        d.r += d.vr * dt;
        if (d.p.y < 0) {
          d.p.y = 0;
          d.v.set(0, 0, 0);
        }
        _euler.set(d.r, d.r * 0.7, d.r * 0.4);
        _quat.setFromEuler(_euler);
        const s = d.life < 0.5 ? d.life * 2 : 1;
        _m4.compose(d.p, _quat, _scale.set(s, s, s));
      } else {
        _m4.makeScale(0, 0, 0);
      }
      this.confetti.setMatrixAt(i, _m4);
    }
    if (anyConf || this.confetti.count > 0) {
      this.confetti.instanceMatrix.needsUpdate = true;
      if (!anyConf) this.confetti.count = 0;
    }
  }

  // Video Export via MediaRecorder
  startVideoExport(opts: VideoExportOpts, previewEl: HTMLElement | null) {
    if (this.vid.recording || !this.playerCar) return;
    if (typeof MediaRecorder === 'undefined') {
      this.callbacks.onVideoProgress?.({
        recording: false,
        pct: 0,
        elapsed: 0,
        dur: opts.dur,
        stage: 'Erro',
        error: 'Seu navegador não suporta gravação de vídeo. Use Chrome ou Edge.',
      });
      return;
    }
    const baseS = opts.res === '2160' ? 1440 : 720; // crisp smooth export
    const [w, h] = opts.fmt === '9:16' ? [baseS, Math.round((baseS * 16) / 9)] : opts.fmt === '1:1' ? [baseS, baseS] : [Math.round((baseS * 16) / 9), baseS];

    const vRenderer = new THREE.WebGLRenderer({ antialias: !this.isSoftwareGl, preserveDrawingBuffer: true });
    vRenderer.setPixelRatio(1);
    vRenderer.setSize(w, h, false);
    vRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    vRenderer.toneMappingExposure = 1.1;
    vRenderer.outputColorSpace = THREE.SRGBColorSpace;

    const comp = document.createElement('canvas');
    comp.width = w;
    comp.height = h;
    const ctx = comp.getContext('2d')!;
    const stream = comp.captureStream(30);

    if (opts.sound && SoundKit.ensure() && SoundKit.ctx && SoundKit.master) {
      SoundKit.resume();
      const dest = SoundKit.ctx.createMediaStreamDestination();
      SoundKit.master.connect(dest);
      dest.stream.getAudioTracks().forEach((tr) => stream.addTrack(tr));
      this.vid.dest = dest;
    }

    const mimes = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'];
    const mime = mimes.find((m) => MediaRecorder.isTypeSupported(m)) || '';
    const rec = new MediaRecorder(stream, { mimeType: mime || undefined, videoBitsPerSecond: opts.res === '2160' ? 14e6 : 6e6 });
    this.vid.chunks = [];
    rec.ondataavailable = (e) => {
      if (e.data.size) this.vid.chunks.push(e.data);
    };
    rec.onstop = () => this.finalizeVideo();

    this.vid.snapCfg = JSON.parse(JSON.stringify(this.cfg));
    this.vid.snapStep = this.step;
    this.vid.renderer = vRenderer;
    this.vid.cam = new THREE.PerspectiveCamera(42, w / h, 0.1, 160);
    this.vid.comp = comp;
    this.vid.ctx = ctx;
    this.vid.rec = rec;
    this.vid.opts = opts;
    this.vid.dur = opts.dur;
    this.vid.t0 = performance.now();
    this.vid.recording = true;
    this.vid.phase = { ready: false, drive: false, engine: false, horn: false };
    this.playingBuild = false;
    this.driving = false;
    this.exporting = true;

    if (previewEl) {
      previewEl.innerHTML = '';
      comp.className = 'w-full h-full object-contain block';
      previewEl.appendChild(comp);
    }

    rec.start(400);
  }

  stopVideoExport() {
    if (!this.vid.recording) return;
    this.vid.recording = false;
    try {
      this.vid.rec?.stop();
    } catch {
      this.finalizeVideo();
    }
  }

  private updateVideo() {
    if (!this.vid.recording || !this.vid.renderer || !this.vid.cam || !this.vid.ctx || !this.vid.comp || !this.vid.opts || !this.playerCar) return;
    const el = (performance.now() - this.vid.t0) / 1000;
    const t = clamp(el / this.vid.dur, 0, 1);
    const opts = this.vid.opts;
    const cam = this.vid.cam;
    const ph = opts.drive
      ? { intro: [0, 0.06], asm: [0.06, 0.56], ready: [0.56, 0.68], drive: [0.68, 0.92], outro: [0.92, 1] }
      : { intro: [0, 0.08], asm: [0.08, 0.66], ready: [0.66, 0.86], drive: null as number[] | null, outro: [0.86, 1] };

    const orbit = (r: number, h: number, az: number, tgt = V3(0, 1.3, 0)) => {
      cam.position.set(Math.cos(az) * r, h, Math.sin(az) * r);
      cam.lookAt(tgt);
    };

    let stage = 'Abertura';
    if (t < ph.intro[1]) {
      this.turntable.visible = true;
      this.setBuildProgress(0);
      this.carRoot.position.set(0, 0.34, 0);
      this.carRoot.rotation.set(0, 0, 0);
      orbit(9.2, 4.3, 0.8 + t * 3);
      this.vid.caption = 'VAMOS MONTAR UM CARRINHO!';
    } else if (t < ph.asm[1]) {
      stage = 'Montagem peça por peça';
      const p = (t - ph.asm[0]) / (ph.asm[1] - ph.asm[0]);
      this.setBuildProgress(p);
      const st = this.currentBuildStep();
      this.vid.caption = `ETAPA ${st} — ${STEP_META[st - 1].title.toUpperCase()}`;
      if (opts.cam === 'orbit') orbit(8.6 - 1.5 * Math.sin(p * Math.PI), 4.4 - 1.2 * p, 0.7 + p * 5);
      else orbit(7.4, 3.6, 0.75 + Math.sin(p * Math.PI) * 0.4);
    } else if (t < ph.ready[1]) {
      stage = 'Revelação & Buzina';
      if (!this.vid.phase.ready) {
        this.vid.phase.ready = true;
        this.setBuildProgress(1);
        this.triggerRevealReward();
      }
      orbit(7.6, 3.3, 0.45 + (t - ph.ready[0]) * 4.5);
      this.vid.caption = 'BI-BII! FARÓIS ACESOS!';
    } else if (ph.drive && t < ph.drive[1]) {
      stage = 'Test Drive';
      const u = ((t - ph.drive[0]) / (ph.drive[1] - ph.drive[0])) * 1.5;
      this.turntable.visible = false;
      const pose = this.trackPose(u, 0, this.playerCar.halfWidth);
      this.applyCarMotion(this.carRoot, this.playerCar, pose, 0.16, el, true);
      cam.position.copy(pose.pos).addScaledVector(pose.tan, -7.2).add(V3(0, 3.4, 0));
      cam.lookAt(pose.pos.x + pose.tan.x * 1.5, pose.pos.y + 1.0, pose.pos.z + pose.tan.z * 1.5);
      this.vid.caption = 'TEST DRIVE!';
    } else {
      stage = 'Encerramento';
      this.turntable.visible = true;
      this.carRoot.position.set(0, 0.34, 0);
      this.carRoot.rotation.set(0, 0, 0);
      this.setBuildProgress(1);
      orbit(7.2, 3.2, 0.75);
      this.vid.caption = this.cfg.final.name;
    }

    this.vid.renderer.render(this.scene, cam);
    const ctx = this.vid.ctx;
    const w = this.vid.comp.width;
    const h = this.vid.comp.height;
    const u = Math.min(w, h) / 720;
    ctx.drawImage(this.vid.renderer.domElement, 0, 0, w, h);

    // Brand badge + caption bar
    ctx.save();
    ctx.fillStyle = 'rgba(255,253,247,0.95)';
    ctx.beginPath();
    ctx.roundRect(22 * u, 22 * u, 330 * u, 56 * u, 16 * u);
    ctx.fill();
    ctx.lineWidth = 4 * u;
    ctx.strokeStyle = PAL.ink;
    ctx.stroke();
    ctx.fillStyle = PAL.ink;
    ctx.font = `800 ${24 * u}px "Baloo 2", sans-serif`;
    ctx.fillText('RADICAL CAR STUDIO', 38 * u, 54 * u);

    ctx.font = `800 ${28 * u}px "Baloo 2", sans-serif`;
    const cw = ctx.measureText(this.vid.caption).width;
    ctx.fillStyle = 'rgba(51,39,42,0.92)';
    ctx.beginPath();
    ctx.roundRect(w / 2 - cw / 2 - 22 * u, h - 82 * u, cw + 44 * u, 52 * u, 16 * u);
    ctx.fill();
    ctx.fillStyle = PAL.cream;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.vid.caption, w / 2, h - 56 * u);
    ctx.restore();

    this.callbacks.onVideoProgress?.({
      recording: true,
      pct: Math.round(t * 100),
      elapsed: Math.floor(el),
      dur: this.vid.dur,
      stage,
    });

    if (t >= 1) this.stopVideoExport();
  }

  private finalizeVideo() {
    this.exporting = false;
    const blob = new Blob(this.vid.chunks, { type: this.vid.rec?.mimeType || 'video/webm' });
    if (this.vid.url) URL.revokeObjectURL(this.vid.url);
    const url = URL.createObjectURL(blob);
    this.vid.url = url;
    if (this.vid.dest) {
      try {
        SoundKit.master?.disconnect(this.vid.dest);
      } catch {
        // noop
      }
      this.vid.dest = null;
    }
    SoundKit.engineStop();
    this.turntable.visible = true;
    this.carRoot.position.set(0, 0.34, 0);
    this.carRoot.rotation.set(0, 0, 0);
    if (this.vid.snapCfg) {
      this.rebuildCar(this.vid.snapCfg, this.vid.snapStep);
    }
    if (this.vid.renderer) {
      this.vid.renderer.dispose();
      this.vid.renderer = null;
    }
    this.confettiBurst(100);
    SoundKit.fanfare();
    this.callbacks.onVideoProgress?.({
      recording: false,
      pct: 100,
      elapsed: this.vid.dur,
      dur: this.vid.dur,
      stage: 'Vídeo pronto!',
      url,
      sizeMb: (blob.size / 1048576).toFixed(1) + ' MB',
    });
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.ro?.disconnect();
    SoundKit.engineStop();
    this.controls?.dispose();
    if (this.playerCar) ClayKit.disposeTree(this.playerCar.root);
    if (this.rivalCar) ClayKit.disposeTree(this.rivalCar.root);
    if (this.scenery) ClayKit.disposeTree(this.scenery.group);
    this.envTex?.dispose();
    this.renderer?.dispose();
  }
}

// Offscreen 3D thumbnail renderer for part cards & garage models
class ThumbLabImpl {
  renderer: THREE.WebGLRenderer | null = null;
  scene: THREE.Scene | null = null;
  cam: THREE.PerspectiveCamera | null = null;
  cache = new Map<string, string>();
  private queue: { key: string; fn: () => string; cb: (url: string) => void }[] = [];
  private busy = false;

  private ensure() {
    if (this.renderer) return true;
    try {
      this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
      this.renderer.setSize(220, 150, false);
      this.renderer.setClearColor(0x000000, 0);
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.15;
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.scene = new THREE.Scene();
      this.scene.add(new THREE.HemisphereLight('#FFF6E9', '#C9B29A', 1.15));
      const k = new THREE.DirectionalLight('#FFF2DD', 1.8);
      k.position.set(4, 7, 5);
      this.scene.add(k);
      const r = new THREE.DirectionalLight('#BFE3FF', 0.7);
      r.position.set(-5, 3, -4);
      this.scene.add(r);
      this.cam = new THREE.PerspectiveCamera(36, 220 / 150, 0.1, 100);
      return true;
    } catch {
      return false;
    }
  }

  shoot(obj: THREE.Object3D): string {
    if (!this.ensure() || !this.renderer || !this.scene || !this.cam) return '';
    this.scene.add(obj);
    const bb = new THREE.Box3().setFromObject(obj);
    const c = bb.getCenter(new THREE.Vector3());
    const sz = bb.getSize(new THREE.Vector3());
    const md = Math.max(sz.x, sz.y, sz.z, 0.5);
    this.cam.position.copy(c).addScaledVector(V3(1.5, 1.0, 1.9).normalize(), md * 2.0);
    this.cam.lookAt(c);
    this.renderer.render(this.scene, this.cam);
    const url = this.renderer.domElement.toDataURL('image/png');
    this.scene.remove(obj);
    ClayKit.disposeTree(obj);
    return url;
  }

  modelURL(cfg: CarConfig): string {
    return this.shoot(buildCar(cfg, true).root);
  }

  request(key: string, cb: (url: string) => void) {
    if (this.cache.has(key)) {
      cb(this.cache.get(key)!);
      return;
    }
    this.queue.push({ key, fn: () => this.make(key), cb });
    this.pump();
  }

  private make(key: string): string {
    const [kind, id] = key.split('_');
    if (kind === 'model') {
      const m = MODELS.find((mm) => mm.id === id);
      if (m) return this.shoot(buildCar(m.cfg, true).root);
    }
    if (kind === 'dc') {
      return Decals.sticker((x) => Decals.draw(id as Parameters<typeof Decals.draw>[0], '7')(x)).toDataURL();
    }
    const cfg = baseCfg();
    const P = { wb: 2.6, track: 1.8, L: 3.4, r: 0.54, rideH: 0.74 };
    if (kind === 'ch') {
      cfg.chassis = id as CarConfig['chassis'];
      const g = new THREE.Group();
      g.add(CarChassis.build(cfg, P));
      const s = Suspension.build(cfg, P);
      g.add(s.susp, s.axles);
      return this.shoot(g);
    }
    if (kind === 'bd') {
      cfg.body = id as CarConfig['body'];
      return this.shoot(CarBody.build(cfg.body, cfg, P).group);
    }
    if (kind === 'wh') {
      return this.shoot(Wheels.buildOne(id as CarConfig['wheels']['style'], 1.08, '#FFC93C', '#2E2E36', '#FF8A3D').root);
    }
    if (kind === 'bp') {
      cfg.bumpers.front = false;
      cfg.bumpers.rear = false;
      cfg.bumpers.sides = false;
      cfg.bumpers.grille = false;
      cfg.bumpers.rollbar = false;
      cfg.bumpers.guards = false;
      cfg.bumpers[id as keyof Pick<CarConfig['bumpers'], 'front' | 'rear' | 'sides' | 'grille' | 'rollbar' | 'guards'>] = true;
      const B = CarBody.build('sport', cfg, P);
      return this.shoot(Bumpers.build(cfg, B.anchors, P).get(id) || new THREE.Group());
    }
    if (kind === 'ac') {
      cfg.acc = [id as CarConfig['acc'][number]];
      const B = CarBody.build('sport', cfg, P);
      return this.shoot(Accessories.build(cfg, B.anchors, P).get(id) || new THREE.Group());
    }
    if (kind === 'step') {
      const m = BODY_CAT[0];
      return this.shoot(buildCar({ ...cfg, body: m.id }, true).root);
    }
    return '';
  }

  private pump() {
    if (this.busy || !this.queue.length) return;
    this.busy = true;
    const item = this.queue.shift()!;
    setTimeout(() => {
      try {
        const url = item.fn();
        if (url) {
          this.cache.set(item.key, url);
          item.cb(url);
        }
      } catch {
        // ignore thumbnail errors
      }
      this.busy = false;
      this.pump();
    }, 35);
  }
}

export const ThumbLab = new ThumbLabImpl();
