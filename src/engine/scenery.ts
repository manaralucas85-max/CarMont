import * as THREE from 'three';
import { PAL, ScenarioId, rndi } from '../types/car';
import { ClayKit } from './clay';

export interface SceneryRig {
  group: THREE.Group;
  skyColor: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  trackColor: string;
  curbA: string;
  curbB: string;
  groundColor: string;
  hemiSky: string;
  hemiGround: string;
  keyColor: string;
  keyIntensity: number;
  update: (dt: number, t: number) => void;
}

/**
 * Generates 4 rich, colorful, outdoor procedural 3D environments wrapping around the wide racing track:
 * - city (Cidade Colorida)
 * - beach (Praia Tropical)
 * - snow (Neve Polar)
 * - christmas (Natal Mágico)
 */
export function buildScenario(id: ScenarioId): SceneryRig {
  const group = new THREE.Group();
  const clouds: THREE.Group[] = [];
  const twinkleLights: THREE.Mesh[] = [];
  let snowPoints: THREE.Points | null = null;
  let oceanMesh: THREE.Mesh | null = null;

  const addCloud = (x: number, y: number, z: number, s = 1, tint = '#FFFFFF') => {
    const c = new THREE.Group();
    const cm = ClayKit.mat(tint, { rough: 0.95, bump: 0.005 });
    for (const [ox, oy, rr] of [
      [-0.9, 0, 0.72],
      [0, 0.25, 0.95],
      [0.95, 0, 0.68],
      [0.35, -0.1, 0.65],
    ]) {
      const puff = ClayKit.mesh(ClayKit.sph(rr, 1.1, 0.78, 0.9), cm);
      puff.position.set(ox, oy, 0);
      puff.castShadow = false;
      c.add(puff);
    }
    c.position.set(x, y, z);
    c.scale.setScalar(s);
    group.add(c);
    clouds.push(c);
  };

  const addTree = (x: number, z: number, s = 1, leafColor = '#4CC95A') => {
    const t = new THREE.Group();
    const trunk = ClayKit.mesh(ClayKit.cyl(0.22, 0.3, 1.4), ClayKit.mat('#9B643D', { rough: 0.9 }));
    trunk.position.y = 0.7;
    t.add(trunk);
    const lm = ClayKit.mat(leafColor, { rough: 0.8 });
    for (const [ox, oy, oz, r] of [
      [0, 1.85, 0, 0.92],
      [-0.45, 1.55, 0.25, 0.62],
      [0.45, 1.6, -0.2, 0.6],
    ]) {
      const b = ClayKit.mesh(ClayKit.sph(r, 1, 0.92, 1), lm);
      b.position.set(ox, oy, oz);
      t.add(b);
    }
    t.position.set(x, 0, z);
    t.scale.setScalar(s);
    group.add(t);
  };

  const addSnowPine = (x: number, z: number, s = 1, decorated = false) => {
    const t = new THREE.Group();
    const trunk = ClayKit.mesh(ClayKit.cyl(0.2, 0.28, 1.1), ClayKit.mat('#7A4B2A'));
    trunk.position.y = 0.55;
    t.add(trunk);
    const pineMat = ClayKit.mat(decorated ? '#1E8A4C' : '#2D7D62', { rough: 0.82 });
    const snowMat = ClayKit.mat('#FFFFFF', { rough: 0.65 });
    for (let i = 0; i < 3; i++) {
      const r = 1.35 - i * 0.34;
      const h = 1.35 - i * 0.15;
      const c = ClayKit.mesh(ClayKit.cone(r, h), pineMat);
      c.position.y = 1.35 + i * 0.92;
      t.add(c);
      if (!decorated) {
        const cap = ClayKit.mesh(ClayKit.cone(r * 0.72, h * 0.42), snowMat);
        cap.position.y = 1.72 + i * 0.92;
        t.add(cap);
      } else {
        // Glowing Christmas ornaments!
        const ornCols = [PAL.red, PAL.yellow, PAL.blue, PAL.pink, '#FFFFFF'];
        for (let j = 0; j < 5; j++) {
          const a = (j / 5) * Math.PI * 2 + i * 0.7;
          const col = ornCols[(i + j) % ornCols.length];
          const bulb = new THREE.Mesh(
            ClayKit.sph(0.11),
            ClayKit.mat(col, { emissive: col, ei: 1.3, rough: 0.25 })
          );
          bulb.position.set(Math.cos(a) * r * 0.72, 0.95 + i * 0.92, Math.sin(a) * r * 0.72);
          t.add(bulb);
          twinkleLights.push(bulb);
        }
      }
    }
    if (decorated) {
      const star = new THREE.Mesh(
        ClayKit.star(0.32, 0.14, 5, 0.1),
        ClayKit.mat('#FFE047', { emissive: '#FFD000', ei: 1.8, rough: 0.25 })
      );
      star.position.set(0, 4.05, 0);
      t.add(star);
    }
    t.position.set(x, 0, z);
    t.scale.setScalar(s);
    group.add(t);
  };

  if (id === 'city') {
    // Ground base extending far into horizon fog
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(95, 56),
      ClayKit.mat('#9CE077', { rough: 0.94, bump: 0.01 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.04;
    ground.receiveShadow = true;
    group.add(ground);

    // Colorful toy skyscrapers around the perimeter (outside the wide track!)
    const buildingColors = ['#FFD6A5', '#A0C4FF', '#FFADAD', '#CAFFBF', '#BDB2FF', '#FDFFB6', '#9BF6FF'];
    const winMat = ClayKit.mat('#FFFDF0', { emissive: '#FFF3B0', ei: 0.45, rough: 0.2 });
    const count = 20;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const distX = 24 + (i % 3) * 4.5;
      const distZ = 19.5 + (i % 2) * 4.2;
      const bx = Math.cos(a) * distX;
      const bz = Math.sin(a) * distZ;
      const w = 3.2 + (i % 3) * 1.1;
      const d = 3.0 + ((i + 1) % 2) * 1.2;
      const h = 5.5 + (i % 4) * 2.8;
      const bGroup = new THREE.Group();
      const body = ClayKit.mesh(ClayKit.box(w, h, d, 0.22), ClayKit.mat(buildingColors[i % buildingColors.length], { rough: 0.72 }));
      body.position.y = h / 2;
      bGroup.add(body);
      const roof = ClayKit.mesh(ClayKit.box(w + 0.28, 0.35, d + 0.28, 0.1), ClayKit.mat(PAL.ink, { rough: 0.6 }));
      roof.position.y = h + 0.12;
      bGroup.add(roof);
      // Glowing windows on front-ish face
      const rows = Math.max(2, Math.floor(h / 1.8));
      for (let r = 0; r < rows; r++) {
        for (const ox of [-w * 0.24, w * 0.24]) {
          const win = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.78, d + 0.08), winMat);
          win.position.set(ox, 1.4 + r * 1.65, 0);
          bGroup.add(win);
        }
      }
      bGroup.position.set(bx, 0, bz);
      bGroup.rotation.y = Math.atan2(-bx, -bz);
      group.add(bGroup);
    }

    // Leafy city trees & cute lampposts around the track
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.14;
      addTree(Math.cos(a) * 19.6, Math.sin(a) * 15.6, 0.9 + (i % 3) * 0.15);
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const lx = Math.cos(a) * 18.2;
      const lz = Math.sin(a) * 14.3;
      const post = ClayKit.mesh(ClayKit.cyl(0.09, 0.12, 3.8), ClayKit.mat('#4A5568'));
      post.position.set(lx, 1.9, lz);
      group.add(post);
      const lamp = new THREE.Mesh(
        ClayKit.sph(0.28),
        ClayKit.mat('#FFF3B0', { emissive: '#FFE066', ei: 1.4, rough: 0.2 })
      );
      lamp.position.set(lx, 3.9, lz);
      group.add(lamp);
    }
    // Fluffy white clouds
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      addCloud(Math.cos(a) * 28, 12 + (i % 3) * 2.5, Math.sin(a) * 24, 1.3 + (i % 2) * 0.4);
    }

    return {
      group,
      skyColor: '#BEEBFF',
      fogColor: '#BEEBFF',
      fogNear: 38,
      fogFar: 92,
      trackColor: '#4B5563',
      curbA: PAL.red,
      curbB: '#FFFDF7',
      groundColor: '#9CE077',
      hemiSky: '#DFF5FF',
      hemiGround: '#88C068',
      keyColor: '#FFF5DC',
      keyIntensity: 1.6,
      update: (dt, t) => {
        clouds.forEach((c, i) => {
          c.position.x += dt * (0.4 + (i % 3) * 0.15);
          if (c.position.x > 36) c.position.x = -36;
          c.position.y += Math.sin(t + i) * 0.002;
        });
      },
    };
  }

  if (id === 'beach') {
    // Sparkling turquoise ocean outside the sand island
    oceanMesh = new THREE.Mesh(
      new THREE.CircleGeometry(105, 56),
      ClayKit.mat('#1FC8E8', { rough: 0.2, metal: 0.1, env: 0.9, bump: 0.012 })
    );
    oceanMesh.rotation.x = -Math.PI / 2;
    oceanMesh.position.y = -0.24;
    oceanMesh.receiveShadow = true;
    group.add(oceanMesh);

    // Warm golden sand island under and around the track
    const sand = new THREE.Mesh(
      new THREE.CylinderGeometry(23.5, 26.5, 0.36, 48),
      ClayKit.mat('#FFE29F', { rough: 0.96, bump: 0.015 })
    );
    sand.position.set(0, -0.2, 0);
    sand.scale.set(1.06, 1, 0.85);
    sand.receiveShadow = true;
    group.add(sand);

    // Foam ring hugging the sand shore
    const foam = new THREE.Mesh(
      new THREE.RingGeometry(23.8, 25.4, 56),
      ClayKit.mat('#FFFFFF', { rough: 0.5, transparent: true, opacity: 0.72 })
    );
    foam.rotation.x = -Math.PI / 2;
    foam.scale.set(1.08, 0.87, 1);
    foam.position.y = -0.18;
    group.add(foam);

    // Palm trees with curved trunks and lush green fronds
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.1;
      const px = Math.cos(a) * 20.2;
      const pz = Math.sin(a) * 16.0;
      const palm = new THREE.Group();
      const trunkCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.4, 1.8, 0.15),
        new THREE.Vector3(0.85, 3.6, 0.25),
      ]);
      const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 12, 0.24, 8, false), ClayKit.mat('#A87143', { rough: 0.88 }));
      trunk.castShadow = true;
      palm.add(trunk);
      const leafMat = ClayKit.mat('#3FC45C', { rough: 0.72 });
      for (let j = 0; j < 6; j++) {
        const la = (j / 6) * Math.PI * 2;
        const frond = ClayKit.mesh(ClayKit.box(1.9, 0.08, 0.45, 0.04), leafMat);
        frond.position.set(0.85 + Math.cos(la) * 0.9, 3.65, 0.25 + Math.sin(la) * 0.9);
        frond.rotation.y = -la;
        frond.rotation.z = -0.35;
        palm.add(frond);
      }
      // Coconuts!
      for (let k = 0; k < 3; k++) {
        const nut = ClayKit.mesh(ClayKit.sph(0.16), ClayKit.mat('#7D4F2D'));
        nut.position.set(0.85 + Math.cos(k * 2.1) * 0.2, 3.42, 0.25 + Math.sin(k * 2.1) * 0.2);
        palm.add(nut);
      }
      palm.position.set(px, 0, pz);
      palm.rotation.y = -a;
      palm.scale.setScalar(0.95 + (i % 3) * 0.18);
      group.add(palm);
    }

    // Colorful beach umbrellas + surfboards
    const umbCols = [PAL.red, PAL.pink, PAL.yellow, PAL.blue, PAL.orange];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.45;
      const ux = Math.cos(a) * 18.8;
      const uz = Math.sin(a) * 14.8;
      const umb = new THREE.Group();
      const pole = ClayKit.mesh(ClayKit.cyl(0.06, 0.06, 2.3), ClayKit.mat('#FFFDF7'));
      pole.position.y = 1.15;
      umb.add(pole);
      const top = ClayKit.mesh(ClayKit.cone(1.55, 0.65), ClayKit.mat(umbCols[i % umbCols.length], { rough: 0.72 }));
      top.position.y = 2.35;
      umb.add(top);
      umb.position.set(ux, 0, uz);
      group.add(umb);
    }

    // Bright tropical sun clouds
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      addCloud(Math.cos(a) * 30, 12.5 + (i % 2) * 2, Math.sin(a) * 24, 1.4, '#FFFDF7');
    }

    return {
      group,
      skyColor: '#8CE6FF',
      fogColor: '#A8EEFF',
      fogNear: 40,
      fogFar: 98,
      trackColor: '#56616E',
      curbA: PAL.yellow,
      curbB: PAL.turqL,
      groundColor: '#FFE29F',
      hemiSky: '#FFF6D8',
      hemiGround: '#54C5E0',
      keyColor: '#FFEBB8',
      keyIntensity: 1.75,
      update: (dt, t) => {
        clouds.forEach((c, i) => {
          c.position.x += dt * (0.45 + (i % 2) * 0.15);
          if (c.position.x > 36) c.position.x = -36;
        });
        if (oceanMesh) {
          oceanMesh.position.y = -0.24 + Math.sin(t * 1.6) * 0.05;
        }
      },
    };
  }

  if (id === 'snow') {
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(95, 56),
      ClayKit.mat('#F2F8FF', { rough: 0.85, bump: 0.012 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.04;
    ground.receiveShadow = true;
    group.add(ground);

    // Snow hills ringing the horizon
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const hill = ClayKit.mesh(
        ClayKit.sph(4.5 + (i % 3) * 1.8, 1.35, 0.72, 1.1),
        ClayKit.mat(i % 2 ? '#FFFFFF' : '#E3F1FF', { rough: 0.8 })
      );
      hill.position.set(Math.cos(a) * 28, -0.5, Math.sin(a) * 23);
      group.add(hill);
    }

    // Frosted pines
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + 0.08;
      addSnowPine(Math.cos(a) * 20.5, Math.sin(a) * 16.2, 0.9 + (i % 3) * 0.25, false);
    }

    // Cheerful snowmen waving beside the track!
    for (const [sx, sz] of [
      [-18.8, 5.5],
      [19.2, -5.2],
      [0, -14.8],
    ]) {
      const sm = new THREE.Group();
      const white = ClayKit.mat('#FFFFFF', { rough: 0.75 });
      const b1 = ClayKit.mesh(ClayKit.sph(0.75), white);
      b1.position.y = 0.7;
      sm.add(b1);
      const b2 = ClayKit.mesh(ClayKit.sph(0.55), white);
      b2.position.y = 1.65;
      sm.add(b2);
      const b3 = ClayKit.mesh(ClayKit.sph(0.4), white);
      b3.position.y = 2.42;
      sm.add(b3);
      const scarf = ClayKit.mesh(ClayKit.tor(0.38, 0.08), ClayKit.mat(PAL.red));
      scarf.rotation.x = Math.PI / 2;
      scarf.position.y = 2.08;
      sm.add(scarf);
      const nose = ClayKit.mesh(ClayKit.cone(0.08, 0.36), ClayKit.mat(PAL.orange));
      nose.rotation.x = Math.PI / 2;
      nose.position.set(0, 2.42, 0.48);
      sm.add(nose);
      for (const ex of [-0.14, 0.14]) {
        const eye = ClayKit.mesh(ClayKit.sph(0.055), ClayKit.mat(PAL.ink));
        eye.position.set(ex, 2.54, 0.35);
        sm.add(eye);
      }
      const hat = ClayKit.mesh(ClayKit.cyl(0.28, 0.28, 0.42), ClayKit.mat(PAL.ink));
      hat.position.y = 2.95;
      sm.add(hat);
      const brim = ClayKit.mesh(ClayKit.cyl(0.42, 0.42, 0.08), ClayKit.mat(PAL.ink));
      brim.position.y = 2.76;
      sm.add(brim);
      sm.position.set(sx, 0, sz);
      sm.lookAt(0, 0, 0);
      group.add(sm);
    }

    // Falling snow particles
    const count = 320;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 48;
      pos[i * 3 + 1] = Math.random() * 18;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 42;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    snowPoints = new THREE.Points(
      geo,
      new THREE.PointsMaterial({ color: '#FFFFFF', size: 0.22, transparent: true, opacity: 0.9 })
    );
    group.add(snowPoints);

    return {
      group,
      skyColor: '#D6ECFF',
      fogColor: '#E1F2FF',
      fogNear: 36,
      fogFar: 90,
      trackColor: '#4A5B6E',
      curbA: '#5AC8FA',
      curbB: '#FFFFFF',
      groundColor: '#F2F8FF',
      hemiSky: '#EAF5FF',
      hemiGround: '#B8D4EE',
      keyColor: '#F5FAFF',
      keyIntensity: 1.55,
      update: (dt) => {
        if (snowPoints) {
          const p = snowPoints.geometry.attributes.position as THREE.BufferAttribute;
          for (let i = 0; i < p.count; i++) {
            let y = p.getY(i) - dt * (1.8 + (i % 5) * 0.22);
            let x = p.getX(i) + Math.sin(y * 0.6 + i) * dt * 0.4;
            if (y < 0.1) y = 17.5;
            if (x > 24) x = -24;
            if (x < -24) x = 24;
            p.setXYZ(i, x, y, p.getZ(i));
          }
          p.needsUpdate = true;
        }
      },
    };
  }

  // CHRISTMAS (Natal Mágico!)
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(95, 56),
    ClayKit.mat('#EFF6FF', { rough: 0.85, bump: 0.012 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.04;
  ground.receiveShadow = true;
  group.add(ground);

  // Giant decorated Christmas tree inside the center of the track oval (stunning hero prop!)
  addSnowPine(0, -14.8, 1.85, true);

  // Smaller decorated pines around the outer perimeter
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.12;
    addSnowPine(Math.cos(a) * 21.0, Math.sin(a) * 16.5, 0.95 + (i % 2) * 0.25, i % 2 === 0);
  }

  // Wrapped colorful Christmas gift boxes around the track!
  const giftColors = [PAL.red, PAL.green, PAL.blue, PAL.pink, PAL.purple];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.26;
    const gx = Math.cos(a) * 18.9;
    const gz = Math.sin(a) * 14.9;
    const gift = new THREE.Group();
    const s = 0.75 + (i % 3) * 0.22;
    const box = ClayKit.mesh(ClayKit.box(1.1, 0.95, 1.1, 0.08), ClayKit.mat(giftColors[i % giftColors.length], { rough: 0.55 }));
    box.position.y = 0.48;
    gift.add(box);
    const ribMat = ClayKit.mat(PAL.yellow, { rough: 0.35, metal: 0.25 });
    const r1 = ClayKit.mesh(ClayKit.box(1.15, 0.98, 0.18, 0.02), ribMat);
    r1.position.y = 0.48;
    gift.add(r1);
    const r2 = ClayKit.mesh(ClayKit.box(0.18, 0.98, 1.15, 0.02), ribMat);
    r2.position.y = 0.48;
    gift.add(r2);
    const bow = ClayKit.mesh(ClayKit.tor(0.22, 0.07), ribMat);
    bow.position.y = 1.04;
    gift.add(bow);
    gift.position.set(gx, 0, gz);
    gift.scale.setScalar(s);
    gift.rotation.y = i * 0.5;
    group.add(gift);
  }

  // Candy-cane bollards with twinkling lights around the track
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const cx = Math.cos(a) * 18.1;
    const cz = Math.sin(a) * 14.1;
    const cane = ClayKit.mesh(ClayKit.cyl(0.12, 0.12, 1.5), ClayKit.mat('#FFFFFF', { rough: 0.4 }));
    cane.position.set(cx, 0.75, cz);
    group.add(cane);
    for (let s = 0; s < 3; s++) {
      const band = ClayKit.mesh(ClayKit.tor(0.13, 0.04), ClayKit.mat(PAL.red));
      band.rotation.x = Math.PI / 2;
      band.position.set(cx, 0.35 + s * 0.4, cz);
      group.add(band);
    }
    const bulbColor = i % 2 ? PAL.yellow : PAL.red;
    const bulb = new THREE.Mesh(
      ClayKit.sph(0.18),
      ClayKit.mat(bulbColor, { emissive: bulbColor, ei: 1.8, rough: 0.2 })
    );
    bulb.position.set(cx, 1.65, cz);
    group.add(bulb);
    twinkleLights.push(bulb);
  }

  // Twinkling festive snow
  const count = 340;
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 48;
    pos[i * 3 + 1] = Math.random() * 19;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 42;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  snowPoints = new THREE.Points(
    geo,
    new THREE.PointsMaterial({ color: '#FFF6D8', size: 0.22, transparent: true, opacity: 0.92 })
  );
  group.add(snowPoints);

  // Night-sky festive starfield dome specks
  const sPos = new Float32Array(120 * 3);
  for (let i = 0; i < 120; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = rndi(12, 65) * (Math.PI / 180);
    const rr = 68;
    sPos[i * 3] = Math.cos(theta) * Math.cos(phi) * rr;
    sPos[i * 3 + 1] = Math.sin(phi) * rr;
    sPos[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * rr;
  }
  const sGeo = new THREE.BufferGeometry();
  sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  group.add(new THREE.Points(sGeo, new THREE.PointsMaterial({ color: '#FFE98A', size: 0.65, transparent: true, opacity: 0.9 })));

  return {
    group,
    skyColor: '#1E2D59',
    fogColor: '#25386B',
    fogNear: 38,
    fogFar: 94,
    trackColor: '#3A4252',
    curbA: '#E8262D',
    curbB: '#3BB273',
    groundColor: '#EFF6FF',
    hemiSky: '#A6C8FF',
    hemiGround: '#D4E4F7',
    keyColor: '#FFE5B4',
    keyIntensity: 1.5,
    update: (dt, t) => {
      if (snowPoints) {
        const p = snowPoints.geometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < p.count; i++) {
          let y = p.getY(i) - dt * (1.5 + (i % 4) * 0.25);
          let x = p.getX(i) + Math.sin(y * 0.7 + i) * dt * 0.35;
          if (y < 0.1) y = 18;
          if (x > 24) x = -24;
          if (x < -24) x = 24;
          p.setXYZ(i, x, y, p.getZ(i));
        }
        p.needsUpdate = true;
      }
      twinkleLights.forEach((b, i) => {
        const m = b.material as THREE.MeshStandardMaterial;
        m.emissiveIntensity = 0.8 + Math.max(0, Math.sin(t * 4.5 + i * 1.1)) * 1.6;
      });
    },
  };
}
