import * as THREE from 'three';
import { DRIVERS, DriverId, PAL } from '../types/car';
import { ClayKit } from './clay';

export interface DriverRig {
  root: THREE.Group;
  head: THREE.Group;
  waveArm: THREE.Group;
  leftArm: THREE.Group;
  update: (t: number, waving: boolean, exciting: boolean) => void;
}

/**
 * Builds an adorable clay-art cute driver character (Dinozinho, Ursinho, Gatinho, Pintinho, Piloto Estrela)
 * with big glossy eyes, rosy cheeks, racing scarf, and an animated waving arm.
 * Faces +X (front of car).
 */
export function buildDriver(id: DriverId): DriverRig {
  const meta = DRIVERS.find((d) => d.id === id) || DRIVERS[0];
  const root = new THREE.Group();
  root.name = 'cuteDriver';

  const skinMat = ClayKit.mat(meta.skin, { rough: 0.65 });
  const accentMat = ClayKit.mat(meta.accent, { rough: 0.52 });
  const whiteMat = ClayKit.mat('#FFFDF7', { rough: 0.4 });
  const inkMat = ClayKit.mat(PAL.ink, { rough: 0.25 });
  const cheekMat = ClayKit.mat('#FF8FA3', { rough: 0.6 });

  // Torso (cute plump body)
  const torso = ClayKit.mesh(ClayKit.sph(0.18, 0.95, 1.05, 1.08), accentMat);
  torso.position.set(0, 0.14, 0);
  root.add(torso);

  // Cute scarf collar
  const scarf = ClayKit.mesh(ClayKit.tor(0.15, 0.042), whiteMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.set(0, 0.27, 0);
  root.add(scarf);

  // Scarf tail flapping slightly in the back
  const scarfTail = ClayKit.mesh(ClayKit.box(0.16, 0.06, 0.08, 0.025), whiteMat);
  scarfTail.position.set(-0.18, 0.24, 0.04);
  scarfTail.rotation.z = 0.22;
  root.add(scarfTail);

  // Head group (bobs joyfully)
  const head = new THREE.Group();
  head.position.set(0.01, 0.46, 0);
  root.add(head);

  const skull = ClayKit.mesh(ClayKit.sph(0.21, 1.02, 0.96, 1.02), skinMat);
  head.add(skull);

  // Eyes facing +X
  for (const s of [-1, 1]) {
    const eyeWhite = ClayKit.mesh(ClayKit.sph(0.056, 0.72, 1.08, 0.95), whiteMat);
    eyeWhite.position.set(0.175, 0.035, s * 0.08);
    head.add(eyeWhite);

    const pupil = ClayKit.mesh(ClayKit.sph(0.035, 0.75, 1.05, 0.95), inkMat);
    pupil.position.set(0.206, 0.035, s * 0.08);
    head.add(pupil);

    const catchlight = ClayKit.mesh(ClayKit.sph(0.014), whiteMat);
    catchlight.position.set(0.226, 0.055, s * 0.068);
    head.add(catchlight);

    // Rosy cheek
    const cheek = ClayKit.mesh(ClayKit.sph(0.036, 0.5, 0.7, 1.1), cheekMat);
    cheek.position.set(0.16, -0.04, s * 0.125);
    head.add(cheek);
  }

  // Happy smile (curved tube)
  const smileCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.185, -0.05, -0.055),
    new THREE.Vector3(0.208, -0.082, 0),
    new THREE.Vector3(0.185, -0.05, 0.055),
  ]);
  const smile = new THREE.Mesh(new THREE.TubeGeometry(smileCurve, 12, 0.014, 6, false), inkMat);
  head.add(smile);

  // Species-specific cute details
  if (id === 'dino') {
    // Soft yellow dino crest spikes along the top & back of head
    for (let i = 0; i < 3; i++) {
      const spike = ClayKit.mesh(ClayKit.cone(0.048, 0.1), accentMat);
      spike.position.set(0.05 - i * 0.11, 0.19 - i * 0.035, 0);
      spike.rotation.z = 0.25 + i * 0.35;
      head.add(spike);
    }
    const snout = ClayKit.mesh(ClayKit.sph(0.085, 1.2, 0.75, 1.15), skinMat);
    snout.position.set(0.16, -0.03, 0);
    head.add(snout);
  } else if (id === 'bear') {
    for (const s of [-1, 1]) {
      const ear = ClayKit.mesh(ClayKit.sph(0.072), skinMat);
      ear.position.set(-0.02, 0.18, s * 0.15);
      head.add(ear);
      const innerEar = ClayKit.mesh(ClayKit.sph(0.038), cheekMat);
      innerEar.position.set(0.02, 0.18, s * 0.15);
      head.add(innerEar);
    }
    const nose = ClayKit.mesh(ClayKit.sph(0.032), inkMat);
    nose.position.set(0.215, -0.01, 0);
    head.add(nose);
  } else if (id === 'cat') {
    for (const s of [-1, 1]) {
      const ear = ClayKit.mesh(ClayKit.cone(0.068, 0.125), skinMat);
      ear.position.set(0.0, 0.21, s * 0.13);
      ear.rotation.x = s * 0.28;
      head.add(ear);
      const innerEar = ClayKit.mesh(ClayKit.cone(0.035, 0.075), cheekMat);
      innerEar.position.set(0.032, 0.205, s * 0.13);
      innerEar.rotation.x = s * 0.28;
      head.add(innerEar);
    }
    // Cute whiskers
    for (const s of [-1, 1]) {
      for (const dy of [-0.02, -0.045]) {
        const w = ClayKit.mesh(ClayKit.cyl(0.006, 0.006, 0.09, 6), inkMat);
        w.rotation.x = Math.PI / 2;
        w.position.set(0.18, dy, s * 0.135);
        head.add(w);
      }
    }
  } else if (id === 'chick') {
    const beak = ClayKit.mesh(ClayKit.cone(0.045, 0.085), accentMat);
    beak.rotation.z = -Math.PI / 2;
    beak.position.set(0.23, -0.02, 0);
    head.add(beak);
    const tuft = ClayKit.mesh(ClayKit.cap(0.028, 0.07), accentMat);
    tuft.position.set(0, 0.23, 0);
    tuft.rotation.z = -0.3;
    head.add(tuft);
  } else {
    // Cute racer helmet with goggles strap
    const helmet = ClayKit.mesh(ClayKit.sph(0.225, 1.0, 0.72, 1.0), accentMat);
    helmet.position.set(-0.01, 0.08, 0);
    head.add(helmet);
    const stripe = ClayKit.mesh(ClayKit.box(0.32, 0.055, 0.08, 0.02), whiteMat);
    stripe.position.set(-0.01, 0.22, 0);
    head.add(stripe);
    const star = ClayKit.mesh(ClayKit.star(0.055, 0.025, 5, 0.02), ClayKit.mat(PAL.yellow));
    star.rotation.y = Math.PI / 2;
    star.position.set(0.2, 0.13, 0);
    head.add(star);
  }

  // Left arm (holding the steering wheel inside)
  const leftArm = new THREE.Group();
  leftArm.position.set(0.05, 0.2, -0.17);
  const laMesh = ClayKit.mesh(ClayKit.cap(0.048, 0.14), skinMat);
  laMesh.rotation.z = -Math.PI / 2.2;
  laMesh.position.set(0.11, -0.02, 0);
  leftArm.add(laMesh);
  const lHand = ClayKit.mesh(ClayKit.sph(0.055), whiteMat);
  lHand.position.set(0.2, -0.04, 0);
  leftArm.add(lHand);
  root.add(leftArm);

  // Right arm (WAVES OUT THE WINDOW on the +Z camera side!)
  const waveArm = new THREE.Group();
  waveArm.position.set(0.02, 0.22, 0.18);
  const raMesh = ClayKit.mesh(ClayKit.cap(0.05, 0.17), skinMat);
  raMesh.position.set(0, 0.13, 0.06);
  raMesh.rotation.x = 0.42;
  waveArm.add(raMesh);
  const rHand = ClayKit.mesh(ClayKit.sph(0.06), whiteMat);
  rHand.position.set(0, 0.24, 0.12);
  waveArm.add(rHand);
  root.add(waveArm);

  const update = (t: number, waving: boolean, exciting: boolean) => {
    const bobSpeed = exciting ? 10 : 3.2;
    const bobAmp = exciting ? 0.032 : 0.012;
    head.position.y = 0.46 + Math.abs(Math.sin(t * bobSpeed)) * bobAmp;
    head.rotation.x = Math.sin(t * (bobSpeed * 0.5)) * (exciting ? 0.12 : 0.04);
    head.rotation.z = Math.sin(t * 2.1) * (waving ? 0.12 : 0.03);
    scarfTail.rotation.y = Math.sin(t * (exciting ? 14 : 4)) * 0.24;

    if (waving) {
      // Enthusiastic side-to-side wave!
      waveArm.rotation.x = 0.35 + Math.sin(t * 10) * 0.48;
      waveArm.rotation.z = Math.sin(t * 10) * 0.28;
    } else {
      // Relaxed gentle wave / holding wheel edge
      waveArm.rotation.x = -0.35 + Math.sin(t * 2.2) * 0.12;
      waveArm.rotation.z = -0.35;
    }
  };

  return { root, head, waveArm, leftArm, update };
}
