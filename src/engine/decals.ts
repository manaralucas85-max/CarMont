import * as THREE from 'three';
import { CarConfig, DecalId, PAL } from '../types/car';
import { V3 } from './clay';

export interface BodyAnchorsForDecal {
  bodyX: number;
  baseY: number;
  L: number;
  W: number;
  sideY: number;
  frontY: number;
  rearY: number;
  hood: THREE.Vector3;
  front: THREE.Vector3;
  rear: THREE.Vector3;
}

class DecalManager {
  texCache = new Map<string, THREE.CanvasTexture>();

  sticker(draw: (x: CanvasRenderingContext2D) => void): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const x = c.getContext('2d')!;
    draw(x);
    const sil = document.createElement('canvas');
    sil.width = sil.height = 256;
    const sx = sil.getContext('2d')!;
    sx.drawImage(c, 0, 0);
    sx.globalCompositeOperation = 'source-in';
    sx.fillStyle = '#FFFDF7';
    sx.fillRect(0, 0, 256, 256);
    const out = document.createElement('canvas');
    out.width = out.height = 256;
    const ox = out.getContext('2d')!;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ox.drawImage(sil, Math.cos(a) * 7, Math.sin(a) * 7);
    }
    ox.drawImage(c, 0, 0);
    return out;
  }

  star(x: CanvasRenderingContext2D, cx: number, cy: number, ro: number, ri: number, n: number, fill: string) {
    x.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
      const rr = i % 2 === 0 ? ro : ri;
      const px = cx + Math.cos(a) * rr;
      const py = cy + Math.sin(a) * rr;
      if (i === 0) x.moveTo(px, py);
      else x.lineTo(px, py);
    }
    x.closePath();
    x.fillStyle = fill;
    x.fill();
    x.lineWidth = 7;
    x.strokeStyle = PAL.ink;
    x.lineJoin = 'round';
    x.stroke();
  }

  draw(type: DecalId, num: string): (x: CanvasRenderingContext2D) => void {
    const ink = PAL.ink;
    const map: Record<DecalId, (x: CanvasRenderingContext2D) => void> = {
      flames: (x) => {
        const fl = (c: string) => {
          x.beginPath();
          x.moveTo(20, 190);
          x.bezierCurveTo(60, 120, 40, 150, 90, 90);
          x.bezierCurveTo(80, 140, 120, 110, 150, 60);
          x.bezierCurveTo(140, 120, 190, 100, 236, 80);
          x.bezierCurveTo(200, 160, 150, 200, 20, 200);
          x.closePath();
          x.fillStyle = c;
          x.fill();
          x.lineWidth = 7;
          x.strokeStyle = ink;
          x.stroke();
        };
        fl('#E8262D');
        x.save();
        x.translate(30, 26);
        x.scale(0.72, 0.68);
        fl('#FF8A3D');
        x.restore();
        x.save();
        x.translate(58, 52);
        x.scale(0.45, 0.42);
        fl('#FFC93C');
        x.restore();
      },
      bolt: (x) => {
        x.beginPath();
        x.moveTo(150, 18);
        x.lineTo(60, 140);
        x.lineTo(112, 140);
        x.lineTo(96, 238);
        x.lineTo(206, 104);
        x.lineTo(146, 104);
        x.lineTo(190, 18);
        x.closePath();
        x.fillStyle = '#FFC93C';
        x.fill();
        x.lineWidth = 9;
        x.strokeStyle = ink;
        x.lineJoin = 'round';
        x.stroke();
      },
      stars: (x) => {
        this.star(x, 110, 120, 86, 38, 5, '#FFC93C');
        this.star(x, 208, 66, 36, 16, 5, '#FF6FB5');
        this.star(x, 204, 196, 28, 12, 5, '#2E7BFF');
      },
      skull: (x) => {
        x.fillStyle = '#FFF8F0';
        x.beginPath();
        x.arc(128, 110, 80, Math.PI * 0.95, Math.PI * 2.05);
        x.quadraticCurveTo(208, 178, 178, 190);
        x.lineTo(78, 190);
        x.quadraticCurveTo(48, 178, 52, 132);
        x.closePath();
        x.fill();
        x.lineWidth = 8;
        x.strokeStyle = ink;
        x.stroke();
        const heart = (cx: number, cy: number, s: number, c: string) => {
          x.beginPath();
          x.moveTo(cx, cy + s * 0.9);
          x.bezierCurveTo(cx - s * 1.4, cy - s * 0.2, cx - s * 0.5, cy - s * 1.1, cx, cy - s * 0.3);
          x.bezierCurveTo(cx + s * 0.5, cy - s * 1.1, cx + s * 1.4, cy - s * 0.2, cx, cy + s * 0.9);
          x.fillStyle = c;
          x.fill();
        };
        heart(96, 110, 21, '#FF6FB5');
        heart(160, 110, 21, '#FF6FB5');
        x.fillStyle = ink;
        x.beginPath();
        x.moveTo(128, 138);
        x.lineTo(118, 156);
        x.lineTo(138, 156);
        x.closePath();
        x.fill();
        x.lineWidth = 6;
        x.beginPath();
        for (let i = 0; i < 4; i++) {
          x.moveTo(96 + i * 22, 176);
          x.lineTo(96 + i * 22, 192);
        }
        x.stroke();
      },
      dino: (x) => {
        x.fillStyle = '#8FE03A';
        x.beginPath();
        x.ellipse(116, 158, 78, 52, 0, 0, Math.PI * 2);
        x.fill();
        x.lineWidth = 8;
        x.strokeStyle = ink;
        x.stroke();
        x.beginPath();
        x.arc(192, 94, 42, 0, Math.PI * 2);
        x.fillStyle = '#8FE03A';
        x.fill();
        x.stroke();
        x.beginPath();
        x.moveTo(42, 150);
        x.lineTo(14, 120);
        x.lineTo(54, 128);
        x.closePath();
        x.fill();
        x.stroke();
        for (let i = 0; i < 4; i++) {
          x.beginPath();
          x.moveTo(68 + i * 34, 116 - i * 8);
          x.lineTo(82 + i * 34, 84 - i * 8);
          x.lineTo(96 + i * 34, 112 - i * 8);
          x.closePath();
          x.fillStyle = '#FFC93C';
          x.fill();
          x.stroke();
        }
        x.fillStyle = ink;
        x.beginPath();
        x.arc(204, 86, 8, 0, Math.PI * 2);
        x.fill();
        x.beginPath();
        x.arc(208, 108, 12, 0, Math.PI);
        x.lineWidth = 6;
        x.stroke();
        x.fillStyle = '#8FE03A';
        for (const lx of [84, 146]) {
          x.beginPath();
          x.roundRect(lx, 198, 26, 34, 10);
          x.fill();
          x.stroke();
        }
      },
      shark: (x) => {
        x.fillStyle = '#2E7BFF';
        x.beginPath();
        x.moveTo(16, 150);
        x.quadraticCurveTo(90, 62, 190, 96);
        x.quadraticCurveTo(230, 110, 240, 140);
        x.quadraticCurveTo(200, 188, 110, 188);
        x.quadraticCurveTo(50, 184, 16, 150);
        x.closePath();
        x.fill();
        x.lineWidth = 8;
        x.strokeStyle = ink;
        x.stroke();
        x.beginPath();
        x.moveTo(110, 86);
        x.lineTo(130, 32);
        x.lineTo(158, 92);
        x.closePath();
        x.fill();
        x.stroke();
        x.beginPath();
        x.moveTo(20, 150);
        x.lineTo(4, 112);
        x.lineTo(44, 132);
        x.closePath();
        x.fill();
        x.stroke();
        x.fillStyle = '#FFF8F0';
        x.beginPath();
        x.moveTo(60, 166);
        x.quadraticCurveTo(140, 194, 224, 148);
        x.quadraticCurveTo(180, 182, 110, 182);
        x.quadraticCurveTo(76, 178, 60, 166);
        x.fill();
        x.fillStyle = ink;
        x.beginPath();
        x.arc(196, 116, 9, 0, Math.PI * 2);
        x.fill();
        x.beginPath();
        x.moveTo(150, 150);
        for (let i = 0; i < 5; i++) {
          x.lineTo(158 + i * 14, 165);
          x.lineTo(166 + i * 14, 150);
        }
        x.lineWidth = 6;
        x.stroke();
      },
      rocket: (x) => {
        x.save();
        x.translate(128, 128);
        x.rotate(0.5);
        x.fillStyle = '#FFF8F0';
        x.beginPath();
        x.roundRect(-34, -76, 68, 142, 32);
        x.fill();
        x.lineWidth = 8;
        x.strokeStyle = ink;
        x.stroke();
        x.fillStyle = '#E8262D';
        x.beginPath();
        x.moveTo(-34, -48);
        x.quadraticCurveTo(0, -124, 34, -48);
        x.closePath();
        x.fill();
        x.stroke();
        for (const s of [-1, 1]) {
          x.beginPath();
          x.moveTo(s * 34, 18);
          x.lineTo(s * 66, 68);
          x.lineTo(s * 34, 60);
          x.closePath();
          x.fill();
          x.stroke();
        }
        x.fillStyle = '#1FC8C8';
        x.beginPath();
        x.arc(0, -14, 18, 0, Math.PI * 2);
        x.fill();
        x.stroke();
        x.fillStyle = '#FF8A3D';
        x.beginPath();
        x.moveTo(-18, 68);
        x.quadraticCurveTo(0, 122, 18, 68);
        x.closePath();
        x.fill();
        x.stroke();
        x.fillStyle = '#FFC93C';
        x.beginPath();
        x.moveTo(-9, 68);
        x.quadraticCurveTo(0, 102, 9, 68);
        x.closePath();
        x.fill();
        x.restore();
      },
      number: (x) => {
        x.fillStyle = '#FFFDF7';
        x.beginPath();
        x.arc(128, 128, 102, 0, Math.PI * 2);
        x.fill();
        x.lineWidth = 12;
        x.strokeStyle = ink;
        x.stroke();
        x.lineWidth = 6;
        x.strokeStyle = '#F0453A';
        x.beginPath();
        x.arc(128, 128, 86, 0, Math.PI * 2);
        x.stroke();
        x.fillStyle = ink;
        x.font = '800 112px "Baloo 2", sans-serif';
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        x.fillText(String(num || '7'), 128, 136);
      },
      speed: (x) => {
        x.strokeStyle = '#1FC8C8';
        x.lineCap = 'round';
        x.lineWidth = 16;
        for (let i = 0; i < 3; i++) {
          x.beginPath();
          x.moveTo(20, 70 + i * 44);
          x.quadraticCurveTo(120, 60 + i * 44, 220 - i * 30, 70 + i * 44);
          x.stroke();
        }
        x.fillStyle = ink;
        x.font = '800 50px "Baloo 2", sans-serif';
        x.textAlign = 'center';
        x.save();
        x.translate(128, 210);
        x.rotate(-0.06);
        x.fillText('TURBO!', 0, 0);
        x.restore();
      },
      // Upright, adorable cartoon eyes (clearly oriented right-side up!)
      eyes: (x) => {
        for (const s of [-1, 1]) {
          const cx = 128 + s * 56;
          const cy = 128;
          // Eye white
          x.fillStyle = '#FFFDF7';
          x.beginPath();
          x.ellipse(cx, cy, 46, 56, 0, 0, Math.PI * 2);
          x.fill();
          x.lineWidth = 9;
          x.strokeStyle = ink;
          x.stroke();
          // Colorful iris
          x.fillStyle = '#2E7BFF';
          x.beginPath();
          x.arc(cx + 4, cy + 8, 28, 0, Math.PI * 2);
          x.fill();
          // Pupil
          x.fillStyle = ink;
          x.beginPath();
          x.arc(cx + 5, cy + 9, 16, 0, Math.PI * 2);
          x.fill();
          // Bright catchlights at top-right (confirms upright orientation!)
          x.fillStyle = '#FFFFFF';
          x.beginPath();
          x.arc(cx + 14, cy - 8, 9, 0, Math.PI * 2);
          x.fill();
          x.beginPath();
          x.arc(cx - 5, cy + 16, 4.5, 0, Math.PI * 2);
          x.fill();
          // Happy eyebrow ABOVE eye
          x.strokeStyle = ink;
          x.lineWidth = 9;
          x.lineCap = 'round';
          x.beginPath();
          x.arc(cx, cy - 38, 30, Math.PI * 1.15, Math.PI * 1.85);
          x.stroke();
        }
      },
      // Upright happy wide smile with clipped teeth at TOP and tongue at BOTTOM!
      smile: (x) => {
        x.save();
        // U-shaped happy mouth path
        const drawMouth = () => {
          x.beginPath();
          x.moveTo(34, 96);
          x.quadraticCurveTo(128, 76, 222, 96);
          x.quadraticCurveTo(212, 208, 128, 208);
          x.quadraticCurveTo(44, 208, 34, 96);
          x.closePath();
        };
        drawMouth();
        x.fillStyle = '#B82038';
        x.fill();
        x.clip();
        // White teeth along top lip inside the mouth
        x.fillStyle = '#FFFDF7';
        x.fillRect(28, 72, 200, 48);
        x.lineWidth = 5;
        x.strokeStyle = ink;
        for (const tx of [84, 128, 172]) {
          x.beginPath();
          x.moveTo(tx, 76);
          x.lineTo(tx, 120);
          x.stroke();
        }
        // Pink tongue smiling at the bottom center
        x.fillStyle = '#FF6FB5';
        x.beginPath();
        x.ellipse(128, 204, 48, 36, 0, Math.PI, Math.PI * 2);
        x.fill();
        x.lineWidth = 6;
        x.strokeStyle = ink;
        x.stroke();
        x.restore();
        // Bold outline around the mouth
        x.beginPath();
        x.moveTo(34, 96);
        x.quadraticCurveTo(128, 76, 222, 96);
        x.quadraticCurveTo(212, 208, 128, 208);
        x.quadraticCurveTo(44, 208, 34, 96);
        x.closePath();
        x.lineWidth = 10;
        x.strokeStyle = ink;
        x.lineJoin = 'round';
        x.stroke();
      },
      buddy: (x) => {
        x.fillStyle = '#1FC8C8';
        x.beginPath();
        x.arc(128, 144, 78, 0, Math.PI * 2);
        x.fill();
        x.lineWidth = 8;
        x.strokeStyle = ink;
        x.stroke();
        for (const s of [-1, 1]) {
          x.beginPath();
          x.moveTo(128 + s * 64, 114);
          x.quadraticCurveTo(128 + s * 102, 74, 128 + s * 90, 48);
          x.lineWidth = 14;
          x.strokeStyle = '#1FC8C8';
          x.stroke();
          x.lineWidth = 7;
          x.strokeStyle = ink;
          x.beginPath();
          x.arc(128 + s * 90, 44, 12, 0, Math.PI * 2);
          x.fillStyle = '#1FC8C8';
          x.fill();
          x.stroke();
        }
        x.fillStyle = ink;
        x.beginPath();
        x.arc(100, 130, 10, 0, Math.PI * 2);
        x.arc(156, 130, 10, 0, Math.PI * 2);
        x.fill();
        x.beginPath();
        x.arc(128, 152, 26, 0.1 * Math.PI, 0.9 * Math.PI);
        x.lineWidth = 7;
        x.stroke();
        this.star(x, 128, 48, 20, 9, 5, '#FFC93C');
      },
    };
    return map[type] || map.stars;
  }

  tex(type: DecalId, num: string): THREE.CanvasTexture {
    const key = type + (type === 'number' ? '_' + num : '');
    if (this.texCache.has(key)) return this.texCache.get(key)!;
    const t = new THREE.CanvasTexture(this.sticker((x) => this.draw(type, num)(x)));
    t.flipY = true;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    this.texCache.set(key, t);
    return t;
  }

  /**
   * Builds decals with explicit UPRIGHT quaternion orientation (never upside down!).
   * Uses `lookAt` semantics so local +Y ALWAYS points toward world +Y on side/front/rear faces,
   * and faces clearly toward the front 3/4 viewer on the hood.
   */
  build(cfg: CarConfig, B: BodyAnchorsForDecal): Map<string, THREE.Group> {
    const map = new Map<string, THREE.Group>();
    const prefs: Record<DecalId, 'sideL' | 'sideR' | 'hood' | 'front' | 'rear'> = {
      flames: 'sideL',
      bolt: 'sideL',
      stars: 'sideR',
      skull: 'rear',
      dino: 'sideR',
      shark: 'sideL',
      rocket: 'hood',
      number: 'sideR',
      speed: 'sideR',
      eyes: 'front',
      smile: 'front',
      buddy: 'rear',
    };
    const used: Record<string, number> = {};
    const flipRoll = cfg.decalFlip180 ? Math.PI : 0;

    for (const id of cfg.decals) {
      const slot = prefs[id] || 'sideL';
      const n = used[slot] || 0;
      used[slot] = n + 1;
      const g = new THREE.Group();
      let w = 0.88;
      let h = 0.72;
      let pos = V3();
      const quat = new THREE.Quaternion();

      if (slot === 'sideL' || slot === 'sideR') {
        const s = slot === 'sideL' ? 1 : -1;
        pos = V3(B.bodyX - 0.1 - n * 0.78, B.sideY - 0.04, s * (B.W / 2 + 0.085));
        const basis = new THREE.Matrix4();
        const xAxis = s > 0 ? V3(1, 0, 0) : V3(-1, 0, 0);
        const yAxis = V3(0, 1, 0); // strictly UP!
        const zAxis = s > 0 ? V3(0, 0, 1) : V3(0, 0, -1);
        basis.makeBasis(xAxis, yAxis, zAxis);
        quat.setFromRotationMatrix(basis);
      } else if (slot === 'hood') {
        w = 0.82;
        h = 0.68;
        pos = V3(B.hood.x - n * 0.52, B.hood.y + 0.085, 0);
        // On hood: normal points +Y, local +Y (top of sticker) points toward windshield (-X)
        // so viewing from front or 3/4 always shows the sticker UPRIGHT!
        const basis = new THREE.Matrix4();
        const xAxis = V3(0, 0, -1);
        const yAxis = V3(-1, 0, 0);
        const zAxis = V3(0, 1, 0);
        basis.makeBasis(xAxis, yAxis, zAxis);
        quat.setFromRotationMatrix(basis);
      } else if (slot === 'front') {
        // Stack eyes cleanly ABOVE smile so face stickers never collide or invert!
        if (id === 'eyes') {
          w = 0.86;
          h = 0.44;
          pos = V3(B.front.x + 0.1, B.frontY + 0.34, 0);
        } else {
          w = 0.76;
          h = 0.4;
          pos = V3(B.front.x + 0.105, B.frontY - 0.02, 0);
        }
        const basis = new THREE.Matrix4();
        // Facing +X (out front), local +Y = world +Y (strictly upright!)
        basis.makeBasis(V3(0, 0, -1), V3(0, 1, 0), V3(1, 0, 0));
        quat.setFromRotationMatrix(basis);
      } else {
        w = 0.66;
        h = 0.56;
        pos = V3(B.rear.x - 0.11, B.rearY + 0.48 + n * 0.36, 0);
        const basis = new THREE.Matrix4();
        // Facing -X (out rear), local +Y = world +Y (strictly upright!)
        basis.makeBasis(V3(0, 0, 1), V3(0, 1, 0), V3(-1, 0, 0));
        quat.setFromRotationMatrix(basis);
      }

      const geo = new THREE.PlaneGeometry(w, h, 8, 1);
      if (slot === 'sideL' || slot === 'sideR') {
        const pa = geo.attributes.position;
        for (let i = 0; i < pa.count; i++) {
          const u = (pa.getX(i) / w) * 2;
          pa.setZ(i, -(1 - u * u) * 0.02);
        }
        geo.computeVertexNormals();
      }

      const mat = new THREE.MeshStandardMaterial({
        map: this.tex(id, cfg.final.number),
        transparent: true,
        alphaTest: 0.05,
        roughness: 0.55,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
        envMapIntensity: 0.3,
        side: THREE.DoubleSide,
      });
      mat.userData.own = true;

      const me = new THREE.Mesh(geo, mat);
      me.userData.isDecalMesh = true;
      me.userData.slot = slot;
      if (flipRoll !== 0 && !cfg.decalLockUpright) {
        me.rotation.z = flipRoll;
      } else if (flipRoll !== 0) {
        // Explicit user 180° flip override (even with lock UI)
        me.rotation.z = flipRoll;
      }
      g.add(me);
      g.position.copy(pos);
      g.quaternion.copy(quat);
      g.renderOrder = 3;
      map.set(id, g);
    }
    return map;
  }
}

export const Decals = new DecalManager();
