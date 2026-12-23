/**
 * Agrovaas Hyper-Realistic 3D Hydroponic Farm (Three.js PBR)
 * - Real Photographic Botanical Leaf Cutouts (assets/cucumber_leaf.jpg)
 * - Real Photographic Cucumber Skin Texture (assets/cucumber_skin.jpg)
 * - Dutch Venlo High-Wire Architecture + White Polythene Groundcover + Rockwool Slabs
 * - Mirror-Glass Greenhouse Exterior with Smooth Enter-Through Transparency
 * - Full Visible 360° Blue Closed-Loop Water Recycling Plumbing (RO -> Gutters -> Drain -> UV -> RO)
 */

export async function createHydroponic3DScene(THREE, canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.98;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xeef4f1);
  scene.fog = new THREE.FogExp2(0xeef4f1, 0.0075);

  // RoomEnvironment IBL + Subtle Postprocessing Bloom
  let composer = null;
  try {
    const [
      { RoomEnvironment },
      { EffectComposer },
      { RenderPass },
      { UnrealBloomPass },
      { OutputPass },
    ] = await Promise.all([
      import('three/examples/jsm/environments/RoomEnvironment.js'),
      import('three/examples/jsm/postprocessing/EffectComposer.js'),
      import('three/examples/jsm/postprocessing/RenderPass.js'),
      import('three/examples/jsm/postprocessing/UnrealBloomPass.js'),
      import('three/examples/jsm/postprocessing/OutputPass.js'),
    ]);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.035).texture;
    scene.environmentIntensity = 0.78;
    pmrem.dispose();

    const width = Math.max(1, canvas.clientWidth);
    const height = Math.max(1, canvas.clientHeight);
    composer = new EffectComposer(renderer);
    const renderPass = new RenderPass(scene, null);
    composer.addPass(renderPass);
    const bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.14, 0.3, 0.92);
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());
    composer._renderPass = renderPass;
    composer._bloomPass = bloomPass;
  } catch (err) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0xdbeafe);
    scene.environment = pmrem.fromScene(envScene, 0.04).texture;
    pmrem.dispose();
  }

  const camera = new THREE.PerspectiveCamera(
    window.innerWidth <= 900 ? 42 : 27,
    Math.max(1, canvas.clientWidth) / Math.max(1, canvas.clientHeight),
    0.1,
    180
  );
  if (composer) composer._renderPass.camera = camera;

  const currentCamPos = new THREE.Vector3(24.5, 18.8, 25.5);
  const currentLookAt = new THREE.Vector3(-2.4, 1.15, -0.8);
  const desiredCamPos = currentCamPos.clone();
  const desiredLookAt = currentLookAt.clone();
  let scrollProgress = 0;

  // Daylight + Sky Fill + Clean-Room + Optical Scanner Light
  scene.add(new THREE.HemisphereLight(0xf0f9ff, 0x94a3b8, 0.65));

  const sunLight = new THREE.DirectionalLight(0xfff1d6, 2.35);
  sunLight.position.set(22, 27, 19);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 6;
  sunLight.shadow.camera.far = 82;
  const d = 22;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.00035;
  sunLight.shadow.normalBias = 0.025;
  scene.add(sunLight);

  const coolRim = new THREE.DirectionalLight(0xbae6fd, 0.65);
  coolRim.position.set(-20, 10, -18);
  scene.add(coolRim);

  const cleanRoomLight = new THREE.PointLight(0xe0f2fe, 2.4, 11, 1.6);
  cleanRoomLight.position.set(7.8, 2.6, -3.4);
  scene.add(cleanRoomLight);

  const scannerLight = new THREE.PointLight(0x34d399, 1.8, 3.8, 1.5);
  scannerLight.position.set(4.5, 1.65, 0.75);
  scene.add(scannerLight);

  // =========================================================================
  // LOAD REAL BOTANICAL PHOTOGRAPHIC TEXTURES
  // =========================================================================
  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }

  let realLeafTexture = null;
  let realLeafBump = null;
  let realCucumberSkinTex = null;
  let realTreeFoliageTex = null;
  let officialLogoImg = null;
  let officialLogoLightImg = null;

  function keyOutWhiteBackground(img, outSize = 512) {
    const lc = document.createElement('canvas');
    lc.width = outSize;
    lc.height = outSize;
    const lctx = lc.getContext('2d');
    lctx.drawImage(img, 0, 0, outSize, outSize);
    const lData = lctx.getImageData(0, 0, outSize, outSize);
    const px = lData.data;

    const bc = document.createElement('canvas');
    bc.width = outSize;
    bc.height = outSize;
    const bctx = bc.getContext('2d');
    const bData = bctx.createImageData(outSize, outSize);

    for (let i = 0; i < px.length; i += 4) {
      const r = px[i];
      const g = px[i + 1];
      const b = px[i + 2];
      const maxC = Math.max(r, b);
      const greenExcess = g - maxC;
      if (r > 224 && g > 224 && b > 224 && greenExcess < 12) {
        px[i + 3] = 0;
      } else if (r > 200 && g > 200 && b > 200 && greenExcess < 22) {
        px[i + 3] = Math.max(0, Math.min(255, (230 - maxC) * 8));
      }
      const lum = Math.min(255, Math.max(0, g * 0.8 + (g - r) * 1.4));
      bData.data[i] = lum;
      bData.data[i + 1] = lum;
      bData.data[i + 2] = lum;
      bData.data[i + 3] = 255;
    }
    lctx.putImageData(lData, 0, 0);
    bctx.putImageData(bData, 0, 0);

    const tex = new THREE.CanvasTexture(lc);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    const bump = new THREE.CanvasTexture(bc);
    bump.anisotropy = 4;
    return { tex, bump };
  }

  try {
    const [leafImg, skinImg, treeImg, logoColorImg, logoLightImg] = await Promise.all([
      loadImage('./assets/cucumber_leaf.jpg'),
      loadImage('./assets/cucumber_skin.jpg'),
      loadImage('./assets/tree_foliage.jpg'),
      loadImage('./assets/agrovaas_logo.png').catch(() => null),
      loadImage('./assets/agrovaas_logo_light.png').catch(() => null),
    ]);
    officialLogoImg = logoColorImg;
    officialLogoLightImg = logoLightImg;

    const leafRes = keyOutWhiteBackground(leafImg, 512);
    realLeafTexture = leafRes.tex;
    realLeafBump = leafRes.bump;

    const treeRes = keyOutWhiteBackground(treeImg, 512);
    realTreeFoliageTex = treeRes.tex;

    realCucumberSkinTex = new THREE.Texture(skinImg);
    realCucumberSkinTex.needsUpdate = true;
    realCucumberSkinTex.colorSpace = THREE.SRGBColorSpace;
    realCucumberSkinTex.wrapS = realCucumberSkinTex.wrapT = THREE.RepeatWrapping;
    realCucumberSkinTex.anisotropy = 8;
  } catch (e) {
    console.warn('Could not load botanical photo textures, using fallback:', e);
  }

  // =========================================================================
  // PROCEDURAL NORMAL + ROUGHNESS + WATER RECYCLING FLOW TEXTURES
  // =========================================================================
  function heightFieldToNormalMap(heights, size, strength = 2.4) {
    const c = document.createElement('canvas');
    c.width = size; c.height = size;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const xm = (x - 1 + size) % size;
        const xp = (x + 1) % size;
        const ym = (y - 1 + size) % size;
        const yp = (y + 1) % size;
        const dx = (heights[y * size + xp] - heights[y * size + xm]) * strength;
        const dy = (heights[yp * size + x] - heights[ym * size + x]) * strength;
        const len = Math.sqrt(dx * dx + dy * dy + 1);
        const idx = (y * size + x) * 4;
        img.data[idx] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
        img.data[idx + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
        img.data[idx + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
        img.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function makeEpoxyFloorMaps() {
    const size = 512;
    const c = document.createElement('canvas');
    c.width = size; c.height = size;
    const ctx = c.getContext('2d');
    // Commercial Venlo reflective white/light-grey greenhouse floor sheet
    ctx.fillStyle = '#e5ece9';
    ctx.fillRect(0, 0, size, size);
    const heights = new Float32Array(size * size);
    for (let i = 0; i < 4500; i++) {
      const x = Math.floor(Math.random() * size);
      const y = Math.floor(Math.random() * size);
      const v = 216 + Math.floor(Math.random() * 26);
      ctx.fillStyle = `rgb(${v},${v + 3},${v + 2})`;
      ctx.fillRect(x, y, 2, 2);
      heights[y * size + x] = (Math.random() - 0.5) * 0.2;
    }
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.28)';
    ctx.lineWidth = 2;
    for (let p = 0; p < size; p += 128) {
      ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, size); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(size, p); ctx.stroke();
      for (let i = 0; i < size; i++) {
        heights[p * size + i] = -0.6;
        heights[i * size + p] = -0.6;
      }
    }
    const map = new THREE.CanvasTexture(c);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(6, 4);
    map.colorSpace = THREE.SRGBColorSpace;
    const normalMap = heightFieldToNormalMap(heights, size, 1.6);
    normalMap.repeat.set(6, 4);
    return { map, normalMap };
  }

  function makeBrushedSteelMaps() {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size; c.height = size;
    const ctx = c.getContext('2d');
    const heights = new Float32Array(size * size);
    for (let y = 0; y < size; y++) {
      const v = 178 + Math.floor(Math.random() * 42);
      ctx.fillStyle = `rgb(${v},${v + 4},${v + 8})`;
      ctx.fillRect(0, y, size, 1);
      const h = (v - 198) / 42;
      for (let x = 0; x < size; x++) heights[y * size + x] = h;
    }
    const map = new THREE.CanvasTexture(c);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.colorSpace = THREE.SRGBColorSpace;
    const normalMap = heightFieldToNormalMap(heights, size, 1.3);
    return { map, normalMap };
  }

  function makeCocopeatMaps() {
    const size = 128;
    const c = document.createElement('canvas');
    c.width = size; c.height = size;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#3d281a';
    ctx.fillRect(0, 0, size, size);
    const heights = new Float32Array(size * size);
    for (let i = 0; i < 1600; i++) {
      const x = Math.floor(Math.random() * size);
      const y = Math.floor(Math.random() * size);
      ctx.fillStyle = i % 2 === 0 ? '#543824' : '#2a1a10';
      ctx.fillRect(x, y, 3, 2);
      heights[y * size + x] = (i % 2 === 0 ? 1 : -1) * 0.6;
    }
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    const normalMap = heightFieldToNormalMap(heights, size, 3.0);
    return { map, normalMap };
  }

  function makeRockwoolMaps() {
    const size = 128;
    const c = document.createElement('canvas');
    c.width = size; c.height = size;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#8b8361';
    ctx.fillRect(0, 0, size, size);
    const heights = new Float32Array(size * size);
    for (let i = 0; i < 1400; i++) {
      const x = Math.floor(Math.random() * size);
      const y = Math.floor(Math.random() * size);
      ctx.fillStyle = i % 2 === 0 ? '#a39a76' : '#736c4e';
      ctx.fillRect(x, y, 4, 1.5);
      heights[y * size + x] = (i % 2 === 0 ? 1 : -1) * 0.5;
    }
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    const normalMap = heightFieldToNormalMap(heights, size, 2.2);
    return { map, normalMap };
  }

  function makeAsphaltMaps() {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size; c.height = size;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#27303f';
    ctx.fillRect(0, 0, size, size);
    const heights = new Float32Array(size * size);
    for (let i = 0; i < 4500; i++) {
      const x = Math.floor(Math.random() * size);
      const y = Math.floor(Math.random() * size);
      const v = 32 + Math.floor(Math.random() * 28);
      ctx.fillStyle = `rgb(${v},${v + 5},${v + 12})`;
      ctx.fillRect(x, y, 2, 2);
      heights[y * size + x] = (Math.random() - 0.5) * 0.7;
    }
    const map = new THREE.CanvasTexture(c);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(9, 1);
    map.colorSpace = THREE.SRGBColorSpace;
    const normalMap = heightFieldToNormalMap(heights, size, 2.4);
    normalMap.repeat.set(9, 1);
    return { map, normalMap };
  }

  function makeTurfTexture() {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size; c.height = size;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#4d7c4f';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 5000; i++) {
      ctx.fillStyle = i % 3 === 0 ? '#5f915f' : i % 3 === 1 ? '#3f6a42' : '#73a36d';
      ctx.fillRect(Math.random() * size, Math.random() * size, 2, 3);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(10, 8);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // Helical / Diagonal Blue Water Flow Texture (clearly shows pipe rotation & water circulation!)
  function makeRotatingWaterTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 128;
    const ctx = c.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 256, 0);
    grad.addColorStop(0, '#0284c7');
    grad.addColorStop(0.25, '#0ea5e9');
    grad.addColorStop(0.5, '#7dd3fc');
    grad.addColorStop(0.75, '#0ea5e9');
    grad.addColorStop(1, '#0284c7');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 128);

    // Diagonal vortex streaks & micro-bubbles so pipe rotation & directional flow pop on zoom!
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.72)';
    ctx.lineWidth = 3;
    for (let x = -64; x < 320; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 48, 128);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    for (let i = 0; i < 45; i++) {
      ctx.beginPath();
      ctx.arc(Math.random() * 256, Math.random() * 128, 1.5 + Math.random() * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(8, 2);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeContactShadowTexture() {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
    g.addColorStop(0, 'rgba(15, 23, 42, 0.36)');
    g.addColorStop(0.55, 'rgba(15, 23, 42, 0.14)');
    g.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }
  const contactTex = makeContactShadowTexture();
  function addContactShadow(parent, w, d, x, y, z) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    parent.add(m);
  }

  function createBrandTexture(
    bgColor,
    textColor,
    label,
    subLabel,
    useLightLogo = false,
    canvasW = 1024,
    canvasH = 496
  ) {
    const c = document.createElement('canvas');
    c.width = canvasW;
    c.height = canvasH;
    const ctx = c.getContext('2d');
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, c.width, c.height);

    // Crisp Bottom Brand Accent Stripes scaled cleanly to panel height
    const gH = Math.max(6, Math.round(c.height * 0.04));
    const rH = Math.max(8, Math.round(c.height * 0.05));
    ctx.fillStyle = '#709b12';
    ctx.fillRect(0, c.height - gH, c.width, gH);
    ctx.fillStyle = '#c71816';
    ctx.fillRect(0, c.height - gH - rH, c.width, rH);

    const img = useLightLogo ? (officialLogoLightImg || officialLogoImg) : officialLogoImg;
    const usableH = c.height - gH - rH;
    if (img) {
      const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
      const wideSignboard = c.width / c.height > 3.8;
      if (wideSignboard) {
        // Horizontal storefront signboard lockup: crisp undistorted logo + aligned sub-tag
        const targetH = Math.round(usableH * 0.84);
        const targetW = Math.min(Math.round(c.width * 0.56), Math.round(targetH * aspect));
        const totalBlockW = subLabel ? targetW + 24 + Math.round(c.width * 0.34) : targetW;
        const startX = Math.max(24, (c.width - totalBlockW) / 2);
        ctx.drawImage(img, startX, (usableH - targetH) / 2, targetW, targetH);
        if (subLabel) {
          ctx.fillStyle = !useLightLogo ? '#364a3a' : '#d1fae5';
          ctx.font = `700 ${Math.round(usableH * 0.2)}px Inter, sans-serif`;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(subLabel, startX + targetW + 24, usableH * 0.52);
        }
      } else {
        const maxLogoH = subLabel ? usableH * 0.68 : usableH * 0.82;
        const maxLogoW = c.width * 0.82;
        let targetH = maxLogoH;
        let targetW = targetH * aspect;
        if (targetW > maxLogoW) {
          targetW = maxLogoW;
          targetH = targetW / aspect;
        }
        const logoY = subLabel ? (usableH * 0.74 - targetH) / 2 + 4 : (usableH - targetH) / 2;
        ctx.drawImage(img, (c.width - targetW) / 2, logoY, targetW, targetH);
        if (subLabel) {
          ctx.fillStyle = !useLightLogo ? '#364a3a' : '#d1fae5';
          ctx.font = `700 ${Math.max(16, Math.round(usableH * 0.115))}px Inter, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(subLabel, c.width / 2, usableH * 0.84);
        }
      }
    } else {
      ctx.fillStyle = textColor;
      ctx.font = `800 ${Math.round(usableH * 0.34)}px Outfit, Inter, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, c.width / 2, usableH * 0.44);
      if (subLabel) {
        ctx.font = `600 ${Math.max(16, Math.round(usableH * 0.13))}px Inter, sans-serif`;
        ctx.fillText(subLabel, c.width / 2, usableH * 0.78);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }

  function createWoodenCrateTexture(subLabel, canvasW = 512, canvasH = 264) {
    const c = document.createElement('canvas');
    c.width = canvasW;
    c.height = canvasH;
    const ctx = c.getContext('2d');

    // Rich warm natural honey-pine timber planks base
    const baseGrad = ctx.createLinearGradient(0, 0, 0, c.height);
    baseGrad.addColorStop(0, '#d2a168');
    baseGrad.addColorStop(0.5, '#c28d52');
    baseGrad.addColorStop(1, '#b88248');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, c.width, c.height);

    // Three horizontal wood planks with distinct grain variation & dark joints
    const plankCount = 3;
    const plankH = c.height / plankCount;
    for (let p = 0; p < plankCount; p++) {
      const py = p * plankH;
      ctx.fillStyle = p === 1 ? 'rgba(255, 232, 198, 0.14)' : 'rgba(92, 54, 22, 0.08)';
      ctx.fillRect(0, py, c.width, plankH);

      // Horizontal wood fibers & knots
      for (let g = 0; g < 18; g++) {
        const gy = py + ((g + 0.5) / 18) * plankH;
        ctx.strokeStyle = g % 3 === 0 ? 'rgba(84, 48, 18, 0.22)' : 'rgba(242, 206, 158, 0.16)';
        ctx.lineWidth = g % 4 === 0 ? 1.8 : 1;
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.bezierCurveTo(
          c.width * 0.3, gy + Math.sin(g + p) * 4,
          c.width * 0.7, gy - Math.cos(g + p) * 4,
          c.width, gy
        );
        ctx.stroke();
      }

      // Plank bevel shadow groove
      if (p > 0) {
        ctx.fillStyle = 'rgba(58, 32, 12, 0.52)';
        ctx.fillRect(0, py - 2, c.width, 3);
        ctx.fillStyle = 'rgba(248, 218, 178, 0.26)';
        ctx.fillRect(0, py + 1, c.width, 1.5);
      }
    }

    // Left & right vertical wooden cleat borders + steel nail heads
    const cleatW = Math.round(c.width * 0.075);
    [0, c.width - cleatW].forEach((cx) => {
      ctx.fillStyle = '#ae7840';
      ctx.fillRect(cx, 0, cleatW, c.height);
      ctx.strokeStyle = 'rgba(58, 32, 12, 0.42)';
      ctx.lineWidth = 2;
      ctx.strokeRect(cx + 1, 1, cleatW - 2, c.height - 2);
      for (let p = 0; p < plankCount; p++) {
        const ny = p * plankH + plankH * 0.5;
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.arc(cx + cleatW * 0.5, ny, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Crisp Farm-Fresh Brand Plaque centered across the wooden crate planks
    const plaqueW = Math.round(c.width * 0.62);
    const plaqueH = Math.round(c.height * 0.68);
    const px = Math.round((c.width - plaqueW) / 2);
    const py = Math.round((c.height - plaqueH) / 2);

    ctx.fillStyle = 'rgba(42, 22, 8, 0.28)';
    ctx.fillRect(px + 3, py + 4, plaqueW, plaqueH);
    ctx.fillStyle = '#fbf7ef';
    ctx.fillRect(px, py, plaqueW, plaqueH);
    ctx.strokeStyle = '#7c5329';
    ctx.lineWidth = 3;
    ctx.strokeRect(px, py, plaqueW, plaqueH);

    // Subtle red & olive-green ribbon accent on plaque bottom
    ctx.fillStyle = '#c71816';
    ctx.fillRect(px + 3, py + plaqueH - 12, plaqueW - 6, 5);
    ctx.fillStyle = '#709b12';
    ctx.fillRect(px + 3, py + plaqueH - 7, plaqueW - 6, 4);

    if (officialLogoImg) {
      const aspect = officialLogoImg.naturalWidth / Math.max(1, officialLogoImg.naturalHeight);
      const maxH = plaqueH * (subLabel ? 0.64 : 0.78);
      const maxW = plaqueW * 0.86;
      let tw = maxH * aspect;
      let th = maxH;
      if (tw > maxW) {
        tw = maxW;
        th = tw / aspect;
      }
      ctx.drawImage(officialLogoImg, px + (plaqueW - tw) / 2, py + 8, tw, th);
      if (subLabel) {
        ctx.fillStyle = '#364a3a';
        ctx.font = `700 ${Math.max(12, Math.round(plaqueH * 0.11))}px Inter, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(subLabel, c.width / 2, py + plaqueH * 0.79);
      }
    } else {
      ctx.fillStyle = '#c71816';
      ctx.font = `800 ${Math.round(plaqueH * 0.34)}px Outfit, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Agrovaas', c.width / 2, py + plaqueH * 0.45);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }

  function createGrowBagLogoTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 482;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = 'rgba(203, 213, 225, 0.36)';
    ctx.fillRect(0, c.height - 40, c.width, 40);
    if (officialLogoImg) {
      const aspect = officialLogoImg.naturalWidth / Math.max(1, officialLogoImg.naturalHeight);
      const tw = 396;
      const th = tw / aspect;
      ctx.drawImage(officialLogoImg, (c.width - tw) / 2, (c.height - 40 - th) / 2, tw, th);
    } else {
      ctx.fillStyle = '#c71816';
      ctx.font = '800 72px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Agrovaas', c.width / 2, c.height / 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }

  function createStoreInteriorTexture() {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(20, 20, 472, 28);
    for (let s = 0; s < 3; s++) {
      ctx.fillStyle = '#475569';
      ctx.fillRect(36, 86 + s * 54, 440, 10);
      for (let x = 52; x < 450; x += 48) {
        ctx.fillStyle = x % 96 === 52 ? '#15803d' : '#22c55e';
        ctx.fillRect(x, 68 + s * 54, 34, 18);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeTimberWoodMaps(size = 512) {
    const c = document.createElement('canvas');
    c.width = size; c.height = size;
    const ctx = c.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, size, 0);
    grad.addColorStop(0, '#8d5b34');
    grad.addColorStop(0.5, '#9d683d');
    grad.addColorStop(1, '#7e4f2b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    const b = document.createElement('canvas');
    b.width = size; b.height = size;
    const bctx = b.getContext('2d');
    bctx.fillStyle = 'rgb(128,128,255)';
    bctx.fillRect(0, 0, size, size);

    for (let x = 0; x < size; x += 2) {
      const wave = Math.sin(x * 0.085) * 14 + Math.cos(x * 0.03) * 8;
      ctx.strokeStyle = x % 6 === 0 ? 'rgba(62, 34, 15, 0.28)' : 'rgba(210, 156, 102, 0.14)';
      ctx.lineWidth = x % 10 === 0 ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + wave, size * 0.33, x - wave, size * 0.66, x, size);
      ctx.stroke();

      const nx = x % 4 === 0 ? 116 : 140;
      bctx.fillStyle = `rgb(${nx}, 128, 245)`;
      bctx.fillRect(x, 0, 1, size);
    }
    const map = new THREE.CanvasTexture(c);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(1, 2);
    map.colorSpace = THREE.SRGBColorSpace;
    const normalMap = new THREE.CanvasTexture(b);
    normalMap.wrapS = normalMap.wrapT = THREE.RepeatWrapping;
    normalMap.repeat.set(1, 2);
    return { map, normalMap };
  }

  const floorMaps = makeEpoxyFloorMaps();
  const steelMaps = makeBrushedSteelMaps();
  const cocoMaps = makeCocopeatMaps();
  const rockwoolMaps = makeRockwoolMaps();
  const asphaltMaps = makeAsphaltMaps();
  const woodMaps = makeTimberWoodMaps();
  const waterSupplyTex = makeRotatingWaterTexture();
  const waterReturnTex = makeRotatingWaterTexture();

  // =========================================================================
  // PBR PHYSICAL MATERIALS
  // =========================================================================
  const matFloor = new THREE.MeshStandardMaterial({
    map: floorMaps.map,
    normalMap: floorMaps.normalMap,
    roughness: 0.55,
    metalness: 0.08,
  });
  const matConcrete = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.78, metalness: 0.05 });
  const matTurf = new THREE.MeshStandardMaterial({ map: makeTurfTexture(), roughness: 0.94 });
  const matSteel = new THREE.MeshStandardMaterial({
    map: steelMaps.map,
    normalMap: steelMaps.normalMap,
    color: 0xd1d5db,
    roughness: 0.25,
    metalness: 0.88,
  });
  const matWoodPillar = new THREE.MeshStandardMaterial({
    map: woodMaps.map,
    normalMap: woodMaps.normalMap,
    color: 0xe6cdb0,
    roughness: 0.66,
    metalness: 0.04,
  });
  const matWoodDark = new THREE.MeshStandardMaterial({
    map: woodMaps.map,
    normalMap: woodMaps.normalMap,
    color: 0xb68459,
    roughness: 0.72,
    metalness: 0.04,
  });
  const matAnodized = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.72 });
  const matWhitePoly = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.26, clearcoat: 0.42 });

  // Blue Circulating Water Materials (Supply vs Recycled Return)
  const matWaterSupply = new THREE.MeshPhysicalMaterial({
    map: waterSupplyTex,
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.55,
    roughness: 0.06,
    transparent: true,
    opacity: 0.92,
  });
  const matWaterReturn = new THREE.MeshPhysicalMaterial({
    map: waterReturnTex,
    color: 0x0ea5e9,
    emissive: 0x0369a1,
    emissiveIntensity: 0.48,
    roughness: 0.08,
    transparent: true,
    opacity: 0.9,
  });

  // Reflective Mirror-Glass Greenhouse & Warehouse Shell (fades cleanly when camera enters!)
  const matMirrorGlass = new THREE.MeshPhysicalMaterial({
    color: 0xdbeafe,
    roughness: 0.04,
    metalness: 0.22,
    reflectivity: 1.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 2.2,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const matClearGlass = new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    roughness: 0.05,
    metalness: 0.08,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });

  const matCocopeat = new THREE.MeshStandardMaterial({
    map: cocoMaps.map,
    normalMap: cocoMaps.normalMap,
    roughness: 0.95,
  });
  const matRockwool = new THREE.MeshStandardMaterial({
    map: rockwoolMaps.map,
    normalMap: rockwoolMaps.normalMap,
    roughness: 0.92,
  });
  const matSeed = new THREE.MeshStandardMaterial({ color: 0xecc978, roughness: 0.48 });

  // Real Photographic Cucumber Material
  const matCucumber = new THREE.MeshPhysicalMaterial({
    map: realCucumberSkinTex || null,
    color: realCucumberSkinTex ? 0xffffff : 0x166534,
    roughness: 0.22,
    clearcoat: 0.82,
    clearcoatRoughness: 0.14,
  });

  // Real Photographic Botanical Alpha-Cutout Leaf Material
  const matRealLeaf = new THREE.MeshStandardMaterial({
    map: realLeafTexture || null,
    bumpMap: realLeafBump || null,
    bumpScale: 0.015,
    color: realLeafTexture ? 0xffffff : 0x15803d,
    alphaTest: 0.35,
    roughness: 0.62,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const matStem = new THREE.MeshStandardMaterial({ color: 0x3b7a37, roughness: 0.68 });
  const matTwine = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.85 });
  const matBlossom = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 });
  const matRoot = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.88 });
  const matBelt = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.78, metalness: 0.1 });
  const matAsphalt = new THREE.MeshStandardMaterial({
    map: asphaltMaps.map,
    normalMap: asphaltMaps.normalMap,
    roughness: 0.88,
  });
  const matPEPipe = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.15 });
  const matCardboard = new THREE.MeshStandardMaterial({ color: 0xd6b88d, roughness: 0.86 });

  const matCrateBrand = new THREE.MeshStandardMaterial({
    map: createWoodenCrateTexture('FRESH FROM OUR FARMS', 512, 248),
    normalMap: woodMaps.normalMap,
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughness: 0.74,
  });
  const matCrateBrandSide = new THREE.MeshStandardMaterial({
    map: createWoodenCrateTexture('FARM FRESH', 512, 322),
    normalMap: woodMaps.normalMap,
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughness: 0.74,
  });
  const matCrateTimber = new THREE.MeshStandardMaterial({
    map: woodMaps.map,
    normalMap: woodMaps.normalMap,
    color: 0xd6a670,
    roughness: 0.78,
  });
  const matCrateRim = new THREE.MeshStandardMaterial({
    map: woodMaps.map,
    color: 0x9e6a36,
    roughness: 0.84,
  });
  const matTruckBrand = new THREE.MeshStandardMaterial({
    map: createBrandTexture('#ffffff', '#c71816', 'Agrovaas', 'COLD-CHAIN FARM DISPATCH', false, 1024, 496),
    roughness: 0.26,
    clearcoat: 0.35,
  });
  const matShopBrand = new THREE.MeshStandardMaterial({
    map: createBrandTexture('#064e3b', '#ffffff', 'Agrovaas', 'FRESH FROM OUR FARMS', true, 1024, 184),
    roughness: 0.35,
  });
  const matShopWindowSeal = new THREE.MeshStandardMaterial({
    map: createBrandTexture('#ffffff', '#c71816', 'Agrovaas', 'FRESH HYDROPONIC STORE', false, 768, 254),
    roughness: 0.28,
  });
  const matGrowBagLogo = new THREE.MeshPhysicalMaterial({
    map: createGrowBagLogoTexture(),
    roughness: 0.36,
    clearcoat: 0.18,
  });
  const matShadeNet = new THREE.MeshPhysicalMaterial({
    color: 0x10b981,
    emissive: 0x047857,
    emissiveIntensity: 0.08,
    roughness: 0.85,
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const matInsectNet = new THREE.MeshPhysicalMaterial({
    color: 0xf1f5f9,
    roughness: 0.72,
    transparent: true,
    opacity: 0.38,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // =========================================================================
  // CONTORED 3D LEAF CARD & RIBBED LATHE CUCUMBER GEOMETRIES
  // =========================================================================
  function createContouredLeafCardGeometry() {
    // 6x6 subdivided plane with subtle natural botanical arch & midrib cup
    const geo = new THREE.PlaneGeometry(0.56, 0.56, 6, 6);
    // Shift pivot to bottom center (petiole stem base!)
    geo.translate(0, 0.26, 0);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      // Natural arch forward + slight V-cup along midrib
      const archZ = -0.32 * (y * y) + 0.16 * Math.abs(x);
      pos.setZ(i, archZ);
    }
    geo.computeVertexNormals();
    return geo;
  }

  function createCucumberGeometry(length = 0.37, radius = 0.052) {
    const pts = [];
    const steps = 16;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const y = (t - 0.5) * length;
      let r = Math.sin(t * Math.PI);
      r = Math.pow(r, 0.38) * radius;
      if (t > 0.82) r *= 0.8;
      pts.push(new THREE.Vector2(Math.max(0.002, r), y));
    }
    const geo = new THREE.LatheGeometry(pts, 16);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const angle = Math.atan2(z, x);
      const rib = 1 + 0.048 * Math.cos(angle * 7);
      pos.setX(i, x * rib);
      pos.setZ(i, z * rib);
    }
    geo.computeVertexNormals();
    return geo;
  }

  const geoLeafCard = createContouredLeafCardGeometry();
  const geoCucumber = createCucumberGeometry(0.37, 0.052);

  const world = new THREE.Group();
  scene.add(world);

  // =========================================================================
  // 0. CULTIVATED FARMLAND SITE + REAL SAWTOOTH ARCH POLYHOUSE (Matches Site Reference Photos!)
  // =========================================================================
  const groundApron = new THREE.Mesh(new THREE.BoxGeometry(42, 0.6, 36), matConcrete);
  groundApron.position.set(-1.0, -0.3, -1.5);
  groundApron.receiveShadow = true;
  world.add(groundApron);

  const turf = new THREE.Mesh(new THREE.BoxGeometry(40, 0.05, 34), matTurf);
  turf.position.set(-1.0, 0.025, -1.5);
  turf.receiveShadow = true;
  world.add(turf);

  // Companion foliage & fruit materials declared early so exterior farm beds can use them safely
  const matTomatoRed = new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.22, clearcoat: 0.8 });
  const matPepperGold = new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, roughness: 0.24, clearcoat: 0.72 });
  const matLettuceLeaf = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.72, side: THREE.DoubleSide });
  const matHerbLeaf = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.68, side: THREE.DoubleSide });

  // Exterior Cultivated Crop Ridges surrounding the Polyhouse (from DSC00660 / DSC00706 site photos!)
  const matSoilBed = new THREE.MeshStandardMaterial({ color: 0x7a5c3d, roughness: 0.96 });
  for (let r = 0; r < 6; r++) {
    const fz = 11.4 + r * 0.72;
    const ridgeSoil = new THREE.Mesh(new THREE.BoxGeometry(24.5, 0.14, 0.34), matSoilBed);
    ridgeSoil.position.set(-1.2, 0.1, fz);
    world.add(ridgeSoil);
    for (let x = -12.5; x <= 10.0; x += 0.95) {
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), matHerbLeaf);
      bush.scale.set(1.25, 0.65, 1.05);
      bush.position.set(x + (r % 2) * 0.3, 0.24, fz);
      world.add(bush);
    }
  }

  const plantSlab = new THREE.Mesh(new THREE.BoxGeometry(27.2, 0.14, 15.8), matFloor);
  plantSlab.position.set(-0.5, 0.09, 1.5);
  plantSlab.receiveShadow = true;
  world.add(plantSlab);

  const frontCurb = new THREE.Mesh(new THREE.BoxGeometry(27.6, 0.22, 0.32), matConcrete);
  frontCurb.position.set(-0.5, 0.12, 9.45);
  world.add(frontCurb);

  const matBark = new THREE.MeshStandardMaterial({ color: 0x4b382a, roughness: 0.94 });
  const matTreeFoliage = new THREE.MeshStandardMaterial({
    map: realTreeFoliageTex || null,
    color: realTreeFoliageTex ? 0xffffff : 0x166534,
    alphaTest: 0.35,
    roughness: 0.72,
    side: THREE.DoubleSide,
  });

  function createRealTree(scale = 1.0, isShrub = false) {
    const tGroup = new THREE.Group();
    if (!isShrub) {
      // Textured woody trunk + 3 natural forked branches
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * scale, 0.13 * scale, 1.45 * scale, 8), matBark);
      trunk.position.y = 0.72 * scale;
      trunk.castShadow = true;
      tGroup.add(trunk);

      const mulch = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55 * scale, 0.62 * scale, 0.08, 14),
        matCocopeat
      );
      mulch.position.y = 0.04;
      tGroup.add(mulch);
    }

    // Layered crossed photorealistic foliage canopy cards (looks real from every 3D angle!)
    const canopyY = isShrub ? 0.55 * scale : 1.75 * scale;
    const canopySize = (isShrub ? 1.35 : 2.35) * scale;
    [0, Math.PI / 3, (2 * Math.PI) / 3].forEach((ang, idx) => {
      const card = new THREE.Mesh(new THREE.PlaneGeometry(canopySize, canopySize), matTreeFoliage);
      card.position.set(0, canopyY + (idx % 2) * 0.08 * scale, 0);
      card.rotation.y = ang;
      card.castShadow = true;
      tGroup.add(card);
    });
    return tGroup;
  }

  // Large exterior trees placed strictly in the outer backside corners so main polyhouse bays stay open & unobstructed
  [
    { x: -15.2, z: -13.6, s: 1.2, shrub: false },
    { x: -13.4, z: -14.8, s: 1.05, shrub: false },
    { x: 14.6, z: -13.4, s: 1.15, shrub: false },
    { x: 15.8, z: -10.8, s: 1.0, shrub: false },
    { x: 14.2, z: 7.4, s: 0.72, shrub: true },
  ].forEach(({ x, z, s, shrub }) => {
    addContactShadow(world, 2.2 * s, 2.2 * s, x, 0.06, z);
    const tree = createRealTree(s, shrub);
    tree.position.set(x, 0.05, z);
    world.add(tree);
  });

  // Warm Cedar Timber Planter Beds & Perimeter Greenery (v0.02 Natural Surroundings)
  [-9.8, -3.2, 3.6, 9.8].forEach((px, pIdx) => {
    const planterBox = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.36, 0.72), matWoodDark);
    planterBox.position.set(px, 0.24, 9.65);
    planterBox.castShadow = true;
    planterBox.receiveShadow = true;
    world.add(planterBox);

    const planterSoil = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.08, 0.56), matCocopeat);
    planterSoil.position.set(px, 0.4, 9.65);
    world.add(planterSoil);

    for (let k = -1; k <= 1; k++) {
      const bush = createRealTree(0.42 + ((pIdx + Math.abs(k)) % 2) * 0.1, true);
      bush.position.set(px + k * 0.62, 0.38, 9.65);
      world.add(bush);
    }
  });

  // Helper: Spiral climbing vine + realistic 5-lobed leaves wrapping wooden pillars
  function attachClimbingVineToPillar(parent, px, pz, startY, endY, seed = 0) {
    const pts = [];
    const turns = 2.6;
    const steps = 22;
    const radius = 0.135;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const ang = seed + t * Math.PI * 2 * turns;
      const y = THREE.MathUtils.lerp(startY, endY, t);
      pts.push(new THREE.Vector3(px + Math.cos(ang) * radius, y, pz + Math.sin(ang) * radius));
    }
    const vineCurve = new THREE.CatmullRomCurve3(pts);
    const vineMesh = new THREE.Mesh(new THREE.TubeGeometry(vineCurve, 28, 0.017, 6, false), matStem);
    vineMesh.castShadow = true;
    parent.add(vineMesh);

    const leafCount = 9;
    for (let l = 1; l <= leafCount; l++) {
      const t = l / (leafCount + 1);
      const pos = vineCurve.getPoint(t);
      const ang = seed + t * Math.PI * 2 * turns;
      const leaf = new THREE.Mesh(geoLeafCard, matRealLeaf);
      const s = 0.54 + (l % 3) * 0.12;
      leaf.scale.setScalar(s);
      leaf.position.copy(pos);
      leaf.rotation.set(0.38 + (l % 2) * 0.18, ang + Math.PI * 0.4, (l % 2 === 0 ? 1 : -1) * 0.25);
      leaf.castShadow = true;
      parent.add(leaf);
    }
  }

  // Naturally-Ventilated Indian Sawtooth-Arch GI Steel Polyhouse (DSC00682, DSC00699, DSC00717, DSC00723!)
  const polyGroup = new THREE.Group();
  const mirrorPanels = [];
  const colXs = [-12.6, -7.5, -2.4, 2.7, 7.8, 12.6];
  const bayZs = [-5.8, 1.6, 9.0];

  colXs.forEach((bx) => {
    bayZs.forEach((bz, rIdx) => {
      // Concrete Plinth Pedestal + Galvanized GI Pipe Round Column
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.24, 10), matConcrete);
      plinth.position.set(bx, 0.18, bz);
      polyGroup.add(plinth);

      const giPost = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 4.35, 10), matSteel);
      giPost.position.set(bx, 2.42, bz);
      giPost.castShadow = true;
      polyGroup.add(giPost);

      // Sloped / Battered Perimeter GI Wall Braces + Mid-Height Tie Arms on Front & Rear Aprons (DSC00715 / DSC00717!)
      if (rIdx === 2) {
        const slopeOut = new THREE.CatmullRomCurve3([
          new THREE.Vector3(bx, 4.55, 9.0),
          new THREE.Vector3(bx, 0.16, 10.25),
        ]);
        const slopePost = new THREE.Mesh(new THREE.TubeGeometry(slopeOut, 4, 0.052, 8, false), matSteel);
        slopePost.castShadow = true;
        polyGroup.add(slopePost);

        const midTie = new THREE.CatmullRomCurve3([
          new THREE.Vector3(bx, 2.38, 9.0),
          new THREE.Vector3(bx, 2.38, 9.62),
        ]);
        polyGroup.add(new THREE.Mesh(new THREE.TubeGeometry(midTie, 2, 0.036, 6, false), matSteel));
      }
      if (rIdx === 0) {
        const slopeBack = new THREE.CatmullRomCurve3([
          new THREE.Vector3(bx, 4.55, -5.8),
          new THREE.Vector3(bx, 0.16, -6.95),
        ]);
        const slopePost = new THREE.Mesh(new THREE.TubeGeometry(slopeBack, 4, 0.052, 8, false), matSteel);
        polyGroup.add(slopePost);

        const midTieBack = new THREE.CatmullRomCurve3([
          new THREE.Vector3(bx, 2.38, -5.8),
          new THREE.Vector3(bx, 2.38, -6.37),
        ]);
        polyGroup.add(new THREE.Mesh(new THREE.TubeGeometry(midTieBack, 2, 0.036, 6, false), matSteel));
      }
    });

    // Horizontal Galvanized GI Tie Chords + Corner Knee Braces
    const tieChord = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 14.9, 8), matSteel);
    tieChord.rotation.x = Math.PI / 2;
    tieChord.position.set(bx, 4.55, 1.6);
    polyGroup.add(tieChord);

    // 2 Multi-Bay Curved Sawtooth Gothic-Arch Roof Trusses + Top Vent Monitor per Column (DSC00699/700!)
    [[-5.8, 1.6], [1.6, 9.0]].forEach(([zStart, zEnd]) => {
      const zMid = (zStart + zEnd) * 0.5;
      // Left sweeping curved arch up to ridge peak
      const archCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(bx, 4.58, zStart),
        new THREE.Vector3(bx, 5.55, zStart + 1.9),
        new THREE.Vector3(bx, 6.25, zMid + 0.35),
      ]);
      polyGroup.add(new THREE.Mesh(new THREE.TubeGeometry(archCurve, 12, 0.044, 7, false), matSteel));

      // Right curved slope descending from vent monitor sill to next gutter
      const archDrop = new THREE.CatmullRomCurve3([
        new THREE.Vector3(bx, 5.65, zMid + 0.35),
        new THREE.Vector3(bx, 5.25, zMid + 2.1),
        new THREE.Vector3(bx, 4.58, zEnd),
      ]);
      polyGroup.add(new THREE.Mesh(new THREE.TubeGeometry(archDrop, 12, 0.044, 7, false), matSteel));

      // Vertical vent strut & zig-zag diagonal truss web struts (DSC00699!)
      const ventPost = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.62, 6), matSteel);
      ventPost.position.set(bx, 5.95, zMid + 0.35);
      polyGroup.add(ventPost);

      const kingTie = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.15, 6), matSteel);
      kingTie.position.set(bx, 5.12, zMid + 0.35);
      polyGroup.add(kingTie);

      const diagL1 = new THREE.CatmullRomCurve3([
        new THREE.Vector3(bx, 4.58, zStart + 1.55),
        new THREE.Vector3(bx, 5.45, zStart + 1.88),
      ]);
      polyGroup.add(new THREE.Mesh(new THREE.TubeGeometry(diagL1, 2, 0.024, 6, false), matSteel));
      const diagL2 = new THREE.CatmullRomCurve3([
        new THREE.Vector3(bx, 5.45, zStart + 1.88),
        new THREE.Vector3(bx, 4.58, zMid + 0.35),
      ]);
      polyGroup.add(new THREE.Mesh(new THREE.TubeGeometry(diagL2, 2, 0.024, 6, false), matSteel));
      const diagR1 = new THREE.CatmullRomCurve3([
        new THREE.Vector3(bx, 4.58, zMid + 0.35),
        new THREE.Vector3(bx, 5.22, zMid + 2.05),
      ]);
      polyGroup.add(new THREE.Mesh(new THREE.TubeGeometry(diagR1, 2, 0.024, 6, false), matSteel));
    });
  });

  // Horizontal GI Purlin Rails along Sloped Front & Rear Perimeter Walls (DSC00717!)
  [9.95, -6.68].forEach((rz) => {
    const lowerRail = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 25.5, 8), matSteel);
    lowerRail.rotation.z = Math.PI / 2;
    lowerRail.position.set(0, 0.78, rz);
    polyGroup.add(lowerRail);
  });

  // Longitudinal Galvanized Purlins, Valley Gutters & Ridge Vent Pipes along Length of Bays
  [-5.8, 1.6, 9.0].forEach((pz) => {
    const gutterPipe = new THREE.Mesh(new THREE.BoxGeometry(25.6, 0.14, 0.2), matSteel);
    gutterPipe.position.set(0, 4.58, pz);
    polyGroup.add(gutterPipe);
  });
  [-1.75, 5.65].forEach((rz) => {
    const ridgePipe = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 25.5, 8), matSteel);
    ridgePipe.rotation.z = Math.PI / 2;
    ridgePipe.position.set(0, 6.24, rz);
    polyGroup.add(ridgePipe);
  });

  // Translucent White Skirt + Sloped White Insect-Net Apron Walls (DSC00682, DSC00701, DSC00717!)
  const frontSkirt = new THREE.Mesh(new THREE.BoxGeometry(25.6, 0.65, 0.08), matWhitePoly);
  frontSkirt.position.set(0, 0.42, 10.12);
  polyGroup.add(frontSkirt);
  mirrorPanels.push(frontSkirt);

  const frontInsectNet = new THREE.Mesh(new THREE.PlaneGeometry(25.4, 4.25), matInsectNet);
  frontInsectNet.position.set(0, 2.55, 9.52);
  frontInsectNet.rotation.x = 0.26;
  polyGroup.add(frontInsectNet);
  mirrorPanels.push(frontInsectNet);

  const eastSkirt = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.65, 15.2), matWhitePoly);
  eastSkirt.position.set(12.6, 0.42, 1.6);
  polyGroup.add(eastSkirt);
  mirrorPanels.push(eastSkirt);

  const eastInsectNet = new THREE.Mesh(new THREE.PlaneGeometry(15.0, 4.25), matInsectNet);
  eastInsectNet.position.set(12.6, 2.52, 1.6);
  eastInsectNet.rotation.y = Math.PI / 2;
  polyGroup.add(eastInsectNet);
  mirrorPanels.push(eastInsectNet);

  // Translucent Roof UV Poly-Film Arches + Signature Interior Green 50% Shade-Net Canopy (DSC00719..DSC00726!)
  [[-2.1, 0.22], [5.3, 0.22]].forEach(([cz, tilt]) => {
    const polyRoof = new THREE.Mesh(new THREE.PlaneGeometry(25.3, 7.6), matMirrorGlass);
    polyRoof.position.set(0, 5.42, cz);
    polyRoof.rotation.x = -Math.PI / 2 + tilt;
    polyGroup.add(polyRoof);
    mirrorPanels.push(polyRoof);
  });

  const greenShadeNet = new THREE.Mesh(new THREE.PlaneGeometry(25.0, 14.5), matShadeNet);
  greenShadeNet.position.set(0, 4.35, 1.6);
  greenShadeNet.rotation.x = -Math.PI / 2;
  polyGroup.add(greenShadeNet);
  mirrorPanels.push(greenShadeNet);

  // Entry Insect-Net Airlock Vestibule at Rear/West Corner (transparent glazed frame + aluminum trim)
  const anteroomFrame = new THREE.Group();
  anteroomFrame.position.set(-11.35, 1.4, -4.4);
  const anteroomShell = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.5, 2.4), matClearGlass);
  anteroomFrame.add(anteroomShell);
  const anteroomRoof = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.08, 2.5), matSteel);
  anteroomRoof.position.y = 1.28;
  anteroomFrame.add(anteroomRoof);
  const anteroomDoor = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.1, 1.05), matAnodized);
  anteroomDoor.position.set(1.11, -0.15, 0);
  anteroomFrame.add(anteroomDoor);
  polyGroup.add(anteroomFrame);
  mirrorPanels.push(anteroomShell);

  // Detailed Galvanized Polyhouse Circulation & Exhaust Fans with Circular Blades + Mounting Strut
  [-2.2, 5.0].forEach((fz) => {
    const fanUnit = new THREE.Group();
    fanUnit.position.set(-12.68, 2.15, fz);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.92, 0.92), matSteel);
    fanUnit.add(frame);

    const shroud = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.22, 18), matAnodized);
    shroud.rotation.z = Math.PI / 2;
    fanUnit.add(shroud);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.24, 12), matSteel);
    hub.rotation.z = Math.PI / 2;
    fanUnit.add(hub);

    const legPost = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 2.15, 8), matSteel);
    legPost.position.set(0.04, -1.08, 0);
    fanUnit.add(legPost);

    polyGroup.add(fanUnit);
  });

  world.add(polyGroup);

  // =========================================================================
  // 1. STAGE 1 — PRECISION SEED-PIERCING & SEEDING NURSERY BAYS (3 Active Stations)
  // =========================================================================
  const nurseryGroup = new THREE.Group();
  nurseryGroup.position.set(-9.5, 0.16, 5.1);
  world.add(nurseryGroup);

  const sprouts = [];
  const seederRigs = [];

  function buildSeedingStation(offsetX, offsetZ, phaseShift = 0) {
    const station = new THREE.Group();
    station.position.set(offsetX, 0, offsetZ);
    nurseryGroup.add(station);
    addContactShadow(station, 4.3, 2.35, 0, 0.01, 0);

    const benchTop = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.1, 1.92), matSteel);
    benchTop.position.set(0, 0.86, 0);
    benchTop.castShadow = true;
    benchTop.receiveShadow = true;
    station.add(benchTop);

    [[-1.75, -0.78], [1.75, -0.78], [-1.75, 0.78], [1.75, 0.78]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.86, 0.08), matAnodized);
      leg.position.set(lx, 0.43, lz);
      leg.castShadow = true;
      station.add(leg);
    });

    const tray = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.14, 1.48), matAnodized);
    tray.position.set(0, 0.98, 0);
    tray.castShadow = true;
    station.add(tray);

    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 6; c++) {
        const px = -1.25 + c * 0.5;
        const pz = -0.44 + r * 0.44;
        const plug = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.095, 0.14, 12), matCocopeat);
        plug.position.set(px, 1.09, pz);
        plug.castShadow = true;
        station.add(plug);

        const dripPin = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.1, 6), matPEPipe);
        dripPin.position.set(px + 0.07, 1.14, pz - 0.06);
        station.add(dripPin);

        const sprout = new THREE.Group();
        sprout.position.set(px, 1.16, pz);
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.013, 0.18, 6), matStem);
        stem.position.y = 0.08;
        sprout.add(stem);

        const cLeaf1 = new THREE.Mesh(geoLeafCard, matRealLeaf);
        cLeaf1.scale.setScalar(0.28);
        cLeaf1.position.set(0.01, 0.16, 0);
        cLeaf1.rotation.set(1.1, 0, -0.35);
        sprout.add(cLeaf1);

        const cLeaf2 = new THREE.Mesh(geoLeafCard, matRealLeaf);
        cLeaf2.scale.setScalar(0.28);
        cLeaf2.position.set(-0.01, 0.16, 0);
        cLeaf2.rotation.set(1.1, Math.PI, 0.35);
        sprout.add(cLeaf2);

        const maturity = 0.46 + (5 - c) * 0.11;
        sprout.scale.setScalar(maturity);
        station.add(sprout);
        sprouts.push({ group: sprout, phase: r * 1.1 + c * 0.7 + phaseShift });
      }
    }

    [-0.84, 0.84].forEach((rz) => {
      const gantryRail = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.06, 0.06), matAnodized);
      gantryRail.position.set(0, 1.62, rz);
      station.add(gantryRail);
    });

    const carriage = new THREE.Group();
    carriage.position.set(0, 1.68, 0);
    const crossBar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 1.76), matSteel);
    crossBar.castShadow = true;
    carriage.add(crossBar);
    const nozzleHead = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.02, 0.22, 12), matAnodized);
    nozzleHead.position.set(0, -0.15, 0);
    carriage.add(nozzleHead);
    // Stainless piercing pin tip extending into plug during drop cycle
    const piercePin = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.004, 0.12, 8), matSteel);
    piercePin.position.set(0, -0.28, 0);
    carriage.add(piercePin);
    station.add(carriage);

    const dropSeed = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), matSeed);
    dropSeed.scale.set(1, 1.6, 0.6);
    station.add(dropSeed);

    seederRigs.push({ carriage, dropSeed, piercePin, phaseShift });
  }

  // Center main bay + Left bay + Right bay running synchronized seed-piercing & seeding!
  buildSeedingStation(0, -2.3, 0.0);   // Right-rear bay (x: -9.5, z: 2.8)
  buildSeedingStation(0, 0.0, 0.35);   // Center main bay (x: -9.5, z: 5.1)
  buildSeedingStation(0, 2.3, 0.7);    // Left-front bay (x: -9.5, z: 7.4)

  // =========================================================================
  // 2. STAGE 2 — RO WATER RECYCLING PLANT, ROCKWOOL GUTTERS & REAL CUCUMBER VINES
  // =========================================================================
  const growGroup = new THREE.Group();
  growGroup.position.set(-2.0, 0.16, 1.2);
  world.add(growGroup);

  // 3-Stage Water Recycling Skids: [1] Raw RO Tank, [2] UV + Bio-Filter Return Tank, [3] IoT Nutrient Mix Tank
  const tankPositions = [
    { x: -4.4, z: -2.85, r: 0.44, waterMat: matWaterSupply },
    { x: -3.3, z: -2.85, r: 0.44, waterMat: matWaterSupply },
    { x: -2.15, z: -2.85, r: 0.36, waterMat: matWaterReturn }, // UV + Bio-Filter Recycling Chamber
  ];
  tankPositions.forEach((tk, idx) => {
    addContactShadow(growGroup, 1.3, 1.3, tk.x, 0.01, tk.z);
    const tankBase = new THREE.Mesh(new THREE.CylinderGeometry(tk.r + 0.02, tk.r + 0.04, 0.18, 24), matAnodized);
    tankBase.position.set(tk.x, 0.09, tk.z);
    growGroup.add(tankBase);
    const tankGlass = new THREE.Mesh(new THREE.CylinderGeometry(tk.r, tk.r, 1.85, 24), matClearGlass);
    tankGlass.position.set(tk.x, 1.1, tk.z);
    growGroup.add(tankGlass);
    const tankWater = new THREE.Mesh(new THREE.CylinderGeometry(tk.r - 0.05, tk.r - 0.05, 1.4, 20), tk.waterMat);
    tankWater.position.set(tk.x, 0.9, tk.z);
    growGroup.add(tankWater);
    const tankDome = new THREE.Mesh(new THREE.CylinderGeometry(tk.r + 0.02, tk.r + 0.02, 0.12, 24), matSteel);
    tankDome.position.set(tk.x, 2.08, tk.z);
    growGroup.add(tankDome);

    if (idx === 1) {
      const iotCabinet = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.2), matAnodized);
      iotCabinet.position.set(tk.x + 0.56, 1.35, tk.z);
      growGroup.add(iotCabinet);
      const lcd = new THREE.Mesh(
        new THREE.PlaneGeometry(0.32, 0.22),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
      );
      lcd.position.set(tk.x + 0.56, 1.38, tk.z + 0.11);
      growGroup.add(lcd);
    }
  });

  // Spinning Flow-Meter Impellers inside transparent pump housings
  const flowTurbines = [];
  [[-3.85, 0.45, -2.35], [2.85, 0.45, -2.35]].forEach(([fx, fy, fz]) => {
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.22, 16), matClearGlass);
    housing.position.set(fx, fy, fz);
    growGroup.add(housing);
    const turbine = new THREE.Group();
    turbine.position.set(fx, fy, fz);
    for (let b = 0; b < 4; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.02), matWaterSupply);
      blade.rotation.y = (b * Math.PI) / 4;
      turbine.add(blade);
    }
    growGroup.add(turbine);
    flowTurbines.push(turbine);
  });

  // INSTAGRAM-STYLE RAISED GALVANIZED BENCH SYSTEM + DENSE WHITE AGROVAAS GROW-BAGS ACROSS THE ENTIRE POLYHOUSE!
  const leafMeshes = [];
  const bagGeo = new THREE.BoxGeometry(0.34, 0.28, 0.28);
  const bagMaterials = [matWhitePoly, matWhitePoly, matCocopeat, matWhitePoly, matGrowBagLogo, matGrowBagLogo];
  const instStemGeo = new THREE.CylinderGeometry(0.015, 0.019, 0.88, 6);
  const instCucGeo = createCucumberGeometry(0.28, 0.042);

  // Define all raised bench rows spanning Central Hall, Rear Hall, Front Corridor & East Wing (world coords relative to growGroup -2.0, 0.16, 1.2)
  const growBagBenches = [
    // Main Central Cultivation Hall (5 parallel raised bench tables — Instagram post corridor look!)
    { xStart: -3.5, xEnd: 4.1, z: -1.55, count: 13 },
    { xStart: -3.5, xEnd: 4.1, z: -0.55, count: 13 },
    { xStart: -3.5, xEnd: 4.1, z: 0.45, count: 13 },
    { xStart: -3.5, xEnd: 4.1, z: 1.45, count: 13 },
    { xStart: -3.5, xEnd: 4.1, z: 2.45, count: 13 },
    // Rear-West & Center Extension Benches (behind RO tanks & nursery)
    { xStart: -8.6, xEnd: 2.6, z: -4.75, count: 17 },
    { xStart: -8.6, xEnd: 2.6, z: -3.85, count: 17 },
    // Front-Center Corridor Benches beside Nursery Bay
    { xStart: -3.2, xEnd: 4.0, z: 3.65, count: 12 },
    { xStart: -3.2, xEnd: 4.0, z: 4.75, count: 12 },
    // East-Front Wing Benches (uniform full-floor Agrovaas grow-bag coverage!)
    { xStart: 8.1, xEnd: 13.4, z: 2.2, count: 9 },
    { xStart: 8.1, xEnd: 13.4, z: 3.4, count: 9 },
    { xStart: 8.1, xEnd: 13.4, z: 4.6, count: 9 },
    { xStart: 8.1, xEnd: 13.4, z: 5.8, count: 9 },
  ];

  const bagPlacements = [];
  growBagBenches.forEach((b) => {
    const len = b.xEnd - b.xStart;
    const midX = (b.xStart + b.xEnd) * 0.5;
    addContactShadow(growGroup, len + 0.3, 0.52, midX, 0.01, b.z);

    // Raised galvanized steel bench deck + edge rails + drain tray
    const benchDeck = new THREE.Mesh(new THREE.BoxGeometry(len, 0.07, 0.42), matSteel);
    benchDeck.position.set(midX, 0.62, b.z);
    benchDeck.castShadow = true;
    benchDeck.receiveShadow = true;
    growGroup.add(benchDeck);

    // Thin low support wire & black PE drip pipe at photo-accurate crop height (y = 1.48m max — no giant 3.5m sky poles!)
    const dripLine = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, len - 0.1, 8), matPEPipe);
    dripLine.rotation.z = Math.PI / 2;
    dripLine.position.set(midX, 0.81, b.z + 0.12);
    growGroup.add(dripLine);

    const lowWire = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, len - 0.1, 6), matSteel);
    lowWire.rotation.z = Math.PI / 2;
    lowWire.position.set(midX, 1.48, b.z);
    growGroup.add(lowWire);

    const legCount = Math.max(2, Math.round(len / 2.6) + 1);
    for (let li = 0; li < legCount; li++) {
      const lx = b.xStart + (li / (legCount - 1)) * len;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.62, 8), matSteel);
      leg.position.set(lx, 0.31, b.z);
      growGroup.add(leg);
      const railPost = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.9, 6), matSteel);
      railPost.position.set(lx, 1.07, b.z);
      growGroup.add(railPost);
    }

    for (let p = 0; p < b.count; p++) {
      const vx = b.xStart + 0.25 + (p / Math.max(1, b.count - 1)) * (len - 0.5);
      bagPlacements.push({ x: vx, z: b.z, seed: bagPlacements.length });
    }
  });

  // Render all 159 white Agrovaas grow-bags + natural-height ~0.95m plants cleanly via 4 GPU InstancedMeshes!
  const totalBags = bagPlacements.length;
  const leavesPerPlant = 7;
  const fruitsPerPlant = 2;
  const instBags = new THREE.InstancedMesh(bagGeo, bagMaterials, totalBags);
  instBags.castShadow = true;
  instBags.receiveShadow = true;
  const instStems = new THREE.InstancedMesh(instStemGeo, matStem, totalBags);
  instStems.castShadow = true;
  const instLeaves = new THREE.InstancedMesh(geoLeafCard, matRealLeaf, totalBags * leavesPerPlant);
  instLeaves.castShadow = true;
  const instFruits = new THREE.InstancedMesh(instCucGeo, matCucumber, totalBags * fruitsPerPlant);
  instFruits.castShadow = true;

  const dummy = new THREE.Object3D();
  bagPlacements.forEach((bp, i) => {
    const rotJitter = ((bp.seed % 5) - 2) * 0.03;
    // White Agrovaas Grow-Bag sitting directly on galvanized bench deck (y = 0.655 + 0.14 = 0.795)
    dummy.position.set(bp.x, 0.795, bp.z);
    dummy.rotation.set(0, rotJitter, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    instBags.setMatrixAt(i, dummy.matrix);

    // Compact realistic stem (~0.88m tall from bag top -> ~1.7m overall height)
    const plantScale = 0.92 + (bp.seed % 3) * 0.09;
    dummy.position.set(bp.x, 0.92 + 0.44 * plantScale, bp.z);
    dummy.rotation.set(((bp.seed % 3) - 1) * 0.04, rotJitter, ((bp.seed % 4) - 1.5) * 0.03);
    dummy.scale.set(1, plantScale, 1);
    dummy.updateMatrix();
    instStems.setMatrixAt(i, dummy.matrix);

    // 7 natural helical 5-lobed cucumber leaves clustered densely within ~0.2m..0.85m canopy
    for (let l = 0; l < leavesPerPlant; l++) {
      const ly = 1.06 + (l / leavesPerPlant) * 0.66 * plantScale;
      const yaw = l * 2.15 + bp.seed * 0.7;
      const dirX = Math.cos(yaw);
      const dirZ = Math.sin(yaw);
      dummy.position.set(bp.x + dirX * 0.11, ly, bp.z + dirZ * 0.11);
      dummy.rotation.set(0.95 + (l % 2) * 0.16, Math.atan2(dirX, dirZ), 0, 'YXZ');
      const ls = 0.76 - (l > 4 ? (l - 4) * 0.12 : 0);
      dummy.scale.setScalar(ls);
      dummy.updateMatrix();
      instLeaves.setMatrixAt(i * leavesPerPlant + l, dummy.matrix);
    }

    // 2 natural mid-canopy English cucumbers per plant
    for (let f = 0; f < fruitsPerPlant; f++) {
      dummy.position.set(bp.x + (f === 0 ? -0.08 : 0.08), 1.18 + f * 0.24, bp.z + 0.05);
      dummy.rotation.set(0, 0, f === 0 ? 0.07 : -0.07);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      instFruits.setMatrixAt(i * fruitsPerPlant + f, dummy.matrix);
    }
  });
  instBags.instanceMatrix.needsUpdate = true;
  instStems.instanceMatrix.needsUpdate = true;
  instLeaves.instanceMatrix.needsUpdate = true;
  instFruits.instanceMatrix.needsUpdate = true;
  growGroup.add(instBags, instStems, instLeaves, instFruits);

  // =========================================================================
  // MULTI-CROP HYDROPONIC COMPANION BAYS (v0.02 Vibrant Diversity: Lettuce, Cherry Tomatoes, Bell Peppers & Strawberries)
  // =========================================================================

  // B. Compact Strawberry & Herb Accent Towers kept neatly near Nursery Walkway (East/Center wings already full of Agrovaas grow-bag benches!)
  [[4.55, 4.7], [5.45, 4.7]].forEach(([tx, tz]) => {
    addContactShadow(growGroup, 0.85, 0.85, tx, 0.01, tz);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.28, 14), matAnodized);
    pot.position.set(tx, 0.14, tz);
    growGroup.add(pot);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 1.45, 14), matWhitePoly);
    col.position.set(tx, 0.96, tz);
    col.castShadow = true;
    growGroup.add(col);
    for (let tier = 0; tier < 3; tier++) {
      const ty = 0.65 + tier * 0.34;
      for (let slot = 0; slot < 4; slot++) {
        const ang = (slot / 4) * Math.PI * 2 + tier * 0.6;
        const leaf = new THREE.Mesh(geoLeafCard, matHerbLeaf);
        leaf.scale.setScalar(0.32);
        leaf.position.set(tx + Math.cos(ang) * 0.15, ty, tz + Math.sin(ang) * 0.15);
        leaf.rotation.set(1.05, ang, 0);
        growGroup.add(leaf);
        if ((tier + slot) % 2 === 0) {
          const berry = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.05, 8), matTomatoRed);
          berry.position.set(tx + Math.cos(ang) * 0.22, ty - 0.04, tz + Math.sin(ang) * 0.22);
          berry.rotation.x = Math.PI;
          growGroup.add(berry);
        }
      }
    }
  });

  // Backside corner trees strictly behind polyhouse & dispatch road
  [
    { x: -13.6, z: -12.6, s: 1.2, shrub: false },
    { x: -9.8, z: -14.2, s: 0.95, shrub: true },
    { x: 13.8, z: -12.6, s: 1.15, shrub: false },
    { x: 14.8, z: -9.5, s: 0.95, shrub: true },
  ].forEach(({ x, z, s, shrub }) => {
    addContactShadow(world, 2.0 * s, 2.0 * s, x, 0.06, z);
    const backTree = createRealTree(s, shrub);
    backTree.position.set(x, 0.05, z);
    world.add(backTree);
  });

  // =========================================================================
  // 360° CLOSED-LOOP WATER RECYCLING PLUMBING (Supply -> Gutters -> Return -> UV -> RO)
  // =========================================================================
  // 1. Supply Manifold Curve (Blue RO + Nutrients from Tanks to Gutters)
  const supplyCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-5.3, 0.45, -1.65), // From RO Mix Tank
    new THREE.Vector3(-5.85, 0.45, -1.2), // Through Pump/Turbine
    new THREE.Vector3(-4.85, 0.72, -0.45), // Along West Supply Header
    new THREE.Vector3(-4.85, 0.72, 0.65),
    new THREE.Vector3(-4.85, 0.72, 1.75),
    new THREE.Vector3(-4.85, 0.72, 2.85), // Feeds all 4 NFT rows!
  ]);
  world.add(new THREE.Mesh(new THREE.TubeGeometry(supplyCurve, 64, 0.085, 10, false), matClearGlass));
  world.add(new THREE.Mesh(new THREE.TubeGeometry(supplyCurve, 64, 0.055, 8, false), matWaterSupply));

  // 2. Drainage Return & UV Recycling Loop Curve (Collects runoff from east ends of gutters -> loops back to UV & RO Tank!)
  const returnLoopCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.85, 0.56, 2.85),  // Drain collect row 4
    new THREE.Vector3(0.85, 0.52, 1.75),  // Drain collect row 3
    new THREE.Vector3(0.85, 0.48, 0.65),  // Drain collect row 2
    new THREE.Vector3(0.85, 0.44, -0.45), // Drain collect row 1
    new THREE.Vector3(0.85, 0.36, -1.55), // East Return Sump
    new THREE.Vector3(-1.4, 0.36, -1.65), // Return Pipe along North Wall
    new THREE.Vector3(-4.15, 0.45, -1.65), // Enters UV Bio-Filter Tank
    new THREE.Vector3(-5.3, 1.25, -1.65),  // Recirculated back into RO Mix Tank!
  ]);
  world.add(new THREE.Mesh(new THREE.TubeGeometry(returnLoopCurve, 90, 0.09, 10, false), matClearGlass));
  world.add(new THREE.Mesh(new THREE.TubeGeometry(returnLoopCurve, 90, 0.058, 8, false), matWaterReturn));

  // Process Pipeline linking Stage 1 -> Stage 2 -> Stage 3 -> Stage 4 (fades cleanly when zoomed into stations!)
  const matProcessPipeGlass = matClearGlass.clone();
  const matProcessPipeWater = matWaterSupply.clone();
  const processPipeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-8.5, 0.22, 4.8),  // Exits Nursery Bay
    new THREE.Vector3(-8.5, 0.16, 3.75), // Drops cleanly to front service corridor
    new THREE.Vector3(-4.85, 0.16, 3.75), // Links cleanly to West NFT Header
    new THREE.Vector3(1.15, 0.16, 3.75),  // Continues along front walkway outside gutters
    new THREE.Vector3(4.5, 0.16, 3.5),    // Approaches Harvest Conveyor from front end
    new THREE.Vector3(4.5, 0.24, 2.65),   // Feeds into Conveyor base cleanly
    new THREE.Vector3(5.6, 0.16, 2.4),    // Skirts beside conveyor outside legs
    new THREE.Vector3(5.8, 0.16, -3.4),   // Enters Clean-Room Packhouse
    new THREE.Vector3(7.8, 0.24, -3.4),
  ]);
  const processPipeOuter = new THREE.Mesh(new THREE.TubeGeometry(processPipeCurve, 90, 0.068, 10, false), matProcessPipeGlass);
  const processPipeInner = new THREE.Mesh(new THREE.TubeGeometry(processPipeCurve, 90, 0.042, 8, false), matProcessPipeWater);
  world.add(processPipeOuter);
  world.add(processPipeInner);

  // =========================================================================
  // 3. STAGE 3 — HARVEST & OPTICAL GRADING CONVEYOR (x: 4.5, z: 0.4)
  // =========================================================================
  const harvestGroup = new THREE.Group();
  harvestGroup.position.set(4.5, 0.16, 0.4);
  world.add(harvestGroup);
  addContactShadow(harvestGroup, 1.5, 7.1, 0, 0.01, -0.5);

  const convFrame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.16, 6.8), matSteel);
  convFrame.position.set(0, 0.86, -0.5);
  convFrame.castShadow = true;
  harvestGroup.add(convFrame);

  [-0.54, 0.54].forEach((gx) => {
    const guide = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 6.75), matSteel);
    guide.position.set(gx, 0.99, -0.5);
    harvestGroup.add(guide);
  });

  const convBelt = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.04, 6.72), matBelt);
  convBelt.position.set(0, 0.95, -0.5);
  convBelt.receiveShadow = true;
  harvestGroup.add(convBelt);

  [-3.4, -1.5, 0.5, 2.4].forEach((cz) => {
    [-0.46, 0.46].forEach((cx) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.86, 10), matAnodized);
      leg.position.set(cx, 0.43, cz);
      harvestGroup.add(leg);
    });
  });

  // Optical Vision-Inspection Tunnel with Signature Emerald Laser Scan Curtain
  const scannerGroup = new THREE.Group();
  scannerGroup.position.set(0, 0.95, 0.35);
  const hoodL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.98, 0.65), matSteel);
  hoodL.position.set(-0.56, 0.48, 0);
  scannerGroup.add(hoodL);
  const hoodR = hoodL.clone();
  hoodR.position.set(0.56, 0.48, 0);
  scannerGroup.add(hoodR);
  const hoodTop = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.24, 0.72), matAnodized);
  hoodTop.position.set(0, 0.98, 0);
  scannerGroup.add(hoodTop);

  const laserCurtain = new THREE.Mesh(
    new THREE.PlaneGeometry(0.84, 0.68),
    new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.34, side: THREE.DoubleSide })
  );
  laserCurtain.position.set(0, 0.44, 0);
  scannerGroup.add(laserCurtain);

  const laserLine = new THREE.Mesh(
    new THREE.PlaneGeometry(0.84, 0.03),
    new THREE.MeshBasicMaterial({ color: 0x6ee7b7, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
  );
  laserLine.rotation.x = Math.PI / 2;
  laserLine.position.set(0, 0.14, 0);
  scannerGroup.add(laserLine);
  harvestGroup.add(scannerGroup);

  const beltCucumbers = [];
  for (let i = 0; i < 7; i++) {
    const cuc = new THREE.Mesh(geoCucumber, matCucumber);
    cuc.rotation.z = Math.PI / 2;
    cuc.rotation.y = (i % 3 - 1) * 0.12;
    cuc.position.set((i % 2 === 0 ? -0.14 : 0.14), 1.03, 2.5 - i * 0.85);
    cuc.castShadow = true;
    harvestGroup.add(cuc);
    beltCucumbers.push({ mesh: cuc, offset: i / 7 });
  }

  // =========================================================================
  // 4. STAGE 4 — CLEAN-ROOM PACKAGING & MIRROR-GLASS WAREHOUSE (x: 7.8, z: -3.4)
  // =========================================================================
  const packGroup = new THREE.Group();
  packGroup.position.set(7.8, 0.16, -3.4);
  world.add(packGroup);
  addContactShadow(packGroup, 6.7, 4.9, 0, 0.01, 0);

  const cleanSlab = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.16, 4.4), matWhitePoly);
  cleanSlab.position.set(0, 0.08, 0);
  cleanSlab.receiveShadow = true;
  packGroup.add(cleanSlab);

  [[-3.0, -2.1], [3.0, -2.1], [-3.0, 2.1], [3.0, 2.1]].forEach(([px, pz]) => {
    const corner = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.8, 0.14), matAnodized);
    corner.position.set(px, 1.5, pz);
    packGroup.add(corner);
  });

  const cleanWalls = [];
  const wallBack = new THREE.Mesh(new THREE.BoxGeometry(5.9, 2.65, 0.06), matMirrorGlass);
  wallBack.position.set(0, 1.48, -2.1);
  packGroup.add(wallBack);
  cleanWalls.push(wallBack);

  const wallRight = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.65, 4.1), matMirrorGlass);
  wallRight.position.set(2.98, 1.48, 0);
  packGroup.add(wallRight);
  cleanWalls.push(wallRight);

  const wallFront = new THREE.Mesh(new THREE.BoxGeometry(4.1, 2.65, 0.06), matMirrorGlass);
  wallFront.position.set(0.9, 1.48, 2.1);
  packGroup.add(wallFront);
  cleanWalls.push(wallFront);

  const cleanRoof = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.14, 4.4), matWhitePoly);
  cleanRoof.position.set(0, 2.9, 0);
  cleanRoof.castShadow = true;
  packGroup.add(cleanRoof);

  const chiller = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.68, 1.15), matSteel);
  chiller.position.set(1.25, 3.3, -0.35);
  chiller.castShadow = true;
  packGroup.add(chiller);

  const packBench = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.82, 1.4), matSteel);
  packBench.position.set(-0.6, 0.56, 0.1);
  packBench.castShadow = true;
  packGroup.add(packBench);

  function createPackedCrate() {
    const g = new THREE.Group();
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.32, 0.52),
      [matCrateBrandSide, matCrateBrandSide, matCrateRim, matCrateRim, matCrateBrand, matCrateBrand]
    );
    box.castShadow = true;
    g.add(box);

    // 4 Real Raised Vertical Wooden Corner Posts + Top/Bottom Collar Rails for genuine 3D crate relief!
    [[-0.33, -0.25], [0.33, -0.25], [-0.33, 0.25], [0.33, 0.25]].forEach(([px, pz]) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.34, 0.055), matCrateTimber);
      post.position.set(px, 0, pz);
      post.castShadow = true;
      g.add(post);
    });
    [-0.145, 0.145].forEach((ry) => {
      [-0.255, 0.255].forEach((rz) => {
        const railFB = new THREE.Mesh(new THREE.BoxGeometry(0.71, 0.036, 0.025), matCrateTimber);
        railFB.position.set(0, ry, rz);
        g.add(railFB);
      });
      [-0.345, 0.345].forEach((rx) => {
        const railLR = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.036, 0.54), matCrateTimber);
        railLR.position.set(rx, ry, 0);
        g.add(railLR);
      });
    });

    for (let k = -1; k <= 1; k++) {
      const c = new THREE.Mesh(geoCucumber, matCucumber);
      c.rotation.z = Math.PI / 2;
      c.position.set(0, 0.18, k * 0.12);
      g.add(c);
    }
    return g;
  }

  [[-1.25, 1.14, 0.1], [-0.4, 1.14, 0.1], [0.45, 1.14, 0.1]].forEach(([cx, cy, cz]) => {
    const crate = createPackedCrate();
    crate.position.set(cx, cy, cz);
    packGroup.add(crate);
  });

  [[1.7, 0.44, 0.6], [1.7, 0.84, 0.6], [1.7, 0.44, -0.38], [1.7, 0.84, -0.38]].forEach(([cx, cy, cz]) => {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 0.38, 0.54),
      [matCrateBrandSide, matCrateBrandSide, matCrateTimber, matCrateTimber, matCrateBrand, matCrateBrand]
    );
    box.position.set(cx, cy, cz);
    box.castShadow = true;
    packGroup.add(box);
  });

  const euroPallet = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.12, 1.65), matCrateTimber);
  euroPallet.position.set(1.7, 0.22, 0.1);
  packGroup.add(euroPallet);

  // =========================================================================
  // 5. STAGE 5 — COLD-CHAIN DISPATCH ROAD, REEFER TRUCK & STOREFRONT (z: -9.0)
  // =========================================================================
  const dispatchGroup = new THREE.Group();
  dispatchGroup.position.set(0, 0.0, -9.0);
  world.add(dispatchGroup);

  const asphaltRoad = new THREE.Mesh(new THREE.BoxGeometry(27.5, 0.14, 3.6), matAsphalt);
  asphaltRoad.position.set(0, 0.09, 0);
  asphaltRoad.receiveShadow = true;
  dispatchGroup.add(asphaltRoad);

  const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(27.5, 0.16, 1.1), matConcrete);
  sidewalk.position.set(0, 0.1, -2.35);
  sidewalk.receiveShadow = true;
  dispatchGroup.add(sidewalk);

  for (let i = -11.5; i <= 11.5; i += 2.3) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.02, 0.1), matWhitePoly);
    dash.position.set(i, 0.17, 0);
    dispatchGroup.add(dash);
  }

  // Detailed Commercial Refrigerated Truck + Chassis, Mirrors, Grille, Side Guards & Reefer Ribs
  const truckGroup = new THREE.Group();
  truckGroup.position.set(6.8, 0.16, 0.35);
  addContactShadow(truckGroup, 5.4, 2.0, -0.35, 0.02, 0);

  // Steel Chassis Frame Rails & Fuel Tank
  [-0.38, 0.38].forEach((cz) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.1, 0.08), matAnodized);
    rail.position.set(-0.2, 0.38, cz);
    truckGroup.add(rail);
  });
  const fuelTank = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.65, 12), matSteel);
  fuelTank.rotation.z = Math.PI / 2;
  fuelTank.position.set(-0.85, 0.38, 0.56);
  truckGroup.add(fuelTank);

  // Side Underrun Safety Rails
  [-0.68, 0.68].forEach((sz) => {
    const guard = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.05, 0.03), matSteel);
    guard.position.set(0.35, 0.36, sz);
    truckGroup.add(guard);
  });

  const reeferBody = new THREE.Mesh(
    new THREE.BoxGeometry(3.35, 1.62, 1.4),
    [matWhitePoly, matAnodized, matWhitePoly, matAnodized, matTruckBrand, matTruckBrand]
  );
  reeferBody.position.set(0.35, 1.15, 0);
  reeferBody.castShadow = true;
  truckGroup.add(reeferBody);

  // Rear Door Stainless Locking Bars & Tail-lights
  [-0.25, 0.25].forEach((dz) => {
    const lockBar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.5, 6), matSteel);
    lockBar.position.set(2.04, 1.15, dz);
    truckGroup.add(lockBar);
  });
  [-0.52, 0.52].forEach((tz) => {
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.1, 0.18), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    tail.position.set(2.03, 0.42, tz);
    truckGroup.add(tail);
  });

  const chillerPod = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, 0.94), matSteel);
  chillerPod.position.set(-1.38, 1.68, 0);
  truckGroup.add(chillerPod);

  const cabMat = new THREE.MeshPhysicalMaterial({ color: 0x064e3b, roughness: 0.22, metalness: 0.28, clearcoat: 0.72 });
  const cabBody = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.18, 1.32), cabMat);
  cabBody.position.set(-1.78, 0.92, 0);
  cabBody.castShadow = true;
  truckGroup.add(cabBody);

  // Aerodynamic Cab Roof Spoiler
  const spoiler = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.24, 1.24), cabMat);
  spoiler.position.set(-1.62, 1.58, 0);
  spoiler.rotation.z = 0.26;
  truckGroup.add(spoiler);

  // Windshield + Front Bumper + Chrome Grille + Side Mirrors
  const windshield = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.5, 1.16),
    new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.05, metalness: 0.55, clearcoat: 0.9 })
  );
  windshield.position.set(-2.33, 1.14, 0);
  truckGroup.add(windshield);

  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.26, 0.78), matSteel);
  grille.position.set(-2.35, 0.65, 0);
  truckGroup.add(grille);

  const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 1.38), matAnodized);
  bumper.position.set(-2.34, 0.36, 0);
  truckGroup.add(bumper);

  [-0.75, 0.75].forEach((mz) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.14), matAnodized);
    arm.position.set(-2.22, 1.1, mz);
    truckGroup.add(arm);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.09), matAnodized);
    mirror.position.set(-2.25, 1.04, mz + (mz > 0 ? 0.05 : -0.05));
    truckGroup.add(mirror);
  });

  [-0.46, 0.46].forEach((hz) => {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.13, 0.2), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    lamp.position.set(-2.36, 0.49, hz);
    truckGroup.add(lamp);
  });

  const truckWheels = [];
  [-1.8, -0.52, 1.26].forEach((wx) => {
    [-0.66, 0.66].forEach((wz) => {
      const wheelPivot = new THREE.Group();
      wheelPivot.position.set(wx, 0.28, wz);

      const wheel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.28, 0.18, 20),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.86 })
      );
      wheel.rotation.x = Math.PI / 2;
      wheelPivot.add(wheel);

      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.19, 12), matSteel);
      hub.rotation.x = Math.PI / 2;
      wheelPivot.add(hub);

      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.2), matAnodized);
      wheelPivot.add(spoke);
      const spoke2 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.2), matAnodized);
      wheelPivot.add(spoke2);

      truckGroup.add(wheelPivot);
      truckWheels.push(wheelPivot);
    });
  });

  dispatchGroup.add(truckGroup);

  // Storefront facing -Z (opposite side from plant) + Store Receiving & Unloading Yard on +X / back side!
  const storeGroup = new THREE.Group();
  storeGroup.position.set(-8.6, 0.16, -2.65);
  storeGroup.rotation.y = Math.PI;
  dispatchGroup.add(storeGroup);
  addContactShadow(storeGroup, 5.2, 3.6, 0, 0.02, 0);

  // Store Back/Side Unloading Yard Apron (right where the truck pulls in & unloads!)
  const yardGroup = new THREE.Group();
  yardGroup.position.set(-4.2, 0.12, -2.2);
  dispatchGroup.add(yardGroup);

  const yardConcrete = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.1, 3.8), matConcrete);
  yardConcrete.position.set(0, 0.05, 0);
  yardConcrete.receiveShadow = true;
  yardGroup.add(yardConcrete);

  // Roll-up Receiving Dock Shutter Door on Store East Wall (facing yard)
  const dockDoor = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.85, 2.0), matSteel);
  dockDoor.position.set(-2.0, 1.0, -0.35);
  yardGroup.add(dockDoor);

  // Yellow & Black Safety Dock Bumpers + Bollards
  const bumperMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 });
  [-1.25, 0.55].forEach((bz) => {
    const dockPad = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.32, 0.22), bumperMat);
    dockPad.position.set(-1.9, 0.35, bz);
    yardGroup.add(dockPad);
  });
  [[1.7, -1.6], [1.7, 1.4], [-1.5, 1.6]].forEach(([bx, bz]) => {
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.72, 10), bumperMat);
    bollard.position.set(bx, 0.42, bz);
    yardGroup.add(bollard);
  });

  // Staged Unloaded Pallet & Verdovyn Crates in Receiving Yard
  const yardPallet = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 1.1), matCardboard);
  yardPallet.position.set(-0.85, 0.15, -0.9);
  yardGroup.add(yardPallet);
  [[-1.08, 0.38, -1.08], [-0.62, 0.38, -1.08], [-1.08, 0.38, -0.72]].forEach(([cx, cy, cz]) => {
    const yCrate = createPackedCrate();
    yCrate.scale.setScalar(0.65);
    yCrate.position.set(cx, cy, cz);
    yardGroup.add(yCrate);
  });

  // Yard Floodlight Pole & Perimeter Security Fence
  const lightPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 3.6, 8), matAnodized);
  lightPole.position.set(1.8, 1.85, -1.7);
  yardGroup.add(lightPole);
  const floodHead = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.22), matWhitePoly);
  floodHead.position.set(1.65, 3.62, -1.7);
  floodHead.rotation.z = 0.25;
  yardGroup.add(floodHead);
  const yardFence = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.1, 0.06), matAnodized);
  yardFence.position.set(0, 0.62, -1.88);
  yardGroup.add(yardFence);

  const storeShell = new THREE.Mesh(
    new THREE.BoxGeometry(4.9, 2.75, 3.2),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.68, metalness: 0.18 })
  );
  storeShell.position.set(0, 1.375, 0);
  storeShell.castShadow = true;
  storeShell.receiveShadow = true;
  storeGroup.add(storeShell);

  // Architectural Stone & Timber Parapet Storefront Facade (non-coplanar Z offsets -> ZERO z-fighting!)
  const storeFacade = new THREE.Mesh(new THREE.BoxGeometry(4.95, 2.82, 0.16), matWhitePoly);
  storeFacade.position.set(0, 1.41, 1.54); // front face at 1.62
  storeGroup.add(storeFacade);

  const timberAccent = new THREE.Mesh(
    new THREE.BoxGeometry(4.98, 0.68, 0.16),
    new THREE.MeshStandardMaterial({ color: 0x78553a, roughness: 0.78 })
  );
  timberAccent.position.set(0, 2.52, 1.58); // front face at 1.66
  storeGroup.add(timberAccent);

  // Side Architectural Stone Columns
  [-2.35, 2.35].forEach((px) => {
    const pier = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 2.82, 0.26),
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.82 })
    );
    pier.position.set(px, 1.41, 1.64);
    storeGroup.add(pier);
  });

  // Cantilevered Emerald Canopy with Mullion Support Rods
  const storeCanopy = new THREE.Mesh(
    new THREE.BoxGeometry(4.85, 0.16, 1.15),
    new THREE.MeshPhysicalMaterial({ color: 0x064e3b, roughness: 0.3, clearcoat: 0.4 })
  );
  storeCanopy.position.set(0, 2.02, 2.18);
  storeCanopy.castShadow = true;
  storeGroup.add(storeCanopy);

  // Illuminated Interior Retail Produce Shelves + Recessed Glass Sliding Doors (clear Z separation!)
  const storeInterior = new THREE.Mesh(
    new THREE.PlaneGeometry(3.85, 1.65),
    new THREE.MeshBasicMaterial({ map: createStoreInteriorTexture() })
  );
  storeInterior.position.set(0, 0.94, 1.66);
  storeGroup.add(storeInterior);

  const storeGlass = new THREE.Mesh(new THREE.PlaneGeometry(3.88, 1.68), matClearGlass);
  storeGlass.position.set(0, 0.94, 1.69);
  storeGroup.add(storeGlass);

  // Aluminum Window Mullions & Double Automatic Sliding Door Frame
  [-1.94, -0.65, 0.0, 0.65, 1.94].forEach((mx) => {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.7, 0.04), matAnodized);
    mullion.position.set(mx, 0.94, 1.71);
    storeGroup.add(mullion);
  });

  // Exterior Fresh Produce Crate Display Stand outside the storefront!
  const outdoorRack = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.45, 0.55),
    new THREE.MeshStandardMaterial({ color: 0x78553a, roughness: 0.8 })
  );
  outdoorRack.position.set(1.35, 0.24, 2.08);
  outdoorRack.castShadow = true;
  storeGroup.add(outdoorRack);
  [0.95, 1.75].forEach((rx) => {
    const dispCrate = createPackedCrate();
    dispCrate.scale.setScalar(0.68);
    dispCrate.position.set(rx, 0.55, 2.08);
    dispCrate.rotation.x = 0.25;
    storeGroup.add(dispCrate);
  });

  const storeFascia = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.52, 0.12), matShopBrand);
  storeFascia.position.set(0, 2.55, 1.76);
  storeGroup.add(storeFascia);

  // Subtle Frosted Window Logo Seal on Storefront Sliding Glass
  const shopWindowSeal = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.38, 0.02), matShopWindowSeal);
  shopWindowSeal.position.set(0, 1.05, 1.73);
  storeGroup.add(shopWindowSeal);

  // =========================================================================
  // CAMERA WAYPOINTS (Enter smoothly through mirror glass into each station!)
  // =========================================================================
  const desktopWaypoints = [
    { pos: new THREE.Vector3(27.0, 20.2, 28.0), look: new THREE.Vector3(-2.0, 1.3, -0.6) },
    // Step 1: Framed clearly across all 3 synchronized seed-piercing & seeding bays
    { pos: new THREE.Vector3(-1.8, 4.7, 10.6), look: new THREE.Vector3(-9.5, 1.05, 5.1) },
    // Step 2: Instagram-post perspective — sweeping aisle of white Agrovaas grow-bag benches & natural ~1m crops
    { pos: new THREE.Vector3(6.8, 3.85, 8.4), look: new THREE.Vector3(-2.6, 1.15, 0.4) },
    // Step 3: Zoom into Optical Scanning Machine & gliding cucumbers
    { pos: new THREE.Vector3(7.4, 2.85, 4.3), look: new THREE.Vector3(3.8, 1.2, 0.65) },
    // Step 4: Very close orbital anchor around Agrovaas wooden cucumber crates!
    { pos: new THREE.Vector3(10.0, 2.35, -0.8), look: new THREE.Vector3(7.35, 1.25, -3.3) },
    // Step 5: Ultra-wide establishing reveal showing BOTH Reefer Truck & full Storefront + Yard + whole Polyhouse Plant!
    { pos: new THREE.Vector3(13.5, 19.5, -42.5), look: new THREE.Vector3(-4.2, 1.0, -3.5) },
  ];

  const mobileWaypoints = [
    { pos: new THREE.Vector3(45.0, 31.5, 47.0), look: new THREE.Vector3(-1.4, -2.1, -1.8) },
    { pos: new THREE.Vector3(-0.5, 5.6, 13.8), look: new THREE.Vector3(-9.5, 0.5, 5.1) },
    { pos: new THREE.Vector3(9.4, 4.8, 11.8), look: new THREE.Vector3(-2.2, 0.75, 0.4) },
    { pos: new THREE.Vector3(9.9, 4.1, 7.4), look: new THREE.Vector3(3.8, 0.45, 0.65) },
    { pos: new THREE.Vector3(16.5, 5.6, 3.2), look: new THREE.Vector3(7.2, 0.55, -3.3) },
    { pos: new THREE.Vector3(20.0, 26.5, -58.0), look: new THREE.Vector3(-4.2, -1.2, -4.5) },
  ];

  function updateCameraTarget(progress) {
    scrollProgress = Math.max(0, Math.min(5, progress));
    const isMobile = window.innerWidth <= 900;
    const pts = isMobile ? mobileWaypoints : desktopWaypoints;
    const idx = Math.floor(scrollProgress);
    const nextIdx = Math.min(5, idx + 1);
    const t = scrollProgress - idx;
    const ease = t * t * (3 - 2 * t);
    desiredCamPos.lerpVectors(pts[idx].pos, pts[nextIdx].pos, ease);
    desiredLookAt.lerpVectors(pts[idx].look, pts[nextIdx].look, ease);

    // Smooth close orbital rotation around packaging boxes when in Step 4 (scrollProgress ~ 3.4..4.45)
    const orbitBand = Math.max(0, 1 - Math.abs(scrollProgress - 4.0) / 0.55);
    if (orbitBand > 0.01) {
      const boxCenter = new THREE.Vector3(7.35, 1.25, -3.3);
      const offset = desiredCamPos.clone().sub(boxCenter);
      const angle = (scrollProgress - 4.0) * 1.45 * orbitBand;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const rx = offset.x * cosA - offset.z * sinA;
      const rz = offset.x * sinA + offset.z * cosA;
      desiredCamPos.set(boxCenter.x + rx, desiredCamPos.y, boxCenter.z + rz);
    }
  }

  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    camera.fov = window.innerWidth <= 900 ? 42 : 27;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    if (composer) {
      composer.setSize(w, h);
      composer._bloomPass.setSize(w, h);
    }
    updateCameraTarget(scrollProgress);
  }
  window.addEventListener('resize', resize);
  updateCameraTarget(0);

  let pointerX = 0;
  let pointerY = 0;
  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();
  const stagePickTargets = [
    { group: nurseryGroup, step: 1 },
    { group: growGroup, step: 2 },
    { group: harvestGroup, step: 3 },
    { group: packGroup, step: 4 },
    { group: dispatchGroup, step: 5 },
  ];

  function pickStageAtPointer(e) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNDC, camera);
    for (const target of stagePickTargets) {
      const hits = raycaster.intersectObject(target.group, true);
      if (hits.length > 0) return target.step;
    }
    return null;
  }

  let onStagePick = null;

  window.addEventListener('pointermove', (e) => {
    pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
    pointerY = (e.clientY / window.innerHeight - 0.5) * 2;
    if (e.target === canvas) {
      canvas.style.cursor = pickStageAtPointer(e) ? 'pointer' : 'default';
    }
  });

  canvas.addEventListener('click', (e) => {
    const step = pickStageAtPointer(e);
    if (step && typeof onStagePick === 'function') {
      onStagePick(step);
    }
  });

  const clock = new THREE.Clock();
  let rafId = null;
  let prevTruckX = 6.8;

  function animate() {
    rafId = requestAnimationFrame(animate);
    const elapsed = clock.getElapsedTime();

    const parallaxWeight = Math.max(0, 1 - scrollProgress * 0.7);
    const targetWithParallax = desiredCamPos.clone();
    targetWithParallax.x += pointerX * 0.45 * parallaxWeight;
    targetWithParallax.y -= pointerY * 0.28 * parallaxWeight;

    currentCamPos.lerp(targetWithParallax, 0.08);
    currentLookAt.lerp(desiredLookAt, 0.08);
    camera.position.copy(currentCamPos);
    camera.lookAt(currentLookAt);

    // Mirror-Glass Enter-Through Transparency: reflective exterior at Hero, completely clear inside Steps 1..4!
    const enterInside = Math.min(1, Math.max(0, (scrollProgress - 0.2) / 0.5));
    const exitOutside = Math.min(1, Math.max(0, (scrollProgress - 4.35) / 0.5));
    const insideFactor = enterInside * (1 - exitOutside);
    const glassOpacity = 0.44 * (1 - insideFactor);
    matMirrorGlass.opacity = glassOpacity;
    matMirrorGlass.clearcoat = 1.0 * (1 - insideFactor);
    matMirrorGlass.envMapIntensity = 2.2 * (1 - insideFactor);
    matShadeNet.opacity = 0.36 * (1 - insideFactor);
    matInsectNet.opacity = 0.38 * (1 - insideFactor);
    mirrorPanels.forEach((p) => {
      p.visible = glassOpacity > 0.02;
    });
    cleanWalls.forEach((w) => {
      w.visible = glassOpacity > 0.02;
    });

    // Fade/hide foreground connector pipe during close-up focus views (Steps 2..5) so equipment & plants stay clean
    const pipeFocusFade = Math.max(0, 1 - Math.max(0, (scrollProgress - 1.35) / 0.55));
    matProcessPipeGlass.opacity = 0.28 * pipeFocusFade;
    matProcessPipeWater.opacity = 0.92 * pipeFocusFade;
    processPipeOuter.visible = pipeFocusFade > 0.03;
    processPipeInner.visible = pipeFocusFade > 0.03;

    // Rotating & Circulating Blue Water inside Supply + Recycling Return Pipelines
    waterSupplyTex.offset.x = -elapsed * 0.75;
    waterSupplyTex.offset.y = elapsed * 0.35; // helical rotation!
    waterReturnTex.offset.x = elapsed * 0.65;
    waterReturnTex.offset.y = -elapsed * 0.3;

    flowTurbines.forEach((tb, idx) => {
      tb.rotation.y = elapsed * (idx === 0 ? 4.5 : -4.0);
    });

    // Stage 1 Synchronized Seed-Piercing & Seeding Gantries (3 bays left, center & right)
    seederRigs.forEach(({ carriage, dropSeed, piercePin, phaseShift }) => {
      const gantryCycle = ((elapsed * 0.45) + phaseShift * 2) % 2;
      const sweep = gantryCycle < 1 ? gantryCycle : 2 - gantryCycle;
      const smoothSweep = sweep * sweep * (3 - 2 * sweep);
      carriage.position.x = -1.25 + smoothSweep * 2.5;

      const dropPhase = ((elapsed * 0.9) + phaseShift) % 1;
      piercePin.position.y = -0.26 - Math.sin(dropPhase * Math.PI) * 0.08;
      dropSeed.position.set(carriage.position.x, 1.44 - dropPhase * 0.36, 0);
      dropSeed.visible = dropPhase < 0.78;
    });

    sprouts.forEach((s) => {
      s.group.rotation.z = Math.sin(elapsed * 1.1 + s.phase) * 0.02;
    });
    leafMeshes.forEach((l) => {
      l.mesh.rotation.x = l.baseRotX + Math.sin(elapsed * 0.9 + l.phase) * 0.024;
    });

    // Stage 3 Conveyor & Optical Laser Scan Light
    beltCucumbers.forEach((item) => {
      const t = (elapsed * 0.08 + item.offset) % 1;
      item.mesh.position.z = 2.6 - t * 6.0;
    });
    const scanPulse = 0.55 + 0.35 * Math.sin(elapsed * 8);
    laserLine.material.opacity = scanPulse;
    laserCurtain.material.opacity = 0.22 + 0.16 * Math.sin(elapsed * 6);
    scannerLight.intensity = 1.4 + 0.8 * Math.sin(elapsed * 8);

    // Stage 5 Cold-Chain Reefer Truck: drives from dock (+6.8) and parks neatly beside storefront (-3.2), wheels roll true!
    const truckCycle = (elapsed * 0.08) % 1;
    const driveFrac = truckCycle < 0.78 ? truckCycle / 0.78 : 1;
    const smoothDrive = driveFrac < 1 ? driveFrac * driveFrac * (3 - 2 * driveFrac) : 1;
    const newTruckX = 6.8 - smoothDrive * 10.0;
    const deltaX = prevTruckX - newTruckX;
    prevTruckX = newTruckX;
    truckGroup.position.x = newTruckX;
    if (Math.abs(deltaX) > 0.0001 && deltaX > 0) {
      const wheelRot = deltaX / 0.28;
      truckWheels.forEach((wp) => {
        wp.rotation.z += wheelRot;
      });
    }

    if (composer) {
      composer.render();
    } else {
      renderer.render(scene, camera);
    }
  }

  animate();

  return {
    setProgress(p) {
      updateCameraTarget(p);
    },
    setOnStageSelect(fn) {
      onStagePick = fn;
    },
    destroy() {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      if (composer) composer.dispose();
      renderer.dispose();
    },
  };
}
