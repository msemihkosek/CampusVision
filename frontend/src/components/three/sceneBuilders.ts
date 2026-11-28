import * as THREE from "three";

export interface Desk3DObjects {
  tableId: string;
  group: THREE.Group;
  position: THREE.Vector3;
  seatPosition: THREE.Vector3;
  aisleWaypoint: THREE.Vector3;
  ledStripMat: THREE.MeshStandardMaterial;
  haloMat: THREE.MeshBasicMaterial;
  haloMesh: THREE.Mesh;
  belongingsGroup: THREE.Group;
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

export function buildDeskUnit(tableId: string, x: number, z: number): Desk3DObjects {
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

  // Belongings Group (Laptop + Textbook + Notebook + Water Bottle + Backpack)
  const belongingsGroup = new THREE.Group();

  // Laptop base
  const laptopMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.75, roughness: 0.25 });
  const laptopBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.025, 0.32), laptopMat);
  laptopBase.position.set(-0.08, 0.815, 0.02);
  laptopBase.castShadow = true;
  belongingsGroup.add(laptopBase);

  // Laptop lid + glowing screen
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
  belongingsGroup.add(lidGroup);

  // Open textbook / notebook on right side of desk
  const bookCover = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.035, 0.26),
    new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.6 })
  );
  bookCover.position.set(0.46, 0.82, 0.06);
  bookCover.rotation.y = -0.18;
  bookCover.castShadow = true;
  belongingsGroup.add(bookCover);

  const pages = new THREE.Mesh(
    new THREE.BoxGeometry(0.33, 0.02, 0.23),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 })
  );
  pages.position.set(0.46, 0.842, 0.06);
  pages.rotation.y = -0.18;
  belongingsGroup.add(pages);

  // Water bottle
  const bottle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 0.22, 12),
    new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.2, metalness: 0.2 })
  );
  bottle.position.set(-0.66, 0.91, -0.15);
  belongingsGroup.add(bottle);

  // Backpack resting beside the chair
  const bagMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.85 });
  const bagBody = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.44, 0.22), bagMat);
  bagBody.position.set(0.56, 0.22, 0.72);
  bagBody.rotation.y = 0.25;
  bagBody.castShadow = true;
  belongingsGroup.add(bagBody);

  const bagPocket = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.18, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.8 })
  );
  bagPocket.position.set(0.58, 0.16, 0.84);
  bagPocket.rotation.y = 0.25;
  belongingsGroup.add(bagPocket);

  belongingsGroup.visible = false;
  group.add(belongingsGroup);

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
    group,
    position,
    seatPosition,
    aisleWaypoint,
    ledStripMat,
    haloMat,
    haloMesh,
    belongingsGroup,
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
