import * as THREE from 'three';
import {
  AccessoryId,
  BodyId,
  CarConfig,
  ChassisId,
  PAL,
  WheelStyleId,
  clamp,
  lerp,
} from '../types/car';
import { ClayKit, Ease, V3, centerGroup } from './clay';
import { BodyAnchorsForDecal, Decals } from './decals';
import { DriverRig, buildDriver } from './driver';

export interface ChassisParams {
  wb: number;
  track: number;
  L: number;
  r: number;
  rideH: number;
}

export interface PaintableItem {
  mesh: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  role: 'main' | 'roof' | 'hood' | 'stripe';
  isShell?: boolean;
  target?: THREE.Color;
  vtarget?: Float32Array;
  vc?: boolean;
}

export interface CarAnchors extends BodyAnchorsForDecal {
  roof: THREE.Vector3;
  rearTop: THREE.Vector3;
  bed: THREE.Vector3;
  cabRear: number;
  archR: number;
  lampMats: THREE.MeshStandardMaterial[];
  lampWorld: THREE.Vector3[];
  driverPos: THREE.Vector3;
}

export interface AssemblyPart {
  key: string;
  step: number;
  group?: THREE.Group;
  handler?: (t: number) => void;
  entry?: 'drop' | 'lower' | 'roll' | 'slide' | 'pop';
  off: THREE.Vector3;
  base: THREE.Vector3;
  baseRot: THREE.Euler;
  weight: number;
  t: number;
  lastT: number;
}

export interface BuiltCar {
  root: THREE.Group;
  parts: AssemblyPart[];
  paintables: PaintableItem[];
  springs: THREE.Mesh[];
  spins: THREE.Group[];
  steers: { node: THREE.Group; front: boolean }[];
  lampMats: THREE.MeshStandardMaterial[];
  lampSpots: THREE.SpotLight[];
  lampBeams: THREE.Mesh[];
  B: CarAnchors;
  P: ChassisParams;
  cfg: CarConfig;
  plate: { tex: THREE.CanvasTexture; upd: () => void };
  plateG: THREE.Group;
  flagG: THREE.Group;
  sparkG: THREE.Group;
  driver: DriverRig;
  halfWidth: number;
  wheelR: number;
  setLightsIntensity: (val: number) => void;
  applyPaint: (cfg: CarConfig) => void;
  setPaintReveal: (t: number) => void;
  setShine: (t: number) => void;
}

const GRAY_CLAY = new THREE.Color('#CFC2B0');

export const CarChassis = {
  defs: {
    buggy: { wb: 2.6, track: 1.72, lift: 0.18, L: 3.2 },
    monster: { wb: 2.7, track: 2.0, lift: 0.44, L: 3.4 },
    race: { wb: 2.9, track: 1.82, lift: 0.04, L: 4.2 },
    jeep: { wb: 2.4, track: 1.76, lift: 0.28, L: 3.3 },
    pickup: { wb: 3.1, track: 1.86, lift: 0.3, L: 4.3 },
  } as Record<ChassisId, { wb: number; track: number; lift: number; L: number }>,

  params(cfg: CarConfig, r: number): ChassisParams {
    const d = this.defs[cfg.chassis];
    return { wb: d.wb, track: d.track, L: d.L, r, rideH: r + d.lift + (cfg.lift || 0) };
  },

  build(cfg: CarConfig, P: ChassisParams): THREE.Group {
    const g = new THREE.Group();
    const fm = ClayKit.mat(cfg.chassis === 'monster' ? '#3A3A42' : '#4A3B32');
    const y = P.rideH;
    for (const s of [-1, 1]) {
      const rail = ClayKit.mesh(ClayKit.box(P.L * 0.92, 0.15, 0.14, 0.05), fm);
      rail.position.set(0, y, s * P.track * 0.34);
      g.add(rail);
    }
    for (const cx of [-P.L * 0.3, 0, P.L * 0.3]) {
      const m = ClayKit.mesh(ClayKit.box(0.15, 0.12, P.track * 0.7, 0.04), fm);
      m.position.set(cx, y, 0);
      g.add(m);
    }
    const pan = ClayKit.mesh(ClayKit.box(P.L * 0.55, 0.07, P.track * 0.62, 0.03), ClayKit.mat('#5A4A4E'));
    pan.position.set(0, y + 0.09, 0);
    g.add(pan);
    for (const s of [-1, 1]) {
      const hook = ClayKit.mesh(ClayKit.tor(0.07, 0.025), ClayKit.mat(PAL.red));
      hook.position.set(s * P.L * 0.47, y - 0.02, 0);
      hook.rotation.y = Math.PI / 2;
      g.add(hook);
    }
    if (cfg.chassis === 'monster' || cfg.chassis === 'pickup') {
      for (const wx of [-P.wb / 2, P.wb / 2]) {
        for (const s of [-1, 1]) {
          const arm = ClayKit.mesh(ClayKit.cap(0.05, P.track * 0.3), ClayKit.mat('#6B5A5E'));
          arm.position.set(wx, y - 0.22, s * P.track * 0.3);
          arm.rotation.x = Math.PI / 2;
          arm.rotation.z = s * 0.35;
          g.add(arm);
        }
      }
    }
    if (cfg.chassis === 'race') {
      for (const wx of [-P.wb / 2, P.wb / 2]) {
        for (const s of [-1, 1]) {
          const arm = ClayKit.mesh(ClayKit.cap(0.035, 0.5), ClayKit.mat('#3A3A42'));
          arm.position.set(wx, P.r + 0.05, s * P.track * 0.32);
          arm.rotation.x = Math.PI / 2;
          g.add(arm);
        }
      }
    }
    ClayKit.bake(g);
    return g;
  },
};

export const Suspension = {
  build(cfg: CarConfig, P: ChassisParams) {
    const susp = new THREE.Group();
    const axles = new THREE.Group();
    const springs: THREE.Mesh[] = [];
    const sm = ClayKit.mat(cfg.bumpers.color || PAL.orange);
    const dm = ClayKit.mat('#3A3A42');
    for (const wx of [-P.wb / 2, P.wb / 2]) {
      const ax = ClayKit.mesh(ClayKit.cyl(0.06, 0.06, P.track * 0.94), dm);
      ax.rotation.x = Math.PI / 2;
      ax.position.set(wx, P.r, 0);
      axles.add(ax);
      const diff = ClayKit.mesh(ClayKit.sph(0.13), dm);
      diff.position.set(wx, P.r, 0);
      axles.add(diff);
      for (const s of [-1, 1]) {
        const z = s * (P.track / 2 - 0.22);
        const pts: THREE.Vector3[] = [];
        const y0 = P.r + 0.08;
        const y1 = P.rideH - 0.04;
        for (let i = 0; i <= 32; i++) {
          const t = i / 32;
          const a = t * 5 * Math.PI * 2;
          pts.push(V3(wx + Math.cos(a) * 0.13, lerp(y0, y1, t), z + Math.sin(a) * 0.13));
        }
        const curve = new THREE.CatmullRomCurve3(pts);
        const spring = new THREE.Mesh(new THREE.TubeGeometry(curve, 44, 0.042, 8), sm);
        spring.castShadow = true;
        susp.add(spring);
        springs.push(spring);
        const shock = ClayKit.mesh(
          ClayKit.cyl(0.045, 0.045, Math.max(y1 - y0, 0.1)),
          ClayKit.mat('#C9CFD8', { metal: 0.55, rough: 0.35 })
        );
        shock.position.set(wx + 0.16, (y0 + y1) / 2, z);
        shock.rotation.z = 0.18;
        susp.add(shock);
      }
    }
    ClayKit.bake(axles);
    return { susp, axles, springs };
  },
};

export const Wheels = {
  baseR: {
    monster: 0.74,
    offroad: 0.54,
    racing: 0.42,
    sport: 0.46,
    chrome: 0.48,
    color: 0.48,
    star: 0.5,
    glow: 0.48,
  } as Record<WheelStyleId, number>,

  widthF: {
    monster: 0.58,
    offroad: 0.48,
    racing: 0.54,
    sport: 0.42,
    chrome: 0.42,
    color: 0.44,
    star: 0.44,
    glow: 0.44,
  } as Record<WheelStyleId, number>,

  buildOne(style: WheelStyleId, size: number, rimC: string, tireC: string, spokeC = '#FF8A3D') {
    const r = this.baseR[style] * size;
    const w = r * this.widthF[style] * 2;
    const root = new THREE.Group();
    const steer = new THREE.Group();
    steer.name = 'steer';
    const spin = new THREE.Group();
    spin.name = 'spin';
    root.add(steer);
    steer.add(spin);

    // 1. Tire body + rugged tread blocks
    const tireG = new THREE.Group();
    const tm = ClayKit.mat(tireC, { rough: 0.88, bump: 0.028 });
    const tor = new THREE.Mesh(
      ClayKit.geo(
        `wt${r.toFixed(3)},${w.toFixed(3)}`,
        () => {
          const g = new THREE.TorusGeometry(r * 0.71, r * 0.29, 14, 30);
          g.scale(1, 1, w / (r * 0.58));
          return g;
        },
        0.008,
        r * 7
      ),
      tm
    );
    tor.castShadow = true;
    tor.receiveShadow = true;
    tireG.add(tor);

    const innerWall = ClayKit.mesh(ClayKit.cyl(r * 0.58, r * 0.58, w * 0.88, 22), tm);
    innerWall.rotation.x = Math.PI / 2;
    tireG.add(innerWall);

    // Chunky sculpted treads
    const nL = style === 'monster' ? 16 : style === 'racing' ? 0 : 12;
    for (let i = 0; i < nL; i++) {
      const a = (i / nL) * Math.PI * 2;
      const lw = style === 'monster' ? r * 0.22 : r * 0.15;
      const lh = style === 'monster' ? r * 0.18 : r * 0.1;
      const lug = ClayKit.mesh(ClayKit.box(lw, lh, w * 0.9, 0.025), tm);
      lug.position.set(Math.cos(a) * r * 0.96, Math.sin(a) * r * 0.96, 0);
      lug.rotation.z = a;
      tireG.add(lug);
    }

    // Sidewall racing stripe
    if (style === 'racing' || style === 'sport') {
      const stripe = ClayKit.mesh(ClayKit.tor(r * 0.84, r * 0.024), ClayKit.mat(rimC, { rough: 0.4 }));
      stripe.position.z = w * 0.31;
      tireG.add(stripe);
    }
    ClayKit.bake(tireG);
    spin.add(tireG);

    // 2. Brake disc + red caliper peeking behind spokes (authentic wheel depth!)
    const brakeMat = ClayKit.mat('#B9C2CF', { metal: 0.78, rough: 0.32 });
    const disc = ClayKit.mesh(ClayKit.cyl(r * 0.44, r * 0.44, w * 0.18, 20), brakeMat);
    disc.rotation.x = Math.PI / 2;
    disc.position.z = w * 0.14;
    spin.add(disc);
    const caliper = ClayKit.mesh(ClayKit.box(r * 0.16, r * 0.26, w * 0.18, 0.025), ClayKit.mat(PAL.red, { rough: 0.35 }));
    caliper.position.set(r * 0.31, r * 0.12, w * 0.2);
    spin.add(caliper);

    // 3. Detailed Colored Rim Barrel + Spokes + Center Hub Bolt + 5 Lug Nuts
    const rimG = new THREE.Group();
    const isChrome = style === 'chrome';
    const rm = ClayKit.mat(rimC, isChrome ? { metal: 0.88, rough: 0.2, env: 1.25 } : { rough: 0.42, metal: 0.2 });
    const sm = ClayKit.mat(spokeC, isChrome ? { metal: 0.75, rough: 0.25 } : { rough: 0.38, metal: 0.18 });

    // Outer deep-dish rim ring (outer lip clearly colored!)
    const rimLip = ClayKit.mesh(ClayKit.tor(r * 0.54, r * 0.065), rm);
    rimLip.position.z = w * 0.33;
    rimG.add(rimLip);
    const backLip = ClayKit.mesh(ClayKit.tor(r * 0.54, r * 0.055), rm);
    backLip.position.z = -w * 0.32;
    rimG.add(backLip);

    // Center hub cylinder
    const hub = ClayKit.mesh(ClayKit.cyl(r * 0.24, r * 0.26, w * 0.52, 20), rm);
    hub.rotation.x = Math.PI / 2;
    hub.position.z = w * 0.12;
    rimG.add(hub);

    // Sculpted colorful spokes (rotate vividly with wheel motion!)
    if (style === 'star') {
      const st = ClayKit.mesh(ClayKit.star(r * 0.52, r * 0.22, 5, w * 0.22), sm);
      st.position.z = w * 0.24;
      rimG.add(st);
    } else if (isChrome) {
      const nS = 8;
      for (let i = 0; i < nS; i++) {
        const a = (i / nS) * Math.PI * 2;
        const sp = ClayKit.mesh(ClayKit.box(r * 0.44, r * 0.095, w * 0.14, 0.02), rm);
        sp.position.set(Math.cos(a) * r * 0.28, Math.sin(a) * r * 0.28, w * 0.29);
        sp.rotation.z = a;
        rimG.add(sp);
      }
    } else {
      const rainbow = [PAL.red, PAL.blue, PAL.lime, PAL.pink, PAL.orange, PAL.purple];
      const nS = style === 'color' ? 6 : style === 'sport' ? 7 : 5;
      for (let i = 0; i < nS; i++) {
        const a = (i / nS) * Math.PI * 2;
        const spMat = style === 'color' ? ClayKit.mat(rainbow[i % 6], { rough: 0.36 }) : sm;
        const sp = ClayKit.mesh(ClayKit.box(r * 0.46, r * 0.115, w * 0.16, 0.025), spMat);
        sp.position.set(Math.cos(a) * r * 0.29, Math.sin(a) * r * 0.29, w * 0.3);
        sp.rotation.z = a;
        rimG.add(sp);
      }
    }

    // Center bolt cap ("parafuso central") — hexagonal metallic bolt so spinning is unmistakably visible!
    const centerBolt = ClayKit.mesh(
      ClayKit.cyl(r * 0.11, r * 0.11, r * 0.12, 6),
      ClayKit.mat(isChrome ? '#FFF8F0' : PAL.yellow, { metal: 0.65, rough: 0.25 })
    );
    centerBolt.rotation.x = Math.PI / 2;
    centerBolt.position.z = w * 0.39;
    rimG.add(centerBolt);

    const centerDot = ClayKit.mesh(ClayKit.cyl(r * 0.055, r * 0.055, r * 0.135, 12), ClayKit.mat(PAL.ink, { rough: 0.3 }));
    centerDot.rotation.x = Math.PI / 2;
    centerDot.position.z = w * 0.395;
    rimG.add(centerDot);

    // 5 Lug nuts around center bolt
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const nut = ClayKit.mesh(
        ClayKit.cyl(r * 0.042, r * 0.042, r * 0.09, 6),
        ClayKit.mat('#FFFDF7', { metal: 0.72, rough: 0.28 })
      );
      nut.rotation.x = Math.PI / 2;
      nut.position.set(Math.cos(a) * r * 0.185, Math.sin(a) * r * 0.185, w * 0.37);
      rimG.add(nut);
    }

    // Bold beadlock ring on Monster / Offroad
    if (style === 'monster' || style === 'offroad') {
      const ring = ClayKit.mesh(ClayKit.tor(r * 0.57, r * 0.028), ClayKit.mat(PAL.ink, { rough: 0.55 }));
      ring.position.z = w * 0.39;
      rimG.add(ring);
      // 8 tiny beadlock rivets so rotation pops even more!
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const rv = ClayKit.mesh(ClayKit.sph(r * 0.03), ClayKit.mat('#FFFDF7', { metal: 0.6, rough: 0.3 }));
        rv.position.set(Math.cos(a) * r * 0.57, Math.sin(a) * r * 0.57, w * 0.415);
        rimG.add(rv);
      }
    }

    ClayKit.bake(rimG);
    spin.add(rimG);

    if (style === 'glow') {
      for (const s of [-1, 1]) {
        const ring = new THREE.Mesh(
          ClayKit.tor(r * 0.6, r * 0.036),
          ClayKit.mat(rimC, { emissive: rimC, ei: 2.2, rough: 0.35 })
        );
        ring.position.z = s * w * 0.41;
        ring.castShadow = false;
        spin.add(ring);
      }
    }

    return { root, r, w, spin, steer };
  },
};

function archTo(shape: THREE.Shape, cx: number, cy: number, r: number, minX: number, maxX: number) {
  if (cy < 0) {
    const a0 = Math.asin(clamp(-cy / r, 0, 0.99));
    let aL = Math.PI - a0;
    let aR = a0;
    if (cx + r * Math.cos(aL) < minX) aL = Math.acos(clamp((minX - cx) / r, -1, 1));
    if (cx + r * Math.cos(aR) > maxX) aR = Math.acos(clamp((maxX - cx) / r, -1, 1));
    const lx = cx + r * Math.cos(aL);
    const ly = cy + r * Math.sin(aL);
    const rx = cx + r * Math.cos(aR);
    const ry = cy + r * Math.sin(aR);
    shape.lineTo(lx, 0);
    if (ly > 0.001) shape.lineTo(lx, ly);
    shape.absarc(cx, cy, r, aL, aR, true);
    if (ry > 0.001) shape.lineTo(rx, 0);
  } else {
    shape.lineTo(cx - r, 0);
    shape.lineTo(cx - r, cy);
    shape.absarc(cx, cy, r, Math.PI, 0, true);
    shape.lineTo(cx + r, 0);
  }
}

interface BodyDef {
  L: number;
  W: number;
  arch: boolean;
  archF?: number;
  maxNotch?: number;
  skirt?: number;
  sideY: number;
  lampY: number;
  lampZ: number;
  lampR: number;
  roof: [number, number];
  hood: [number, number];
  rearTop: [number, number];
  bed?: [number, number];
  cabRear: number;
  frontY: number;
  rearY: number;
  driverLocal: [number, number, number];
  doorRect?: { x: number; y: number; w: number; h: number; handleX: number; handleY: number };
  top: (s: THREE.Shape) => void;
}

export const CarBody = {
  defs: {
    monster: {
      L: 3.3, W: 2.0, arch: true, archF: 1.15, maxNotch: 0.72, sideY: 1.15, lampY: 0.62, lampZ: 0.62, lampR: 0.21,
      roof: [-0.35, 2.06], hood: [1.05, 0.96], rearTop: [-1.5, 0.96], cabRear: -1.25, frontY: 0.55, rearY: 0.5,
      driverLocal: [-0.12, 1.12, 0.28],
      doorRect: { x: -0.35, y: 0.815, w: 0.86, h: 0.71, handleX: -0.62, handleY: 1.0 },
      top(s) { s.lineTo(1.65, 0.75); s.quadraticCurveTo(1.65, 0.95, 1.45, 0.95); s.lineTo(0.62, 0.95); s.lineTo(0.45, 1.9); s.quadraticCurveTo(0.42, 2.05, 0.2, 2.05); s.lineTo(-1.0, 2.05); s.quadraticCurveTo(-1.2, 2.05, -1.22, 1.85); s.lineTo(-1.3, 0.95); s.lineTo(-1.6, 0.95); s.quadraticCurveTo(-1.65, 0.95, -1.65, 0.7); s.lineTo(-1.65, 0); },
    },
    sport: {
      L: 4.0, W: 1.9, arch: true, archF: 1.12, maxNotch: 0.42, sideY: 0.54, lampY: 0.42, lampZ: 0.58, lampR: 0.12,
      roof: [-0.3, 1.16], hood: [1.3, 0.68], rearTop: [-1.8, 0.76], cabRear: -1.2, frontY: 0.4, rearY: 0.4,
      driverLocal: [-0.18, 0.62, 0.26],
      doorRect: { x: -0.3, y: 0.45, w: 1.08, h: 0.46, handleX: -0.66, handleY: 0.55 },
      top(s) { s.lineTo(2, 0.32); s.quadraticCurveTo(2, 0.5, 1.7, 0.55); s.lineTo(0.75, 0.72); s.quadraticCurveTo(0.45, 1.12, 0.05, 1.15); s.lineTo(-0.7, 1.12); s.quadraticCurveTo(-1.2, 1.05, -1.6, 0.78); s.lineTo(-1.9, 0.72); s.quadraticCurveTo(-2, 0.7, -2, 0.5); s.lineTo(-2, 0); },
    },
    buggy: {
      L: 3.2, W: 1.85, arch: true, archF: 1.14, maxNotch: 0.45, sideY: 0.52, lampY: 0.5, lampZ: 0.6, lampR: 0.13,
      roof: [-0.5, 1.42], hood: [1.1, 0.66], rearTop: [-1.55, 0.74], cabRear: -1.0, frontY: 0.45, rearY: 0.45,
      driverLocal: [-0.38, 0.72, 0.32],
      top(s) { s.lineTo(1.6, 0.42); s.quadraticCurveTo(1.6, 0.6, 1.35, 0.62); s.lineTo(0.5, 0.66); s.quadraticCurveTo(0.3, 0.68, 0.1, 0.66); s.lineTo(-0.9, 0.62); s.lineTo(-1.5, 0.72); s.quadraticCurveTo(-1.6, 0.72, -1.6, 0.5); s.lineTo(-1.6, 0); },
    },
    jeep: {
      L: 3.3, W: 1.9, arch: true, archF: 1.12, maxNotch: 0.68, sideY: 1.06, lampY: 0.78, lampZ: 0.6, lampR: 0.14,
      roof: [-0.5, 1.83], hood: [1.1, 1.01], rearTop: [-1.6, 1.6], cabRear: -1.55, frontY: 0.7, rearY: 0.6,
      driverLocal: [-0.18, 1.05, 0.28],
      doorRect: { x: -0.45, y: 0.8, w: 0.93, h: 0.68, handleX: -0.74, handleY: 0.98 },
      top(s) { s.lineTo(1.65, 0.85); s.quadraticCurveTo(1.65, 1, 1.45, 1); s.lineTo(0.55, 1); s.lineTo(0.42, 1.7); s.quadraticCurveTo(0.4, 1.82, 0.2, 1.82); s.lineTo(-1.35, 1.82); s.quadraticCurveTo(-1.55, 1.82, -1.58, 1.6); s.lineTo(-1.62, 0.9); s.lineTo(-1.65, 0.6); s.lineTo(-1.65, 0); },
    },
    pickup: {
      L: 4.3, W: 1.95, arch: true, archF: 1.14, maxNotch: 0.68, sideY: 1.24, lampY: 0.72, lampZ: 0.62, lampR: 0.14,
      roof: [0, 1.89], hood: [1.5, 0.97], rearTop: [-2.1, 1.4], bed: [-1.45, 1.12], cabRear: -0.8, frontY: 0.65, rearY: 0.6,
      driverLocal: [0.02, 1.08, 0.3],
      doorRect: { x: -0.05, y: 0.79, w: 0.93, h: 0.74, handleX: -0.34, handleY: 1.0 },
      top(s) { s.lineTo(2.15, 0.8); s.quadraticCurveTo(2.15, 0.95, 1.95, 0.95); s.lineTo(0.9, 0.98); s.lineTo(0.72, 1.75); s.quadraticCurveTo(0.7, 1.88, 0.5, 1.88); s.lineTo(-0.55, 1.88); s.quadraticCurveTo(-0.75, 1.88, -0.78, 1.7); s.lineTo(-0.82, 1.05); s.lineTo(-2.05, 1.05); s.quadraticCurveTo(-2.15, 1.05, -2.15, 0.85); s.lineTo(-2.15, 0); },
    },
    futuristic: {
      L: 4.2, W: 1.95, arch: false, skirt: 0.16, sideY: 0.58, lampY: 0.45, lampZ: 0.5, lampR: 0.1,
      roof: [-0.9, 1.2], hood: [1.3, 0.64], rearTop: [-1.9, 0.86], cabRear: -1.3, frontY: 0.45, rearY: 0.5,
      driverLocal: [-0.05, 0.68, 0.25],
      doorRect: { x: -0.15, y: 0.4, w: 1.08, h: 0.44, handleX: -0.5, handleY: 0.5 },
      top(s) { s.lineTo(2.1, 0.25); s.quadraticCurveTo(2.15, 0.4, 1.8, 0.5); s.lineTo(0.9, 0.78); s.quadraticCurveTo(0.3, 1.25, -0.35, 1.28); s.lineTo(-1.2, 1.15); s.quadraticCurveTo(-1.9, 0.95, -2.05, 0.7); s.quadraticCurveTo(-2.12, 0.5, -2.05, 0.25); s.lineTo(-2.05, 0); },
    },
    rally: {
      L: 3.8, W: 1.9, arch: true, archF: 1.14, maxNotch: 0.6, sideY: 0.96, lampY: 0.6, lampZ: 0.6, lampR: 0.13,
      roof: [-0.45, 1.61], hood: [1.2, 0.91], rearTop: [-1.75, 1.3], cabRear: -1.5, frontY: 0.6, rearY: 0.55,
      driverLocal: [-0.22, 0.92, 0.28],
      doorRect: { x: -0.35, y: 0.675, w: 1.13, h: 0.67, handleX: -0.72, handleY: 0.86 },
      top(s) { s.lineTo(1.9, 0.7); s.quadraticCurveTo(1.9, 0.85, 1.7, 0.87); s.lineTo(0.7, 0.92); s.lineTo(0.45, 1.5); s.quadraticCurveTo(0.4, 1.6, 0.2, 1.6); s.lineTo(-1.1, 1.58); s.quadraticCurveTo(-1.45, 1.55, -1.6, 1.25); s.lineTo(-1.85, 0.85); s.quadraticCurveTo(-1.9, 0.8, -1.9, 0.6); s.lineTo(-1.9, 0); },
    },
    race: {
      L: 4.4, W: 1.5, arch: false, sideY: 0.5, lampY: 0.3, lampZ: 0.2, lampR: 0.06,
      roof: [-0.5, 1.1], hood: [1.2, 0.46], rearTop: [-2.0, 0.86], cabRear: -0.7, frontY: 0.3, rearY: 0.4,
      driverLocal: [-0.08, 0.74, 0],
      top(s) { s.lineTo(2.2, 0.22); s.quadraticCurveTo(2.2, 0.34, 1.9, 0.36); s.lineTo(0.6, 0.5); s.quadraticCurveTo(0.35, 0.9, 0, 0.92); s.lineTo(-0.6, 0.9); s.lineTo(-1.4, 0.75); s.lineTo(-2.0, 0.6); s.quadraticCurveTo(-2.2, 0.55, -2.2, 0.35); s.lineTo(-2.2, 0); },
    },
  } as Record<BodyId, BodyDef>,

  build(type: BodyId, cfg: CarConfig, P: ChassisParams) {
    const D = this.defs[type];
    const bodyX = 0;
    let baseY = P.rideH + 0.02 + (D.skirt || 0);
    if (D.arch) {
      const rA = P.r * (D.archF || 1.14);
      const excess = rA + (P.r - baseY) - (D.maxNotch || 0.6);
      if (excess > 0) baseY += excess;
    }

    const group = new THREE.Group();
    group.position.set(bodyX, baseY, 0);

    const paintables: PaintableItem[] = [];
    const lampMats: THREE.MeshStandardMaterial[] = [];
    const lampWorld: THREE.Vector3[] = [];
    const lampBeams: THREE.Mesh[] = [];
    const trim = new THREE.Group();
    group.add(trim);

    // Main sculpted clay body shell
    const shape = new THREE.Shape();
    shape.moveTo(-D.L / 2, 0);
    if (D.arch) {
      const mn = -D.L / 2 + 0.04;
      const mx = D.L / 2 - 0.04;
      archTo(shape, -P.wb / 2 - bodyX, P.r - baseY, P.r * (D.archF || 1.14), mn, mx);
      archTo(shape, P.wb / 2 - bodyX, P.r - baseY, P.r * (D.archF || 1.14), mn, mx);
    }
    shape.lineTo(D.L / 2, 0);
    D.top(shape);
    shape.closePath();

    const shellMat = ClayKit.ownMat(cfg.paint.a);
    const shell = ClayKit.mesh(
      ClayKit.extrude(`${type},${P.wb},${P.r.toFixed(3)},${baseY.toFixed(3)}`, shape, D.W, 0.1),
      shellMat
    );
    group.add(shell);
    paintables.push({ mesh: shell, mat: shellMat, role: 'main', isShell: true });

    // Translucent glass material with diagonal specular glints (NO opaque toy slab!)
    const glassMat = ClayKit.glassMat();
    const gasketMat = ClayKit.mat(PAL.ink, { rough: 0.45 });
    const chromeMat = ClayKit.mat('#E9EEF4', { metal: 0.85, rough: 0.22, env: 1.2 });

    // Helper: Side window with dark interior cabin backing behind translucent diagonal-shine glass
    const addGlassSide = (x: number, y: number, w: number, h: number, z: number, rz = 0) => {
      const outDir = z > 0 ? 1 : -1;
      // Dark rounded interior window frame gasket
      const frame = ClayKit.mesh(ClayKit.box(w + 0.08, h + 0.08, 0.05, 0.03, 0), gasketMat);
      frame.position.set(x, y, z - outDir * 0.012);
      frame.rotation.z = rz;
      trim.add(frame);

      // Subtle dark interior cabin backing behind glass so it looks deep and real
      const back = new THREE.Mesh(
        new THREE.PlaneGeometry(w - 0.02, h - 0.02),
        ClayKit.mat('#2A2530', { rough: 0.9, side: THREE.DoubleSide })
      );
      back.position.set(x, y, z + outDir * 0.018);
      back.rotation.z = rz;
      back.rotation.y = outDir > 0 ? 0 : Math.PI;
      group.add(back);

      // Translucent glass pane with diagonal reflections on top
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.01, h - 0.01), glassMat);
      pane.position.set(x, y, z + outDir * 0.04);
      pane.rotation.z = rz;
      pane.rotation.y = outDir > 0 ? 0 : Math.PI;
      pane.renderOrder = 4;
      group.add(pane);

      // Thin diagonal raised shine strip (ultra crisp from every camera angle!)
      const shineMat = new THREE.MeshBasicMaterial({
        color: '#FFFFFF',
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      });
      shineMat.userData.own = true;
      const glint = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.16, h * 0.92), shineMat);
      glint.position.set(x - w * 0.12, y, z + outDir * 0.046);
      glint.rotation.z = rz - 0.42;
      glint.rotation.y = outDir > 0 ? 0 : Math.PI;
      glint.renderOrder = 5;
      group.add(glint);
    };

    // Helper: Front / Rear windshield with translucent glass + diagonal reflection streaks + gasket + wipers!
    const addWindshield = (x: number, y: number, len: number, ang: number, isFront = true) => {
      const wsW = D.W * 0.78;
      // Gasket border frame around windshield
      const frame = ClayKit.mesh(ClayKit.box(0.06, len + 0.08, wsW + 0.09, 0.025, 0), gasketMat);
      frame.position.set(x, y, 0);
      frame.rotation.z = ang;
      trim.add(frame);

      // Dark tinted cabin interior depth behind windshield
      const back = new THREE.Mesh(
        new THREE.PlaneGeometry(wsW - 0.02, len - 0.02),
        ClayKit.mat('#26212C', { rough: 0.9, side: THREE.DoubleSide })
      );
      back.position.set(x + (isFront ? 0.022 : -0.022), y, 0);
      back.rotation.y = isFront ? Math.PI / 2 : -Math.PI / 2;
      back.rotation.order = 'YXZ';
      back.rotation.x = isFront ? -ang : ang;
      group.add(back);

      // Translucent glass pane with diagonal specular texture
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(wsW, len), glassMat);
      pane.position.set(x + (isFront ? 0.045 : -0.045), y, 0);
      pane.rotation.y = isFront ? Math.PI / 2 : -Math.PI / 2;
      pane.rotation.order = 'YXZ';
      pane.rotation.x = isFront ? -ang : ang;
      pane.renderOrder = 4;
      group.add(pane);

      // Subtle diagonal translucent glare ribbon across the windshield
      const glintMat = new THREE.MeshBasicMaterial({
        color: '#FFFFFF',
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
      });
      glintMat.userData.own = true;
      const glint = new THREE.Mesh(new THREE.PlaneGeometry(wsW * 0.14, len * 0.92), glintMat);
      glint.position.set(x + (isFront ? 0.052 : -0.052), y, wsW * 0.14);
      glint.rotation.y = isFront ? Math.PI / 2 : -Math.PI / 2;
      glint.rotation.order = 'YXZ';
      glint.rotation.x = isFront ? -ang : ang;
      glint.rotation.z = -0.35;
      glint.renderOrder = 5;
      group.add(glint);

      // Cute miniature windshield wipers on front windshield
      if (isFront) {
        for (const wz of [-wsW * 0.2, wsW * 0.18]) {
          const wiper = ClayKit.mesh(ClayKit.box(0.03, 0.24, 0.025, 0.01, 0), gasketMat);
          wiper.position.set(x + 0.06, y - len * 0.32, wz);
          wiper.rotation.z = ang;
          wiper.rotation.x = 0.72;
          trim.add(wiper);
        }
      }
    };

    // Helper: DRAWN car doors on BOTH sides (rounded outline + sill + 3D handle + keyhole + side mirror!)
    const addDoors = (rect: NonNullable<BodyDef['doorRect']>) => {
      for (const s of [-1, 1]) {
        const zFace = s * (D.W / 2 + 0.018);
        // Rounded drawn door outline seated flush on the side panel, directly below the window frame
        const hw = rect.w / 2;
        const hh = rect.h / 2;
        const rTop = Math.min(0.035, hw * 0.15, hh * 0.15);
        const rBot = Math.min(0.11, hw * 0.35, hh * 0.35);
        const pts: THREE.Vector3[] = [];
        const arcPts = (cx: number, cy: number, r: number, a0: number, a1: number) => {
          for (let i = 0; i <= 5; i++) {
            const a = lerp(a0, a1, i / 5);
            pts.push(V3(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0));
          }
        };
        arcPts(hw - rTop, hh - rTop, rTop, 0, Math.PI / 2);
        arcPts(-hw + rTop, hh - rTop, rTop, Math.PI / 2, Math.PI);
        arcPts(-hw + rBot, -hh + rBot, rBot, Math.PI, Math.PI * 1.5);
        arcPts(hw - rBot, -hh + rBot, rBot, Math.PI * 1.5, Math.PI * 2);
        const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.12);
        const seamMesh = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 36, 0.016, 6, true),
          gasketMat
        );
        seamMesh.position.set(rect.x, rect.y, zFace);
        trim.add(seamMesh);

        // Lower horizontal door molding line (adds car body definition)
        const crease = ClayKit.mesh(ClayKit.box(rect.w * 0.84, 0.03, 0.02, 0.01, 0), ClayKit.mat('#FFFFFF', { rough: 0.4, opacity: 0.4, transparent: true }));
        crease.position.set(rect.x, rect.y - hh + 0.11, zFace + s * 0.006);
        group.add(crease);

        // 3D Door handle bezel + chrome lever + tiny keyhole dot seated inside upper-rear door
        const handleY = Math.min(rect.handleY, rect.y + hh - 0.13);
        const bezel = ClayKit.mesh(ClayKit.box(0.2, 0.075, 0.028, 0.02, 0), gasketMat);
        bezel.position.set(rect.handleX, handleY, zFace + s * 0.01);
        trim.add(bezel);
        const lever = ClayKit.mesh(ClayKit.cap(0.024, 0.13), chromeMat);
        lever.rotation.z = Math.PI / 2;
        lever.position.set(rect.handleX, handleY, zFace + s * 0.038);
        trim.add(lever);
        const keyhole = ClayKit.mesh(ClayKit.cyl(0.013, 0.013, 0.018, 8), chromeMat);
        keyhole.rotation.x = Math.PI / 2;
        keyhole.position.set(rect.handleX - 0.06, handleY - 0.07, zFace + s * 0.012);
        trim.add(keyhole);

        // Cute rounded side-view mirror mounted cleanly at the front-top corner below the window
        const mirrorArm = ClayKit.mesh(ClayKit.cap(0.024, 0.11), gasketMat);
        mirrorArm.rotation.x = Math.PI / 2;
        mirrorArm.position.set(rect.x + hw - 0.06, rect.y + hh - 0.03, zFace + s * 0.06);
        trim.add(mirrorArm);
        const mirrorMat = ClayKit.ownMat(cfg.paint.a, { rough: 0.72, env: 0.5 });
        const mirrorCap = ClayKit.mesh(ClayKit.sph(0.085, 0.65, 0.78, 1.15), mirrorMat);
        mirrorCap.position.set(rect.x + hw - 0.06, rect.y + hh - 0.01, zFace + s * 0.16);
        group.add(mirrorCap);
        paintables.push({ mesh: mirrorCap, mat: mirrorMat, role: 'main' });
      }
    };

    const addCap = (role: 'hood' | 'roof', x: number, y: number, w: number, d: number) => {
      const m = ClayKit.ownMat(cfg.paint.a);
      const me = ClayKit.mesh(ClayKit.box(w, 0.07, d, 0.03), m);
      me.position.set(x, y + 0.02, 0);
      group.add(me);
      paintables.push({ mesh: me, mat: m, role });
    };

    if (D.hood) addCap('hood', D.hood[0], D.hood[1], type === 'race' ? 0.7 : 0.95, D.W * 0.78);
    if (D.roof && type !== 'buggy' && type !== 'futuristic' && type !== 'race') {
      addCap('roof', D.roof[0], D.roof[1], type === 'pickup' ? 1.0 : 0.95, D.W * 0.72);
    }

    // Optional side racing stripes
    const stripeMat = ClayKit.ownMat(cfg.paint.b);
    for (const s of [-1, 1]) {
      const st = ClayKit.mesh(ClayKit.box(D.L * 0.78, 0.14, 0.05, 0.02), stripeMat);
      st.position.set(0, D.sideY - 0.34, s * (D.W / 2 + 0.045));
      st.visible = false;
      group.add(st);
      paintables.push({ mesh: st, mat: stripeMat, role: 'stripe' });
    }

    // Headlights + soft translucent volumetric light cones for the reveal reward!
    const lampHousing = ClayKit.mat('#FFF8F0', { rough: 0.45 });
    const addLamp = (x: number, y: number, z: number, r: number) => {
      const h = ClayKit.mesh(ClayKit.sph(r, 0.62, 1, 1), lampHousing);
      h.position.set(x, y, z);
      trim.add(h);
      const lm = ClayKit.ownMat('#FFF5B8', { emissive: '#FFE875', ei: 0, rough: 0.25 });
      const lens = ClayKit.mesh(ClayKit.cyl(r * 0.76, r * 0.76, 0.06, 16), lm);
      lens.rotation.z = Math.PI / 2;
      lens.position.set(x + r * 0.42, y, z);
      trim.add(lens);
      lampMats.push(lm);
      lampWorld.push(V3(bodyX + x + r * 0.5, baseY + y, z));

      // Translucent headlight beam cone (visible even in software WebGL!)
      const coneGeo = new THREE.ConeGeometry(r * 3.8, 3.6, 18, 1, true);
      coneGeo.rotateZ(Math.PI / 2);
      coneGeo.translate(1.85, 0, 0);
      const beamMat = new THREE.MeshBasicMaterial({
        color: '#FFF4A3',
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });
      beamMat.userData.own = true;
      const beam = new THREE.Mesh(coneGeo, beamMat);
      beam.position.set(x + r * 0.45, y - 0.06, z);
      beam.rotation.z = -0.14;
      beam.renderOrder = 6;
      group.add(beam);
      lampBeams.push(beam);
    };

    if (type === 'futuristic') {
      const lm = ClayKit.ownMat('#DFF6FF', { emissive: '#9BE8FF', ei: 0, rough: 0.25 });
      const strip = ClayKit.mesh(ClayKit.cap(0.055, D.W * 0.72), lm);
      strip.rotation.x = Math.PI / 2;
      strip.position.set(2.02, 0.45, 0);
      trim.add(strip);
      lampMats.push(lm);
      lampWorld.push(V3(2.1, baseY + 0.45, 0.4), V3(2.1, baseY + 0.45, -0.4));
      for (const z of [-0.45, 0.45]) {
        const coneGeo = new THREE.ConeGeometry(0.55, 3.4, 16, 1, true);
        coneGeo.rotateZ(Math.PI / 2);
        coneGeo.translate(1.7, 0, 0);
        const beamMat = new THREE.MeshBasicMaterial({
          color: '#A8F0FF',
          transparent: true,
          opacity: 0,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
        });
        beamMat.userData.own = true;
        const beam = new THREE.Mesh(coneGeo, beamMat);
        beam.position.set(2.08, 0.4, z);
        beam.rotation.z = -0.14;
        beam.renderOrder = 6;
        group.add(beam);
        lampBeams.push(beam);
      }
    } else {
      addLamp(D.L / 2 - 0.02, D.lampY, D.lampZ, D.lampR);
      addLamp(D.L / 2 - 0.02, D.lampY, -D.lampZ, D.lampR);
    }

    // Taillights
    for (const s of [-1, 1]) {
      const tl = ClayKit.mesh(
        ClayKit.box(0.07, 0.13, 0.28, 0.02),
        ClayKit.mat('#FF5A5F', { emissive: '#E5484D', ei: 0.65, rough: 0.35 })
      );
      tl.position.set(-D.L / 2 - 0.03, D.rearY + 0.25, s * D.W * 0.32);
      trim.add(tl);
    }

    // Draw doors if closed-body car
    if (D.doorRect) addDoors(D.doorRect);

    // Steering wheel & cute interior detail (seen through translucent windows!)
    const steerWheel = ClayKit.mesh(ClayKit.tor(0.14, 0.032), gasketMat);
    steerWheel.position.set(D.driverLocal[0] + 0.35, D.driverLocal[1] + 0.25, D.driverLocal[2]);
    steerWheel.rotation.y = Math.PI / 2;
    steerWheel.rotation.x = 0.45;
    trim.add(steerWheel);

    const seatMat = ClayKit.ownMat(cfg.paint.b);
    const addSeat = (x: number, y: number, z: number) => {
      const s1 = ClayKit.mesh(ClayKit.box(0.4, 0.16, 0.4, 0.06), seatMat);
      s1.position.set(x, y, z);
      group.add(s1);
      const s2 = ClayKit.mesh(ClayKit.box(0.12, 0.42, 0.4, 0.05), seatMat);
      s2.position.set(x - 0.2, y + 0.24, z);
      group.add(s2);
      paintables.push({ mesh: s1, mat: seatMat, role: 'roof' }, { mesh: s2, mat: seatMat, role: 'roof' });
    };

    switch (type) {
      case 'monster':
        addGlassSide(-0.35, 1.5, 0.78, 0.56, D.W / 2 + 0.01);
        addGlassSide(-0.35, 1.5, 0.78, 0.56, -D.W / 2 - 0.01);
        addWindshield(0.535, 1.44, 0.94, -0.18, true);
        addWindshield(-1.25, 1.46, 0.88, 0.08, false);
        break;
      case 'sport':
        addGlassSide(-0.3, 0.92, 1.0, 0.38, D.W / 2 + 0.01);
        addGlassSide(-0.3, 0.92, 1.0, 0.38, -D.W / 2 - 0.01);
        addWindshield(0.52, 0.94, 0.72, -0.55, true);
        addWindshield(-1.15, 0.95, 0.58, 0.5, false);
        break;
      case 'buggy': {
        const cock = ClayKit.mesh(ClayKit.box(0.95, 0.08, 1.15, 0.03), ClayKit.mat('#3A3A42'));
        cock.position.set(-0.2, 0.63, 0);
        trim.add(cock);
        addSeat(-0.45, 0.72, 0.38);
        addSeat(-0.45, 0.72, -0.38);
        const cageMat = ClayKit.ownMat(cfg.paint.b);
        for (const cx of [-0.12, -0.92]) {
          const hoop = ClayKit.mesh(ClayKit.tor(0.72, 0.055, Math.PI), cageMat);
          hoop.rotation.y = Math.PI / 2;
          hoop.position.set(cx, 0.62, 0);
          group.add(hoop);
          paintables.push({ mesh: hoop, mat: cageMat, role: 'roof' });
        }
        for (const s of [-1, 1]) {
          const rail = ClayKit.mesh(ClayKit.cap(0.05, 0.8), cageMat);
          rail.rotation.z = Math.PI / 2;
          rail.position.set(-0.52, 1.32, s * 0.55);
          group.add(rail);
          paintables.push({ mesh: rail, mat: cageMat, role: 'roof' });
        }
        break;
      }
      case 'jeep': {
        addGlassSide(-0.45, 1.44, 0.85, 0.5, D.W / 2 + 0.01);
        addGlassSide(-0.45, 1.44, 0.85, 0.5, -D.W / 2 - 0.01);
        addWindshield(0.47, 1.4, 0.62, -0.16, true);
        addWindshield(-1.58, 1.42, 0.58, 0.05, false);
        const spare = ClayKit.mesh(ClayKit.tor(0.26, 0.1), ClayKit.mat('#2E2E36', { rough: 0.9 }));
        spare.rotation.y = Math.PI / 2;
        spare.position.set(-1.72, 1.15, 0);
        trim.add(spare);
        const sr = ClayKit.mesh(ClayKit.cyl(0.14, 0.14, 0.12), ClayKit.mat(cfg.wheels.rim));
        sr.rotation.z = Math.PI / 2;
        sr.position.set(-1.74, 1.15, 0);
        trim.add(sr);
        for (let i = 0; i < 5; i++) {
          const slat = ClayKit.mesh(ClayKit.box(0.05, 0.3, 0.07, 0.02), gasketMat);
          slat.position.set(1.66, 0.72, (i - 2) * 0.16);
          trim.add(slat);
        }
        break;
      }
      case 'pickup': {
        addGlassSide(-0.05, 1.45, 0.85, 0.48, D.W / 2 + 0.01);
        addGlassSide(-0.05, 1.45, 0.85, 0.48, -D.W / 2 - 0.01);
        addWindshield(0.8, 1.4, 0.7, -0.2, true);
        addWindshield(-0.79, 1.44, 0.58, 0.06, false);
        const bm = ClayKit.ownMat(cfg.paint.a);
        for (const s of [-1, 1]) {
          const wall = ClayKit.mesh(ClayKit.box(1.28, 0.34, 0.09, 0.03), bm);
          wall.position.set(-1.47, 1.22, s * (D.W / 2 - 0.05));
          group.add(wall);
          paintables.push({ mesh: wall, mat: bm, role: 'main' });
        }
        const rw = ClayKit.mesh(ClayKit.box(0.09, 0.34, D.W - 0.02, 0.03), bm);
        rw.position.set(-2.1, 1.22, 0);
        group.add(rw);
        paintables.push({ mesh: rw, mat: bm, role: 'main' });
        const bf = ClayKit.mesh(ClayKit.box(1.2, 0.06, D.W - 0.14, 0.02), ClayKit.mat('#5A4A4E'));
        bf.position.set(-1.47, 1.06, 0);
        trim.add(bf);
        break;
      }
      case 'futuristic': {
        const canopy = new THREE.Mesh(ClayKit.sph(0.6, 1.5, 0.8, 0.95), glassMat);
        canopy.position.set(0.1, 0.92, 0);
        canopy.renderOrder = 4;
        group.add(canopy);
        const finMat = ClayKit.ownMat(cfg.paint.b);
        for (const s of [-1, 1]) {
          const fin = ClayKit.mesh(ClayKit.box(0.9, 0.28, 0.06, 0.03), finMat);
          fin.position.set(-1.6, 0.92, s * (D.W / 2 + 0.04));
          fin.rotation.z = 0.12;
          group.add(fin);
          paintables.push({ mesh: fin, mat: finMat, role: 'roof' });
        }
        const rl = ClayKit.mesh(
          ClayKit.cap(0.04, D.W * 0.6),
          ClayKit.mat('#FF5A5F', { emissive: '#E5484D', ei: 1, rough: 0.3 })
        );
        rl.rotation.x = Math.PI / 2;
        rl.position.set(-2.06, 0.6, 0);
        trim.add(rl);
        break;
      }
      case 'rally': {
        addGlassSide(-0.35, 1.28, 1.05, 0.44, D.W / 2 + 0.01);
        addGlassSide(-0.35, 1.28, 1.05, 0.44, -D.W / 2 - 0.01);
        addWindshield(0.56, 1.22, 0.6, -0.35, true);
        const scoop = ClayKit.mesh(ClayKit.box(0.35, 0.12, 0.5, 0.04), gasketMat);
        scoop.position.set(0.1, 1.65, 0);
        trim.add(scoop);
        const lipMat = ClayKit.ownMat(cfg.paint.b);
        const lip = ClayKit.mesh(ClayKit.box(0.25, 0.06, D.W * 0.8, 0.02), lipMat);
        lip.position.set(-1.72, 1.32, 0);
        group.add(lip);
        paintables.push({ mesh: lip, mat: lipMat, role: 'roof' });
        for (const wx of [-P.wb / 2, P.wb / 2]) {
          for (const s of [-1, 1]) {
            const flap = ClayKit.mesh(ClayKit.box(0.06, 0.26, 0.28, 0.02), ClayKit.mat(PAL.red));
            flap.position.set(wx - P.r * 0.95, P.r * 0.35 - baseY + 0.3, s * P.track / 2);
            trim.add(flap);
          }
        }
        break;
      }
      case 'race': {
        const podMat = ClayKit.ownMat(cfg.paint.a);
        for (const s of [-1, 1]) {
          const pod = ClayKit.mesh(ClayKit.box(1.6, 0.42, 0.5, 0.12), podMat);
          pod.position.set(-0.2, 0.45, s * (D.W / 2 + 0.22));
          group.add(pod);
          paintables.push({ mesh: pod, mat: podMat, role: 'main' });
        }
        const cock = ClayKit.mesh(ClayKit.box(0.7, 0.1, 0.55, 0.04), gasketMat);
        cock.position.set(0.1, 0.88, 0);
        trim.add(cock);
        const airbox = ClayKit.mesh(ClayKit.box(0.3, 0.28, 0.24, 0.06), podMat);
        airbox.position.set(-0.55, 1.02, 0);
        group.add(airbox);
        paintables.push({ mesh: airbox, mat: podMat, role: 'main' });
        const fwMat = ClayKit.ownMat(cfg.paint.b);
        const fw = ClayKit.mesh(ClayKit.box(0.5, 0.06, D.W + 1.0, 0.03), fwMat);
        fw.position.set(2.05, 0.12, 0);
        group.add(fw);
        paintables.push({ mesh: fw, mat: fwMat, role: 'roof' });
        for (const s of [-1, 1]) {
          const ep = ClayKit.mesh(ClayKit.box(0.4, 0.18, 0.05, 0.02), fwMat);
          ep.position.set(2.05, 0.2, s * (D.W / 2 + 0.5));
          group.add(ep);
          paintables.push({ mesh: ep, mat: fwMat, role: 'roof' });
        }
        break;
      }
    }

    ClayKit.bake(trim);

    const anchors: CarAnchors = {
      roof: V3(bodyX + D.roof[0], baseY + D.roof[1], 0),
      hood: V3(bodyX + D.hood[0], baseY + D.hood[1], 0),
      rearTop: V3(bodyX + D.rearTop[0], baseY + D.rearTop[1], 0),
      front: V3(bodyX + D.L / 2, baseY + D.frontY, 0),
      rear: V3(bodyX - D.L / 2, baseY + D.rearY, 0),
      bed: D.bed ? V3(bodyX + D.bed[0], baseY + D.bed[1], 0) : V3(bodyX + D.rearTop[0], baseY + D.rearTop[1], 0),
      sideY: baseY + D.sideY,
      cabRear: bodyX + D.cabRear,
      W: D.W,
      L: D.L,
      bodyX,
      baseY,
      archR: P.r * (D.archF || 1.12),
      frontY: baseY + D.frontY,
      rearY: baseY + D.rearY,
      lampMats,
      lampWorld,
      driverPos: V3(bodyX + D.driverLocal[0], baseY + D.driverLocal[1], D.driverLocal[2]),
    };

    return { group, paintables, anchors, lampMats, lampWorld, lampBeams, glassMat };
  },
};

export const Bumpers = {
  build(cfg: CarConfig, B: CarAnchors, P: ChassisParams): Map<string, THREE.Group> {
    const map = new Map<string, THREE.Group>();
    const bc = cfg.bumpers.color;
    const bm = ClayKit.mat(bc, { rough: 0.62 });
    const ink = ClayKit.mat(PAL.ink);
    const W = B.W;
    if (cfg.bumpers.front) {
      const g = new THREE.Group();
      const x = B.front.x + 0.14;
      const y = B.frontY;
      const st = cfg.bumpers.frontStyle;
      if (st === 'bar') {
        for (const s of [-1, 1]) {
          const post = ClayKit.mesh(ClayKit.box(0.12, 0.5, 0.12, 0.04), bm);
          post.position.set(x, y, s * W * 0.32);
          g.add(post);
        }
        for (const dy of [-0.14, 0.14]) {
          const bar = ClayKit.mesh(ClayKit.cap(0.06, W * 0.8), bm);
          bar.rotation.x = Math.PI / 2;
          bar.position.set(x + 0.06, y + dy, 0);
          g.add(bar);
        }
        const plate = ClayKit.mesh(ClayKit.box(0.1, 0.22, 0.48, 0.03), bm);
        plate.position.set(x + 0.08, y, 0);
        g.add(plate);
      } else if (st === 'blade') {
        const bl = ClayKit.mesh(ClayKit.box(0.3, 0.28, W * 0.95, 0.1), bm);
        bl.position.set(x, y, 0);
        g.add(bl);
      } else {
        for (const dy of [-0.12, 0.12]) {
          const tb = ClayKit.mesh(ClayKit.cap(0.07, W * 0.9), bm);
          tb.rotation.x = Math.PI / 2;
          tb.position.set(x, y + dy, 0);
          g.add(tb);
        }
        for (const s of [-1, 1]) {
          const end = ClayKit.mesh(ClayKit.sph(0.09), bm);
          end.position.set(x, y, s * W * 0.45);
          g.add(end);
        }
      }
      map.set('front', centerGroup(g));
    }
    if (cfg.bumpers.rear) {
      const g = new THREE.Group();
      const bl = ClayKit.mesh(ClayKit.box(0.24, 0.26, W * 0.9, 0.09), bm);
      bl.position.set(B.rear.x - 0.14, B.rearY, 0);
      g.add(bl);
      for (const s of [-1, 1]) {
        const hook = ClayKit.mesh(ClayKit.tor(0.06, 0.02), ink);
        hook.position.set(B.rear.x - 0.28, B.rearY - 0.05, s * W * 0.3);
        hook.rotation.y = Math.PI / 2;
        g.add(hook);
      }
      map.set('rear', centerGroup(g));
    }
    if (cfg.bumpers.sides) {
      const g = new THREE.Group();
      for (const s of [-1, 1]) {
        const rail = ClayKit.mesh(ClayKit.cap(0.06, P.wb * 0.75), ink);
        rail.rotation.z = Math.PI / 2;
        rail.position.set(0, B.baseY + 0.02, s * (W / 2 + 0.16));
        g.add(rail);
      }
      map.set('sides', centerGroup(g));
    }
    if (cfg.bumpers.grille) {
      const g = new THREE.Group();
      const fr = ClayKit.mesh(ClayKit.box(0.09, 0.46, W * 0.48, 0.03), ink);
      fr.position.set(B.front.x + 0.03, B.frontY + 0.08, 0);
      g.add(fr);
      for (let i = 0; i < 4; i++) {
        const sl = ClayKit.mesh(
          ClayKit.box(0.11, 0.05, W * 0.42, 0.02),
          ClayKit.mat('#C9CFD8', { metal: 0.45, rough: 0.38 })
        );
        sl.position.set(B.front.x + 0.04, B.frontY - 0.06 + i * 0.1, 0);
        g.add(sl);
      }
      map.set('grille', centerGroup(g));
    }
    if (cfg.bumpers.rollbar) {
      const g = new THREE.Group();
      const ry = B.roof.y - 0.45;
      const hoop = ClayKit.mesh(ClayKit.tor(W * 0.42, 0.07, Math.PI), ink);
      hoop.rotation.y = Math.PI / 2;
      hoop.position.set(B.cabRear, ry, 0);
      g.add(hoop);
      const pad = ClayKit.mesh(ClayKit.cap(0.09, W * 0.5), ClayKit.mat(bc));
      pad.rotation.x = Math.PI / 2;
      pad.position.set(B.cabRear, ry + W * 0.42, 0);
      g.add(pad);
      map.set('rollbar', centerGroup(g));
    }
    if (cfg.bumpers.guards) {
      const g = new THREE.Group();
      for (const wx of [-P.wb / 2, P.wb / 2]) {
        for (const s of [-1, 1]) {
          const fl = ClayKit.mesh(ClayKit.tor(B.archR * 1.06, 0.08, Math.PI), bm);
          fl.position.set(wx, P.r, s * (W / 2 + 0.05));
          g.add(fl);
        }
      }
      map.set('guards', centerGroup(g));
    }
    return map;
  },
};

export const Accessories = {
  build(cfg: CarConfig, B: CarAnchors, P: ChassisParams): Map<string, THREE.Group> {
    const map = new Map<string, THREE.Group>();
    const ink = ClayKit.mat(PAL.ink);
    const W = B.W;
    const has = (k: AccessoryId) => cfg.acc.includes(k);

    if (has('spoiler')) {
      const g = new THREE.Group();
      const wingMat = ClayKit.ownMat(cfg.paint.b);
      const bx = B.rearTop.x + 0.12;
      const by = B.rearTop.y;
      for (const s of [-1, 1]) {
        const strut = ClayKit.mesh(ClayKit.box(0.09, 0.42, 0.11, 0.03), ink);
        strut.position.set(bx, by + 0.2, s * W * 0.3);
        g.add(strut);
      }
      const wing = ClayKit.mesh(ClayKit.box(0.46, 0.09, W * 1.1, 0.04), wingMat);
      wing.position.set(bx - 0.04, by + 0.44, 0);
      wing.rotation.z = -0.14;
      g.add(wing);
      for (const s of [-1, 1]) {
        const ep = ClayKit.mesh(ClayKit.box(0.34, 0.24, 0.05, 0.02), wingMat);
        ep.position.set(bx - 0.04, by + 0.46, s * W * 0.55);
        ep.rotation.z = -0.14;
        g.add(ep);
      }
      g.userData.paintMat = wingMat;
      g.userData.paintMesh = wing;
      map.set('spoiler', centerGroup(g));
    }
    if (has('exhaust')) {
      const g = new THREE.Group();
      const mm = ClayKit.mat('#8a8f98', { metal: 0.72, rough: 0.32, env: 1 });
      for (const s of [-1, 1]) {
        const pipe = ClayKit.mesh(ClayKit.cyl(0.085, 0.085, 0.5), mm);
        pipe.rotation.z = Math.PI / 2;
        pipe.position.set(B.rear.x - 0.18, B.baseY + 0.14, s * 0.3);
        g.add(pipe);
        const tip = ClayKit.mesh(ClayKit.tor(0.085, 0.025), ink);
        tip.rotation.y = Math.PI / 2;
        tip.position.set(B.rear.x - 0.43, B.baseY + 0.14, s * 0.3);
        g.add(tip);
        const mark = new THREE.Object3D();
        mark.name = 'exhaustTip' + (s > 0 ? 'L' : 'R');
        mark.position.set(B.rear.x - 0.5, B.baseY + 0.14, s * 0.3);
        g.add(mark);
      }
      map.set('exhaust', centerGroup(g));
    }
    if (has('intake')) {
      const g = new THREE.Group();
      const sc = ClayKit.mesh(ClayKit.box(0.5, 0.17, 0.4, 0.06), ClayKit.mat(cfg.paint.b));
      sc.position.set(B.hood.x, B.hood.y + 0.1, 0);
      g.add(sc);
      const mouth = ClayKit.mesh(ClayKit.box(0.07, 0.11, 0.3, 0.02), ink);
      mouth.position.set(B.hood.x + 0.25, B.hood.y + 0.1, 0);
      g.add(mouth);
      map.set('intake', centerGroup(g));
    }
    if (has('lightbar')) {
      const g = new THREE.Group();
      const bar = ClayKit.mesh(ClayKit.box(0.15, 0.13, W * 0.66, 0.04), ink);
      bar.position.set(B.roof.x + 0.4, B.roof.y + 0.14, 0);
      g.add(bar);
      for (let i = 0; i < 4; i++) {
        const lm = ClayKit.ownMat('#FFF3B0', { emissive: '#FFF3B0', ei: 0, rough: 0.28 });
        const lamp = ClayKit.mesh(ClayKit.cyl(0.08, 0.08, 0.07, 14), lm);
        lamp.rotation.z = Math.PI / 2;
        lamp.position.set(B.roof.x + 0.49, B.roof.y + 0.14, (i - 1.5) * W * 0.16);
        g.add(lamp);
        B.lampMats.push(lm);
      }
      map.set('lightbar', centerGroup(g));
    }
    if (has('led')) {
      const g = new THREE.Group();
      const lm = ClayKit.mat('#4DE3FF', { emissive: '#4DE3FF', ei: 2.2, rough: 0.35 });
      for (const s of [-1, 1]) {
        const strip = ClayKit.mesh(ClayKit.cap(0.045, P.L * 0.65), lm);
        strip.rotation.z = Math.PI / 2;
        strip.position.set(0, 0.16, s * (P.track / 2 + 0.12));
        g.add(strip);
      }
      map.set('led', centerGroup(g));
    }
    if (has('siren')) {
      const g = new THREE.Group();
      const base = ClayKit.mesh(ClayKit.box(0.28, 0.08, 0.5, 0.03), ink);
      base.position.set(B.roof.x - 0.15, B.roof.y + 0.1, 0);
      g.add(base);
      const dr = ClayKit.mesh(
        ClayKit.sph(0.11, 1, 0.8, 1),
        ClayKit.mat('#FF5A5F', { emissive: '#E5484D', ei: 1.2, rough: 0.28 })
      );
      dr.name = 'sirenR';
      dr.position.set(B.roof.x - 0.15, B.roof.y + 0.2, 0.13);
      g.add(dr);
      const db = ClayKit.mesh(
        ClayKit.sph(0.11, 1, 0.8, 1),
        ClayKit.mat('#5A9BFF', { emissive: '#2E7BFF', ei: 1.2, rough: 0.28 })
      );
      db.name = 'sirenB';
      db.position.set(B.roof.x - 0.15, B.roof.y + 0.2, -0.13);
      g.add(db);
      map.set('siren', centerGroup(g));
    }
    if (has('antenna')) {
      const g = new THREE.Group();
      const ax = B.rearTop.x + 0.2;
      const az = W * 0.35;
      const rod = ClayKit.mesh(ClayKit.cyl(0.02, 0.02, 1.1), ink);
      rod.position.set(ax, B.rearTop.y + 0.55, az);
      g.add(rod);
      const ball = ClayKit.mesh(ClayKit.sph(0.055), ClayKit.mat(PAL.red));
      ball.position.set(ax, B.rearTop.y + 1.12, az);
      g.add(ball);
      const fs = new THREE.Shape();
      fs.moveTo(0, 0);
      fs.lineTo(0.32, 0.08);
      fs.lineTo(0, 0.18);
      fs.closePath();
      const flag = ClayKit.mesh(
        ClayKit.geo('antflag', () => new THREE.ExtrudeGeometry(fs, { depth: 0.015, bevelEnabled: false }), 0.005),
        ClayKit.mat(PAL.yellow)
      );
      flag.name = 'antFlag';
      flag.position.set(ax, B.rearTop.y + 1.0, az);
      g.add(flag);
      map.set('antenna', centerGroup(g));
    }
    if (has('rack')) {
      const g = new THREE.Group();
      const ry = B.roof.y + 0.16;
      for (const s of [-1, 1]) {
        const rail = ClayKit.mesh(ClayKit.cap(0.04, 0.9), ink);
        rail.rotation.z = Math.PI / 2;
        rail.position.set(B.roof.x, ry, s * W * 0.3);
        g.add(rail);
      }
      for (const dx of [-0.35, 0.35]) {
        const cross = ClayKit.mesh(ClayKit.cap(0.035, W * 0.6), ink);
        cross.rotation.x = Math.PI / 2;
        cross.position.set(B.roof.x + dx, ry, 0);
        g.add(cross);
      }
      const cargo = ClayKit.mesh(ClayKit.box(0.5, 0.22, 0.42, 0.06), ClayKit.mat(PAL.orange));
      cargo.position.set(B.roof.x - 0.1, ry + 0.16, 0.1);
      g.add(cargo);
      const roll = ClayKit.mesh(ClayKit.cyl(0.1, 0.1, 0.45), ClayKit.mat(PAL.lime));
      roll.rotation.x = Math.PI / 2;
      roll.position.set(B.roof.x + 0.32, ry + 0.14, -0.08);
      g.add(roll);
      map.set('rack', centerGroup(g));
    }
    if (has('tanks')) {
      const g = new THREE.Group();
      for (const s of [-1, 1]) {
        const tk = ClayKit.mesh(
          ClayKit.cyl(0.13, 0.13, 0.5),
          ClayKit.mat('#C9CFD8', { metal: 0.55, rough: 0.38 })
        );
        tk.position.set(B.bed.x, B.bed.y + 0.28, s * (W / 2 - 0.18));
        g.add(tk);
        const cp = ClayKit.mesh(ClayKit.sph(0.13, 1, 0.5, 1), ClayKit.mat(PAL.red));
        cp.position.set(B.bed.x, B.bed.y + 0.55, s * (W / 2 - 0.18));
        g.add(cp);
        const strap = ClayKit.mesh(ClayKit.tor(0.135, 0.02), ink);
        strap.rotation.x = Math.PI / 2;
        strap.position.set(B.bed.x, B.bed.y + 0.3, s * (W / 2 - 0.18));
        g.add(strap);
      }
      map.set('tanks', centerGroup(g));
    }
    if (has('badges')) {
      const g = new THREE.Group();
      [PAL.red, PAL.yellow, PAL.blue].forEach((c, i) => {
        const b = ClayKit.mesh(ClayKit.cyl(0.07, 0.07, 0.03, 12), ClayKit.mat(c, { rough: 0.5 }));
        b.rotation.x = Math.PI / 2;
        b.position.set(B.rear.x + 0.5 + i * 0.2, B.sideY - 0.15, W / 2 + 0.06);
        g.add(b);
      });
      map.set('badges', centerGroup(g));
    }
    if (has('flags')) {
      const g = new THREE.Group();
      const p0 = V3(B.roof.x - 0.4, B.roof.y + 0.25, 0);
      const p2 = V3(B.rearTop.x, B.rearTop.y + 0.5, 0);
      const p1 = V3((p0.x + p2.x) / 2, Math.min(p0.y, p2.y) - 0.15, 0);
      const curve = new THREE.CatmullRomCurve3([p0, p1, p2]);
      const line = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.012, 6), ink);
      line.castShadow = true;
      g.add(line);
      const cols = [PAL.red, PAL.yellow, PAL.lime, PAL.blue, PAL.pink];
      for (let i = 0; i < 5; i++) {
        const pt = curve.getPoint(0.12 + i * 0.19);
        const fs = new THREE.Shape();
        fs.moveTo(-0.09, 0);
        fs.lineTo(0.09, 0);
        fs.lineTo(0, -0.2);
        fs.closePath();
        const pen = ClayKit.mesh(
          ClayKit.geo('pennant', () => new THREE.ExtrudeGeometry(fs, { depth: 0.012, bevelEnabled: false }), 0.004),
          ClayKit.mat(cols[i])
        );
        pen.name = 'pennant_' + i;
        pen.position.copy(pt);
        g.add(pen);
      }
      map.set('flags', centerGroup(g));
    }
    return map;
  },
};

export const PlateKit = {
  make(cfg: CarConfig) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const upd = () => {
      const x = c.getContext('2d')!;
      x.clearRect(0, 0, 256, 128);
      x.fillStyle = '#FFFDF7';
      x.beginPath();
      x.roundRect(4, 4, 248, 120, 20);
      x.fill();
      x.lineWidth = 8;
      x.strokeStyle = PAL.ink;
      x.stroke();
      x.fillStyle = PAL.ink;
      x.font = '800 72px "Baloo 2", sans-serif';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText(String(cfg.final.number || '7'), 128, 72);
      x.font = '800 18px "Baloo 2", sans-serif';
      x.fillStyle = '#F0453A';
      x.fillText('RADICAL CAR STUDIO', 128, 22);
      t.needsUpdate = true;
    };
    upd();
    return { tex: t, upd };
  },
  flagTex(): THREE.CanvasTexture {
    if (ClayKit.texCache.has('flag')) return ClayKit.texCache.get('flag') as THREE.CanvasTexture;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 80;
    const x = c.getContext('2d')!;
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 5; j++) {
        x.fillStyle = (i + j) % 2 ? PAL.ink : '#FFFDF7';
        x.fillRect(i * 16, j * 16, 16, 16);
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    ClayKit.texCache.set('flag', t);
    return t;
  },
};

export function buildCar(cfg: CarConfig, thumb = false): BuiltCar {
  const root = new THREE.Group();
  const wheelR = Wheels.baseR[cfg.wheels.style] * cfg.wheels.size;
  const P = CarChassis.params(cfg, wheelR);
  const frame = CarChassis.build(cfg, P);
  const { susp, axles, springs } = Suspension.build(cfg, P);
  const proto = Wheels.buildOne(
    cfg.wheels.style,
    cfg.wheels.size,
    cfg.wheels.rim,
    cfg.wheels.tire,
    cfg.wheels.spoke || cfg.paint.a
  );
  const halfWidth = P.track / 2 + proto.w / 2 + 0.12;

  const spins: THREE.Group[] = [];
  const steers: { node: THREE.Group; front: boolean }[] = [];
  const wheelGroups: { id: string; g: THREE.Group }[] = [];

  for (const [id, wx, wz] of [
    ['FL', P.wb / 2, P.track / 2],
    ['FR', P.wb / 2, -P.track / 2],
    ['RL', -P.wb / 2, P.track / 2],
    ['RR', -P.wb / 2, -P.track / 2],
  ] as [string, number, number][]) {
    const w = proto.root.clone(true);
    w.position.set(wx, P.r, wz);
    if (wz < 0) w.rotation.y = Math.PI;
    root.add(w);
    wheelGroups.push({ id, g: w });
    const spn = w.getObjectByName('spin') as THREE.Group;
    spn.userData.flip = wz < 0;
    spins.push(spn);
    steers.push({ node: w.getObjectByName('steer') as THREE.Group, front: wx > 0 });
  }

  const B = CarBody.build(cfg.body, cfg, P);
  root.add(B.group);

  // Cute waving driver character inside the car!
  const driver = buildDriver(cfg.driver || 'dino');
  driver.root.position.copy(B.anchors.driverPos);
  // Scale slightly so head sits comfortably framed inside cabin / open top
  const isClosed = cfg.body !== 'buggy' && cfg.body !== 'race';
  driver.root.scale.setScalar(isClosed ? 0.96 : 1.05);
  // Position driver slightly closer to the +Z side window so the wave reads clearly on camera!
  if (isClosed) {
    driver.root.position.z = Math.max(driver.root.position.z, B.anchors.W * 0.34);
  }
  root.add(driver.root);

  const paintables: PaintableItem[] = [...B.paintables];
  const bumps = Bumpers.build(cfg, B.anchors, P);
  const accs = Accessories.build(cfg, B.anchors, P);
  for (const [, g] of accs) {
    if (g.userData.paintMat) {
      paintables.push({ mesh: g.userData.paintMesh, mat: g.userData.paintMat, role: 'roof' });
    }
  }
  const decs = Decals.build(cfg, B.anchors);

  const plate = PlateKit.make(cfg);
  const finalG = new THREE.Group();
  const plateG = new THREE.Group();
  plateG.add(ClayKit.mesh(ClayKit.box(0.5, 0.28, 0.05, 0.02), ClayKit.mat(PAL.ink)));
  const pm = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.24),
    new THREE.MeshStandardMaterial({ map: plate.tex, roughness: 0.5 })
  );
  pm.position.z = -0.032;
  pm.rotation.y = Math.PI;
  plateG.add(pm);
  plateG.position.set(B.anchors.rear.x - 0.1, B.anchors.rearY + 0.32, 0);
  finalG.add(plateG);

  const flagG = new THREE.Group();
  const pole = ClayKit.mesh(ClayKit.cyl(0.025, 0.025, 1.0), ClayKit.mat(PAL.ink));
  pole.position.y = 0.5;
  flagG.add(pole);
  const fl = new THREE.Mesh(
    new THREE.PlaneGeometry(0.5, 0.32, 8, 1),
    new THREE.MeshStandardMaterial({ map: PlateKit.flagTex(), side: THREE.DoubleSide, roughness: 0.6 })
  );
  fl.position.set(0.26, 0.86, 0);
  fl.name = 'raceFlag';
  flagG.add(fl);
  flagG.position.set(B.anchors.rear.x + 0.25, B.anchors.rearY + 0.1, B.anchors.W * 0.38);
  finalG.add(flagG);

  const sparkG = new THREE.Group();
  sparkG.name = 'sparkles';
  for (let i = 0; i < 6; i++) {
    const cc = [PAL.yellow, PAL.pink, PAL.turqL][i % 3];
    const st = new THREE.Mesh(
      ClayKit.star(0.09, 0.04, 5, 0.03),
      ClayKit.mat(cc, { emissive: cc, ei: 0.9, rough: 0.35 })
    );
    const a = (i / 6) * Math.PI * 2;
    st.position.set(Math.cos(a) * 2.5, 1.4 + Math.sin(i * 2.1) * 0.7, Math.sin(a) * 2.5);
    sparkG.add(st);
  }
  finalG.add(sparkG);

  const lampSpots: THREE.SpotLight[] = [];
  if (!thumb) {
    for (const lw of B.lampWorld.slice(0, 2)) {
      const sp = new THREE.SpotLight('#FFF2B0', 0, 16, 0.55, 0.65, 1.2);
      sp.position.copy(lw);
      const tgt = new THREE.Object3D();
      tgt.position.set(lw.x + 9, 0, lw.z);
      root.add(tgt);
      sp.target = tgt;
      root.add(sp);
      lampSpots.push(sp);
    }
  }

  const applyPaint = (nextCfg: CarConfig) => {
    const m = nextCfg.paint.mode;
    const A = new THREE.Color(nextCfg.paint.a);
    const Bc = new THREE.Color(nextCfg.paint.b);
    for (const p of paintables) {
      let target = A.clone();
      if (p.role === 'roof') target = m === 'dual' || m === 'roof' ? Bc.clone() : A.clone();
      if (p.role === 'hood') target = m === 'hood' ? Bc.clone() : A.clone();
      if (p.role === 'stripe') target = Bc.clone();
      p.target = target;
      if (p.role === 'stripe') p.mesh.visible = m === 'stripes';
      if (p.isShell && (m === 'gradient' || m === 'split')) {
        const pos = p.mesh.geometry.attributes.position;
        if (!p.mesh.geometry.boundingBox) p.mesh.geometry.computeBoundingBox();
        const bb = p.mesh.geometry.boundingBox!;
        const n = pos.count;
        if (!p.vtarget || p.vtarget.length !== n * 3) {
          p.vtarget = new Float32Array(n * 3);
          p.mesh.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
        }
        const rx = Math.max(bb.max.x - bb.min.x, 1e-5);
        const col = new THREE.Color();
        for (let i = 0; i < n; i++) {
          const t = (pos.getX(i) - bb.min.x) / rx;
          if (m === 'gradient') col.lerpColors(Bc, A, t);
          else col.lerpColors(Bc, A, clamp((t - 0.48) / 0.06, 0, 1));
          p.vtarget[i * 3] = col.r;
          p.vtarget[i * 3 + 1] = col.g;
          p.vtarget[i * 3 + 2] = col.b;
        }
        p.vc = true;
        p.mat.vertexColors = true;
        p.mat.needsUpdate = true;
      } else if (p.isShell) {
        p.vc = false;
        p.mat.vertexColors = false;
        p.mat.needsUpdate = true;
      }
    }
  };

  const setPaintReveal = (t: number) => {
    for (const p of paintables) {
      if (p.vc && p.vtarget) {
        p.mat.color.setRGB(1, 1, 1);
        const attr = p.mesh.geometry.attributes.color;
        const n = attr.count;
        for (let i = 0; i < n; i++) {
          attr.setXYZ(
            i,
            lerp(GRAY_CLAY.r, p.vtarget[i * 3], t),
            lerp(GRAY_CLAY.g, p.vtarget[i * 3 + 1], t),
            lerp(GRAY_CLAY.b, p.vtarget[i * 3 + 2], t)
          );
        }
        attr.needsUpdate = true;
      } else if (p.target) {
        p.mat.color.lerpColors(GRAY_CLAY, p.target, t);
      }
    }
  };

  const setShine = (t: number) => {
    for (const p of paintables) {
      p.mat.roughness = lerp(0.76, 0.46, t);
      p.mat.envMapIntensity = lerp(0.45, 0.98, t);
    }
  };

  const setLightsIntensity = (val: number) => {
    for (const m of B.lampMats) m.emissiveIntensity = val * 2.2;
    for (const sp of lampSpots) sp.intensity = thumb ? 0 : val * 28;
    for (const bm of B.lampBeams) {
      (bm.material as THREE.MeshBasicMaterial).opacity = thumb ? 0 : val * 0.28;
      bm.visible = !thumb && val > 0.05;
    }
  };

  applyPaint(cfg);

  const parts: AssemblyPart[] = [];
  const add = (
    key: string,
    step: number,
    group: THREE.Group,
    entry: AssemblyPart['entry'],
    weight: number,
    off?: THREE.Vector3
  ) => {
    parts.push({
      key,
      step,
      group,
      entry,
      weight,
      off: off || V3(),
      base: group.position.clone(),
      baseRot: group.rotation.clone(),
      t: 0,
      lastT: 0,
    });
  };

  add('frame', 1, frame, 'drop', 0.085);
  add('susp', 1, centerGroup(susp), 'pop', 0.05);
  add('axles', 1, centerGroup(axles), 'slide', 0.04, V3(0, 0, 3));
  for (const { id, g } of wheelGroups) add('wheel_' + id, 3, g, 'roll', 0.04);
  add('body', 2, B.group, 'lower', 0.095);
  add('driver', 2, driver.root, 'pop', 0.04);

  const bEntry: Record<string, [AssemblyPart['entry'], THREE.Vector3?]> = {
    front: ['slide', V3(3, 0, 0)],
    rear: ['slide', V3(-3, 0, 0)],
    sides: ['slide', V3(0, 0, 3)],
    grille: ['slide', V3(2.5, 0, 0)],
    rollbar: ['drop'],
    guards: ['pop'],
  };
  for (const [k, g] of bumps) {
    const e = bEntry[k] || ['pop'];
    add('bump_' + k, 4, g, e[0], 0.028, e[1]);
  }
  for (const [k, g] of accs) {
    add('acc_' + k, 5, g, k === 'exhaust' ? 'slide' : 'pop', 0.03, k === 'exhaust' ? V3(-2.5, 0, 0) : undefined);
  }
  parts.push({
    key: 'paint',
    step: 6,
    handler: (t) => setPaintReveal(t),
    off: V3(),
    base: V3(),
    baseRot: new THREE.Euler(),
    weight: 0.085,
    t: 0,
    lastT: 0,
  });
  for (const [k, g] of decs) add('decal_' + k, 7, g, 'pop', 0.022);

  const finalPart: AssemblyPart = {
    key: 'final',
    step: 8,
    handler: (t) => {
      const on = cfg.final.lights ? 1 : 0;
      setLightsIntensity(t * on);
      plateG.scale.setScalar(Math.max(0.001, Ease.outBack(clamp(t * 1.4, 0, 1))));
      const fs = cfg.final.flag ? Ease.outBack(clamp(t * 1.4 - 0.2, 0, 1)) : 0;
      flagG.scale.setScalar(Math.max(0.001, fs));
      flagG.visible = cfg.final.flag && t > 0.05;
      sparkG.visible = cfg.final.fx && t > 0.6;
      setShine(t * (cfg.final.shine ? 1 : 0));
    },
    off: V3(),
    base: V3(),
    baseRot: new THREE.Euler(),
    weight: 0.07,
    t: 0,
    lastT: 0,
  };
  parts.push(finalPart);

  for (const p of parts) if (p.group) root.add(p.group);
  root.add(finalG);

  setPaintReveal(1);
  if (thumb && finalPart.handler) {
    finalPart.handler(1);
  }

  return {
    root,
    parts,
    paintables,
    springs,
    spins,
    steers,
    lampMats: B.lampMats,
    lampSpots,
    lampBeams: B.lampBeams,
    B: B.anchors,
    P,
    cfg,
    plate,
    plateG,
    flagG,
    sparkG,
    driver,
    halfWidth,
    wheelR,
    setLightsIntensity,
    applyPaint,
    setPaintReveal,
    setShine,
  };
}
