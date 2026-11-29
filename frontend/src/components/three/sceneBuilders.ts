import * as THREE from "three";

export interface DeskBelongingsParts {
  laptop: THREE.Group;
  books: THREE.Group;
  notebook: THREE.Group;
  bottle: THREE.Mesh;
  coffeeCup: THREE.Group;
  headphones: THREE.Group;
  backpack: THREE.Group;
  pencilCase: THREE.Mesh;
}

export interface Desk3DObjects {
  tableId: string;
  deskIndex: number;
  group: THREE.Group;
  position: THREE.Vector3;
  seatPosition: THREE.Vector3;
  aisleWaypoint: THREE.Vector3;
  ledStripMat: THREE.MeshStandardMaterial;
  haloMat: THREE.MeshBasicMaterial;
  haloMesh: THREE.Mesh;
  belongingsGroup: THREE.Group;
  belongingsParts: DeskBelongingsParts;
  screenMat: THREE.MeshStandardMaterial;
  labelCanvas: HTMLCanvasElement;
  labelTexture: THREE.CanvasTexture;
  hitBox: THREE.Mesh;
}

export interface Student3D {
  id: string;
  tableId: string;
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  head: THREE.Mesh;
  state: "walking_in" | "sitting" | "walking_out";
  waypoints: THREE.Vector3[];
  waypointIndex: number;
  walkPhase: number;
  sitTimer: number;
  sitDuration: number;
  willLeaveItems: boolean;
}

export interface CctvCamera3D {
  group: THREE.Group;
  coneGroup: THREE.Group;
  scanRing: THREE.Mesh;
  lensWorldPos: THREE.Vector3;
  lookTarget: THREE.Vector3;
}

const SHIRT_COLORS = [
  0x3b82f6, 0x8b5cf6, 0xec4899, 0x14b8a6, 0xf97316, 0xeab308, 0x22c55e, 0x6366f1,
];

const BOOK_COLORS = [0xef4444, 0x3b82f6, 0x10b981, 0xf59e0b, 0x8b5cf6, 0xec4899, 0x06b6d4];

export function buildLibraryRoom(scene: THREE.Scene): void {
  // Floor (warm library wood)
  const floorGeo = new THREE.PlaneGeometry(24, 18);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.78,
    metalness: 0.08,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Subtle floor grid / aisle lines
  const grid = new THREE.GridHelper(22, 22, 0x334155, 0x1e293b);
  grid.position.y = 0.01;
  scene.add(grid);

  // Carpet runner in center study zone
  const carpet = new THREE.Mesh(
    new THREE.PlaneGeometry(14.8, 10.6),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.95 })
  );
  carpet.rotation.x = -Math.PI / 2;
  carpet.position.set(0, 0.015, -0.3);
  carpet.receiveShadow = true;
  scene.add(carpet);

  // Back wall & side walls
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(24, 5.2, 0.3), wallMat);
  backWall.position.set(0, 2.6, -8.8);
  backWall.receiveShadow = true;
  scene.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5.2, 18), wallMat);
  leftWall.position.set(-11.8, 2.6, 0);
  scene.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5.2, 18), wallMat);
  rightWall.position.set(11.8, 2.6, 0);
  scene.add(rightWall);

  // Tall glowing library windows on the right wall
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.7,
    roughness: 0.2,
  });
  for (let i = -1; i <= 1; i++) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.0, 3.4), windowMat);
    win.position.set(11.62, 2.7, i * 4.8);
    scene.add(win);
  }

  // Bookshelves along back wall
  const shelfMat = new THREE.MeshStandardMaterial({ color: 0x5c3d2e, roughness: 0.75 });
  for (let s = -3; s <= 3; s++) {
    const shelfGroup = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.6, 0.65), shelfMat);
    frame.position.y = 1.8;
    frame.castShadow = true;
    frame.receiveShadow = true;
    shelfGroup.add(frame);

    // Books on 4 shelf rows
    for (let row = 0; row < 4; row++) {
      const y = 0.65 + row * 0.8;
      for (let b = 0; b < 9; b++) {
        const bw = 0.16 + ((b + row) % 3) * 0.04;
        const bh = 0.42 + ((b * 3 + row) % 4) * 0.06;
        const book = new THREE.Mesh(
          new THREE.BoxGeometry(bw, bh, 0.38),
          new THREE.MeshStandardMaterial({
            color: BOOK_COLORS[(b + row * 2 + Math.abs(s)) % BOOK_COLORS.length],
            roughness: 0.6,
          })
        );
        book.position.set(-1.05 + b * 0.26, y, 0.18);
        shelfGroup.add(book);
      }
    }
    shelfGroup.position.set(s * 3.0, 0, -8.25);
    scene.add(shelfGroup);
  }

  // Entrance mat & doorway marker on front-left
  const entranceMat = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 1.4),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0369a1, emissiveIntensity: 0.35 })
  );
  entranceMat.rotation.x = -Math.PI / 2;
  entranceMat.position.set(-8.6, 0.02, 7.2);
  scene.add(entranceMat);

  // Overhead ceiling beams for CCTV cameras
  const beamMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.4, roughness: 0.5 });
  for (const z of [-2.8, 2.2]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(22, 0.18, 0.28), beamMat);
    beam.position.set(0, 4.9, z);
    scene.add(beam);
  }
}

export const STAFF_STATION_POS = new THREE.Vector3(8.5, 0, 6.2);

export function buildStaffStation(scene: THREE.Scene): void {
  const station = new THREE.Group();
  station.position.copy(STAFF_STATION_POS);

  // Raised circular platform mat under Staff Desk
  const pad = new THREE.Mesh(
    new THREE.CircleGeometry(1.9, 32),
    new THREE.MeshBasicMaterial({ color: 0x2bb74c, transparent: true, opacity: 0.14 })
  );
  pad.rotation.x = -Math.PI / 2;
  pad.position.y = 0.02;
  station.add(pad);

  // L-shaped Reception / Admin Desk
  const counterMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.2 });
  const topMat = new THREE.MeshStandardMaterial({ color: 0x2bb74c, roughness: 0.4 });
  const mainCounter = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.95, 0.85), counterMat);
  mainCounter.position.set(0, 0.475, 0);
  mainCounter.castShadow = true;
  mainCounter.receiveShadow = true;
  station.add(mainCounter);

  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.08, 0.95), topMat);
  counterTop.position.set(0, 0.96, 0);
  station.add(counterTop);

  // Dual Admin Monitors
  const monMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.9,
  });
  for (const mx of [-0.45, 0.45]) {
    const monitor = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.38, 0.04), monMat);
    monitor.position.set(mx, 1.24, -0.1);
    station.add(monitor);
  }

  // Staff Member Avatar seated behind counter
  const staffAvatar = buildStudentAvatar("staff-admin", "STAFF", 6);
  staffAvatar.group.position.set(0, -0.15, 0.55);
  staffAvatar.leftLeg.rotation.x = -Math.PI / 2.2;
  staffAvatar.rightLeg.rotation.x = -Math.PI / 2.2;
  staffAvatar.leftArm.rotation.x = -0.85;
  staffAvatar.rightArm.rotation.x = -0.85;
  station.add(staffAvatar.group);

  // Floating "GÖREVLİ İSTASYONU" Label
  const canvas = document.createElement("canvas");
  canvas.width = 280;
  canvas.height = 84;
  drawDeskLabelCanvas(canvas, "GÖREVLİ", "DANIŞMA NOKTASI", "#34d399");
  const tex = new THREE.CanvasTexture(canvas);
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false })
  );
  sprite.scale.set(1.65, 0.5, 1);
  sprite.position.set(0, 2.25, 0);
  station.add(sprite);

  scene.add(station);
}

/**
 * Computes the shortest collision-free corridor path from the Staff Station
 * to a given desk (using right main corridor + inter-row aisle lanes).
 */
export function computeShortestAislePath(desk: Desk3DObjects): {
  points: THREE.Vector3[];
  distanceMeters: number;
  walkSeconds: number;
} {
  const start = new THREE.Vector3(STAFF_STATION_POS.x - 1.35, 0.08, STAFF_STATION_POS.z);
  const rightCorridorX = 7.15;
  const rowAisleZ = desk.aisleWaypoint.z;
  const deskApproach = new THREE.Vector3(desk.position.x, 0.08, rowAisleZ);
  const deskTarget = new THREE.Vector3(desk.position.x, 0.08, desk.seatPosition.z + 0.38);

  const points: THREE.Vector3[] = [
    start,
    new THREE.Vector3(rightCorridorX, 0.08, STAFF_STATION_POS.z),
    new THREE.Vector3(rightCorridorX, 0.08, rowAisleZ),
    deskApproach,
    deskTarget,
  ];

  let totalDist = 0;
  for (let i = 1; i < points.length; i++) {
    totalDist += points[i - 1].distanceTo(points[i]);
  }
  const distanceMeters = Math.round(totalDist * 10) / 10;
  const walkSeconds = Math.max(2, Math.round(distanceMeters / 1.25));
  return { points, distanceMeters, walkSeconds };
}

export function buildNavigationRoute3D(points: THREE.Vector3[]): {
  group: THREE.Group;
  curve: THREE.CatmullRomCurve3;
  pulseBeads: THREE.Mesh[];
} {
  const group = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3(points, false, "catmullrom", 0.08);

  // Glowing path tube along the floor
  const tubeGeo = new THREE.TubeGeometry(curve, 64, 0.085, 8, false);
  const tubeMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.9,
  });
  const tube = new THREE.Mesh(tubeGeo, tubeMat);
  group.add(tube);

  // Target beacon ring at destination
  const endPt = points[points.length - 1];
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.42, 0.56, 32),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(endPt.x, 0.06, endPt.z);
  group.add(ring);

  // Animated directional beads flowing from Staff -> Problem Desk
  const pulseBeads: THREE.Mesh[] = [];
  const beadGeo = new THREE.SphereGeometry(0.14, 14, 14);
  const beadMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (let i = 0; i < 4; i++) {
    const bead = new THREE.Mesh(beadGeo, beadMat);
    group.add(bead);
    pulseBeads.push(bead);
  }

  return { group, curve, pulseBeads };
}

export function drawDeskLabelCanvas(
  canvas: HTMLCanvasElement,
  tableId: string,
  statusText: string,
  accentHex: string
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "rgba(2, 6, 23, 0.86)";
  ctx.beginPath();
  ctx.roundRect(4, 4, canvas.width - 8, canvas.height - 8, 16);
  ctx.fill();

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 28px Inter, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(tableId, canvas.width / 2, 38);

  ctx.fillStyle = accentHex;
  ctx.font = "bold 20px monospace";
  ctx.fillText(statusText, canvas.width / 2, 66);
}

const BAG_COLORS = [0x1e3a8a, 0x166534, 0x7c2d12, 0x374151, 0x581c87, 0x0f766e];
const LAPTOP_COLORS = [0xcbd5e1, 0x334155, 0x94a3b8, 0x1e293b];

export function buildDeskUnit(tableId: string, deskIndex: number, x: number, z: number): Desk3DObjects {
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  // Wooden desk top
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xb07d4f, roughness: 0.6 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.4 });

  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 1.05), woodMat);
  deskTop.position.set(0, 0.76, 0);
  deskTop.castShadow = true;
  deskTop.receiveShadow = true;
  group.add(deskTop);

  // Desk divider back panel
  const divider = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.32, 0.05),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 })
  );
  divider.position.set(0, 0.96, -0.5);
  divider.castShadow = true;
  group.add(divider);

  // 4 legs
  for (const lx of [-0.85, 0.85]) {
    for (const lz of [-0.45, 0.45]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.74, 0.06), legMat);
      leg.position.set(lx, 0.37, lz);
      leg.castShadow = true;
      group.add(leg);
    }
  }

  // Glowing 3D Status LED strip on front edge of desk
  const ledStripMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x10b981,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.055, 0.045), ledStripMat);
  ledStrip.position.set(0, 0.76, 0.53);
  group.add(ledStrip);

  // Floor status ring halo around desk
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0x10b981,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
  });
  const haloMesh = new THREE.Mesh(new THREE.RingGeometry(1.05, 1.24, 32), haloMat);
  haloMesh.rotation.x = -Math.PI / 2;
  haloMesh.position.set(0, 0.025, 0.15);
  group.add(haloMesh);

  // Study chair
  const chairMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 });
  const chairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.06, 0.48), chairMat);
  chairSeat.position.set(0, 0.45, 0.72);
  chairSeat.castShadow = true;
  group.add(chairSeat);

  const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.48, 0.06), chairMat);
  chairBack.position.set(0, 0.7, 0.94);
  chairBack.castShadow = true;
  group.add(chairBack);

  const chairStem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.44, 10), legMat);
  chairStem.position.set(0, 0.22, 0.72);
  group.add(chairStem);

  const chairBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.04, 12), legMat);
  chairBase.position.set(0, 0.03, 0.72);
  group.add(chairBase);

  // Belongings Group (Individually toggleable & color-varied per desk!)
  const belongingsGroup = new THREE.Group();

  // 1. Laptop (color varies per desk)
  const laptop = new THREE.Group();
  const laptopMat = new THREE.MeshStandardMaterial({
    color: LAPTOP_COLORS[deskIndex % LAPTOP_COLORS.length],
    metalness: 0.75,
    roughness: 0.25,
  });
  const laptopBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.025, 0.32), laptopMat);
  laptopBase.position.set(-0.08, 0.815, 0.02);
  laptopBase.castShadow = true;
  laptop.add(laptopBase);

  const lidGroup = new THREE.Group();
  lidGroup.position.set(-0.08, 0.825, -0.14);
  lidGroup.rotation.x = -0.22;
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.31, 0.02), laptopMat);
  lid.position.set(0, 0.155, 0);
  lidGroup.add(lid);

  const screenMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.9,
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.41, 0.26), screenMat);
  screen.position.set(0, 0.155, 0.012);
  lidGroup.add(screen);
  laptop.add(lidGroup);
  belongingsGroup.add(laptop);

  // 2. Stacked Textbooks (varied colors per desk)
  const books = new THREE.Group();
  const book1Color = BOOK_COLORS[deskIndex % BOOK_COLORS.length];
  const book2Color = BOOK_COLORS[(deskIndex + 3) % BOOK_COLORS.length];
  const book1 = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.05, 0.26),
    new THREE.MeshStandardMaterial({ color: book1Color, roughness: 0.65 })
  );
  book1.position.set(0.48, 0.825, -0.06);
  book1.rotation.y = -0.15;
  book1.castShadow = true;
  books.add(book1);

  const book2 = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.045, 0.23),
    new THREE.MeshStandardMaterial({ color: book2Color, roughness: 0.65 })
  );
  book2.position.set(0.46, 0.87, -0.05);
  book2.rotation.y = 0.12;
  book2.castShadow = true;
  books.add(book2);
  belongingsGroup.add(books);

  // 3. Open Spiral Notebook
  const notebook = new THREE.Group();
  const nbCover = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.02, 0.24),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 })
  );
  nbCover.position.set(-0.56, 0.815, 0.12);
  nbCover.rotation.y = 0.2;
  nbCover.castShadow = true;
  notebook.add(nbCover);
  const pen = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 0.22, 8),
    new THREE.MeshStandardMaterial({ color: 0x0f172a })
  );
  pen.rotation.z = Math.PI / 2;
  pen.rotation.y = 0.4;
  pen.position.set(-0.52, 0.835, 0.12);
  notebook.add(pen);
  belongingsGroup.add(notebook);

  // 4. Water Bottle
  const bottle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 0.22, 12),
    new THREE.MeshStandardMaterial({
      color: deskIndex % 2 === 0 ? 0x06b6d4 : 0x10b981,
      roughness: 0.2,
      metalness: 0.25,
    })
  );
  bottle.position.set(-0.68, 0.91, -0.2);
  bottle.castShadow = true;
  belongingsGroup.add(bottle);

  // 5. Coffee Mug / Thermos
  const coffeeCup = new THREE.Group();
  const mug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.042, 0.13, 12),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 })
  );
  mug.position.set(0.68, 0.865, 0.24);
  mug.castShadow = true;
  coffeeCup.add(mug);
  belongingsGroup.add(coffeeCup);

  // 6. Over-Ear Headphones resting on desk
  const headphones = new THREE.Group();
  const hpMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.4 });
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.02, 8, 16, Math.PI), hpMat);
  band.rotation.x = Math.PI / 2;
  band.position.set(0.22, 0.82, 0.28);
  headphones.add(band);
  const earL = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 10), hpMat);
  earL.position.set(0.11, 0.825, 0.28);
  headphones.add(earL);
  const earR = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 10), hpMat);
  earR.position.set(0.33, 0.825, 0.28);
  headphones.add(earR);
  belongingsGroup.add(headphones);

  // 7. Pencil Case
  const pencilCase = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.055, 0.09),
    new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.7 })
  );
  pencilCase.position.set(-0.22, 0.83, 0.32);
  pencilCase.rotation.y = -0.1;
  pencilCase.castShadow = true;
  belongingsGroup.add(pencilCase);

  // 8. Backpack (color & side varies per desk)
  const backpack = new THREE.Group();
  const bagColor = BAG_COLORS[deskIndex % BAG_COLORS.length];
  const bagSide = deskIndex % 2 === 0 ? 0.56 : -0.56;
  const bagMat = new THREE.MeshStandardMaterial({ color: bagColor, roughness: 0.85 });
  const bagBody = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.44, 0.22), bagMat);
  bagBody.position.set(bagSide, 0.22, 0.72);
  bagBody.rotation.y = deskIndex % 2 === 0 ? 0.25 : -0.25;
  bagBody.castShadow = true;
  backpack.add(bagBody);

  const bagPocket = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.18, 0.06),
    new THREE.MeshStandardMaterial({ color: bagColor, roughness: 0.7 })
  );
  bagPocket.position.set(bagSide, 0.16, 0.84);
  bagPocket.rotation.y = deskIndex % 2 === 0 ? 0.25 : -0.25;
  backpack.add(bagPocket);
  belongingsGroup.add(backpack);

  belongingsGroup.visible = false;
  group.add(belongingsGroup);

  const belongingsParts: DeskBelongingsParts = {
    laptop,
    books,
    notebook,
    bottle,
    coffeeCup,
    headphones,
    backpack,
    pencilCase,
  };

  // Floating 3D label sprite
  const labelCanvas = document.createElement("canvas");
  labelCanvas.width = 220;
  labelCanvas.height = 84;
  drawDeskLabelCanvas(labelCanvas, tableId, "BOŞ", "#34d399");
  const labelTexture = new THREE.CanvasTexture(labelCanvas);
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: labelTexture, transparent: true, depthTest: false })
  );
  sprite.scale.set(1.2, 0.46, 1);
  sprite.position.set(0, 1.85, -0.2);
  group.add(sprite);

  // Invisible click hitbox for smooth raycasting
  const hitBox = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 1.8, 1.8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitBox.position.set(0, 0.9, 0.2);
  hitBox.userData = { tableId };
  group.add(hitBox);

  const position = new THREE.Vector3(x, 0, z);
  const seatPosition = new THREE.Vector3(x, 0, z + 0.72);
  const aisleWaypoint = new THREE.Vector3(x, 0, z + 1.65);

  return {
    tableId,
    deskIndex,
    group,
    position,
    seatPosition,
    aisleWaypoint,
    ledStripMat,
    haloMat,
    haloMesh,
    belongingsGroup,
    belongingsParts,
    screenMat,
    labelCanvas,
    labelTexture,
    hitBox,
  };
}

export function buildStudentAvatar(id: string, tableId: string, colorIndex: number): Student3D {
  const group = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.7 });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: SHIRT_COLORS[colorIndex % SHIRT_COLORS.length],
    roughness: 0.7,
  });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.9 });

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.54, 0.24), shirtMat);
  torso.position.y = 0.98;
  torso.castShadow = true;
  group.add(torso);

  // Head + hair cap
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), skinMat);
  head.position.y = 1.44;
  head.castShadow = true;
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.165, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
  hair.position.y = 0.02;
  head.add(hair);
  group.add(head);

  // Arms
  const armGeo = new THREE.BoxGeometry(0.12, 0.44, 0.12);
  const leftArm = new THREE.Mesh(armGeo, shirtMat);
  leftArm.position.set(-0.28, 0.96, 0);
  leftArm.castShadow = true;
  group.add(leftArm);

  const rightArm = new THREE.Mesh(armGeo, shirtMat);
  rightArm.position.set(0.28, 0.96, 0);
  rightArm.castShadow = true;
  group.add(rightArm);

  // Legs
  const legGeo = new THREE.BoxGeometry(0.15, 0.68, 0.16);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.11, 0.36, 0);
  leftLeg.castShadow = true;
  group.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.11, 0.36, 0);
  rightLeg.castShadow = true;
  group.add(rightLeg);

  return {
    id,
    tableId,
    group,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    head,
    state: "sitting",
    waypoints: [],
    waypointIndex: 0,
    walkPhase: 0,
    sitTimer: 0,
    sitDuration: 14,
    willLeaveItems: true,
  };
}

export function buildCctvCamera(
  x: number,
  y: number,
  z: number,
  targetX: number,
  targetZ: number
): CctvCamera3D {
  const group = new THREE.Group();
  group.position.set(x, y, z);

  // Ceiling mount
  const mountMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.3 });
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.2 });

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.45, 10), mountMat);
  pole.position.y = -0.22;
  group.add(pole);

  // Camera head aimed at target
  const headPivot = new THREE.Group();
  headPivot.position.y = -0.45;
  group.add(headPivot);

  const housing = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.42), bodyMat);
  housing.castShadow = true;
  headPivot.add(housing);

  const lens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.065, 0.08, 16),
    new THREE.MeshStandardMaterial({ color: 0x020617, metalness: 0.9, roughness: 0.1 })
  );
  lens.rotation.x = Math.PI / 2;
  lens.position.z = 0.22;
  headPivot.add(lens);

  const recLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.025, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xf43f5e })
  );
  recLed.position.set(0.07, 0.05, 0.21);
  headPivot.add(recLed);

  // Point camera head toward target
  const lookTarget = new THREE.Vector3(targetX, 0.6, targetZ);
  const lensWorldPos = new THREE.Vector3(x, y - 0.45, z);
  const dist = lensWorldPos.distanceTo(lookTarget);

  // 3D Volumetric Camera Scan Cone (FOV Frustum!)
  const coneGroup = new THREE.Group();
  const coneRadius = 2.85;
  const coneGeo = new THREE.ConeGeometry(coneRadius, dist, 4, 1, true);
  // Orient cone apex at origin, base extending along +Z
  coneGeo.translate(0, -dist / 2, 0);
  coneGeo.rotateX(-Math.PI / 2);
  coneGeo.rotateZ(Math.PI / 4);

  const coneMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.11,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const coneMesh = new THREE.Mesh(coneGeo, coneMat);
  coneGroup.add(coneMesh);

  // Crisp wireframe frustum edges
  const wire = new THREE.LineSegments(
    new THREE.EdgesGeometry(coneGeo),
    new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.5 })
  );
  coneGroup.add(wire);

  // Animated scan ring sweeping along the cone
  const scanRing = new THREE.Mesh(
    new THREE.RingGeometry(0.85, 0.96, 4),
    new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  scanRing.rotation.z = Math.PI / 4;
  scanRing.position.z = dist * 0.5;
  coneGroup.add(scanRing);

  headPivot.add(coneGroup);
  headPivot.lookAt(lookTarget);

  return {
    group,
    coneGroup,
    scanRing,
    lensWorldPos,
    lookTarget,
  };
}
