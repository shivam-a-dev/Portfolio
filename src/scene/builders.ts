import * as THREE from 'three';
import { BUOY_WAYPOINTS, ISLANDS, IslandId } from '../data/resumeData';
import { Palette } from './materials';

export interface IslandRig {
  id: IslandId;
  group: THREE.Group;
  dockRing: THREE.Mesh;
  beaconLight: THREE.PointLight;
  hitbox: THREE.Mesh;
  update: (time: number, elapsed: number, isDocked: boolean, signalPulse: number) => void;
}

export interface BoatRig {
  group: THREE.Group;
  hullTiltGroup: THREE.Group;
  lanternLight: THREE.PointLight;
  mastBeacon: THREE.Mesh;
}

export interface BuoyRig {
  id: string;
  targetIsland: IslandId;
  group: THREE.Group;
  hitbox: THREE.Mesh;
  basePos: THREE.Vector3;
  phase: number;
}

function createDockRing(colorHex: string): THREE.Mesh {
  const geo = new THREE.RingGeometry(2.1, 2.55, 48);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(geo, mat);
  ring.position.y = 0.08;
  return ring;
}

function createHitbox(radius: number, height: number, userData: Record<string, unknown>): THREE.Mesh {
  const geo = new THREE.CylinderGeometry(radius, radius, height, 16);
  const mat = new THREE.MeshBasicMaterial({ visible: false });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = height * 0.45;
  mesh.layers.set(1);
  mesh.userData = userData;
  return mesh;
}

function createPineTree(palette: Palette, scale = 1): THREE.Group {
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * scale, 0.16 * scale, 0.7 * scale, 7), palette.wood);
  trunk.position.y = 0.35 * scale;
  trunk.castShadow = true;
  tree.add(trunk);

  const tiers = [
    { r: 0.85 * scale, h: 1.2 * scale, y: 1.05 * scale },
    { r: 0.65 * scale, h: 1.05 * scale, y: 1.75 * scale },
    { r: 0.44 * scale, h: 0.9 * scale, y: 2.35 * scale },
  ];
  tiers.forEach((t) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 7), palette.pineDark);
    cone.position.y = t.y;
    cone.castShadow = true;
    cone.receiveShadow = true;
    tree.add(cone);
  });
  return tree;
}

function createGearMesh(outerR: number, innerR: number, teeth: number, thickness: number, mat: THREE.Material): THREE.Mesh {
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;
  const toothDepth = outerR * 0.16;
  const baseR = outerR - toothDepth;

  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.48;
    const a3 = a0 + step * 0.7;

    const p0x = Math.cos(a0) * baseR;
    const p0y = Math.sin(a0) * baseR;
    if (i === 0) shape.moveTo(p0x, p0y);
    else shape.lineTo(p0x, p0y);

    shape.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
    shape.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    shape.lineTo(Math.cos(a3) * baseR, Math.sin(a3) * baseR);
  }
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  geo.center();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function buildWoodenPier(palette: Palette, length: number): THREE.Group {
  const pier = new THREE.Group();
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.16, length), palette.wood);
  deck.position.set(0, 0.32, length * 0.5);
  deck.castShadow = true;
  deck.receiveShadow = true;
  pier.add(deck);

  const posts = 3;
  for (let i = 0; i < posts; i++) {
    const z = 0.7 + (i / (posts - 1)) * (length - 1.1);
    for (const side of [-0.62, 0.62]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.9, 8), palette.wood);
      post.position.set(side, 0.2, z);
      post.castShadow = true;
      pier.add(post);
    }
  }

  // Pier lantern post
  const lanternPost = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.35, 8), palette.iron);
  lanternPost.position.set(0.62, 0.92, length - 0.45);
  pier.add(lanternPost);

  const lanternBulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 12), palette.amberGlow);
  lanternBulb.position.set(0.62, 1.62, length - 0.45);
  pier.add(lanternBulb);

  return pier;
}

export function createBoat(palette: Palette, isSoftwareGl: boolean): BoatRig {
  const group = new THREE.Group();
  const hullTiltGroup = new THREE.Group();
  group.add(hullTiltGroup);

  // 1. Sculpted beveled boat hull using ExtrudeGeometry
  const hullShape = new THREE.Shape();
  hullShape.moveTo(0, 1.95); // sharp bow
  hullShape.quadraticCurveTo(0.82, 0.95, 0.76, -0.8);
  hullShape.lineTo(0.55, -1.65);
  hullShape.lineTo(-0.55, -1.65);
  hullShape.lineTo(-0.76, -0.8);
  hullShape.quadraticCurveTo(-0.82, 0.95, 0, 1.95);

  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 0.48,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.1,
    bevelSegments: 3,
  });
  hullGeo.rotateX(Math.PI / 2);
  const hull = new THREE.Mesh(hullGeo, palette.whitePaint);
  hull.position.y = 0.46;
  hull.castShadow = true;
  hull.receiveShadow = true;
  hullTiltGroup.add(hull);

  // 2. Sapphire waterline trim
  const trimGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.13,
    bevelSegments: 2,
  });
  trimGeo.rotateX(Math.PI / 2);
  const trim = new THREE.Mesh(trimGeo, palette.slateStripe);
  trim.position.y = 0.14;
  trim.scale.set(1.02, 1, 1.01);
  hullTiltGroup.add(trim);

  // 3. Teak wood deck inset
  const deckGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 0.06,
    bevelEnabled: false,
  });
  deckGeo.rotateX(Math.PI / 2);
  const deck = new THREE.Mesh(deckGeo, palette.wood);
  deck.position.set(0, 0.56, 0);
  deck.scale.set(0.84, 1, 0.88);
  deck.receiveShadow = true;
  hullTiltGroup.add(deck);

  // 4. Glazed research cabin
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.58, 1.15), palette.cabinGlass(isSoftwareGl));
  cabin.position.set(0, 0.84, -0.15);
  cabin.castShadow = true;
  hullTiltGroup.add(cabin);

  // 5. White cabin roof cap + brass trim
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.1, 1.28), palette.whitePaint);
  roof.position.set(0, 1.16, -0.15);
  roof.castShadow = true;
  hullTiltGroup.add(roof);

  // 6. Mast & bioluminescent beacon tip
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.95, 8), palette.brass);
  mast.position.set(0, 1.64, -0.35);
  hullTiltGroup.add(mast);

  const mastBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 12), palette.cyanGlow);
  mastBeacon.position.set(0, 2.15, -0.35);
  hullTiltGroup.add(mastBeacon);

  // 7. Warm amber bow lantern + local PointLight
  const lanternPost = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.35, 8), palette.brass);
  lanternPost.position.set(0, 0.72, 1.55);
  hullTiltGroup.add(lanternPost);

  const bowOrb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), palette.amberGlow);
  bowOrb.position.set(0, 0.92, 1.55);
  hullTiltGroup.add(bowOrb);

  const lanternLight = new THREE.PointLight('#fbbf24', 3.4, 16, 1.6);
  lanternLight.position.set(0, 1.15, 1.65);
  hullTiltGroup.add(lanternLight);

  // 8. Stern thruster shroud
  const stern = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.32, 10), palette.iron);
  stern.rotation.x = Math.PI / 2;
  stern.position.set(0, 0.28, -1.7);
  hullTiltGroup.add(stern);

  return { group, hullTiltGroup, lanternLight, mastBeacon };
}

export function createOriginIsland(palette: Palette): IslandRig {
  const meta = ISLANDS.find((i) => i.id === 'origin')!;
  const group = new THREE.Group();
  group.position.set(...meta.position);

  // Layered stepped rocky foundation
  const baseRock = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 6.4, 1.6, 10), palette.rockDark);
  baseRock.position.y = 0.45;
  baseRock.receiveShadow = true;
  baseRock.castShadow = true;
  group.add(baseRock);

  const midTerrace = new THREE.Mesh(new THREE.CylinderGeometry(4.0, 4.7, 1.1, 9), palette.rockMid);
  midTerrace.position.set(-0.3, 1.45, 0.2);
  midTerrace.castShadow = true;
  midTerrace.receiveShadow = true;
  group.add(midTerrace);

  const mossCap = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 3.95, 0.35, 9), palette.moss);
  mossCap.position.set(-0.3, 2.08, 0.2);
  mossCap.receiveShadow = true;
  group.add(mossCap);

  // Cozy Researcher Cabin (multi-part)
  const cabinGroup = new THREE.Group();
  cabinGroup.position.set(-0.6, 2.25, 0.1);
  cabinGroup.rotation.y = 0.55;

  const cabinBody = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.55, 1.9), palette.whitePaint);
  cabinBody.position.y = 0.78;
  cabinBody.castShadow = true;
  cabinBody.receiveShadow = true;
  cabinGroup.add(cabinBody);

  const roofGeo = new THREE.ConeGeometry(2.05, 1.25, 4);
  roofGeo.rotateY(Math.PI / 4);
  const cabinRoof = new THREE.Mesh(roofGeo, palette.slateStripe);
  cabinRoof.position.y = 2.12;
  cabinRoof.castShadow = true;
  cabinGroup.add(cabinRoof);

  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.9, 0.32), palette.rockDark);
  chimney.position.set(0.65, 2.2, -0.35);
  cabinGroup.add(chimney);

  // Warm glowing amber cabin windows
  const winFront = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.52, 0.08), palette.amberGlow);
  winFront.position.set(0.45, 0.85, 0.95);
  cabinGroup.add(winFront);

  const winDoor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.95, 0.08), palette.wood);
  winDoor.position.set(-0.45, 0.48, 0.95);
  cabinGroup.add(winDoor);

  const winSide = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.52, 0.65), palette.amberGlow);
  winSide.position.set(1.15, 0.85, 0);
  cabinGroup.add(winSide);

  group.add(cabinGroup);

  // Pine trees around the cabin
  const treeCoords: Array<[number, number, number, number]> = [
    [-2.7, 2.18, -1.2, 1.05],
    [-2.1, 2.18, 1.8, 0.88],
    [1.4, 2.18, -1.9, 1.15],
    [2.3, 1.25, -2.5, 0.85],
    [1.9, 2.18, 1.4, 0.95],
  ];
  treeCoords.forEach(([x, y, z, s]) => {
    const pine = createPineTree(palette, s);
    pine.position.set(x, y, z);
    group.add(pine);
  });

  // Wooden pier oriented toward dockPosition
  const pier = buildWoodenPier(palette, 4.8);
  const dockLocal = new THREE.Vector3(...meta.dockPosition).sub(new THREE.Vector3(...meta.position));
  const pierAngle = Math.atan2(dockLocal.x, dockLocal.z);
  pier.rotation.y = pierAngle;
  pier.position.set(Math.sin(pierAngle) * 4.2, 0.05, Math.cos(pierAngle) * 4.2);
  group.add(pier);

  const dockRing = createDockRing(meta.beaconColor);
  dockRing.position.set(dockLocal.x, 0.08, dockLocal.z);
  group.add(dockRing);

  const beaconLight = new THREE.PointLight('#fbbf24', 5.5, 22, 1.4);
  beaconLight.position.set(-0.4, 3.8, 0.4);
  group.add(beaconLight);

  const hitbox = createHitbox(6.8, 6.5, { type: 'island', id: meta.id });
  group.add(hitbox);

  return {
    id: meta.id,
    group,
    dockRing,
    beaconLight,
    hitbox,
    update: (time, _elapsed, isDocked) => {
      dockRing.scale.setScalar(1 + Math.sin(time * 2.4) * 0.05 + (isDocked ? 0.14 : 0));
      (dockRing.material as THREE.MeshBasicMaterial).opacity = isDocked ? 0.92 : 0.55;
      beaconLight.intensity = isDocked ? 8.2 : 5.2 + Math.sin(time * 1.8) * 0.6;
    },
  };
}

export function createFoundryIsland(palette: Palette): IslandRig {
  const meta = ISLANDS.find((i) => i.id === 'foundry')!;
  const group = new THREE.Group();
  group.position.set(...meta.position);

  // Basalt stepped foundation
  const base = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.7, 1.6, 8), palette.rockDark);
  base.position.y = 0.45;
  base.receiveShadow = true;
  base.castShadow = true;
  group.add(base);

  const upperDeck = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.9, 1.0, 8), palette.slateStripe);
  upperDeck.position.y = 1.45;
  upperDeck.castShadow = true;
  upperDeck.receiveShadow = true;
  group.add(upperDeck);

  // Central Foundry Hall + Furnace Arch
  const hall = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.3, 2.8), palette.iron);
  hall.position.set(-0.2, 3.05, -0.3);
  hall.castShadow = true;
  hall.receiveShadow = true;
  group.add(hall);

  // Glowing amber furnace core
  const furnaceCore = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.15, 0.35), palette.amberGlow);
  furnaceCore.position.set(-0.2, 2.55, 1.08);
  group.add(furnaceCore);

  // Tall smokestack
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.58, 3.2, 10), palette.rockDark);
  stack.position.set(-1.1, 4.6, -0.9);
  stack.castShadow = true;
  group.add(stack);

  const stackRim = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.25, 10), palette.brass);
  stackRim.position.set(-1.1, 6.15, -0.9);
  group.add(stackRim);

  // 3 Interlocking Rotating Brass Gears
  const gear1 = createGearMesh(1.35, 0.38, 12, 0.26, palette.brass);
  gear1.position.set(1.85, 3.2, 0.4);
  gear1.rotation.y = 0.35;
  group.add(gear1);

  const gear2 = createGearMesh(0.9, 0.24, 9, 0.24, palette.brass);
  gear2.position.set(2.95, 4.35, 0.0);
  gear2.rotation.y = 0.35;
  group.add(gear2);

  const gear3 = createGearMesh(0.75, 0.2, 8, 0.24, palette.iron);
  gear3.position.set(1.9, 4.75, 0.55);
  gear3.rotation.y = 0.35;
  group.add(gear3);

  // Holographic cyan & amber blueprint rings orbiting above the foundry
  const holoGroup = new THREE.Group();
  holoGroup.position.set(0.1, 5.4, 0.2);

  const holoRing1 = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.045, 12, 48), palette.cyanGlow);
  holoRing1.rotation.x = Math.PI / 2.4;
  holoGroup.add(holoRing1);

  const holoRing2 = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.04, 12, 42), palette.amberGlow);
  holoRing2.rotation.x = -Math.PI / 3.1;
  holoRing2.rotation.y = 0.6;
  holoGroup.add(holoRing2);

  group.add(holoGroup);

  // Pier & dock ring
  const dockLocal = new THREE.Vector3(...meta.dockPosition).sub(new THREE.Vector3(...meta.position));
  const pierAngle = Math.atan2(dockLocal.x, dockLocal.z);
  const pier = buildWoodenPier(palette, 4.6);
  pier.rotation.y = pierAngle;
  pier.position.set(Math.sin(pierAngle) * 4.5, 0.05, Math.cos(pierAngle) * 4.5);
  group.add(pier);

  const dockRing = createDockRing(meta.beaconColor);
  dockRing.position.set(dockLocal.x, 0.08, dockLocal.z);
  group.add(dockRing);

  const beaconLight = new THREE.PointLight('#f59e0b', 6.5, 24, 1.4);
  beaconLight.position.set(0.2, 4.2, 1.6);
  group.add(beaconLight);

  const hitbox = createHitbox(7.2, 7.5, { type: 'island', id: meta.id });
  group.add(hitbox);

  return {
    id: meta.id,
    group,
    dockRing,
    beaconLight,
    hitbox,
    update: (time, delta, isDocked) => {
      gear1.rotation.z += delta * 0.75;
      gear2.rotation.z -= delta * 1.05;
      gear3.rotation.z += delta * 1.15;

      holoGroup.rotation.y += delta * 0.45;
      holoRing1.rotation.z += delta * 0.3;
      holoRing2.rotation.z -= delta * 0.5;
      holoGroup.position.y = 5.4 + Math.sin(time * 1.6) * 0.18;

      dockRing.scale.setScalar(1 + Math.sin(time * 2.4) * 0.05 + (isDocked ? 0.14 : 0));
      (dockRing.material as THREE.MeshBasicMaterial).opacity = isDocked ? 0.92 : 0.55;
      beaconLight.intensity = (isDocked ? 9.5 : 6.2) + Math.sin(time * 5.0) * 0.5;
    },
  };
}

export function createArchiveAtoll(palette: Palette, isSoftwareGl: boolean): IslandRig {
  const meta = ISLANDS.find((i) => i.id === 'archive')!;
  const group = new THREE.Group();
  group.position.set(...meta.position);

  // Crescent coral ring around a luminous turquoise lagoon
  const atollGeo = new THREE.TorusGeometry(4.4, 1.25, 10, 32, Math.PI * 1.45);
  atollGeo.rotateX(Math.PI / 2);
  atollGeo.rotateZ(-0.55);
  const atollRing = new THREE.Mesh(atollGeo, palette.sandCoral);
  atollRing.scale.set(1, 0.55, 1);
  atollRing.position.y = 0.25;
  atollRing.receiveShadow = true;
  atollRing.castShadow = true;
  group.add(atollRing);

  // Serene glowing turquoise inner lagoon
  const lagoonMat = new THREE.MeshStandardMaterial({
    color: '#0e7490',
    emissive: new THREE.Color('#06b6d4'),
    emissiveIntensity: 0.55,
    roughness: 0.15,
    metalness: 0.1,
    transparent: true,
    opacity: 0.82,
  });
  const lagoon = new THREE.Mesh(new THREE.CircleGeometry(3.85, 36), lagoonMat);
  lagoon.rotation.x = -Math.PI / 2;
  lagoon.position.y = 0.12;
  group.add(lagoon);

  // Central Crystalline Library Pavilion
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.5, 0.75, 6), palette.whitePaint);
  plinth.position.y = 0.45;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  const crystalMat = palette.crystalGlass(isSoftwareGl);
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 2.3, 6), palette.whitePaint);
    col.position.set(Math.cos(angle) * 1.45, 1.95, Math.sin(angle) * 1.45);
    col.castShadow = true;
    group.add(col);
  }

  const dome = new THREE.Mesh(new THREE.OctahedronGeometry(1.75, 1), crystalMat);
  dome.scale.set(1, 0.85, 1);
  dome.position.y = 3.45;
  group.add(dome);

  const innerCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), palette.cyanGlow);
  innerCore.position.y = 2.4;
  group.add(innerCore);

  // Floating luminous scrolls orbiting the library pavilion
  const scrollsGroup = new THREE.Group();
  const scrollMeshes: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2;
    const scroll = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.72, 10),
      i % 2 === 0 ? palette.amberGlow : palette.cyanGlow
    );
    scroll.rotation.z = Math.PI / 2.8;
    scroll.position.set(Math.cos(angle) * 2.8, 2.8 + (i % 2) * 0.45, Math.sin(angle) * 2.8);
    scrollsGroup.add(scroll);
    scrollMeshes.push(scroll);
  }
  group.add(scrollsGroup);

  // Pier & dock ring
  const dockLocal = new THREE.Vector3(...meta.dockPosition).sub(new THREE.Vector3(...meta.position));
  const pierAngle = Math.atan2(dockLocal.x, dockLocal.z);
  const pier = buildWoodenPier(palette, 4.4);
  pier.rotation.y = pierAngle;
  pier.position.set(Math.sin(pierAngle) * 4.1, 0.05, Math.cos(pierAngle) * 4.1);
  group.add(pier);

  const dockRing = createDockRing(meta.beaconColor);
  dockRing.position.set(dockLocal.x, 0.08, dockLocal.z);
  group.add(dockRing);

  const beaconLight = new THREE.PointLight('#22d3ee', 6.0, 24, 1.4);
  beaconLight.position.set(0, 3.2, 0);
  group.add(beaconLight);

  const hitbox = createHitbox(7.0, 7.0, { type: 'island', id: meta.id });
  group.add(hitbox);

  return {
    id: meta.id,
    group,
    dockRing,
    beaconLight,
    hitbox,
    update: (time, delta, isDocked) => {
      scrollsGroup.rotation.y += delta * 0.35;
      scrollMeshes.forEach((s, idx) => {
        s.position.y = 2.7 + Math.sin(time * 1.9 + idx * 1.2) * 0.28;
      });
      innerCore.rotation.y -= delta * 0.9;

      dockRing.scale.setScalar(1 + Math.sin(time * 2.4) * 0.05 + (isDocked ? 0.14 : 0));
      (dockRing.material as THREE.MeshBasicMaterial).opacity = isDocked ? 0.92 : 0.55;
      beaconLight.intensity = isDocked ? 9.0 : 5.8 + Math.sin(time * 2.1) * 0.6;
    },
  };
}

export function createSignalPeak(
  palette: Palette,
  isSoftwareGl: boolean
): IslandRig & { beamPivot: THREE.Group; pulseRing: THREE.Mesh; pulseSpire: THREE.Mesh } {
  const meta = ISLANDS.find((i) => i.id === 'signal')!;
  const group = new THREE.Group();
  group.position.set(...meta.position);

  // Tall dramatic stepped coastal cliff
  const cliff1 = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 6.8, 2.2, 9), palette.rockDark);
  cliff1.position.y = 0.8;
  cliff1.castShadow = true;
  cliff1.receiveShadow = true;
  group.add(cliff1);

  const cliff2 = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 4.5, 2.0, 8), palette.rockMid);
  cliff2.position.y = 2.7;
  cliff2.castShadow = true;
  cliff2.receiveShadow = true;
  group.add(cliff2);

  // Lighthouse tower (multi-band architectural silhouette)
  const lhBase = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.65, 1.4, 12), palette.slateStripe);
  lhBase.position.y = 4.3;
  lhBase.castShadow = true;
  group.add(lhBase);

  const band1 = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.35, 1.8, 12), palette.whitePaint);
  band1.position.y = 5.9;
  band1.castShadow = true;
  group.add(band1);

  const band2 = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.12, 1.5, 12), palette.slateStripe);
  band2.position.y = 7.55;
  band2.castShadow = true;
  group.add(band2);

  const band3 = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.95, 1.2, 12), palette.whitePaint);
  band3.position.y = 8.9;
  band3.castShadow = true;
  group.add(band3);

  // Brass gallery deck
  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.02, 0.24, 16), palette.brass);
  gallery.position.y = 9.6;
  group.add(gallery);

  // Glass lantern room + glowing Fresnel core
  const lanternGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.76, 0.76, 1.05, 12),
    palette.cabinGlass(isSoftwareGl)
  );
  lanternGlass.position.y = 10.22;
  group.add(lanternGlass);

  const fresnelCore = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 16), palette.amberGlow);
  fresnelCore.position.y = 10.22;
  group.add(fresnelCore);

  const cupola = new THREE.Mesh(new THREE.ConeGeometry(0.98, 0.95, 12), palette.brass);
  cupola.position.y = 11.15;
  group.add(cupola);

  // Sweeping golden lighthouse beam pivot
  const beamPivot = new THREE.Group();
  beamPivot.position.y = 10.22;

  const beamGeo = new THREE.ConeGeometry(6.8, 46, 24, 1, true);
  // Orient cone tip at origin extending along +X
  beamGeo.translate(0, -23, 0);
  beamGeo.rotateZ(Math.PI / 2);

  const beamMat = new THREE.MeshBasicMaterial({
    color: '#fbbf24',
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const beamCone = new THREE.Mesh(beamGeo, beamMat);
  beamCone.rotation.z = -0.14; // slight downward tilt toward sea
  beamPivot.add(beamCone);
  group.add(beamPivot);

  // Golden Signal Pulse Spire + Ring (animated on Contact Form Submit!)
  const pulseRingGeo = new THREE.TorusGeometry(1.4, 0.09, 10, 40);
  pulseRingGeo.rotateX(Math.PI / 2);
  const pulseRingMat = new THREE.MeshBasicMaterial({
    color: '#fcd34d',
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const pulseRing = new THREE.Mesh(pulseRingGeo, pulseRingMat);
  pulseRing.position.y = 11.4;
  group.add(pulseRing);

  const pulseSpireGeo = new THREE.CylinderGeometry(0.18, 0.72, 26, 16, 1, true);
  pulseSpireGeo.translate(0, 13, 0);
  const pulseSpireMat = new THREE.MeshBasicMaterial({
    color: '#fbbf24',
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const pulseSpire = new THREE.Mesh(pulseSpireGeo, pulseSpireMat);
  pulseSpire.position.y = 11.2;
  group.add(pulseSpire);

  // Pier & dock ring
  const dockLocal = new THREE.Vector3(...meta.dockPosition).sub(new THREE.Vector3(...meta.position));
  const pierAngle = Math.atan2(dockLocal.x, dockLocal.z);
  const pier = buildWoodenPier(palette, 4.6);
  pier.rotation.y = pierAngle;
  pier.position.set(Math.sin(pierAngle) * 4.5, 0.05, Math.cos(pierAngle) * 4.5);
  group.add(pier);

  const dockRing = createDockRing(meta.beaconColor);
  dockRing.position.set(dockLocal.x, 0.08, dockLocal.z);
  group.add(dockRing);

  const beaconLight = new THREE.PointLight('#fbbf24', 9.0, 36, 1.2);
  beaconLight.position.set(0, 10.4, 0);
  group.add(beaconLight);

  const hitbox = createHitbox(7.2, 12.5, { type: 'island', id: meta.id });
  group.add(hitbox);

  return {
    id: meta.id,
    group,
    dockRing,
    beaconLight,
    hitbox,
    beamPivot,
    pulseRing,
    pulseSpire,
    update: (time, _delta, isDocked, signalPulse) => {
      dockRing.scale.setScalar(1 + Math.sin(time * 2.4) * 0.05 + (isDocked ? 0.14 : 0));
      (dockRing.material as THREE.MeshBasicMaterial).opacity = isDocked ? 0.92 : 0.55;
      beaconLight.intensity = (isDocked ? 12.0 : 8.5) + signalPulse * 18.0;

      if (signalPulse > 0.001) {
        const progress = 1 - signalPulse;
        pulseRing.visible = true;
        pulseRing.position.y = 11.4 + progress * 14;
        pulseRing.scale.setScalar(1 + progress * 6.5);
        (pulseRing.material as THREE.MeshBasicMaterial).opacity = signalPulse * 0.95;

        pulseSpire.visible = true;
        pulseSpire.scale.set(1 + signalPulse * 0.8, 0.4 + progress * 1.4, 1 + signalPulse * 0.8);
        (pulseSpire.material as THREE.MeshBasicMaterial).opacity = signalPulse * 0.68;
      } else {
        pulseRing.visible = false;
        pulseSpire.visible = false;
      }
    },
  };
}

export function createSeaBuoys(palette: Palette): BuoyRig[] {
  return BUOY_WAYPOINTS.map((wp, idx) => {
    const group = new THREE.Group();
    group.position.set(...wp.position);

    const floatBase = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.58, 0.35, 10), palette.whitePaint);
    floatBase.position.y = 0.05;
    group.add(floatBase);

    const frame = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.95, 4), palette.brass);
    frame.position.y = 0.65;
    group.add(frame);

    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), palette.cyanGlow);
    orb.position.y = 1.2;
    group.add(orb);

    const hitbox = createHitbox(1.5, 2.2, { type: 'buoy', targetIsland: wp.targetIsland, position: wp.position });
    group.add(hitbox);

    return {
      id: wp.id,
      targetIsland: wp.targetIsland,
      group,
      hitbox,
      basePos: new THREE.Vector3(...wp.position),
      phase: idx * 1.4,
    };
  });
}

export function createCelestialSky(glowTexture: THREE.CanvasTexture): {
  skyGroup: THREE.Group;
  starsPoints: THREE.Points;
} {
  const skyGroup = new THREE.Group();

  // Crescent Moon on north horizon
  const moonGroup = new THREE.Group();
  moonGroup.position.set(6, 36, -138);

  const moonSphere = new THREE.Mesh(
    new THREE.SphereGeometry(6.8, 28, 28),
    new THREE.MeshBasicMaterial({ color: '#f8fafc' })
  );
  moonGroup.add(moonSphere);

  // Dark cutout sphere offset slightly to carve a crisp Monument Valley crescent
  const moonShadow = new THREE.Mesh(
    new THREE.SphereGeometry(6.5, 28, 28),
    new THREE.MeshBasicMaterial({ color: '#050c1b' })
  );
  moonShadow.position.set(2.4, 1.35, 1.45);
  moonGroup.add(moonShadow);

  const haloSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTexture,
      color: '#7dd3fc',
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  haloSprite.scale.set(36, 36, 1);
  moonGroup.add(haloSprite);

  skyGroup.add(moonGroup);

  // Drifting Starlight Particles
  const starCount = 520;
  const positions = new Float32Array(starCount * 3);
  const colors = new Float32Array(starCount * 3);
  const c1 = new THREE.Color('#e0f2fe');
  const c2 = new THREE.Color('#fde68a');

  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const radius = 55 + Math.random() * 115;
    positions[i * 3] = Math.cos(theta) * radius;
    positions[i * 3 + 1] = 8 + Math.random() * 58;
    positions[i * 3 + 2] = Math.sin(theta) * radius;

    const mixed = Math.random() > 0.25 ? c1 : c2;
    colors[i * 3] = mixed.r;
    colors[i * 3 + 1] = mixed.g;
    colors[i * 3 + 2] = mixed.b;
  }

  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const starMat = new THREE.PointsMaterial({
    size: 1.35,
    map: glowTexture,
    vertexColors: true,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const starsPoints = new THREE.Points(starGeo, starMat);
  skyGroup.add(starsPoints);

  return { skyGroup, starsPoints };
}
