import * as THREE from 'three';

export interface OceanUniforms {
  uTime: { value: number };
  uBoatPos: { value: THREE.Vector3 };
  uBoatSpeed: { value: number };
  uBeamAngle: { value: number };
  uSignalPulse: { value: number };
}

export function createRadialGlowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.28, 'rgba(255, 255, 255, 0.72)');
    grad.addColorStop(0.65, 'rgba(255, 255, 255, 0.16)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWoodPlankTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#5c402c';
    ctx.fillRect(0, 0, 256, 256);

    for (let y = 0; y < 256; y += 32) {
      const shade = 75 + ((y * 7) % 24);
      ctx.fillStyle = `rgb(${shade + 14}, ${shade - 10}, ${shade - 32})`;
      ctx.fillRect(0, y + 1, 256, 30);

      // Subtle grain lines
      ctx.strokeStyle = 'rgba(30, 18, 10, 0.25)';
      ctx.lineWidth = 1;
      for (let g = 0; g < 4; g++) {
        ctx.beginPath();
        ctx.moveTo(0, y + 6 + g * 6);
        ctx.bezierCurveTo(85, y + 4 + g * 6, 170, y + 9 + g * 6, 256, y + 6 + g * 6);
        ctx.stroke();
      }

      // Plank seam
      ctx.fillStyle = '#24160d';
      ctx.fillRect(0, y, 256, 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createStoneTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#2a3750';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 650; i++) {
      const x = (i * 73) % 256;
      const y = (i * 137) % 256;
      const r = 2 + (i % 6);
      const bright = (i % 3 === 0) ? 'rgba(148, 163, 184, 0.08)' : 'rgba(10, 18, 36, 0.14)';
      ctx.fillStyle = bright;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createOceanMaterial(uniforms: OceanUniforms): THREE.MeshStandardMaterial {
  const oceanMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#091936'),
    roughness: 0.22,
    metalness: 0.18,
    envMapIntensity: 0.9,
  });

  oceanMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uBoatPos = uniforms.uBoatPos;
    shader.uniforms.uBoatSpeed = uniforms.uBoatSpeed;
    shader.uniforms.uBeamAngle = uniforms.uBeamAngle;
    shader.uniforms.uSignalPulse = uniforms.uSignalPulse;

    shader.vertexShader =
      `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying float vWaveHeight;

      float waveElevation(vec2 p, float t) {
        float w1 = sin(p.x * 0.16 + t * 0.95) * cos(p.y * 0.14 + t * 0.72) * 0.24;
        float w2 = sin((p.x + p.y) * 0.27 - t * 1.15) * 0.11;
        float w3 = cos(p.x * 0.45 - p.y * 0.35 + t * 1.6) * 0.05;
        return w1 + w2 + w3;
      }
      ` +
      shader.vertexShader.replace(
        '#include <beginnormal_vertex>',
        `
        #include <beginnormal_vertex>
        vec4 wpTmp = modelMatrix * vec4(position, 1.0);
        float eps = 0.35;
        float hC = waveElevation(wpTmp.xz, uTime);
        float hX = waveElevation(wpTmp.xz + vec2(eps, 0.0), uTime);
        float hZ = waveElevation(wpTmp.xz + vec2(0.0, eps), uTime);
        vec3 waveN = normalize(vec3(hC - hX, eps, hC - hZ));
        objectNormal = waveN;
        `
      ).replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vec4 worldBase = modelMatrix * vec4(position, 1.0);
        float elev = waveElevation(worldBase.xz, uTime);
        transformed.y += elev;
        vWaveHeight = elev;
        vWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        `
      );

    shader.fragmentShader =
      `
      uniform float uTime;
      uniform vec3 uBoatPos;
      uniform float uBoatSpeed;
      uniform float uBeamAngle;
      uniform float uSignalPulse;
      varying vec3 vWorldPos;
      varying float vWaveHeight;
      ` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        // Deep sapphire trough vs subtle cyan wave crest
        float crest = smoothstep(0.06, 0.34, vWaveHeight);
        vec3 deepSapphire = vec3(0.025, 0.075, 0.185);
        vec3 twilightCyan = vec3(0.065, 0.23, 0.39);
        diffuseColor.rgb = mix(deepSapphire, twilightCyan, crest * 0.78);

        // Bioluminescent subtle shimmer along wave ridges
        float bioPattern = sin(vWorldPos.x * 0.42 + uTime * 1.1) * cos(vWorldPos.z * 0.38 - uTime * 0.85);
        float bioGlow = smoothstep(0.55, 0.98, bioPattern) * crest;
        diffuseColor.rgb += vec3(0.05, 0.42, 0.56) * bioGlow * 0.45;

        // Soft glowing wake ring ripple near boat
        float distBoat = length(vWorldPos.xz - uBoatPos.xz);
        float boatRipple = sin(distBoat * 3.4 - uTime * 4.5) * exp(-distBoat * 0.34);
        diffuseColor.rgb += vec3(0.11, 0.72, 0.88) * max(0.0, boatRipple) * (0.14 + uBoatSpeed * 0.28);

        // Lighthouse sweeping beam reflection on ocean surface from Signal Peak (18, 11)
        vec2 fromLighthouse = vWorldPos.xz - vec2(18.0, 11.0);
        float distLH = length(fromLighthouse);
        if (distLH > 2.5 && distLH < 64.0) {
          vec2 dirLH = fromLighthouse / distLH;
          vec2 beamDir = vec2(cos(uBeamAngle), sin(uBeamAngle));
          float align = max(0.0, dot(dirLH, beamDir));
          float beamCone = pow(align, 18.0) * exp(-distLH * 0.032);
          diffuseColor.rgb += vec3(1.0, 0.74, 0.28) * beamCone * 0.52;
        }

        // Expanding golden signal pulse ripple when user submits form at Signal Peak
        if (uSignalPulse > 0.001) {
          float pulseRadius = (1.0 - uSignalPulse) * 58.0;
          float ring = exp(-pow(distLH - pulseRadius, 2.0) * 0.12) * uSignalPulse;
          diffuseColor.rgb += vec3(1.0, 0.78, 0.25) * ring * 0.9;
        }

        // Crescent moon reflection shimmer path on north horizon (z < -10)
        float moonTrack = exp(-pow((vWorldPos.x - 4.0) * 0.11, 2.0)) * smoothstep(-6.0, -78.0, vWorldPos.z);
        float moonSparkle = smoothstep(0.45, 0.95, sin(vWorldPos.z * 0.9 + uTime * 1.4) * cos(vWorldPos.x * 1.7 - uTime * 0.9));
        diffuseColor.rgb += vec3(0.68, 0.82, 0.98) * moonTrack * (0.14 + moonSparkle * 0.38);
        `
      );
  };

  oceanMat.customProgramCacheKey = () => 'archipelago-ocean-v1';
  return oceanMat;
}

export function createPalette(maxAnisotropy: number) {
  const woodTex = createWoodPlankTexture(maxAnisotropy);
  const stoneTex = createStoneTexture(maxAnisotropy);

  return {
    woodTex,
    stoneTex,
    rockDark: new THREE.MeshStandardMaterial({
      color: '#1e2c46',
      map: stoneTex,
      roughness: 0.88,
      metalness: 0.08,
    }),
    rockMid: new THREE.MeshStandardMaterial({
      color: '#2c3d5e',
      map: stoneTex,
      roughness: 0.82,
      metalness: 0.06,
    }),
    moss: new THREE.MeshStandardMaterial({
      color: '#1e4643',
      roughness: 0.86,
      metalness: 0.02,
    }),
    sandCoral: new THREE.MeshStandardMaterial({
      color: '#8f887d',
      roughness: 0.9,
      metalness: 0.04,
    }),
    wood: new THREE.MeshStandardMaterial({
      color: '#7c5539',
      map: woodTex,
      roughness: 0.76,
      metalness: 0.05,
    }),
    pineDark: new THREE.MeshStandardMaterial({
      color: '#163c3a',
      roughness: 0.84,
      metalness: 0.02,
    }),
    brass: new THREE.MeshStandardMaterial({
      color: '#d99b38',
      roughness: 0.24,
      metalness: 0.9,
    }),
    iron: new THREE.MeshStandardMaterial({
      color: '#303b4f',
      roughness: 0.44,
      metalness: 0.78,
    }),
    whitePaint: new THREE.MeshStandardMaterial({
      color: '#eef2f7',
      roughness: 0.34,
      metalness: 0.08,
    }),
    slateStripe: new THREE.MeshStandardMaterial({
      color: '#1a2744',
      roughness: 0.46,
      metalness: 0.14,
    }),
    amberGlow: new THREE.MeshStandardMaterial({
      color: '#fbbf24',
      emissive: new THREE.Color('#f59e0b'),
      emissiveIntensity: 2.2,
      roughness: 0.2,
    }),
    cyanGlow: new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: new THREE.Color('#22d3ee'),
      emissiveIntensity: 1.9,
      roughness: 0.2,
    }),
    crystalGlass: (isSoftwareGl: boolean) =>
      new THREE.MeshPhysicalMaterial({
        color: '#67e8f9',
        emissive: new THREE.Color('#0891b2'),
        emissiveIntensity: 0.45,
        roughness: 0.12,
        metalness: 0.05,
        transmission: isSoftwareGl ? 0 : 0.72,
        transparent: true,
        opacity: isSoftwareGl ? 0.55 : 0.92,
        ior: 1.52,
        clearcoat: 1.0,
      }),
    cabinGlass: (isSoftwareGl: boolean) =>
      new THREE.MeshPhysicalMaterial({
        color: '#bae6fd',
        emissive: new THREE.Color('#38bdf8'),
        emissiveIntensity: 0.25,
        roughness: 0.1,
        metalness: 0.1,
        transparent: true,
        opacity: isSoftwareGl ? 0.65 : 0.85,
        clearcoat: 1.0,
      }),
  };
}

export type Palette = ReturnType<typeof createPalette>;
