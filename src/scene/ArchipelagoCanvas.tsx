import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { oceanAudio } from '../audio/oceanAudio';
import { BUOY_WAYPOINTS, ISLANDS, IslandId } from '../data/resumeData';
import {
  BoatRig,
  BuoyRig,
  IslandRig,
  createArchiveAtoll,
  createBoat,
  createCelestialSky,
  createFoundryIsland,
  createOriginIsland,
  createSeaBuoys,
  createSignalPeak,
} from './builders';
import { OceanUniforms, createOceanMaterial, createPalette, createRadialGlowTexture } from './materials';

export interface ArchipelagoCanvasProps {
  sailTarget: { id: IslandId; nonce: number } | null;
  signalPulseNonce: number;
  drawerOpen: boolean;
  onDockEnter: (islandId: IslandId) => void;
  onIslandClick: (islandId: IslandId) => void;
  onSailStateChange?: (targetId: IslandId | null) => void;
}

// Reusable module-scope math objects (zero-GC animation loop)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _euler = new THREE.Euler();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function waveHeightAt(x: number, z: number, t: number): number {
  const w1 = Math.sin(x * 0.16 + t * 0.95) * Math.cos(z * 0.14 + t * 0.72) * 0.24;
  const w2 = Math.sin((x + z) * 0.27 - t * 1.15) * 0.11;
  const w3 = Math.cos(x * 0.45 - z * 0.35 + t * 1.6) * 0.05;
  return w1 + w2 + w3;
}

export const ArchipelagoCanvas: React.FC<ArchipelagoCanvasProps> = ({
  sailTarget,
  signalPulseNonce,
  drawerOpen,
  onDockEnter,
  onIslandClick,
  onSailStateChange,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Refs synced from React props without re-mounting WebGL
  const callbacksRef = useRef({ onDockEnter, onIslandClick, onSailStateChange });
  callbacksRef.current = { onDockEnter, onIslandClick, onSailStateChange };

  const drawerOpenRef = useRef(drawerOpen);
  drawerOpenRef.current = drawerOpen;

  const autopilotCommandRef = useRef<{ id: IslandId; nonce: number } | null>(null);
  const signalPulseTriggerRef = useRef(0);

  useEffect(() => {
    if (sailTarget) {
      autopilotCommandRef.current = sailTarget;
    }
  }, [sailTarget]);

  useEffect(() => {
    if (signalPulseNonce > 0) {
      signalPulseTriggerRef.current = 1.0;
    }
  }, [signalPulseNonce]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setContextLost(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#050c1b');
    scene.fog = new THREE.FogExp2('#050c1b', 0.0095);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      50,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.5,
      260
    );
    camera.position.set(0, 17, 30);

    // Three-point twilight lighting rig
    const hemiLight = new THREE.HemisphereLight('#7dd3fc', '#09152b', 0.72);
    scene.add(hemiLight);

    const moonKeyLight = new THREE.DirectionalLight('#cbd5e1', 1.35);
    moonKeyLight.position.set(14, 34, -36);
    if (!isSoftwareGl) {
      moonKeyLight.castShadow = true;
      moonKeyLight.shadow.mapSize.width = 1024;
      moonKeyLight.shadow.mapSize.height = 1024;
      moonKeyLight.shadow.camera.near = 4;
      moonKeyLight.shadow.camera.far = 120;
      const d = 44;
      moonKeyLight.shadow.camera.left = -d;
      moonKeyLight.shadow.camera.right = d;
      moonKeyLight.shadow.camera.top = d;
      moonKeyLight.shadow.camera.bottom = -d;
      moonKeyLight.shadow.bias = -0.0005;
      moonKeyLight.shadow.normalBias = 0.02;
    }
    scene.add(moonKeyLight);

    const warmRimLight = new THREE.DirectionalLight('#f59e0b', 0.42);
    warmRimLight.position.set(-28, 16, 26);
    scene.add(warmRimLight);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const palette = createPalette(maxAnisotropy);
    const glowTexture = createRadialGlowTexture();

    // Ocean Surface
    const oceanUniforms: OceanUniforms = {
      uTime: { value: 0 },
      uBoatPos: { value: new THREE.Vector3(0, 0, 4) },
      uBoatSpeed: { value: 0 },
      uBeamAngle: { value: 0 },
      uSignalPulse: { value: 0 },
    };
    const oceanGeo = new THREE.PlaneGeometry(240, 240, isSoftwareGl ? 64 : 112, isSoftwareGl ? 64 : 112);
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanMat = createOceanMaterial(oceanUniforms);
    const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    oceanMesh.receiveShadow = true;
    scene.add(oceanMesh);

    // Celestial sky & particles
    const { skyGroup, starsPoints } = createCelestialSky(glowTexture);
    scene.add(skyGroup);

    // Archipelago Islands
    const originIsland = createOriginIsland(palette);
    const foundryIsland = createFoundryIsland(palette);
    const archiveAtoll = createArchiveAtoll(palette, isSoftwareGl);
    const signalPeak = createSignalPeak(palette, isSoftwareGl);
    const islands: IslandRig[] = [originIsland, foundryIsland, archiveAtoll, signalPeak];
    islands.forEach((isl) => scene.add(isl.group));

    // Connecting sea buoys
    const buoys: BuoyRig[] = createSeaBuoys(palette);
    buoys.forEach((b) => scene.add(b.group));

    // Playable Research Boat
    const boat: BoatRig = createBoat(palette, isSoftwareGl);
    boat.group.position.set(0, 0, 2);
    boat.group.rotation.y = Math.PI * 0.92;
    scene.add(boat.group);

    // Bioluminescent Wake Trail (InstancedMesh of 48 glowing water rings)
    const WAKE_COUNT = 48;
    const wakeGeo = new THREE.RingGeometry(0.18, 0.42, 20);
    wakeGeo.rotateX(-Math.PI / 2);
    const wakeMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const wakeMesh = new THREE.InstancedMesh(wakeGeo, wakeMat, WAKE_COUNT);
    wakeMesh.frustumCulled = false;
    scene.add(wakeMesh);

    const wakeData = Array.from({ length: WAKE_COUNT }, () => ({
      x: 0,
      z: 0,
      age: 99,
      active: false,
    }));
    let wakeCursor = 0;
    const lastWakePos = new THREE.Vector2(0, 4);

    // Luminous Dotted Autopilot Path (36 glowing beads)
    const PATH_BEADS = 36;
    const pathGeo = new THREE.SphereGeometry(0.18, 10, 10);
    const pathMat = new THREE.MeshBasicMaterial({
      color: '#7dd3fc',
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const pathMesh = new THREE.InstancedMesh(pathGeo, pathMat, PATH_BEADS);
    pathMesh.frustumCulled = false;
    pathMesh.visible = false;
    scene.add(pathMesh);

    // Pre-warm shaders on hardware GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Navigation & Input State
    const keys: Record<string, boolean> = {};
    const pointerNdc = new THREE.Vector2(0, 0);
    const parallaxTarget = new THREE.Vector2(0, 0);
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);

    const clickableObjects: THREE.Object3D[] = [
      ...islands.map((i) => i.hitbox),
      ...buoys.map((b) => b.hitbox),
    ];

    let boatHeading = Math.PI * 0.85;
    let boatSpeed = 0;
    let boatRoll = 0;
    let currentTargetIsland: IslandId | null = null;
    let lastHandledNonce = -1;
    let activeDockedIsland: IslandId | null = null;
    let dismissedWhileInside: IslandId | null = null;

    // Curve points for autopilot
    const pathStart = new THREE.Vector3();
    const pathMid = new THREE.Vector3();
    const pathEnd = new THREE.Vector3();
    let autopilotCurve: THREE.QuadraticBezierCurve3 | null = null;

    function startAutopilotTo(islandId: IslandId) {
      const meta = ISLANDS.find((i) => i.id === islandId);
      if (!meta) return;
      oceanAudio.init();
      currentTargetIsland = islandId;
      callbacksRef.current.onSailStateChange?.(islandId);

      // If already docked at this island, open drawer right away
      const dx = boat.group.position.x - meta.dockPosition[0];
      const dz = boat.group.position.z - meta.dockPosition[2];
      if (Math.hypot(dx, dz) < meta.dockRadius) {
        activeDockedIsland = islandId;
        dismissedWhileInside = null;
        oceanAudio.playDockChime();
        callbacksRef.current.onDockEnter(islandId);
        autopilotCurve = null;
        pathMesh.visible = false;
        currentTargetIsland = null;
        callbacksRef.current.onSailStateChange?.(null);
        return;
      }

      pathStart.copy(boat.group.position);
      pathStart.y = 0.25;
      pathEnd.set(meta.dockPosition[0], 0.25, meta.dockPosition[2]);

      // Offset midpoint slightly toward sea center (0,0) so routes curve naturally around rocks
      pathMid.copy(pathStart).add(pathEnd).multiplyScalar(0.5);
      const centerPull = pathMid.length();
      if (centerPull > 1) {
        pathMid.multiplyScalar(0.76);
      }
      pathMid.y = 0.25;

      autopilotCurve = new THREE.QuadraticBezierCurve3(pathStart.clone(), pathMid.clone(), pathEnd.clone());
      pathMesh.visible = true;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      // Do not steal keys when typing inside Contact Form inputs
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      keys[e.code] = true;
      if (
        e.code === 'KeyW' ||
        e.code === 'KeyA' ||
        e.code === 'KeyS' ||
        e.code === 'KeyD' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight'
      ) {
        oceanAudio.init();
        if (currentTargetIsland) {
          currentTargetIsland = null;
          autopilotCurve = null;
          pathMesh.visible = false;
          callbacksRef.current.onSailStateChange?.(null);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };

    let lastHoverCheck = 0;
    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      parallaxTarget.set(pointerNdc.x, pointerNdc.y);

      const now = performance.now();
      if (now - lastHoverCheck > 60) {
        lastHoverCheck = now;
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(clickableObjects, false);
        renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      oceanAudio.init();
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(clickableObjects, false);
      if (hits.length > 0) {
        const data = hits[0].object.userData;
        if (data.type === 'island' && data.id) {
          const id = data.id as IslandId;
          callbacksRef.current.onIslandClick(id);
          startAutopilotTo(id);
        } else if (data.type === 'buoy' && data.targetIsland) {
          const id = data.targetIsland as IslandId;
          callbacksRef.current.onIslandClick(id);
          startAutopilotTo(id);
        }
      }
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('resize', onResize);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    // Camera tracking state
    const camPos = new THREE.Vector3(0, 17, 30);
    const camLook = new THREE.Vector3(0, 1, -1.5);
    const parallaxSmooth = new THREE.Vector2(0, 0);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.getElapsedTime();

      // Check external sail command (top bar / Contact button / Sail Next)
      const cmd = autopilotCommandRef.current;
      if (cmd && cmd.nonce !== lastHandledNonce) {
        lastHandledNonce = cmd.nonce;
        startAutopilotTo(cmd.id);
      }

      // Signal pulse animation decay
      if (signalPulseTriggerRef.current > 0) {
        signalPulseTriggerRef.current = Math.max(0, signalPulseTriggerRef.current - delta * 0.48);
      }
      const signalPulse = signalPulseTriggerRef.current;

      // Update ocean uniforms & lighthouse sweeping beam
      const beamAngle = elapsed * 0.52;
      signalPeak.beamPivot.rotation.y = -beamAngle;
      oceanUniforms.uTime.value = elapsed;
      oceanUniforms.uBeamAngle.value = beamAngle;
      oceanUniforms.uSignalPulse.value = signalPulse;

      // Steering & Boat Physics
      const forward = keys['KeyW'] || keys['ArrowUp'];
      const backward = keys['KeyS'] || keys['ArrowDown'];
      const left = keys['KeyA'] || keys['ArrowLeft'];
      const right = keys['KeyD'] || keys['ArrowRight'];

      let targetRoll = 0;

      if (currentTargetIsland && autopilotCurve) {
        const meta = ISLANDS.find((i) => i.id === currentTargetIsland)!;
        const toDockX = meta.dockPosition[0] - boat.group.position.x;
        const toDockZ = meta.dockPosition[2] - boat.group.position.z;
        const distToDock = Math.hypot(toDockX, toDockZ);

        if (distToDock < 1.8) {
          // Arrived at dock
          boatSpeed = THREE.MathUtils.damp(boatSpeed, 0, 5.0, delta);
          if (boatSpeed < 0.45) {
            currentTargetIsland = null;
            autopilotCurve = null;
            pathMesh.visible = false;
            callbacksRef.current.onSailStateChange?.(null);
          }
        } else {
          // Follow desired bearing toward dock (with gentle curve influence)
          const desiredAngle = Math.atan2(toDockX, toDockZ);
          let angleDiff = desiredAngle - boatHeading;
          while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
          while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

          const turnRate = THREE.MathUtils.clamp(angleDiff * 2.6, -2.3, 2.3);
          boatHeading += turnRate * delta;
          targetRoll = THREE.MathUtils.clamp(-turnRate * 0.14, -0.22, 0.22);

          const cruiseSpeed = distToDock < 6.0 ? THREE.MathUtils.mapLinear(distToDock, 1.8, 6.0, 2.5, 9.2) : 9.4;
          boatSpeed = THREE.MathUtils.damp(boatSpeed, cruiseSpeed, 2.4, delta);

          // Update dotted path beads dynamically between boat & dock
          pathStart.set(boat.group.position.x, 0.26, boat.group.position.z);
          pathEnd.set(meta.dockPosition[0], 0.26, meta.dockPosition[2]);
          for (let i = 0; i < PATH_BEADS; i++) {
            const t = (i + 1) / (PATH_BEADS + 1);
            const px = THREE.MathUtils.lerp(pathStart.x, pathEnd.x, t);
            const pz = THREE.MathUtils.lerp(pathStart.z, pathEnd.z, t);
            const waveY = waveHeightAt(px, pz, elapsed) + 0.24;
            const pulseScale = 0.72 + Math.sin(elapsed * 4.5 - i * 0.5) * 0.28;
            _v1.set(px, waveY, pz);
            _quat.identity();
            _scale.setScalar(pulseScale);
            _mat4.compose(_v1, _quat, _scale);
            pathMesh.setMatrixAt(i, _mat4);
          }
          pathMesh.instanceMatrix.needsUpdate = true;
        }
      } else {
        // Manual WASD / Arrow steering
        const throttle = (forward ? 1 : 0) - (backward ? 0.6 : 0);
        const steerInput = (left ? 1 : 0) - (right ? 1 : 0);

        const speedFactor = 0.55 + Math.min(Math.abs(boatSpeed) / 9.0, 1) * 0.65;
        boatHeading += steerInput * 1.95 * speedFactor * delta;

        const targetSpeed = throttle * 9.5;
        boatSpeed = THREE.MathUtils.damp(boatSpeed, targetSpeed, throttle !== 0 ? 2.6 : 1.5, delta);
        targetRoll = steerInput * 0.16 * Math.min(Math.abs(boatSpeed) / 5.0 + 0.2, 1);
      }

      // Advance boat position
      boat.group.position.x += Math.sin(boatHeading) * boatSpeed * delta;
      boat.group.position.z += Math.cos(boatHeading) * boatSpeed * delta;

      // Soft sea perimeter clamp (radius <= 44)
      const radialDist = Math.hypot(boat.group.position.x, boat.group.position.z);
      if (radialDist > 44) {
        const scale = 44 / radialDist;
        boat.group.position.x *= scale;
        boat.group.position.z *= scale;
        boatSpeed *= 0.85;
      }

      // Island rock collision sliding (keep hull outside island center radius 5.8)
      for (let i = 0; i < ISLANDS.length; i++) {
        const isl = ISLANDS[i];
        const dx = boat.group.position.x - isl.position[0];
        const dz = boat.group.position.z - isl.position[2];
        const d = Math.hypot(dx, dz);
        const minR = 6.2;
        if (d < minR && d > 0.001) {
          boat.group.position.x = isl.position[0] + (dx / d) * minR;
          boat.group.position.z = isl.position[2] + (dz / d) * minR;
        }
      }

      // Boat wave bobbing, pitch, and banking roll
      const waveY = waveHeightAt(boat.group.position.x, boat.group.position.z, elapsed);
      boat.group.position.y = waveY + 0.05;
      boat.group.rotation.y = boatHeading;

      boatRoll = THREE.MathUtils.damp(boatRoll, targetRoll, 5.5, delta);
      const pitch = Math.sin(elapsed * 2.1 + boat.group.position.x * 0.3) * 0.035 - (boatSpeed / 10) * 0.05;
      boat.hullTiltGroup.rotation.z = boatRoll;
      boat.hullTiltGroup.rotation.x = pitch;

      oceanUniforms.uBoatPos.value.copy(boat.group.position);
      oceanUniforms.uBoatSpeed.value = Math.min(Math.abs(boatSpeed) / 9.5, 1);
      oceanAudio.updateBoatSpeed(Math.abs(boatSpeed) / 9.5);

      // Emit bioluminescent wake rings behind the stern
      const distFromLastWake = Math.hypot(
        boat.group.position.x - lastWakePos.x,
        boat.group.position.z - lastWakePos.y
      );
      if (distFromLastWake > 0.72 && Math.abs(boatSpeed) > 0.6) {
        lastWakePos.set(boat.group.position.x, boat.group.position.z);
        const w = wakeData[wakeCursor];
        w.x = boat.group.position.x - Math.sin(boatHeading) * 1.5;
        w.z = boat.group.position.z - Math.cos(boatHeading) * 1.5;
        w.age = 0;
        w.active = true;
        wakeCursor = (wakeCursor + 1) % WAKE_COUNT;
      }

      for (let i = 0; i < WAKE_COUNT; i++) {
        const w = wakeData[i];
        if (!w.active) {
          _v1.set(0, -10, 0);
          _quat.identity();
          _scale.setScalar(0.001);
          _mat4.compose(_v1, _quat, _scale);
          wakeMesh.setMatrixAt(i, _mat4);
          continue;
        }
        w.age += delta;
        if (w.age > 2.2) {
          w.active = false;
          _v1.set(0, -10, 0);
          _scale.setScalar(0.001);
          _mat4.compose(_v1, _quat, _scale);
          wakeMesh.setMatrixAt(i, _mat4);
          continue;
        }
        const life = w.age / 2.2;
        const ringScale = (0.7 + life * 2.1) * (1 - life * 0.35);
        _v1.set(w.x, waveHeightAt(w.x, w.z, elapsed) + 0.08, w.z);
        _quat.identity();
        _scale.setScalar(Math.max(0.001, ringScale * (1 - life * 0.75)));
        _mat4.compose(_v1, _quat, _scale);
        wakeMesh.setMatrixAt(i, _mat4);
      }
      wakeMesh.instanceMatrix.needsUpdate = true;

      // Check Proximity Docking
      let nearestDock: IslandId | null = null;
      for (let i = 0; i < ISLANDS.length; i++) {
        const isl = ISLANDS[i];
        const dDock = Math.hypot(
          boat.group.position.x - isl.dockPosition[0],
          boat.group.position.z - isl.dockPosition[2]
        );
        const dCenter = Math.hypot(
          boat.group.position.x - isl.position[0],
          boat.group.position.z - isl.position[2]
        );
        if (dDock < isl.dockRadius || dCenter < 9.2) {
          nearestDock = isl.id;
          break;
        }
      }

      if (nearestDock && nearestDock !== activeDockedIsland) {
        activeDockedIsland = nearestDock;
        if (dismissedWhileInside !== nearestDock) {
          oceanAudio.playDockChime();
          callbacksRef.current.onDockEnter(nearestDock);
        }
      } else if (!nearestDock && activeDockedIsland) {
        // Hysteresis check before clearing active dock
        const prevMeta = ISLANDS.find((i) => i.id === activeDockedIsland)!;
        const dPrev = Math.hypot(
          boat.group.position.x - prevMeta.dockPosition[0],
          boat.group.position.z - prevMeta.dockPosition[2]
        );
        if (dPrev > prevMeta.dockRadius + 2.8) {
          activeDockedIsland = null;
          dismissedWhileInside = null;
        }
      }

      // Animate Islands & Buoys
      for (let i = 0; i < islands.length; i++) {
        const isl = islands[i];
        isl.update(elapsed, delta, activeDockedIsland === isl.id, isl.id === 'signal' ? signalPulse : 0);
      }

      for (let i = 0; i < buoys.length; i++) {
        const b = buoys[i];
        const wy = waveHeightAt(b.basePos.x, b.basePos.z, elapsed);
        b.group.position.y = wy;
        b.group.rotation.z = Math.sin(elapsed * 1.7 + b.phase) * 0.08;
        b.group.rotation.x = Math.cos(elapsed * 1.4 + b.phase) * 0.07;
      }

      // Gentle star drift
      starsPoints.rotation.y = elapsed * 0.006;

      // Smooth Camera Follow + Parallax Tilt + Drawer Framing Offset
      parallaxSmooth.x = THREE.MathUtils.damp(parallaxSmooth.x, parallaxTarget.x, 3.2, delta);
      parallaxSmooth.y = THREE.MathUtils.damp(parallaxSmooth.y, parallaxTarget.y, 3.2, delta);

      const drawerShiftX = drawerOpenRef.current ? 4.4 : 0;
      _v2.set(
        boat.group.position.x + drawerShiftX + parallaxSmooth.x * 1.8,
        16.8 - parallaxSmooth.y * 1.1,
        boat.group.position.z + 27.5
      );
      camPos.x = THREE.MathUtils.damp(camPos.x, _v2.x, 3.4, delta);
      camPos.y = THREE.MathUtils.damp(camPos.y, _v2.y, 3.4, delta);
      camPos.z = THREE.MathUtils.damp(camPos.z, _v2.z, 3.4, delta);
      camera.position.copy(camPos);

      _v3.set(
        boat.group.position.x + drawerShiftX * 0.72 + parallaxSmooth.x * 0.6,
        1.1,
        boat.group.position.z - 3.2
      );
      camLook.x = THREE.MathUtils.damp(camLook.x, _v3.x, 4.2, delta);
      camLook.y = THREE.MathUtils.damp(camLook.y, _v3.y, 4.2, delta);
      camLook.z = THREE.MathUtils.damp(camLook.z, _v3.z, 4.2, delta);
      camera.lookAt(camLook);

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    // Start loop
    tick();

    // Suppress unused helper lint warning if any
    void BUOY_WAYPOINTS;
    void _euler;

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) {
            m.material.forEach((mat) => mat.dispose());
          } else {
            m.material.dispose();
          }
        }
      });
      glowTexture.dispose();
      palette.woodTex.dispose();
      palette.stoneTex.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-full bg-[#050c1b]">
      <div ref={mountRef} className="w-full h-full" />
      {contextLost && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#060f24] px-6 text-center">
          <p className="font-display text-2xl text-amber-300">Nighttime Archipelago Chart</p>
          <p className="mt-2 max-w-md text-sm text-slate-300">
            3D WebGL ocean view is temporarily unavailable on this device. Use the island quick-jump menu above to explore Shivam Singh&apos;s portfolio chapters.
          </p>
        </div>
      )}
    </div>
  );
};
