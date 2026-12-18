import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { rndi } from '../types/car';

export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export const Ease = {
  outCubic: (t: number) => 1 - Math.pow(1 - t, 3),
  inOutCubic: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outBack: (t: number) => {
    const k = 1.70158;
    return 1 + (k + 1) * Math.pow(t - 1, 3) + k * Math.pow(t - 1, 2);
  },
};

export interface MatOpts {
  rough?: number;
  metal?: number;
  bump?: number;
  env?: number;
  emissive?: string;
  ei?: number;
  transparent?: boolean;
  opacity?: number;
  depthWrite?: boolean;
  side?: THREE.Side;
}

class ClayKitImpl {
  geoCache = new Map<string, THREE.BufferGeometry>();
  matCache = new Map<string, THREE.MeshStandardMaterial>();
  texCache = new Map<string, THREE.Texture>();

  noiseTex(): THREE.CanvasTexture {
    if (this.texCache.has('noise')) return this.texCache.get('noise') as THREE.CanvasTexture;
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const x = c.getContext('2d')!;
    x.fillStyle = '#808080';
    x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2400; i++) {
      const g = rndi(98, 158);
      x.fillStyle = `rgba(${g},${g},${g},0.48)`;
      x.beginPath();
      x.arc(Math.random() * 256, Math.random() * 256, Math.random() * 2 + 0.4, 0, Math.PI * 2);
      x.fill();
    }
    for (let i = 0; i < 36; i++) {
      const g = rndi(106, 150);
      x.fillStyle = `rgba(${g},${g},${g},0.14)`;
      x.beginPath();
      x.arc(Math.random() * 256, Math.random() * 256, rndi(8, 24), 0, Math.PI * 2);
      x.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2, 2);
    this.texCache.set('noise', t);
    return t;
  }

  radialTex(key: string, inner: string, outer: string): THREE.CanvasTexture {
    if (this.texCache.has(key)) return this.texCache.get(key) as THREE.CanvasTexture;
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d')!;
    const g = x.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, inner);
    g.addColorStop(1, outer);
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    this.texCache.set(key, t);
    return t;
  }

  /** Realistic toy-car window texture with translucent sky tint and crisp diagonal specular glints */
  glassTex(): THREE.CanvasTexture {
    if (this.texCache.has('glass_glint')) return this.texCache.get('glass_glint') as THREE.CanvasTexture;
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const x = c.getContext('2d')!;
    // Base translucent cool glass tint
    const grad = x.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, 'rgba(176, 232, 255, 0.52)');
    grad.addColorStop(0.45, 'rgba(204, 242, 255, 0.28)');
    grad.addColorStop(1, 'rgba(120, 185, 220, 0.44)');
    x.fillStyle = grad;
    x.fillRect(0, 0, 256, 256);

    // Crisp diagonal window reflections like a real car window
    x.save();
    x.rotate(-0.55);
    x.fillStyle = 'rgba(255, 255, 255, 0.62)';
    x.fillRect(-40, 88, 360, 26);
    x.fillStyle = 'rgba(255, 255, 255, 0.42)';
    x.fillRect(-40, 126, 360, 10);
    x.fillStyle = 'rgba(255, 255, 255, 0.22)';
    x.fillRect(-40, 175, 360, 18);
    x.restore();

    // Subtle dark inner rubber gasket edge
    x.strokeStyle = 'rgba(51, 39, 42, 0.45)';
    x.lineWidth = 10;
    x.strokeRect(5, 5, 246, 246);

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    this.texCache.set('glass_glint', t);
    return t;
  }

  geo(key: string, maker: () => THREE.BufferGeometry, amp = 0.012, seed = 1): THREE.BufferGeometry {
    if (this.geoCache.has(key)) return this.geoCache.get(key)!;
    let g = maker();
    if (g.index) g = g.toNonIndexed();
    g.deleteAttribute('normal');
    g.deleteAttribute('uv');
    g = mergeVertices(g, 1e-4);
    const pos = g.attributes.position;
    g.computeBoundingBox();
    const sz = new THREE.Vector3();
    g.boundingBox!.getSize(sz);
    const s = Math.max(sz.x, sz.y, sz.z) * amp;
    if (s > 0) {
      for (let i = 0; i < pos.count; i++) {
        const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i);
        const n1 =
          Math.sin(px * 6.7 + seed) * Math.sin(py * 5.3 + seed * 1.7) * Math.sin(pz * 7.9 + seed * 2.3) +
          0.4 * Math.sin(px * 13.1 + py * 11.7 + seed * 3.1);
        const n2 = Math.sin(px * 5.1 + seed * 2.1) * Math.sin(py * 7.7 + seed) * Math.sin(pz * 6.3 + seed * 1.3);
        const n3 = Math.sin(px * 7.9 + seed * 1.1) * Math.sin(py * 4.3 + seed * 2.7) * Math.sin(pz * 5.7 + seed * 0.7);
        pos.setXYZ(i, px + n1 * s, py + n2 * s, pz + n3 * s);
      }
    }
    g.computeVertexNormals();
    g.computeBoundingBox();
    const bb = g.boundingBox!;
    const uv = new Float32Array(pos.count * 2);
    const rx = Math.max(bb.max.x - bb.min.x, 1e-5);
    const ry = Math.max(bb.max.y - bb.min.y, 1e-5);
    for (let i = 0; i < pos.count; i++) {
      uv[i * 2] = (pos.getX(i) - bb.min.x) / rx;
      uv[i * 2 + 1] = (pos.getY(i) - bb.min.y) / ry;
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const out = g.toNonIndexed();
    g.dispose();
    out.computeBoundingBox();
    out.userData.cached = true;
    this.geoCache.set(key, out);
    return out;
  }

  box(w: number, h: number, d: number, r = 0.06, amp?: number) {
    const rr = Math.min(r, Math.min(w, h, d) * 0.45);
    return this.geo(
      `b${w.toFixed(3)},${h.toFixed(3)},${d.toFixed(3)},${rr.toFixed(3)},${amp ?? 'd'}`,
      () => new RoundedBoxGeometry(w, h, d, 3, rr),
      amp === 0 ? 0 : 0.011,
      w * 3 + h * 5 + d * 7
    );
  }

  sph(r: number, sx = 1, sy = 1, sz = 1) {
    return this.geo(
      `s${r.toFixed(3)},${sx},${sy},${sz}`,
      () => {
        const g = new THREE.SphereGeometry(r, 20, 14);
        g.scale(sx, sy, sz);
        return g;
      },
      0.012,
      r * 9 + sx
    );
  }

  cyl(rt: number, rb: number, h: number, seg = 18) {
    return this.geo(
      `c${rt.toFixed(3)},${rb.toFixed(3)},${h.toFixed(3)},${seg}`,
      () => new THREE.CylinderGeometry(rt, rb, h, seg),
      0.008,
      rt * 7 + h
    );
  }

  cap(r: number, len: number) {
    return this.geo(
      `cp${r.toFixed(3)},${len.toFixed(3)}`,
      () => new THREE.CapsuleGeometry(r, len, 5, 14),
      0.01,
      r * 11 + len
    );
  }

  tor(r: number, t: number, arc = Math.PI * 2) {
    return this.geo(
      `t${r.toFixed(3)},${t.toFixed(3)},${arc.toFixed(3)}`,
      () => new THREE.TorusGeometry(r, t, 12, 28, arc),
      0.009,
      r * 5 + t * 13
    );
  }

  cone(r: number, h: number) {
    return this.geo(`cn${r.toFixed(3)},${h.toFixed(3)}`, () => new THREE.ConeGeometry(r, h, 16), 0.01, r + h);
  }

  star(ro: number, ri: number, n: number, depth: number) {
    return this.geo(
      `st${ro},${ri},${n},${depth}`,
      () => {
        const s = new THREE.Shape();
        for (let i = 0; i < n * 2; i++) {
          const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
          const rr = i % 2 === 0 ? ro : ri;
          const px = Math.cos(a) * rr;
          const py = Math.sin(a) * rr;
          if (i === 0) s.moveTo(px, py);
          else s.lineTo(px, py);
        }
        s.closePath();
        return new THREE.ExtrudeGeometry(s, {
          depth,
          bevelEnabled: true,
          bevelThickness: 0.02,
          bevelSize: 0.02,
          bevelSegments: 2,
          curveSegments: 4,
        });
      },
      0.007,
      ro * 17
    );
  }

  extrude(key: string, shape: THREE.Shape, W: number, bevel = 0.1) {
    return this.geo(
      'ex' + key,
      () => {
        const depth = Math.max(W - bevel * 2, 0.1);
        const g = new THREE.ExtrudeGeometry(shape, {
          depth,
          bevelEnabled: true,
          bevelThickness: bevel,
          bevelSize: bevel * 0.9,
          bevelSegments: 4,
          curveSegments: 12,
          steps: 1,
        });
        g.translate(0, 0, -depth / 2);
        return g;
      },
      0.008,
      W * 7 + key.length
    );
  }

  mat(hex: string, o: MatOpts = {}): THREE.MeshStandardMaterial {
    const key = hex + JSON.stringify(o);
    if (this.matCache.has(key)) return this.matCache.get(key)!;
    const m = new THREE.MeshStandardMaterial({
      color: hex,
      roughness: o.rough ?? 0.78,
      metalness: o.metal ?? 0,
      bumpMap: o.bump === 0 ? null : this.noiseTex(),
      bumpScale: o.bump ?? 0.014,
      envMapIntensity: o.env ?? 0.5,
      transparent: o.transparent ?? false,
      opacity: o.opacity ?? 1,
      depthWrite: o.depthWrite ?? true,
      side: o.side ?? THREE.FrontSide,
    });
    if (o.emissive) {
      m.emissive = new THREE.Color(o.emissive);
      m.emissiveIntensity = o.ei ?? 1;
    }
    this.matCache.set(key, m);
    return m;
  }

  ownMat(hex: string, o: MatOpts = {}): THREE.MeshStandardMaterial {
    const m = this.mat(hex, o).clone();
    m.userData.own = true;
    return m;
  }

  /** Dedicated translucent car window material with diagonal reflections */
  glassMat(): THREE.MeshPhysicalMaterial {
    const m = new THREE.MeshPhysicalMaterial({
      color: '#D8F3FF',
      map: this.glassTex(),
      transparent: true,
      opacity: 0.62,
      roughness: 0.06,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.15,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    m.userData.own = true;
    return m;
  }

  mesh(g: THREE.BufferGeometry, m: THREE.Material) {
    const me = new THREE.Mesh(g, m);
    me.castShadow = true;
    me.receiveShadow = true;
    return me;
  }

  bake(group: THREE.Group) {
    group.updateMatrixWorld(true);
    const buckets = new Map<string, { mat: THREE.Material; geos: THREE.BufferGeometry[] }>();
    const inv = new THREE.Matrix4().copy(group.matrixWorld).invert();
    group.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        const me = o as THREE.Mesh;
        const m = me.material as THREE.Material;
        const key = m.uuid;
        if (!buckets.has(key)) buckets.set(key, { mat: m, geos: [] });
        let g = me.geometry.clone();
        if (g.index) {
          const nonIdx = g.toNonIndexed();
          g.dispose();
          g = nonIdx;
        }
        g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, me.matrixWorld));
        if (!g.attributes.normal) g.computeVertexNormals();
        if (!g.attributes.uv) {
          g.setAttribute(
            'uv',
            new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)
          );
        }
        buckets.get(key)!.geos.push(g);
      }
    });
    group.clear();
    for (const b of buckets.values()) {
      if (b.geos.length === 0) continue;
      if (b.geos.length === 1) {
        const me = new THREE.Mesh(b.geos[0], b.mat);
        me.castShadow = true;
        me.receiveShadow = true;
        group.add(me);
        continue;
      }
      // Keep only attributes present across all geometries in this bucket
      const commonAttrs = Object.keys(b.geos[0].attributes).filter((attr) =>
        b.geos.every((g) => Boolean(g.attributes[attr]))
      );
      for (const g of b.geos) {
        for (const attr of Object.keys(g.attributes)) {
          if (!commonAttrs.includes(attr)) g.deleteAttribute(attr);
        }
      }
      const merged = mergeGeometries(b.geos, false);
      b.geos.forEach((g) => g.dispose());
      if (!merged) continue;
      merged.computeBoundingBox();
      const me = new THREE.Mesh(merged, b.mat);
      me.castShadow = true;
      me.receiveShadow = true;
      group.add(me);
    }
    return group;
  }

  disposeTree(root: THREE.Object3D) {
    root.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        const me = o as THREE.Mesh;
        if (!me.geometry.userData.cached) me.geometry.dispose();
        const mats = Array.isArray(me.material) ? me.material : [me.material];
        mats.forEach((m) => {
          if (m.userData && m.userData.own) m.dispose();
        });
      }
    });
  }
}

export const ClayKit = new ClayKitImpl();

export function centerGroup(g: THREE.Group): THREE.Group {
  const bb = new THREE.Box3().setFromObject(g);
  const c = bb.getCenter(new THREE.Vector3());
  g.children.forEach((ch) => ch.position.sub(c));
  g.position.copy(c);
  return g;
}
