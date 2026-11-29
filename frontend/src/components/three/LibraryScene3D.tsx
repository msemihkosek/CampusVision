import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { Camera, Eye, EyeOff, Focus, Navigation, ScanEye, Video, X } from "lucide-react";
import type { ScenarioType, TableState } from "../../types/simulation";
import {
  buildCctvCamera,
  buildDeskUnit,
  buildLibraryRoom,
  buildNavigationRoute3D,
  buildStaffStation,
  buildStudentAvatar,
  computeShortestAislePath,
  drawDeskLabelCanvas,
  type CctvCamera3D,
  type Desk3DObjects,
  type Student3D,
} from "./sceneBuilders";

export type CameraViewMode = "orbit" | "cctv" | "desk";

export interface LibraryScene3DHandle {
  captureCurrentFrame: () => string | null;
}

interface LibraryScene3DProps {
  tables: TableState[];
  selectedTableId: string;
  routeTargetTableId: string | null;
  limitMinutes: number;
  simRunning: boolean;
  onSelectTable: (tableId: string) => void;
  onRequestRoute: (tableId: string) => void;
  onClearRoute: () => void;
  onAutonomousScenarioChange: (tableId: string, scenario: ScenarioType) => void;
  onAnalyzeLive3D: (base64Jpeg: string) => void;
  analyzing3D: boolean;
}

const ENTRANCE_POS = new THREE.Vector3(-8.6, 0, 7.2);

function getDeskCoords(index: number): { x: number; z: number } {
  const col = index % 4;
  const row = Math.floor(index / 4);
  const x = -5.1 + col * 3.4;
  const z = -4.2 + row * 3.6;
  return { x, z };
}

export const LibraryScene3D = forwardRef<LibraryScene3DHandle, LibraryScene3DProps>(
  function LibraryScene3D(
    {
      tables,
      selectedTableId,
      routeTargetTableId,
      limitMinutes,
      simRunning,
      onSelectTable,
      onRequestRoute,
      onClearRoute,
      onAutonomousScenarioChange,
      onAnalyzeLive3D,
      analyzing3D,
    },
    ref
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
    const controlsRef = useRef<OrbitControls | null>(null);
    const desksRef = useRef<Map<string, Desk3DObjects>>(new Map());
    const studentsRef = useRef<Map<string, Student3D>>(new Map());
    const cctvCamerasRef = useRef<CctvCamera3D[]>([]);
    const sceneRef = useRef<THREE.Scene | null>(null);
    const routeRef = useRef<{
      group: THREE.Group;
      curve: THREE.CatmullRomCurve3;
      pulseBeads: THREE.Mesh[];
    } | null>(null);

    const tablesRef = useRef<TableState[]>(tables);
    const simRunningRef = useRef<boolean>(simRunning);
    const selectedTableIdRef = useRef<string>(selectedTableId);
    const onSelectRef = useRef(onSelectTable);
    const onScenarioRef = useRef(onAutonomousScenarioChange);

    const [showScanCones, setShowScanCones] = useState(true);
    const [viewMode, setViewMode] = useState<CameraViewMode>("orbit");
    const [routeMeta, setRouteMeta] = useState<{
      tableId: string;
      distanceMeters: number;
      walkSeconds: number;
    } | null>(null);
    const showScanConesRef = useRef(showScanCones);

    useEffect(() => {
      tablesRef.current = tables;
    }, [tables]);
    useEffect(() => {
      simRunningRef.current = simRunning;
    }, [simRunning]);
    useEffect(() => {
      selectedTableIdRef.current = selectedTableId;
    }, [selectedTableId]);
    useEffect(() => {
      onSelectRef.current = onSelectTable;
    }, [onSelectTable]);
    useEffect(() => {
      onScenarioRef.current = onAutonomousScenarioChange;
    }, [onAutonomousScenarioChange]);
    useEffect(() => {
      showScanConesRef.current = showScanCones;
      cctvCamerasRef.current.forEach((cam) => {
        cam.coneGroup.visible = showScanCones;
      });
    }, [showScanCones]);

    useImperativeHandle(ref, () => ({
      captureCurrentFrame: () => {
        const renderer = rendererRef.current;
        if (!renderer) return null;
        return renderer.domElement.toDataURL("image/jpeg", 0.85);
      },
    }));

    // Initialize Three.js Scene once
    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x090f1d);
      scene.fog = new THREE.Fog(0x090f1d, 24, 44);
      sceneRef.current = scene;

      const width = container.clientWidth || 860;
      const height = container.clientHeight || 560;

      const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 80);
      camera.position.set(1.0, 12.6, 13.4);
      cameraRef.current = camera;

      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        preserveDrawingBuffer: true,
      });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      container.innerHTML = "";
      container.appendChild(renderer.domElement);
      rendererRef.current = renderer;

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.07;
      controls.maxPolarAngle = Math.PI / 2.15;
      controls.minDistance = 3.5;
      controls.maxDistance = 28;
      controls.target.set(0.6, 0.5, -0.3);
      controlsRef.current = controls;

      // Lighting
      const ambient = new THREE.AmbientLight(0xdbeafe, 0.72);
      scene.add(ambient);

      const dirLight = new THREE.DirectionalLight(0xfff7ed, 1.35);
      dirLight.position.set(9, 16, 10);
      dirLight.castShadow = true;
      dirLight.shadow.mapSize.width = 2048;
      dirLight.shadow.mapSize.height = 2048;
      dirLight.shadow.camera.near = 2;
      dirLight.shadow.camera.far = 36;
      const d = 14;
      dirLight.shadow.camera.left = -d;
      dirLight.shadow.camera.right = d;
      dirLight.shadow.camera.top = d;
      dirLight.shadow.camera.bottom = -d;
      scene.add(dirLight);

      const fillLight = new THREE.PointLight(0x38bdf8, 0.65, 24);
      fillLight.position.set(-8, 6, 4);
      scene.add(fillLight);

      // Build Room + 3D Staff Station
      buildLibraryRoom(scene);
      buildStaffStation(scene);

      // Build 12 Desks
      const desksMap = new Map<string, Desk3DObjects>();
      for (let i = 0; i < 12; i++) {
        const tableId = `LIB-${String(i + 1).padStart(2, "0")}`;
        const { x, z } = getDeskCoords(i);
        const desk = buildDeskUnit(tableId, i, x, z);
        scene.add(desk.group);
        desksMap.set(tableId, desk);
      }
      desksRef.current = desksMap;

      // Build 4 Ceiling CCTV Cameras
      const camPlacements: [number, number, number, number, number][] = [
        [-4.2, 4.9, -2.8, -3.4, -2.5],
        [4.2, 4.9, -2.8, 3.4, -2.5],
        [-4.2, 4.9, 2.2, -3.4, 2.2],
        [4.2, 4.9, 2.2, 3.4, 2.2],
      ];
      const cams = camPlacements.map(([x, y, z, tx, tz]) => {
        const cam = buildCctvCamera(x, y, z, tx, tz);
        cam.coneGroup.visible = showScanConesRef.current;
        scene.add(cam.group);
        return cam;
      });
      cctvCamerasRef.current = cams;

      // Raycaster for clicking any 3D desk
      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let pointerDownPos = { x: 0, y: 0 };

      const onPointerDown = (e: PointerEvent) => {
        pointerDownPos = { x: e.clientX, y: e.clientY };
      };

      const onPointerUp = (e: PointerEvent) => {
        const dx = Math.abs(e.clientX - pointerDownPos.x);
        const dy = Math.abs(e.clientY - pointerDownPos.y);
        if (dx > 6 || dy > 6) return;

        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);

        const hitBoxes = Array.from(desksMap.values()).map((d) => d.hitBox);
        const intersects = raycaster.intersectObjects(hitBoxes, false);
        if (intersects.length > 0) {
          const tid = intersects[0].object.userData?.tableId as string | undefined;
          if (tid) onSelectRef.current(tid);
        }
      };

      renderer.domElement.addEventListener("pointerdown", onPointerDown);
      renderer.domElement.addEventListener("pointerup", onPointerUp);

      const ro = new ResizeObserver(() => {
        if (!container) return;
        const w = container.clientWidth || 860;
        const h = container.clientHeight || 560;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      });
      ro.observe(container);

      const clock = new THREE.Clock();
      let spawnAccumulator = 0;
      let animId = 0;

      const animate = () => {
        animId = requestAnimationFrame(animate);
        const dt = Math.min(clock.getDelta(), 0.05);
        const elapsed = clock.getElapsedTime();

        // 1. Animate CCTV scan rings
        cctvCamerasRef.current.forEach((cam, idx) => {
          if (cam.coneGroup.visible) {
            const t = (elapsed * 0.45 + idx * 0.25) % 1;
            const dist = cam.lensWorldPos.distanceTo(cam.lookTarget);
            cam.scanRing.position.z = dist * (0.2 + t * 0.78);
            const scale = 0.55 + t * 2.1;
            cam.scanRing.scale.set(scale, scale, 1);
          }
        });

        // 2. Animate shortest-path flow beads (Staff Station -> Target Desk)
        if (routeRef.current) {
          const { curve, pulseBeads } = routeRef.current;
          pulseBeads.forEach((bead, idx) => {
            const u = (elapsed * 0.35 + idx / pulseBeads.length) % 1;
            const pt = curve.getPointAt(u);
            bead.position.copy(pt);
            bead.position.y += 0.08;
          });
        }

        // 3. Pulse BLUE desks' floor halos
        for (const tState of tablesRef.current) {
          const desk = desksMap.get(tState.table_id);
          if (!desk) continue;
          if (tState.status === "BLUE") {
            const pulse = 0.28 + Math.sin(elapsed * 4.5) * 0.2;
            desk.haloMat.opacity = pulse;
            const s = 1 + Math.sin(elapsed * 4.5) * 0.07;
            desk.haloMesh.scale.set(s, s, 1);
          } else if (tState.table_id === selectedTableIdRef.current) {
            desk.haloMat.opacity = 0.42;
            desk.haloMesh.scale.set(1.06, 1.06, 1);
          } else {
            desk.haloMat.opacity = 0.18;
            desk.haloMesh.scale.set(1, 1, 1);
          }
        }

        // 4. Autonomous students when Başlat is active
        if (simRunningRef.current) {
          spawnAccumulator += dt;
          if (spawnAccumulator >= 4.5) {
            spawnAccumulator = 0;
            const emptyTables = tablesRef.current.filter(
              (t) => t.scenario === "empty" && !studentsRef.current.has(t.table_id)
            );
            if (emptyTables.length > 0 && Math.random() < 0.75) {
              const target = emptyTables[Math.floor(Math.random() * emptyTables.length)];
              const desk = desksMap.get(target.table_id);
              if (desk) {
                const idx = parseInt(target.table_id.split("-")[1] || "1", 10);
                const student = buildStudentAvatar(
                  `stu-${Date.now()}`,
                  target.table_id,
                  idx + Math.floor(elapsed)
                );
                student.state = "walking_in";
                student.group.position.copy(ENTRANCE_POS);
                student.waypoints = [
                  new THREE.Vector3(ENTRANCE_POS.x, 0, desk.aisleWaypoint.z),
                  desk.aisleWaypoint.clone(),
                  desk.seatPosition.clone(),
                ];
                student.waypointIndex = 0;
                student.sitDuration = 8 + Math.random() * 10;
                student.willLeaveItems = Math.random() < 0.62;
                scene.add(student.group);
                studentsRef.current.set(target.table_id, student);
              }
            }
          }
        }

        for (const [tid, student] of Array.from(studentsRef.current.entries())) {
          if (student.state === "walking_in" || student.state === "walking_out") {
            const targetPt = student.waypoints[student.waypointIndex];
            if (!targetPt) continue;
            const speed = 3.2;
            const toTarget = new THREE.Vector3().subVectors(targetPt, student.group.position);
            toTarget.y = 0;
            const dist = toTarget.length();

            if (dist < 0.12) {
              student.group.position.x = targetPt.x;
              student.group.position.z = targetPt.z;
              student.waypointIndex += 1;
              if (student.waypointIndex >= student.waypoints.length) {
                if (student.state === "walking_in") {
                  student.state = "sitting";
                  student.sitTimer = 0;
                  student.group.rotation.y = Math.PI;
                  onScenarioRef.current(tid, "occupied");
                } else {
                  scene.remove(student.group);
                  studentsRef.current.delete(tid);
                }
              }
            } else {
              toTarget.normalize();
              student.group.position.addScaledVector(toTarget, speed * dt);
              student.group.rotation.y = Math.atan2(toTarget.x, toTarget.z);
              student.walkPhase += dt * 9.5;
              const swing = Math.sin(student.walkPhase) * 0.55;
              student.leftLeg.rotation.x = swing;
              student.rightLeg.rotation.x = -swing;
              student.leftArm.rotation.x = -swing * 0.7;
              student.rightArm.rotation.x = swing * 0.7;
              student.group.position.y = Math.abs(Math.sin(student.walkPhase)) * 0.04;
            }
          } else if (student.state === "sitting") {
            student.group.position.y = -0.18;
            student.leftLeg.rotation.x = -Math.PI / 2.2;
            student.rightLeg.rotation.x = -Math.PI / 2.2;
            student.leftArm.rotation.x = -0.95 + Math.sin(elapsed * 5 + tid.length) * 0.08;
            student.rightArm.rotation.x = -0.95 + Math.cos(elapsed * 5.5 + tid.length) * 0.08;
            student.head.rotation.x = 0.22 + Math.sin(elapsed * 1.4) * 0.04;

            if (simRunningRef.current) {
              student.sitTimer += dt;
              if (student.sitTimer >= student.sitDuration) {
                const desk = desksMap.get(tid);
                student.state = "walking_out";
                student.group.position.y = 0;
                student.waypoints = desk
                  ? [
                      desk.aisleWaypoint.clone(),
                      new THREE.Vector3(ENTRANCE_POS.x, 0, desk.aisleWaypoint.z),
                      ENTRANCE_POS.clone(),
                    ]
                  : [ENTRANCE_POS.clone()];
                student.waypointIndex = 0;
                onScenarioRef.current(tid, student.willLeaveItems ? "items_only" : "empty");
              }
            }
          }
        }

        controls.update();
        renderer.render(scene, camera);
      };

      animate();

      return () => {
        cancelAnimationFrame(animId);
        ro.disconnect();
        renderer.domElement.removeEventListener("pointerdown", onPointerDown);
        renderer.domElement.removeEventListener("pointerup", onPointerUp);
        controls.dispose();
        renderer.dispose();
      };
    }, []);

    // Render or clear shortest-path 3D route when routeTargetTableId changes
    useEffect(() => {
      const scene = sceneRef.current;
      if (!scene) return;

      if (routeRef.current) {
        scene.remove(routeRef.current.group);
        routeRef.current = null;
      }

      if (!routeTargetTableId) {
        setRouteMeta(null);
        return;
      }

      const targetDesk = desksRef.current.get(routeTargetTableId);
      if (!targetDesk) {
        setRouteMeta(null);
        return;
      }

      const { points, distanceMeters, walkSeconds } = computeShortestAislePath(targetDesk);
      const nav = buildNavigationRoute3D(points);
      scene.add(nav.group);
      routeRef.current = nav;
      setRouteMeta({ tableId: routeTargetTableId, distanceMeters, walkSeconds });
    }, [routeTargetTableId]);

    // Sync backend 12-table states -> 3D desks, LEDs, belongings & seated students
    useEffect(() => {
      const scene = sceneRef.current;
      if (!scene) return;

      for (const t of tables) {
        const desk = desksRef.current.get(t.table_id);
        if (!desk) continue;

        let hex = 0x10b981;
        let hexStr = "#34d399";
        let statusText = "BOŞ";
        if (t.status === "BLUE") {
          hex = 0x38bdf8;
          hexStr = "#38bdf8";
          statusText = `MAVİ · ${Math.round(t.unattended_minutes)}dk`;
        } else if (t.status === "RED") {
          hex = 0xf43f5e;
          hexStr = "#fb7185";
          statusText =
            !t.vision.person_detected && t.vision.items.length > 0
              ? `${Math.round(t.unattended_minutes)}/${limitMinutes}dk${t.threshold_blocked ? " (Eşik)" : ""}`
              : "DOLU";
        }

        desk.ledStripMat.color.setHex(hex);
        desk.ledStripMat.emissive.setHex(hex);
        desk.haloMat.color.setHex(hex);
        drawDeskLabelCanvas(desk.labelCanvas, t.table_id, statusText, hexStr);
        desk.labelTexture.needsUpdate = true;

        const showItems = t.scenario === "occupied" || t.scenario === "items_only";
        desk.belongingsGroup.visible = showItems;
        if (showItems) {
          const detected = t.vision.items.map((x) => x.toLowerCase());
          const hasAny = (keys: string[]) =>
            detected.some((d) => keys.some((k) => d.includes(k)));

          if (detected.length > 0) {
            const p = desk.belongingsParts;
            p.laptop.visible = hasAny(["laptop", "computer", "macbook", "tablet"]);
            p.books.visible = hasAny(["book", "textbook", "folder"]);
            p.notebook.visible = hasAny(["notebook", "paper", "notepad", "pen"]);
            p.bottle.visible = hasAny(["bottle", "water", "thermos"]);
            p.coffeeCup.visible = hasAny(["cup", "mug", "coffee", "tea"]);
            p.headphones.visible = hasAny(["headphone", "earphone", "headset"]);
            p.backpack.visible = hasAny(["backpack", "bag"]);
            p.pencilCase.visible = hasAny(["pencil", "case", "pouch"]);
            const anyVisible = Object.values(p).some((obj) => obj.visible);
            if (!anyVisible) {
              p.books.visible = true;
              p.backpack.visible = true;
            }
          } else {
            const variant = desk.deskIndex % 4;
            const p = desk.belongingsParts;
            p.laptop.visible = variant !== 1;
            p.books.visible = variant === 1 || variant === 2;
            p.notebook.visible = variant === 0 || variant === 3;
            p.bottle.visible = variant === 1 || variant === 3;
            p.coffeeCup.visible = variant === 0 || variant === 2;
            p.headphones.visible = variant === 2;
            p.backpack.visible = variant !== 3;
            p.pencilCase.visible = variant === 1;
          }
        }
        desk.screenMat.emissiveIntensity = t.scenario === "occupied" ? 1.1 : 0.35;

        const existingStudent = studentsRef.current.get(t.table_id);
        if (t.scenario === "occupied") {
          if (!existingStudent) {
            const idx = parseInt(t.table_id.split("-")[1] || "1", 10);
            const stu = buildStudentAvatar(`init-${t.table_id}`, t.table_id, idx);
            stu.state = "sitting";
            stu.group.position.copy(desk.seatPosition);
            stu.group.rotation.y = Math.PI;
            stu.sitDuration = 10 + (idx % 5) * 4;
            stu.willLeaveItems = idx % 2 === 0;
            scene.add(stu.group);
            studentsRef.current.set(t.table_id, stu);
          }
        } else {
          if (existingStudent && existingStudent.state === "sitting") {
            existingStudent.state = "walking_out";
            existingStudent.group.position.y = 0;
            existingStudent.waypoints = [
              desk.aisleWaypoint.clone(),
              new THREE.Vector3(ENTRANCE_POS.x, 0, desk.aisleWaypoint.z),
              ENTRANCE_POS.clone(),
            ];
            existingStudent.waypointIndex = 0;
          }
        }
      }
    }, [tables, limitMinutes]);

    const applyViewMode = (mode: CameraViewMode) => {
      setViewMode(mode);
      const camera = cameraRef.current;
      const controls = controlsRef.current;
      if (!camera || !controls) return;

      if (mode === "orbit") {
        camera.position.set(1.0, 12.6, 13.4);
        controls.target.set(0.6, 0.5, -0.3);
      } else if (mode === "cctv") {
        camera.position.set(-7.5, 6.2, 6.8);
        controls.target.set(0.5, 0.6, -1.2);
      } else if (mode === "desk") {
        const desk = desksRef.current.get(selectedTableId);
        if (desk) {
          camera.position.set(desk.position.x + 1.4, 3.6, desk.position.z + 3.1);
          controls.target.set(desk.position.x, 0.75, desk.position.z + 0.1);
        }
      }
      controls.update();
    };

    useEffect(() => {
      if (viewMode === "desk") {
        const camera = cameraRef.current;
        const controls = controlsRef.current;
        const desk = desksRef.current.get(selectedTableId);
        if (camera && controls && desk) {
          camera.position.set(desk.position.x + 1.4, 3.6, desk.position.z + 3.1);
          controls.target.set(desk.position.x, 0.75, desk.position.z + 0.1);
          controls.update();
        }
      }
    }, [selectedTableId, viewMode]);

    const handleCaptureForGemini = () => {
      const renderer = rendererRef.current;
      if (!renderer) return;
      const b64 = renderer.domElement.toDataURL("image/jpeg", 0.85);
      onAnalyzeLive3D(b64);
    };

    // Quick route button picks first BLUE table if present, otherwise selected table
    const handleQuickRoute = () => {
      const blueTable = tables.find((t) => t.status === "BLUE");
      const targetId = blueTable?.table_id || selectedTableId;
      onRequestRoute(targetId);
    };

    return (
      <div className="bankist-card overflow-hidden flex flex-col">
        {/* Clean Bankist Light Toolbar */}
        <div className="px-5 py-3 border-b border-[#efefef] flex flex-wrap items-center justify-between gap-2 bg-white">
          <div className="flex items-center gap-2.5">
            <Video className="w-4 h-4 text-[#2bb74c]" />
            <span className="text-sm font-semibold text-[#333333]">
              3D Kütüphane &amp; Görevli İstasyonu
            </span>
            <span
              className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                simRunning
                  ? "bg-[#eefbf1] text-[#177f2f]"
                  : "bg-[#f3f3f3] text-[#777777]"
              }`}
            >
              {simRunning ? "● Öğrenciler Aktif" : "Duraklatıldı"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {/* Shortest Route Button */}
            <button
              type="button"
              onClick={handleQuickRoute}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bankist-gradient-blue text-white text-xs font-medium shadow-xs hover:opacity-95 transition cursor-pointer"
              title="Görevli istasyonundan sorunlu/seçili masaya en kısa yolu çiz"
            >
              <Navigation className="w-3.5 h-3.5" />
              En Kısa Yolu Göster
            </button>

            {/* Toggle CCTV Scan Cones */}
            <button
              type="button"
              onClick={() => setShowScanCones((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
                showScanCones
                  ? "bg-[#eefbf1] text-[#177f2f] border-[#bfe8c8]"
                  : "bg-[#f3f3f3] text-[#666666] border-[#e2e2e2] hover:text-[#333333]"
              }`}
            >
              {showScanCones ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              Tarama: {showScanCones ? "Açık" : "Kapalı"}
            </button>

            {/* Camera Viewpoint Presets */}
            <div className="flex items-center bg-[#f3f3f3] p-0.5 rounded-full border border-[#e5e5e5]">
              {(
                [
                  { id: "orbit", label: "Serbest", icon: ScanEye },
                  { id: "cctv", label: "CCTV", icon: Camera },
                  { id: "desk", label: "Yakın", icon: Focus },
                ] as const
              ).map((m) => {
                const Icon = m.icon;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => applyViewMode(m.id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium transition cursor-pointer ${
                      viewMode === m.id
                        ? "bg-white text-[#333333] shadow-xs font-semibold"
                        : "text-[#666666] hover:text-[#333333]"
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                    {m.label}
                  </button>
                );
              })}
            </div>

            {/* Capture current 3D view and run Gemini */}
            <button
              type="button"
              disabled={analyzing3D}
              onClick={handleCaptureForGemini}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#333333] hover:bg-[#111111] text-white text-xs font-medium transition cursor-pointer disabled:opacity-50"
            >
              <Camera className="w-3.5 h-3.5" />
              {analyzing3D ? "Taranıyor..." : "3D Kareyi Tara"}
            </button>
          </div>
        </div>

        {/* WebGL Canvas Container (Larger on wide desktop) */}
        <div className="relative w-full h-[460px] sm:h-[540px] xl:h-[600px] bg-slate-950">
          <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

          {/* Active Route HUD Pill */}
          {routeMeta && (
            <div className="absolute top-3 left-3 flex items-center gap-3 px-4 py-2 rounded-full bg-white/95 backdrop-blur shadow-md border border-[#bfdbfe] text-xs text-[#1e3a8a]">
              <Navigation className="w-4 h-4 text-[#2563eb] shrink-0" />
              <span>
                <strong>Görevli → {routeMeta.tableId}</strong> · En kısa koridor rotası:{" "}
                <strong className="font-mono">{routeMeta.distanceMeters} m</strong> (~
                {routeMeta.walkSeconds} sn)
              </span>
              <button
                type="button"
                onClick={onClearRoute}
                className="p-0.5 rounded-full hover:bg-[#dbeafe] text-[#1d4ed8] cursor-pointer"
                title="Yolu Kapat"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="absolute bottom-3 left-3 px-3 py-1.5 rounded-full bg-white/90 backdrop-blur text-[11px] text-[#444444] pointer-events-none shadow-xs">
            Sürükle: Döndür · Tekerlek: Yakınlaş · Masaya Tıkla: Seç · Sağ Ön: Görevli İstasyonu
          </div>
        </div>
      </div>
    );
  }
);
