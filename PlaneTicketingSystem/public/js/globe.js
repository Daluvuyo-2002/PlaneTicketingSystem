/**
 * globe.js — SkyPass 3D Interactive Globe
 * White oceans · Fully green continents · Flying toy planes
 */

'use strict';

let scene, camera, renderer, controls;
let planeModelTemplate = null; // custom 3D model template
let animationFrameId;
let flightParticles = [];
let globeMesh;
let earthGroup;   // ← parent group: globe + markers + arcs + planes all rotate together
let cloudsGroup;
let interactiveMarkers = [];
let airportMarkersMap = new Map();
let selectedAirportCode = null;
let flightPaths = [];

// Flight scene state variables for inline booking view
let flightSceneGroup = null;
let flightClouds = [];
let flightPlane = null;
let targetEarthScale = 1.0;
let targetFlightSceneScale = 0.0;

const GLOBE_RADIUS = 100;

/* ─────────────────────────────────────────────
   🎨  GLOBE COLOR CONFIG  — edit these to
       instantly change continent/ocean colors
───────────────────────────────────────────── */
const GLOBE_COLORS = {
  // Land / continent fill  (R, G, B  0-255)
  land: { r: 45, g: 122, b: 67 },

  // Ocean fill  (R, G, B  0-255)
  ocean: { r: 16, g: 44, b: 87 },

  // Noise amplitude applied to land pixels (0 = flat, 18 = organic)
  landNoise: 6,

  // Hex strings for fallback matching
  landHex: '#2d7a43',
  oceanHex: '#102c57'
};

/* ─────────────────────────────────────────────
   COORDINATE HELPERS
   Three.js SphereGeometry UV convention:
     U=0 (texture left = lon -180°) → +Z axis
     U=0.5 (lon 0°, prime meridian) → -Z axis
   So: theta = (lon + 180) * π/180
       x = sin(phi) * sin(theta)
       z = sin(phi) * cos(theta)
───────────────────────────────────────────── */
function latLonToVector3(lat, lon, radius) {
  const phi = (90 - lat) * (Math.PI / 180);         // polar angle from +Y
  const theta = (lon + 180) * (Math.PI / 180);        // azimuthal angle
  return new THREE.Vector3(
    - radius * Math.cos(theta) * Math.sin(phi),        // x
    radius * Math.cos(phi),                            // y (up)
    radius * Math.sin(theta) * Math.sin(phi)           // z
  );
}

/* ─────────────────────────────────────────────
   AIRPORT COORDINATE LOOKUP (IATA fallback)
───────────────────────────────────────────── */
const AIRPORT_COORDS = {
  JNB: { lat: -26.14, lon: 28.25 }, CPT: { lat: -33.96, lon: 18.60 }, DUR: { lat: -29.61, lon: 31.12 },
  LHR: { lat: 51.47, lon: -0.45 }, JFK: { lat: 40.64, lon: -73.78 }, NRT: { lat: 35.78, lon: 140.39 },
  SYD: { lat: -33.95, lon: 151.18 }, DXB: { lat: 25.25, lon: 55.36 }, CDG: { lat: 49.01, lon: 2.55 },
  ORD: { lat: 41.97, lon: -87.91 }, LAX: { lat: 33.94, lon: -118.41 }, GRU: { lat: -23.43, lon: -46.47 },
  PEK: { lat: 40.08, lon: 116.58 }, SIN: { lat: 1.36, lon: 103.99 }, HKG: { lat: 22.31, lon: 113.91 },
  MUC: { lat: 48.35, lon: 11.79 }, FRA: { lat: 50.04, lon: 8.56 }, AMS: { lat: 52.31, lon: 4.76 },

  // Expanded pool of airports to reach 25 maximum
  CAI: { lat: 30.12, lon: 31.40 },   // Cairo, Egypt
  HNL: { lat: 21.32, lon: -157.92 },  // Honolulu, Hawaii
  MAD: { lat: 40.49, lon: -3.57 },    // Madrid, Spain
  DEL: { lat: 28.56, lon: 77.10 },    // New Delhi, India
  YVR: { lat: 49.19, lon: -123.18 },  // Vancouver, Canada
  GIG: { lat: -22.81, lon: -43.25 },   // Rio de Janeiro, Brazil
  CPH: { lat: 55.62, lon: 12.65 },     // Copenhagen, Denmark
  IST: { lat: 41.28, lon: 28.75 },     // Istanbul, Turkey
  DFW: { lat: 32.90, lon: -97.04 },    // Dallas, USA
  DEN: { lat: 39.86, lon: -104.67 },   // Denver, USA
  ATL: { lat: 33.64, lon: -84.43 },    // Atlanta, USA
  SFO: { lat: 37.62, lon: -122.38 },   // San Francisco, USA
  SEA: { lat: 47.45, lon: -122.31 },   // Seattle, USA
  MCO: { lat: 28.43, lon: -81.32 },    // Orlando, USA
  EWR: { lat: 40.69, lon: -74.17 },    // Newark, USA
  IAH: { lat: 29.98, lon: -95.34 },    // Houston, USA
  PHX: { lat: 33.43, lon: -112.01 },   // Phoenix, USA
  CLT: { lat: 35.21, lon: -80.95 },    // Charlotte, USA
  MIA: { lat: 25.80, lon: -80.29 },    // Miami, USA
  MEX: { lat: 19.44, lon: -99.07 },    // Mexico City, Mexico
  BOG: { lat: 4.70, lon: -74.15 },     // Bogotá, Colombia
  LIM: { lat: -12.02, lon: -77.11 },   // Lima, Peru
  SCL: { lat: -33.39, lon: -70.79 },   // Santiago, Chile
  FCO: { lat: 41.80, lon: 12.24 },     // Rome, Italy
  ATH: { lat: 37.94, lon: 23.95 },     // Athens, Greece
  HEL: { lat: 60.32, lon: 24.96 },     // Helsinki, Finland
  ARN: { lat: 59.65, lon: 17.92 },     // Stockholm, Sweden
  OSL: { lat: 60.19, lon: 11.10 },     // Oslo, Norway
  LIS: { lat: 38.77, lon: -9.13 },     // Lisbon, Portugal
  ZRH: { lat: 47.46, lon: 8.55 },      // Zurich, Switzerland
  VIE: { lat: 48.11, lon: 16.57 },     // Vienna, Austria
  DUB: { lat: 53.42, lon: -6.27 }      // Dublin, Ireland
};

function getCoords(code) {
  if (!code) return null;
  const upperCode = code.toUpperCase();
  const cached = AIRPORT_COORDS[upperCode];
  if (cached) return cached;
  
  // Deterministic fallback coordinates to match the server implementation
  const c1 = upperCode.charCodeAt(0) || 65;
  const c2 = upperCode.charCodeAt(1) || 65;
  const c3 = upperCode.charCodeAt(2) || 65;
  const val = (c1 * 31 * 31) + (c2 * 31) + c3;
  const lat = -50 + (val % 110);
  const lon = -180 + ((val * 7) % 360);
  
  return { 
    lat: Math.round(lat * 1000) / 1000, 
    lon: Math.round(lon * 1000) / 1000 
  };
}

/* ─────────────────────────────────────────────
   CLOUD BUILDER
───────────────────────────────────────────── */
function createPuffyCloud() {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.95, metalness: 0.0, transparent: true, opacity: 0.88
  });
  [
    { r: 4.0, x: 0, y: 0, z: 0 },
    { r: 2.8, x: -3.5, y: -0.4, z: 0 },
    { r: 2.8, x: 3.5, y: -0.4, z: 0 },
    { r: 3.2, x: -1.5, y: 1.8, z: 0 },
    { r: 3.0, x: 1.8, y: 1.7, z: 0 }
  ].forEach(s => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(s.r, 14, 14), mat);
    mesh.position.set(s.x, s.y, s.z);
    group.add(mesh);
  });
  return group;
}

/* ─────────────────────────────────────────────
   TOY PLANE BUILDER
   Scale is MUCH larger — planes need to be
   clearly visible against the globe.
───────────────────────────────────────────── */
function createToyPlane() {
  if (planeModelTemplate) {
    const model = planeModelTemplate.clone();

    // Compute bounding box to normalize scale
    const box = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3();
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z);

    // Normalizing scale factor so that max dimension is 7.5 units
    // (Note: The procedural plane is size ~15, but since it's elongated, 
    // a 7.5 unit size custom model fits the globe perfectly without being too bulky).
    const scaleFactor = 4.5 / (maxDim || 1);
    model.scale.set(scaleFactor, scaleFactor, scaleFactor);

    // Center geometry inside a parent group
    const parentGroup = new THREE.Group();
    parentGroup.add(model);

    const center = new THREE.Vector3();
    box.getCenter(center);
    model.position.sub(center.multiplyScalar(scaleFactor));

    // Custom model orientation offset adjustment
    // Set to 180-degree rotation (Math.PI) so the plane flies forward along the path
    model.rotation.y = Math.PI;

    return parentGroup;
  }

  const group = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.35, metalness: 0.15
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0x2563eb, roughness: 0.2, metalness: 0.5   // blue stripe
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x334155, roughness: 0.05, metalness: 0.9, transparent: true, opacity: 0.85
  });

  // Fuselage — elongated sphere
  const fuse = new THREE.Mesh(new THREE.SphereGeometry(2.4, 32, 16), bodyMat);
  fuse.scale.set(1, 1, 3.2);
  group.add(fuse);

  // Blue belly stripe
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(2.42, 2.42, 1.0, 24), accentMat);
  stripe.rotation.x = Math.PI / 2;
  stripe.position.set(0, -0.5, 0);
  group.add(stripe);

  // Wings
  const wingGeo = new THREE.BoxGeometry(11, 0.35, 2.6);
  [-1, 1].forEach(side => {
    const w = new THREE.Mesh(wingGeo, bodyMat);
    w.position.set(side * 4.5, -0.3, 0.3);
    w.rotation.z = side * -0.1;
    w.rotation.y = side * -0.2;
    group.add(w);
  });

  // Tail fin
  const tf = new THREE.Mesh(new THREE.BoxGeometry(0.4, 3.0, 1.8), bodyMat);
  tf.position.set(0, 2.2, -4.8);
  tf.rotation.x = -0.25;
  group.add(tf);

  return group;
}

/* Helper to calculate angular distance on a cylindrical map representation */
function getCoordDist(lat1, lon1, lat2, lon2) {
  const dLat = lat1 - lat2;
  let dLon = Math.abs(lon1 - lon2);
  if (dLon > 180) dLon = 360 - dLon;
  return Math.sqrt(dLat * dLat + dLon * dLon);
}

function getBiomeColor(lat, lon) {
  // Add a wobbly organic perturbation to boundaries to make them feel natural
  const wobble = Math.sin(lat * 0.15 + lon * 0.1) * Math.cos(lat * 0.1 - lon * 0.15) * 3.0;
  const pLat = lat + wobble;
  let pLon = lon + wobble;
  if (pLon > 180) pLon -= 360;
  if (pLon < -180) pLon += 360;

  // Define biome colors (matching the Grass, Sand, Ice, Stone requirements)
  const grass = { r: 45, g: 122, b: 67 };     // Grass (#2d7a43)
  const sand = { r: 223, g: 196, b: 140 };    // Sand (#dfc48c)
  const ice = { r: 234, g: 242, b: 248 };     // Ice (#eaf2f8)
  const stone = { r: 125, g: 130, b: 133 };   // Stone (#7d8285)

  // Simple clamp helper
  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  // 1. Ice Biome weights
  const wIceS = clamp((-50 - pLat) / 12, 0, 1);
  const wIceN = clamp((pLat - 62) / 10, 0, 1);
  const dGreenland = getCoordDist(pLat, pLon, 72, -40);
  const wGreenland = clamp((16 - dGreenland) / 10, 0, 1);
  const wIce = Math.max(wIceS, wIceN, wGreenland);

  // 2. Sand Biome (Desert) weights
  const deserts = [
    { lat: 22, lon: 12, r: 18 },    // Sahara
    { lat: 22, lon: 45, r: 12 },    // Arabian
    { lat: -24, lon: 20, r: 8 },     // Kalahari
    { lat: 42, lon: 100, r: 12 },   // Gobi
    { lat: -25, lon: 133, r: 15 }    // Australian Outback
  ];
  let wSand = 0;
  deserts.forEach(d => {
    const dist = getCoordDist(pLat, pLon, d.lat, d.lon);
    const w = clamp((d.r - dist) / 5, 0, 1);
    if (w > wSand) wSand = w;
  });

  // 3. Stone Biome (Mountain) weights
  // Coordinates along the Andes, Rockies, Himalayas, and Alps ranges
  const mountainPoints = [
    // Andes (South America)
    [-50, -73], [-42, -72], [-34, -71], [-26, -69], [-18, -70], [-10, -75], [-2, -77], [5, -74],
    // Rockies (North America)
    [35, -117], [40, -112], [45, -111], [50, -115], [55, -121], [60, -125],
    // Himalayas (Asia)
    [35, 74], [32, 78], [30, 83], [28, 89], [28, 95],
    // Alps (Europe)
    [44, 6], [46, 9], [47, 13]
  ];
  let minMtnDist = 999;
  mountainPoints.forEach(pt => {
    const dist = getCoordDist(pLat, pLon, pt[0], pt[1]);
    if (dist < minMtnDist) minMtnDist = dist;
  });
  const wStone = clamp((6 - minMtnDist) / 4, 0, 1);

  // Smooth blending (lerping)
  // Base color: grass
  let r = grass.r;
  let g = grass.g;
  let b = grass.b;

  // Blend Stone
  r = r + (stone.r - r) * wStone;
  g = g + (stone.g - g) * wStone;
  b = b + (stone.b - b) * wStone;

  // Blend Sand
  r = r + (sand.r - r) * wSand;
  g = g + (sand.g - g) * wSand;
  b = b + (sand.b - b) * wSand;

  // Blend Ice
  r = r + (ice.r - r) * wIce;
  g = g + (ice.g - g) * wIce;
  b = b + (ice.b - b) * wIce;

  return { r, g, b };
}

/* ─────────────────────────────────────────────
   GLOBE TEXTURE — Canvas-generated
   Strategy: load earth-topology (height map).
   Bright pixels = land → paint biome color.
   Dark pixels  = ocean → paint blue.
───────────────────────────────────────────── */
function buildEarthTexture(onReady) {
  const loader = new THREE.TextureLoader();

  const urls = [
    'https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg',
    'https://unpkg.com/three-globe/example/img/earth-dark.jpg'
  ];

  function tryLoad(index) {
    if (index >= urls.length) {
      onReady(buildProceduralTexture());
      return;
    }

    loader.load(
      urls[index],
      (tex) => {
        try {
          const img = tex.image;
          const canvas = document.createElement('canvas');
          canvas.width = img.width || 2048;
          canvas.height = img.height || 1024;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

          const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const d = imgData.data;
          const isBlueMarble = urls[index].includes('blue-marble');

          for (let i = 0; i < d.length; i += 4) {
            const r = d[i], g = d[i + 1], b = d[i + 2];

            let isOcean;
            if (isBlueMarble) {
              isOcean = (b > r + 15) && (b > g + 10);
            } else {
              isOcean = (0.299 * r + 0.587 * g + 0.114 * b) < 32;
            }

            if (isOcean) {
              d[i] = GLOBE_COLORS.ocean.r;
              d[i + 1] = GLOBE_COLORS.ocean.g;
              d[i + 2] = GLOBE_COLORS.ocean.b;
            } else {
              const pixelIndex = i / 4;
              const row = Math.floor(pixelIndex / canvas.width);
              const col = pixelIndex % canvas.width;

              const lon = (col / canvas.width) * 360 - 180;
              const lat = 90 - (row / canvas.height) * 180;

              const biomeColor = getBiomeColor(lat, lon);
              const n = (Math.random() - 0.5) * GLOBE_COLORS.landNoise;

              d[i] = Math.max(0, Math.min(255, biomeColor.r + n));
              d[i + 1] = Math.max(0, Math.min(255, biomeColor.g + n));
              d[i + 2] = Math.max(0, Math.min(255, biomeColor.b + n));
            }
          }

          ctx.putImageData(imgData, 0, 0);
          onReady(new THREE.CanvasTexture(canvas));
        } catch (e) {
          tryLoad(index + 1);
        }
      },
      undefined,
      () => tryLoad(index + 1)
    );
  }

  tryLoad(0);
}

/* Procedural texture fallback (no network required) */
function buildProceduralTexture() {
  const W = 2048, H = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Ocean — using active GLOBE_COLORS
  ctx.fillStyle = `rgb(${GLOBE_COLORS.ocean.r}, ${GLOBE_COLORS.ocean.g}, ${GLOBE_COLORS.ocean.b})`;
  ctx.fillRect(0, 0, W, H);

  // Continent shapes — using active GLOBE_COLORS (Green default)
  ctx.fillStyle = `rgb(${GLOBE_COLORS.land.r}, ${GLOBE_COLORS.land.g}, ${GLOBE_COLORS.land.b})`;

  // North America
  ctx.beginPath(); ctx.ellipse(360, 270, 160, 130, -0.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(580, 290, 120, 110, 0, 0, Math.PI * 2); ctx.fill();

  // South America
  ctx.beginPath(); ctx.ellipse(700, 600, 100, 180, 0.1, 0, Math.PI * 2); ctx.fill();

  // Europe
  ctx.beginPath(); ctx.ellipse(1020, 230, 110, 80, 0, 0, Math.PI * 2); ctx.fill();

  // Africa
  ctx.beginPath();
  ctx.moveTo(967, 301);   // Northwest
  ctx.lineTo(924, 426);   // West Senegal
  ctx.lineTo(1075, 489);  // Nigeria corner
  ctx.lineTo(1110, 715);  // Cape Town tip
  ctx.lineTo(1220, 695);  // Durban tip
  ctx.lineTo(1317, 455);  // Somalia horn
  ctx.lineTo(1209, 341);  // Egypt/Suez
  ctx.lineTo(1166, 330);  // Libya
  ctx.closePath();
  ctx.fill();

  // Madagascar
  ctx.beginPath(); ctx.ellipse(1270, 620, 18, 45, 0.3, 0, Math.PI * 2); ctx.fill();

  // Asia
  ctx.beginPath(); ctx.ellipse(1450, 280, 280, 180, -0.05, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(1800, 310, 120, 100, 0, 0, Math.PI * 2); ctx.fill();

  // Australia
  ctx.beginPath(); ctx.ellipse(1800, 660, 120, 90, 0.1, 0, Math.PI * 2); ctx.fill();

  // Re-map colors to proper biomes pixel-by-pixel
  const imgData = ctx.getImageData(0, 0, W, H);
  const d = imgData.data;
  for (let i = 0; i < d.length; i += 4) {
    const pixelIndex = i / 4;
    const row = Math.floor(pixelIndex / W);
    const col = pixelIndex % W;
    const lon = (col / W) * 360 - 180;
    const lat = 90 - (row / H) * 180;

    // If it's a continent pixel (non-ocean)
    if (d[i] !== GLOBE_COLORS.ocean.r || d[i + 1] !== GLOBE_COLORS.ocean.g || d[i + 2] !== GLOBE_COLORS.ocean.b) {
      const biomeColor = getBiomeColor(lat, lon);
      const n = (Math.random() - 0.5) * GLOBE_COLORS.landNoise;
      d[i] = Math.max(0, Math.min(255, biomeColor.r + n));
      d[i + 1] = Math.max(0, Math.min(255, biomeColor.g + n));
      d[i + 2] = Math.max(0, Math.min(255, biomeColor.b + n));
    }
  }
  ctx.putImageData(imgData, 0, 0);

  return new THREE.CanvasTexture(canvas);
}

/* ─────────────────────────────────────────────
   CUSTOM AIRPORT 3D STRUCTURE BUILDER
───────────────────────────────────────────── */
function createAirportStructure(code) {
  const group = new THREE.Group();
  const upperCode = code.toUpperCase();

  if (upperCode === 'CAI') {
    // Egypt Pyramid landmark
    const geo = new THREE.ConeGeometry(2.2, 4.0, 4); // 4-sided cone = pyramid
    const mat = new THREE.MeshStandardMaterial({
      color: 0xeab308, // Sandy Gold
      roughness: 0.8,
      metalness: 0.1
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = 2.0;
    group.add(mesh);
  }
  else if (upperCode === 'CDG') {
    // Paris Eiffel Tower spire
    const mat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.6 });
    const base = new THREE.Mesh(new THREE.ConeGeometry(1.8, 2.5, 4), mat);
    base.position.y = 1.25;
    group.add(base);
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.4, 3.5, 8), mat);
    spire.position.y = 3.5;
    group.add(spire);
  }
  else if (upperCode === 'DXB') {
    // Dubai Burj Spire
    const mat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.8, roughness: 0.1 });
    const section1 = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.4, 2.5, 6), mat);
    section1.position.y = 1.25;
    group.add(section1);
    const section2 = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.7, 2.5, section1.geometry.radialSegments), mat);
    section2.position.y = 3.25;
    group.add(section2);
    const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.2, 2.0, section1.geometry.radialSegments), mat);
    needle.position.y = 5.25;
    group.add(needle);
  }
  else if (upperCode === 'JFK' || upperCode === 'NRT' || upperCode === 'LHR' || upperCode === 'PEK' || upperCode === 'HKG' || upperCode === 'SIN') {
    // Skyscrapers
    const colors = [0x3b82f6, 0x60a5fa, 0x1d4ed8];
    const col = colors[code.charCodeAt(0) % colors.length];
    const mat = new THREE.MeshStandardMaterial({ color: col, metalness: 0.6, roughness: 0.1 });
    const geo = new THREE.BoxGeometry(1.5, 4.5, 1.5);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = 2.25;
    group.add(mesh);
  }
  else {
    // Standard Airport Control Tower
    const shaftMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.7 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, metalness: 0.8, roughness: 0.1 });

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.6, 3.5, 8), shaftMat);
    shaft.position.y = 1.75;
    group.add(shaft);

    const cabin = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.8, 1.0, 8), glassMat);
    cabin.position.y = 3.5;
    group.add(cabin);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.2, 0.5, 8), shaftMat);
    roof.position.y = 4.25;
    group.add(roof);
  }

  return group;
}

/* ─────────────────────────────────────────────
   ATMOSPHERE CLOUDS (scattered groups)
───────────────────────────────────────────── */
function buildAtmosphereClouds() {
  cloudsGroup = new THREE.Group();
  for (let i = 0; i < 38; i++) { // Increased clouds count
    const lat = (Math.random() - 0.5) * 140;
    const lon = Math.random() * 360 - 180;
    const cloud = createPuffyCloud();
    const pos = latLonToVector3(lat, lon, GLOBE_RADIUS + 9 + Math.random() * 8); // Stagger heights
    cloud.position.copy(pos);
    cloud.lookAt(new THREE.Vector3(0, 0, 0));
    cloud.rotateX(Math.PI / 2);
    const s = 0.35 + Math.random() * 0.45; // slightly smaller clouds for depth
    cloud.scale.set(s, s, s);
    cloudsGroup.add(cloud);
  }
  scene.add(cloudsGroup);
}

/* ─────────────────────────────────────────────
   AIRPORT MARKER
   Adds to `targetGroup` so it rotates with earth
───────────────────────────────────────────── */
function drawAirportMarker(code, pos, targetGroup) {
  // Outer halo ring mesh
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(2.8, 0.3, 8, 32),
    new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.4 })
  );
  ring.position.copy(pos);
  ring.lookAt(new THREE.Vector3(0, 0, 0));
  targetGroup.add(ring);

  // Create and place 3D Landmark structure
  const struct = createAirportStructure(code);
  struct.position.copy(pos);

  // Orient structure normal to surface
  const normal = pos.clone().normalize();
  const localUp = new THREE.Vector3(0, 1, 0);
  struct.quaternion.setFromUnitVectors(localUp, normal);
  targetGroup.add(struct);

  // Invisible click hitbox helper (makes clicking/touching the node reliable)
  const hitHelper = new THREE.Mesh(
    new THREE.SphereGeometry(5.0, 8, 8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitHelper.position.copy(pos);
  hitHelper.userData = { airportCode: code };
  targetGroup.add(hitHelper);
  interactiveMarkers.push(hitHelper);

  // Save reference for selected pulsing state
  airportMarkersMap.set(code, {
    ring,
    struct,
    pos,
    baseColor: 0x22c55e
  });
}

function highlightAirport(code) {
  selectedAirportCode = code;
  airportMarkersMap.forEach((marker, key) => {
    if (key === code) {
      marker.ring.material.color.setHex(0xfacc15); // Vibrant selection yellow
      marker.ring.scale.setScalar(1.5);
      marker.ring.material.opacity = 0.8;
      marker.struct.scale.setScalar(1.4); // Scale up landmark structure
    } else {
      // Reset other nodes
      marker.ring.material.color.setHex(marker.baseColor);
      marker.ring.scale.setScalar(1.0);
      marker.ring.material.opacity = 0.4;
      marker.struct.scale.setScalar(1.0);
    }
  });

  // Highlight connected paths to yellow, dim others
  const upperCode = code.toUpperCase();
  flightPaths.forEach(path => {
    if (path.depCode === upperCode || path.arrCode === upperCode) {
      path.mesh.material.color.setHex(0xfacc15); // Yellow tracking
      path.mesh.material.opacity = 0.85;
    } else {
      path.mesh.material.color.setHex(0xffffff); // Default white
      path.mesh.material.opacity = 0.12;
    }
  });
}

function clearAirportHighlight() {
  selectedAirportCode = null;
  airportMarkersMap.forEach((marker) => {
    marker.ring.material.color.setHex(marker.baseColor);
    marker.ring.scale.setScalar(1.0);
    marker.ring.material.opacity = 0.4;
    marker.struct.scale.setScalar(1.0);
  });

  // Reset all paths to white
  flightPaths.forEach(path => {
    path.mesh.material.color.setHex(0xffffff);
    path.mesh.material.opacity = 0.35;
  });
}

window.highlightAirport = highlightAirport;
window.clearAirportHighlight = clearAirportHighlight;

/* ─────────────────────────────────────────────
   FLIGHT ARC PLOTTING
   Everything is added to `targetGroup` so it
   rotates with the earth automatically.
───────────────────────────────────────────── */
function plotFlights(flightsData, targetGroup) {
  // Combine live flight data with hardcoded demo routes
  const routes = [];

  // ① From API data
  if (Array.isArray(flightsData)) {
    flightsData.forEach(f => {
      let depC = f.departureCoordinates;
      let arrC = f.arrivalCoordinates;

      // Fallback: look up from IATA code table
      if (!depC || !depC.lat) depC = getCoords(f.departureCode);
      if (!arrC || !arrC.lat) arrC = getCoords(f.arrivalCode);

      if (depC && arrC) {
        routes.push({
          dep: depC,
          arr: arrC,
          depCode: f.departureCode || '',
          arrCode: f.arrivalCode || ''
        });
      }
    });
  }

  // Unique airport plotting (prevents duplicate meshes overlapping)
  const uniqueAirports = new Map();
  routes.forEach(r => {
    if (r.depCode) uniqueAirports.set(r.depCode.toUpperCase(), r.dep);
    if (r.arrCode) uniqueAirports.set(r.arrCode.toUpperCase(), r.arr);
  });

  uniqueAirports.forEach((coords, code) => {
    const pos = latLonToVector3(coords.lat, coords.lon, GLOBE_RADIUS);
    drawAirportMarker(code, pos, targetGroup);
  });

  // Plot flight arcs and toy planes
  routes.forEach((route, idx) => {
    const pStart = latLonToVector3(route.dep.lat, route.dep.lon, GLOBE_RADIUS);
    const pEnd = latLonToVector3(route.arr.lat, route.arr.lon, GLOBE_RADIUS);

    const dist = pStart.distanceTo(pEnd);
    if (dist < 3) return;

    // Quadratic bezier arc elevated above globe
    const pMid = new THREE.Vector3().addVectors(pStart, pEnd).normalize();
    pMid.multiplyScalar(GLOBE_RADIUS + dist * 0.28 + 18);

    const curve = new THREE.QuadraticBezierCurve3(pStart, pMid, pEnd);

    // Arc line — white by default
    const pts = curve.getPoints(48);
    const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
    const lineMat = new THREE.LineBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0.35
    });
    const lineMesh = new THREE.Line(lineGeo, lineMat);
    targetGroup.add(lineMesh);

    flightPaths.push({
      mesh: lineMesh,
      depCode: route.depCode.toUpperCase(),
      arrCode: route.arrCode.toUpperCase()
    });

    // Toy plane — also added to targetGroup so it inherits rotation
    const plane = createToyPlane();
    targetGroup.add(plane);

    flightParticles.push({
      mesh: plane,
      curve,
      speed: 0.0008 + Math.random() * 0.001,
      progress: (idx / routes.length)   // staggered start
    });
  });
}

/* ─────────────────────────────────────────────
   ANIMATE PLANES ALONG ARCS
   Curves are in earthGroup's LOCAL space.
   Position is set in local space too, so the
   group's rotation carries everything correctly.
───────────────────────────────────────────── */
function animateFlightParticles() {
  flightParticles.forEach(p => {
    p.progress += p.speed;
    if (p.progress >= 1.0) p.progress = 0.0;

    // Curve points are in local (earthGroup) space — set position directly
    const pos = p.curve.getPointAt(p.progress);
    const look = p.curve.getPointAt(Math.min(0.9999, p.progress + 0.008));

    p.mesh.position.copy(pos);
    // lookAt needs a world-space target; convert local look-point to world
    const worldLook = look.clone().applyMatrix4(earthGroup.matrixWorld);
    p.mesh.lookAt(worldLook);
  });

  // Animate selection halo pulsing ring
  if (selectedAirportCode) {
    const marker = airportMarkersMap.get(selectedAirportCode);
    if (marker && marker.ring) {
      const t = Date.now() * 0.006;
      const scale = 1.3 + Math.sin(t) * 0.45;
      marker.ring.scale.setScalar(scale);
      marker.ring.material.opacity = 0.55 + Math.sin(t) * 0.35;
    }
  }
}

/* ─────────────────────────────────────────────
   MAIN INIT
───────────────────────────────────────────── */
const USE_HIGH_POLY_GLTF_MODEL = true; // Set to false to bypass loading the heavy GLB file for high performance 60 FPS rendering

/* Helper loader to fetch the custom GLB plane model */
function loadPlaneModel(callback) {
  if (!USE_HIGH_POLY_GLTF_MODEL) {
    console.log("High-poly GLTF plane model bypassed for performance. Using optimized low-poly procedural toy planes.");
    if (callback) callback();
    return;
  }

  if (planeModelTemplate) {
    if (callback) callback();
    return;
  }

  if (typeof THREE.GLTFLoader === 'undefined') {
    console.warn("THREE.GLTFLoader not found. Falling back to procedural planes.");
    if (callback) callback();
    return;
  }

  const loader = new THREE.GLTFLoader();
  loader.load(
    '/3d_assets/plane.glb',
    (gltf) => {
      planeModelTemplate = gltf.scene;
      console.log("Successfully loaded 3D plane model:", planeModelTemplate);
      if (callback) callback();
    },
    undefined,
    (err) => {
      console.error("Failed to load plane model, falling back to procedural:", err);
      if (callback) callback();
    }
  );
}

function initGlobe(containerId, flightsData) {
  destroyGlobe();

  loadPlaneModel(() => {
    const container = document.getElementById(containerId);
    if (!container) return;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 500;

    // Scene
    scene = new THREE.Scene();
    scene.background = new THREE.Color("rgb(242, 220, 162)");

    // Camera
    camera = new THREE.PerspectiveCamera(42, width / height, 1, 2000);
    camera.position.set(0, 0, 400);

    // Renderer
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = false;
    container.appendChild(renderer.domElement);

    // Controls
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.rotateSpeed = 0.65;
    controls.enableZoom = true;
    controls.minDistance = 150;
    controls.maxDistance = 450;
    controls.autoRotate = false;

    // ── Lights ──
    scene.add(new THREE.AmbientLight(0xffffff, 0.55));

    const sun = new THREE.DirectionalLight(0xfff8e7, 1.1);
    sun.position.set(200, 180, 120);
    scene.add(sun);

    const fill = new THREE.DirectionalLight(0x93c5fd, 0.35);  // cool blue fill
    fill.position.set(-200, -120, -80);
    scene.add(fill);

    // ── Build flight scene group for flight simulation ──
    flightSceneGroup = new THREE.Group();
    flightSceneGroup.scale.setScalar(0);
    flightSceneGroup.visible = false;
    scene.add(flightSceneGroup);

    // Flying toy plane inside the flight scene (scaled up 10x and placed more forward)
    flightPlane = createToyPlane();
    flightPlane.scale.setScalar(22.0); // scaled up by 10x (from 2.2) for focus
    flightPlane.position.set(0, 0, 150); // placed more forward (closer to camera)
    flightPlane.rotation.set(0.15, -Math.PI / 3, 0.05); // elegant diagonal angle
    flightSceneGroup.add(flightPlane);

    // Pre-populate clouds in the flight scene (placed behind the plane: Z <= 120)
    flightClouds = [];
    for (let i = 0; i < 20; i++) {
      const cloud = createPuffyCloud();
      const s = 0.8 + Math.random() * 1.2;
      cloud.scale.set(s, s, s);
      cloud.position.set(
        (Math.random() - 0.5) * 220, // X
        (Math.random() - 0.5) * 120 - 15, // Y
        Math.random() * 420 - 300 // Z: ranges from -300 to +120 (behind plane at Z=150)
      );
      flightSceneGroup.add(cloud);
      flightClouds.push(cloud);
    }

    // ── Build earth texture ──
    buildEarthTexture((texture) => {
      // Create the earthGroup FIRST — all surface objects belong here
      earthGroup = new THREE.Group();
      scene.add(earthGroup);

      const geo = new THREE.SphereGeometry(GLOBE_RADIUS, 64, 64);
      const mat = new THREE.MeshStandardMaterial({
        map: texture,
        roughness: 0.78,
        metalness: 0.06
      });
      globeMesh = new THREE.Mesh(geo, mat);
      earthGroup.add(globeMesh);  // ← globe mesh is a child of earthGroup

      buildAtmosphereClouds();
      plotFlights(flightsData, earthGroup);  // ← pass earthGroup as target
    });

    // ── Resize ──
    window.addEventListener('resize', onWindowResize);

    // ── Pointer events (Click vs Drag Detection) ──
    let pointerDownMouse = { x: 0, y: 0 };

    function handlePointerDown(e) {
      pointerDownMouse.x = e.clientX;
      pointerDownMouse.y = e.clientY;
    }

    function handlePointerUp(e) {
      const moveX = Math.abs(e.clientX - pointerDownMouse.x);
      const moveY = Math.abs(e.clientY - pointerDownMouse.y);
      if (moveX > 5 || moveY > 5) return; // Dragged, don't trigger select

      const rect = renderer.domElement.getBoundingClientRect();
      const mouse = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );

      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(interactiveMarkers);

      if (intersects.length > 0) {
        const code = intersects[0].object.userData.airportCode;
        highlightAirport(code);
        if (typeof window.onAirportSelected === 'function') {
          window.onAirportSelected(code);
        }
      } else {
        clearAirportHighlight();
        if (typeof window.onAirportDeselected === 'function') {
          window.onAirportDeselected();
        }
      }
    }

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    // ── Animation loop ──
    function animate() {
      animationFrameId = requestAnimationFrame(animate);

      // Smoothly scale scenes
      if (earthGroup) {
        // Rotate the whole earthGroup — unless booking is in progress
        if (!window.globeRotationPaused) {
          earthGroup.rotation.y += 0.0007;
        }

        const curScale = earthGroup.scale.x;
        const nextScale = THREE.MathUtils.lerp(curScale, targetEarthScale, 0.05);
        earthGroup.scale.setScalar(nextScale);
        if (cloudsGroup) cloudsGroup.scale.setScalar(nextScale);

        if (targetEarthScale === 0 && nextScale < 0.005) {
          earthGroup.visible = false;
          if (cloudsGroup) cloudsGroup.visible = false;
        } else {
          earthGroup.visible = true;
          if (cloudsGroup) cloudsGroup.visible = true;
        }
      }

      if (cloudsGroup && cloudsGroup.visible) {
        cloudsGroup.rotation.y -= 0.0002;
        cloudsGroup.rotation.x += 0.00005;
      }

      // Update flight scene transitions
      if (flightSceneGroup) {
        const curScale = flightSceneGroup.scale.x;
        const nextScale = THREE.MathUtils.lerp(curScale, targetFlightSceneScale, 0.05);
        flightSceneGroup.scale.setScalar(nextScale);

        if (targetFlightSceneScale === 0 && nextScale < 0.005) {
          flightSceneGroup.visible = false;
        } else {
          flightSceneGroup.visible = true;
        }
      }

      // Animate flight scene plane and clouds (illusion of speed)
      if (flightSceneGroup && flightSceneGroup.visible && flightPlane) {
        const t = Date.now() * 0.0015;
        flightPlane.position.y = Math.sin(t) * 2.5;
        flightPlane.rotation.z = -Math.PI / 3 + Math.sin(t * 0.7) * 0.08;
        flightPlane.rotation.x = 0.15 + Math.cos(t * 0.5) * 0.04;

        const speed = 2.8;
        flightClouds.forEach(cloud => {
          // Move clouds diagonally opposite to the plane's flight direction (-X, +Z)
          cloud.position.x += speed * 0.866;
          cloud.position.z -= speed * 0.5;

          // Wrap/recycle clouds when they exit the visible boundaries (wrap to behind the plane: Z <= 120)
          if (cloud.position.z < -300 || cloud.position.x > 220) {
            cloud.position.x = -220 + (Math.random() - 0.5) * 40;
            cloud.position.y = (Math.random() - 0.5) * 120 - 15;
            cloud.position.z = 100 + Math.random() * 20;
          }
        });
      }

      animateFlightParticles();
      controls.update();
      renderer.render(scene, camera);
    }

    // Apply the active state if set before initialization completed
    if (window.currentGlobeViewState === 'booking') {
      targetEarthScale = 0.0;
      targetFlightSceneScale = 1.0;
      if (flightSceneGroup) {
        flightSceneGroup.visible = true;
      }
    } else {
      targetEarthScale = 1.0;
      targetFlightSceneScale = 0.0;
      if (flightSceneGroup) {
        flightSceneGroup.visible = false;
      }
    }

    animate();

    // Attach pointer handlers to renderer for clean disposal
    renderer.domElement._pd = handlePointerDown;
    renderer.domElement._pu = handlePointerUp;
  });
}

/* ─────────────────────────────────────────────
   WINDOW RESIZE
───────────────────────────────────────────── */
function onWindowResize() {
  if (!camera || !renderer) return;
  const c = renderer.domElement.parentElement;
  if (!c) return;
  const w = c.clientWidth, h = c.clientHeight || 500;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}

/* ─────────────────────────────────────────────
   CLEANUP
───────────────────────────────────────────── */
function destroyGlobe() {
  if (animationFrameId) { cancelAnimationFrame(animationFrameId); animationFrameId = null; }
  window.removeEventListener('resize', onWindowResize);

  if (renderer && renderer.domElement) {
    if (renderer.domElement._pd) renderer.domElement.removeEventListener('pointerdown', renderer.domElement._pd);
    if (renderer.domElement._pu) renderer.domElement.removeEventListener('pointerup', renderer.domElement._pu);
  }

  if (scene) {
    scene.traverse(obj => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        (Array.isArray(obj.material) ? obj.material : [obj.material]).forEach(m => m.dispose());
      }
    });
    scene = null;
  }
  if (renderer) {
    const cv = renderer.domElement;
    if (cv && cv.parentElement) cv.parentElement.removeChild(cv);
    renderer.dispose();
    renderer = null;
  }
  camera = null; controls = null; globeMesh = null; earthGroup = null; cloudsGroup = null;
  flightParticles = [];
  interactiveMarkers = [];
  airportMarkersMap.clear();
  selectedAirportCode = null;
  flightPaths = [];

  // Cleanup flight scene variables
  flightSceneGroup = null;
  flightClouds = [];
  flightPlane = null;
  targetEarthScale = 1.0;
  targetFlightSceneScale = 0.0;
}

function setGlobeViewState(state) {
  window.currentGlobeViewState = state;
  if (state === 'booking') {
    targetEarthScale = 0.0;
    targetFlightSceneScale = 1.0;
    if (flightSceneGroup) {
      flightSceneGroup.visible = true;
    }
  } else {
    targetEarthScale = 1.0;
    targetFlightSceneScale = 0.0;
    if (earthGroup) {
      earthGroup.visible = true;
    }
  }
}

window.initGlobe = initGlobe;
window.destroyGlobe = destroyGlobe;
window.setGlobeViewState = setGlobeViewState;
