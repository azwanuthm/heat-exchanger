import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

function tempColor(t01, isHot) {
  const c = new THREE.Color();
  if (isHot) {
    // Merah pekat (panas) -> Jingga hangat
    c.setRGB(0.90, 0.14 + t01 * 0.46, 0.10 + t01 * 0.08);
  } else {
    // Biru sejuk -> Kuning hangat
    c.setRGB(0.02 + t01 * 0.90, 0.48 + t01 * 0.28, 0.85 - t01 * 0.75);
  }
  return c;
}

// Pembina arka dinding tebal (True Wall Thickness) sepanjang paksi-X
function createThickArcCylinder(rInner, rOuter, length, startAngle, endAngle, segments = 40) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, rOuter, startAngle, endAngle, false);
  const xInEnd = Math.cos(endAngle) * rInner;
  const yInEnd = Math.sin(endAngle) * rInner;
  shape.lineTo(xInEnd, yInEnd);
  shape.absarc(0, 0, rInner, endAngle, startAngle, true);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: length,
    bevelEnabled: false,
    curveSegments: segments
  });
  // Extrude bermula z=0..length; pusatkan & putar supaya memanjang sepanjang paksi-X
  geo.translate(0, 0, -length / 2);
  geo.rotateY(Math.PI / 2);
  return geo;
}

// Pembina bebibir berbol (Bolted Flange) di sekitar paksi-X atau paksi-Y
function createBoltedFlange(rInner, rOuter, thickness, boltCount = 8, matFlange, matBolt, axis = 'x') {
  const grp = new THREE.Group();
  const shape = new THREE.Shape();
  shape.absarc(0, 0, rOuter, 0, Math.PI * 2, false);
  if (rInner > 0.01) {
    const hole = new THREE.Path();
    hole.absarc(0, 0, rInner, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }
  const ringGeo = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2, curveSegments: 32 });
  ringGeo.translate(0, 0, -thickness / 2);
  const ringMesh = new THREE.Mesh(ringGeo, matFlange);
  grp.add(ringMesh);

  const boltGeo = new THREE.CylinderGeometry(0.026, 0.026, thickness + 0.06, 6);
  boltGeo.rotateX(Math.PI / 2);
  const rBolt = rInner + (rOuter - rInner) * 0.56;
  for (let i = 0; i < boltCount; i++) {
    const a = (i / boltCount) * Math.PI * 2;
    const b = new THREE.Mesh(boltGeo, matBolt);
    b.position.set(Math.cos(a) * rBolt, Math.sin(a) * rBolt, 0);
    grp.add(b);
  }

  if (axis === 'x') grp.rotation.y = Math.PI / 2;
  else if (axis === 'y') grp.rotation.x = Math.PI / 2;
  return grp;
}

// Pembina Kaki Penyokong Industri (Saddle Support)
function createSaddleSupport(rOuter, floorY, mat) {
  const grp = new THREE.Group();
  const legH = Math.max(0.35, -floorY - rOuter * 0.72);
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, rOuter * 1.6), mat);
  base.position.y = floorY + 0.04;
  grp.add(base);

  const web = new THREE.Mesh(new THREE.BoxGeometry(0.14, legH, rOuter * 1.25), mat);
  web.position.y = floorY + 0.08 + legH / 2;
  grp.add(web);

  // Pelana lengkung menyokong bawah kerang
  const cradleGeo = createThickArcCylinder(rOuter + 0.005, rOuter + 0.09, 0.24, -Math.PI * 0.80, -Math.PI * 0.20, 20);
  const cradle = new THREE.Mesh(cradleGeo, mat);
  grp.add(cradle);
  return grp;
}

// Geometri Anak Panah Aliran 3D (Arah +X secara lalai)
function createFlowArrowGeometry(scale = 1.0) {
  const grp = new THREE.Group();
  const shaft = new THREE.CylinderGeometry(0.024 * scale, 0.024 * scale, 0.16 * scale, 8);
  shaft.rotateZ(-Math.PI / 2);
  shaft.translate(-0.06 * scale, 0, 0);

  const head = new THREE.ConeGeometry(0.056 * scale, 0.13 * scale, 10);
  head.rotateZ(-Math.PI / 2);
  head.translate(0.065 * scale, 0, 0);
  return { shaft, head };
}

export class Hex3DViewer {
  constructor(container, overlayEl, onSelectPart) {
    this.container = container;
    this.overlayEl = overlayEl;
    this.onSelectPart = onSelectPart;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#F8FAFC');

    const w = container.clientWidth || 640;
    const h = container.clientHeight || 480;
    this.camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 100);
    this.camera.position.set(5.6, 3.1, 6.4);

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    container.appendChild(this.renderer.domElement);

    // Studio Environment Reflections (PBR Logam Realistik)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 2.6;
    this.controls.maxDistance = 16;

    // Pencahayaan Studio Cerah
    const hemi = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 0.85);
    this.scene.add(hemi);
    const dir1 = new THREE.DirectionalLight(0xffffff, 1.15);
    dir1.position.set(7, 11, 8);
    this.scene.add(dir1);
    const dir2 = new THREE.DirectionalLight(0xe0f2fe, 0.45);
    dir2.position.set(-7, -2, -6);
    this.scene.add(dir2);

    this.floorY = -1.75;
    const grid = new THREE.GridHelper(16, 24, 0xcbd5e1, 0xe2e8f0);
    grid.position.y = this.floorY;
    this.scene.add(grid);

    this.rootGroup = new THREE.Group();
    this.scene.add(this.rootGroup);

    this.arrowGroup = new THREE.Group();
    this.scene.add(this.arrowGroup);

    this.modelType = 'shell_tube';
    this.flowMode = 'counter';
    this.cutMode = 'cutaway'; // 'solid' | 'xray' | 'cutaway'
    this.targetExplode = 0.0;
    this.currentExplode = 0.0;
    this.isPaused = false;
    this.showArrows = true;
    this.showLabels = true;
    this.selectedPartId = null;

    this.cutawayMeshes = [];
    this.translucentTubes = [];
    this.explodableGroups = [];
    this.partMeshes = new Map();
    this.labelAnchors = [];  // { partId, num, short, obj, localPos, el }
    this.nozzleAnchors = []; // { id, textFn, colorClass, obj, localPos, el }

    this.hotArrows = [];
    this.coldArrows = [];

    this.raycaster = new THREE.Raycaster();
    this.pointerDownPos = { x: 0, y: 0 };

    this.renderer.domElement.addEventListener('pointerdown', (e) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
    });
    this.renderer.domElement.addEventListener('pointerup', (e) => {
      const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (dist < 6) this.handlePick(e);
    });

    window.addEventListener('resize', () => this.resize());
    this.animate();
  }

  resize() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (w > 0 && h > 0) {
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    }
  }

  setCameraPreset(view) {
    this.controls.target.set(0, -0.1, 0);
    if (view === 'iso')   this.camera.position.set(5.6, 3.1, 6.4);
    if (view === 'front') this.camera.position.set(0, 0.1, 7.6);
    if (view === 'top')   this.camera.position.set(0, 8.2, 0.01);
    if (view === 'side')  this.camera.position.set(8.0, 0.3, 0.01);
    this.controls.update();
  }

  clearSceneObjects() {
    const disposeGroup = (grp) => {
      grp.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
          else obj.material.dispose();
        }
      });
      while (grp.children.length > 0) grp.remove(grp.children[0]);
    };
    disposeGroup(this.rootGroup);
    disposeGroup(this.arrowGroup);
    this.cutawayMeshes = [];
    this.translucentTubes = [];
    this.explodableGroups = [];
    this.partMeshes.clear();
    this.hotArrows = [];
    this.coldArrows = [];
    this.labelAnchors = [];
    this.nozzleAnchors = [];
    if (this.overlayEl) this.overlayEl.innerHTML = '';
  }

  registerPartMesh(meshOrGrp, partId) {
    meshOrGrp.traverse((obj) => {
      if (obj.isMesh) {
        obj.userData.partId = partId;
        if (!this.partMeshes.has(partId)) this.partMeshes.set(partId, []);
        this.partMeshes.get(partId).push(obj);
      }
    });
  }

  registerExplodable(group, offsetVec) {
    group.userData.basePos = group.position.clone();
    group.userData.explodeOffset = offsetVec.clone();
    this.explodableGroups.push(group);
  }

  addLabelAnchor(partId, num, shortText, parentObj, localPos) {
    if (!this.overlayEl) return;
    const btn = document.createElement('button');
    btn.className = 'callout-pill flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white/95 border border-slate-300 shadow-sm text-[10.5px] font-bold text-slate-800 hover:border-blue-500';
    btn.innerHTML = `<span class="w-4 h-4 rounded-full bg-blue-600 text-white text-[9.5px] flex items-center justify-center font-mono">${num}</span><span>${shortText}</span>`;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.highlightPart(partId);
      if (this.onSelectPart) this.onSelectPart(partId);
    });
    this.overlayEl.appendChild(btn);
    this.labelAnchors.push({ partId, obj: parentObj, localPos: localPos.clone(), el: btn });
  }

  addNozzleTag(textFn, colorClass, parentObj, localPos) {
    if (!this.overlayEl) return;
    const tag = document.createElement('div');
    tag.className = `nozzle-tag px-1.5 py-0.5 rounded text-[9.5px] font-mono font-bold shadow-xs border ${colorClass}`;
    tag.textContent = textFn(this.flowMode);
    this.overlayEl.appendChild(tag);
    this.nozzleAnchors.push({ textFn, obj: parentObj, localPos: localPos.clone(), el: tag });
  }

  refreshNozzleTexts() {
    for (const n of this.nozzleAnchors) {
      n.el.textContent = n.textFn(this.flowMode);
    }
  }

  buildModel(type, partsMeta) {
    this.modelType = type;
    this.clearSceneObjects();

    if (type === 'shell_tube') this.buildShellAndTube(partsMeta);
    else if (type === 'double_pipe') this.buildDoublePipe(partsMeta);
    else this.buildCrossFlow(partsMeta);

    this.buildFlowArrows();
    this.applyCutMode(this.cutMode);
  }

  // =========================================================================
  // MODEL 1: 1-SHELL, 2-TUBE PASS (Dinding Tebal, Bebibir Berbol, Kaki Penyokong)
  // =========================================================================
  buildShellAndTube(partsMeta) {
    const L = 4.6, rIn = 0.96, rOut = 1.05;
    const matSteel = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.72, roughness: 0.30 });
    const matSteelDark = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.75, roughness: 0.35 });
    const matBolt = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.25 });
    const matCopper = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.72, roughness: 0.26, transparent: true, opacity: 0.42, depthWrite: false });

    // 1. Kerang Luar Berketebalan Dinding Sebenar (Separuh Belakang + Kubah + Bebibir + Kaki)
    const shellGrp = new THREE.Group();
    const backArc = new THREE.Mesh(createThickArcCylinder(rIn, rOut, L, -Math.PI / 2, Math.PI / 2, 40), matSteel);
    this.registerPartMesh(backArc, 'shell');
    shellGrp.add(backArc);

    // Kubah hujung kanan (separuh belakang)
    const capMat = matSteel.clone(); capMat.side = THREE.DoubleSide;
    const capBack = new THREE.Mesh(new THREE.SphereGeometry(rOut, 32, 24, 0, Math.PI, 0, Math.PI / 2).rotateZ(-Math.PI / 2), capMat);
    capBack.position.x = L / 2;
    this.registerPartMesh(capBack, 'shell');
    shellGrp.add(capBack);

    // Separuh Depan (Cutaway / X-Ray / Solid)
    const frontMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.55, roughness: 0.25, transparent: true, opacity: 0.25 });
    const frontArc = new THREE.Mesh(createThickArcCylinder(rIn, rOut, L, Math.PI / 2, Math.PI * 1.5, 40), frontMat);
    this.registerPartMesh(frontArc, 'shell');
    this.cutawayMeshes.push(frontArc);
    shellGrp.add(frontArc);

    // Bebibir Kerang Kiri & Kanan
    const flLeft = createBoltedFlange(rOut - 0.02, rOut + 0.16, 0.11, 12, matSteelDark, matBolt, 'x');
    flLeft.position.x = -L / 2 + 0.06;
    this.registerPartMesh(flLeft, 'shell');
    shellGrp.add(flLeft);

    // Kaki Penyokong (Saddle Supports)
    [-L * 0.28, L * 0.28].forEach((sx) => {
      const sad = createSaddleSupport(rOut, this.floorY, matSteelDark);
      sad.position.x = sx;
      this.registerPartMesh(sad, 'shell');
      shellGrp.add(sad);
    });

    // Nozel Shell Masuk (Atas Kiri) & Keluar (Bawah Kanan) dengan Bebibir Berbol
    const nozIn = new THREE.Group();
    const nozInPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.52, 24), new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.45, roughness: 0.35 }));
    const nozInFl = createBoltedFlange(0.12, 0.26, 0.06, 6, matSteelDark, matBolt, 'y');
    nozInFl.position.y = 0.25;
    nozIn.add(nozInPipe, nozInFl);
    nozIn.position.set(-L * 0.34, rOut + 0.20, 0);
    this.registerPartMesh(nozIn, 'shell');
    shellGrp.add(nozIn);

    const nozOut = new THREE.Group();
    const nozOutPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.52, 24), new THREE.MeshStandardMaterial({ color: 0xf97316, metalness: 0.45, roughness: 0.35 }));
    const nozOutFl = createBoltedFlange(0.12, 0.26, 0.06, 6, matSteelDark, matBolt, 'y');
    nozOutFl.position.y = -0.25;
    nozOut.add(nozOutPipe, nozOutFl);
    nozOut.position.set(L * 0.34, -(rOut + 0.20), 0);
    this.registerPartMesh(nozOut, 'shell');
    shellGrp.add(nozOut);

    this.rootGroup.add(shellGrp);
    this.registerExplodable(shellGrp, new THREE.Vector3(0, 0, -1.6));
    this.addLabelAnchor('shell', partsMeta.shell.num, partsMeta.shell.short, shellGrp, new THREE.Vector3(0.5, rOut + 0.15, -0.3));
    this.addNozzleTag(() => 'Shell Masuk (Th,in) ↓', 'bg-rose-50 text-rose-700 border-rose-300', shellGrp, new THREE.Vector3(-L * 0.34, rOut + 0.62, 0));
    this.addNozzleTag(() => '↓ Shell Keluar (Th,out)', 'bg-orange-50 text-orange-700 border-orange-300', shellGrp, new THREE.Vector3(L * 0.34, -(rOut + 0.62), 0));

    // 2. Plat Pemegang Tiub (Tube Sheet)
    const tsGrp = new THREE.Group();
    const tsMesh = new THREE.Mesh(new THREE.CylinderGeometry(rOut + 0.08, rOut + 0.08, 0.14, 44).rotateZ(Math.PI / 2), matSteelDark);
    tsMesh.position.x = -L / 2 - 0.07;
    this.registerPartMesh(tsMesh, 'tubesheet');
    tsGrp.add(tsMesh);
    this.rootGroup.add(tsGrp);
    this.registerExplodable(tsGrp, new THREE.Vector3(-0.75, 0, 0));
    this.addLabelAnchor('tubesheet', partsMeta.tubesheet.num, partsMeta.tubesheet.short, tsGrp, new THREE.Vector3(-L / 2 - 0.07, -rOut - 0.1, 0.3));

    // 3. Kepala Bonet Kiri + Pembahagi Laluan
    const bonGrp = new THREE.Group();
    const bonShell = new THREE.Mesh(
      createThickArcCylinder(rIn - 0.02, rOut - 0.02, 0.70, -Math.PI / 2, Math.PI / 2, 36),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.45, roughness: 0.32 })
    );
    bonShell.position.x = -L / 2 - 0.49;
    const bonFront = new THREE.Mesh(
      createThickArcCylinder(rIn - 0.02, rOut - 0.02, 0.70, Math.PI / 2, Math.PI * 1.5, 36),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.25, roughness: 0.25, transparent: true, opacity: 0.25 })
    );
    bonFront.position.x = -L / 2 - 0.49;
    this.cutawayMeshes.push(bonFront);

    const bonCap = new THREE.Mesh(new THREE.CylinderGeometry(rOut - 0.02, rOut - 0.02, 0.08, 36).rotateZ(Math.PI / 2), matSteelDark);
    bonCap.position.x = -L / 2 - 0.86;

    const divider = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.07, rIn * 1.92), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 }));
    divider.position.x = -L / 2 - 0.49;

    const tInPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.42, 20), new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.4, roughness: 0.35 }));
    tInPipe.position.set(-L / 2 - 0.49, -(rOut + 0.14), 0);
    const tOutPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.42, 20), new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.4, roughness: 0.35 }));
    tOutPipe.position.set(-L / 2 - 0.49, rOut + 0.14, 0);

    bonGrp.add(bonShell, bonFront, bonCap, divider, tInPipe, tOutPipe);
    this.registerPartMesh(bonGrp, 'bonnet');
    this.rootGroup.add(bonGrp);
    this.registerExplodable(bonGrp, new THREE.Vector3(-1.55, 0, 0));
    this.addLabelAnchor('bonnet', partsMeta.bonnet.num, partsMeta.bonnet.short, bonGrp, new THREE.Vector3(-L / 2 - 0.85, 0.2, 0.4));
    this.addNozzleTag(() => '↑ Tiub Masuk (Tc,in)', 'bg-sky-50 text-sky-700 border-sky-300', bonGrp, new THREE.Vector3(-L / 2 - 0.49, -(rOut + 0.50), 0));
    this.addNozzleTag(() => 'Tiub Keluar (Tc,out) ↑', 'bg-amber-50 text-amber-800 border-amber-300', bonGrp, new THREE.Vector3(-L / 2 - 0.49, rOut + 0.50, 0));

    // 4. 4 Sesekat (Baffles) berselang-seli atas & bawah
    const bafGrp = new THREE.Group();
    const bafMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.65, roughness: 0.32 });
    const shapeBaf = new THREE.Shape();
    shapeBaf.absarc(0, 0, rIn - 0.02, -Math.PI * 0.20, Math.PI * 1.20, false);
    shapeBaf.closePath();
    const bafGeo = new THREE.ExtrudeGeometry(shapeBaf, { depth: 0.055, bevelEnabled: false });
    bafGeo.rotateY(Math.PI / 2);

    for (let i = 0; i < 4; i++) {
      const bx = -L * 0.31 + i * (L * 0.21);
      const baf = new THREE.Mesh(bafGeo, bafMat);
      baf.position.x = bx;
      if (i % 2 === 1) baf.rotation.x = Math.PI;
      bafGrp.add(baf);
    }
    this.registerPartMesh(bafGrp, 'baffles');
    this.rootGroup.add(bafGrp);
    this.registerExplodable(bafGrp, new THREE.Vector3(0, 1.35, 0));
    this.addLabelAnchor('baffles', partsMeta.baffles.num, partsMeta.baffles.short, bafGrp, new THREE.Vector3(-L * 0.10, 0.85, 0.5));

    // 5. Berkas Tiub-U Tembaga (8 tiub-U kemas)
    const tubeGrp = new THREE.Group();
    const zOffsets = [-0.46, -0.15, 0.15, 0.46];
    const yHalfOffsets = [0.22, 0.54];
    zOffsets.forEach((zOff) => {
      yHalfOffsets.forEach((yOff) => {
        const pts = [];
        const xStart = -L / 2;
        const xBend = L / 2 - 0.18;
        pts.push(new THREE.Vector3(xStart, -yOff, zOff));
        pts.push(new THREE.Vector3(xBend, -yOff, zOff));
        for (let a = 1; a <= 12; a++) {
          const ang = -Math.PI / 2 + (a / 12) * Math.PI;
          pts.push(new THREE.Vector3(xBend + Math.cos(ang) * yOff, Math.sin(ang) * yOff, zOff));
        }
        pts.push(new THREE.Vector3(xStart, yOff, zOff));
        const curve = new THREE.CatmullRomCurve3(pts);
        const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 44, 0.052, 12, false), matCopper);
        this.translucentTubes.push(mesh);
        tubeGrp.add(mesh);
      });
    });
    this.registerPartMesh(tubeGrp, 'tubes');
    this.rootGroup.add(tubeGrp);
    this.registerExplodable(tubeGrp, new THREE.Vector3(1.15, 0, 0.45));
    this.addLabelAnchor('tubes', partsMeta.tubes.num, partsMeta.tubes.short, tubeGrp, new THREE.Vector3(L * 0.42, 0.35, 0.45));
  }

  // =========================================================================
  // MODEL 2: TIUB BERGANDA KONSENTRIK (Dinding Tebal + Bebibir Berbol + Kaki)
  // =========================================================================
  buildDoublePipe(partsMeta) {
    const L = 5.0, rIn = 0.34, rOutIn = 0.78, rOut = 0.87;
    const matCopper = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.78, roughness: 0.25 });
    const matSteelBlue = new THREE.MeshStandardMaterial({ color: 0x0369a1, metalness: 0.55, roughness: 0.32 });
    const matSteelDark = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.75, roughness: 0.32 });
    const matBolt = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.85, roughness: 0.25 });

    // 1. Paip Dalaman Tembaga Berketebalan Dinding (Separuh Belakang + Separuh Depan Cutaway!)
    const inGrp = new THREE.Group();
    const inPipeBack = new THREE.Mesh(createThickArcCylinder(rIn - 0.05, rIn, L + 1.3, -Math.PI / 2, Math.PI / 2, 36), matCopper);
    const inPipeFrontMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.65, roughness: 0.25, transparent: true, opacity: 0.25 });
    const inPipeFront = new THREE.Mesh(createThickArcCylinder(rIn - 0.05, rIn, L + 1.3, Math.PI / 2, Math.PI * 1.5, 36), inPipeFrontMat);
    this.cutawayMeshes.push(inPipeFront);
    inGrp.add(inPipeBack, inPipeFront);
    [-(L / 2 + 0.62), (L / 2 + 0.62)].forEach((fx) => {
      const fl = createBoltedFlange(rIn - 0.04, rIn + 0.16, 0.08, 8, matSteelDark, matBolt, 'x');
      fl.position.x = fx;
      inGrp.add(fl);
    });
    this.registerPartMesh(inGrp, 'inner_pipe');
    this.rootGroup.add(inGrp);
    this.registerExplodable(inGrp, new THREE.Vector3(0, 0, 1.35));
    this.addLabelAnchor('inner_pipe', partsMeta.inner_pipe.num, partsMeta.inner_pipe.short, inGrp, new THREE.Vector3(0, 0.28, 0.28));
    this.addNozzleTag(() => 'Panas Masuk (Th,in) →', 'bg-rose-50 text-rose-700 border-rose-300', inGrp, new THREE.Vector3(-(L / 2 + 0.85), 0.36, 0));
    this.addNozzleTag(() => '→ Panas Keluar (Th,out)', 'bg-orange-50 text-orange-700 border-orange-300', inGrp, new THREE.Vector3((L / 2 + 0.85), 0.36, 0));

    // 2. Jaket Anulus Berketebalan Dinding Sebenar + Bebibir Penutup + Kaki Penyokong
    const annGrp = new THREE.Group();
    const backJacket = new THREE.Mesh(createThickArcCylinder(rOutIn, rOut, L, -Math.PI / 2, Math.PI / 2, 40), matSteelBlue);
    annGrp.add(backJacket);

    const frontMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.35, roughness: 0.22, transparent: true, opacity: 0.25 });
    const frontJacket = new THREE.Mesh(createThickArcCylinder(rOutIn, rOut, L, Math.PI / 2, Math.PI * 1.5, 40), frontMat);
    this.cutawayMeshes.push(frontJacket);
    annGrp.add(frontJacket);

    [-L / 2, L / 2].forEach((fx) => {
      const endFlange = createBoltedFlange(rIn + 0.02, rOut + 0.15, 0.10, 10, matSteelDark, matBolt, 'x');
      endFlange.position.x = fx;
      annGrp.add(endFlange);
    });

    [-L * 0.26, L * 0.26].forEach((sx) => {
      const sad = createSaddleSupport(rOut, this.floorY, matSteelDark);
      sad.position.x = sx;
      annGrp.add(sad);
    });

    this.registerPartMesh(annGrp, 'annulus');
    this.rootGroup.add(annGrp);
    this.registerExplodable(annGrp, new THREE.Vector3(0, 0, -1.25));
    this.addLabelAnchor('annulus', partsMeta.annulus.num, partsMeta.annulus.short, annGrp, new THREE.Vector3(0.4, rOut + 0.16, -0.2));

    // 3. Nozel Berbebibir Masuk & Keluar Anulus
    const nozGrp = new THREE.Group();
    const nozMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.55, roughness: 0.30 });
    [-L * 0.38, L * 0.38].forEach((nx) => {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.50, 24), nozMat);
      pipe.position.set(nx, -(rOut + 0.18), 0);
      const fl = createBoltedFlange(0.11, 0.25, 0.06, 6, matSteelDark, matBolt, 'y');
      fl.position.set(nx, -(rOut + 0.42), 0);
      nozGrp.add(pipe, fl);
    });
    this.registerPartMesh(nozGrp, 'nozzles');
    this.rootGroup.add(nozGrp);
    this.registerExplodable(nozGrp, new THREE.Vector3(0, -0.85, 0));
    this.addLabelAnchor('nozzles', partsMeta.nozzles.num, partsMeta.nozzles.short, nozGrp, new THREE.Vector3(0.0, -(rOut + 0.28), 0.35));

    this.addNozzleTag((fm) => fm === 'counter' ? '↓ Sejuk Keluar (Tc,out)' : '↑ Sejuk Masuk (Tc,in)', 'bg-sky-50 text-sky-700 border-sky-300', nozGrp, new THREE.Vector3(-L * 0.38, -(rOut + 0.62), 0));
    this.addNozzleTag((fm) => fm === 'counter' ? '↑ Sejuk Masuk (Tc,in)' : '↓ Sejuk Keluar (Tc,out)', 'bg-sky-50 text-sky-700 border-sky-300', nozGrp, new THREE.Vector3(L * 0.38, -(rOut + 0.62), 0));
  }

  // =========================================================================
  // MODEL 3: ALIRAN SILANG BERSIRIP (RADIATOR KERETA REALISTIK)
  // =========================================================================
  buildCrossFlow(partsMeta) {
    const W = 4.2, H = 2.1, D = 0.86;
    const matDark = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.55, roughness: 0.38 });
    const matAlum = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.78, roughness: 0.28 });
    const matCopper = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.72, roughness: 0.26, transparent: true, opacity: 0.42, depthWrite: false });
    const matBolt = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.85, roughness: 0.25 });

    // 1. Tangki Pengumpul Kiri & Kanan + Bingkai Atas/Bawah + Nozel Hos + Kaki
    const headGrp = new THREE.Group();
    [-W / 2 - 0.22, W / 2 + 0.22].forEach((hx, idx) => {
      const tank = new THREE.Mesh(new THREE.BoxGeometry(0.42, H + 0.26, D + 0.14), matDark);
      tank.position.x = hx;
      headGrp.add(tank);

      // Nozel hos radiator
      const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.45, 20).rotateZ(Math.PI / 2), idx === 0 ? new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.5, roughness: 0.35 }) : new THREE.MeshStandardMaterial({ color: 0xf97316, metalness: 0.5, roughness: 0.35 }));
      noz.position.set(hx + (idx === 0 ? -0.35 : 0.35), idx === 0 ? H * 0.32 : -H * 0.32, 0);
      const fl = createBoltedFlange(0.09, 0.21, 0.05, 6, matAlum, matBolt, 'x');
      fl.position.set(hx + (idx === 0 ? -0.56 : 0.56), idx === 0 ? H * 0.32 : -H * 0.32, 0);
      headGrp.add(noz, fl);

      // Kaki pelekap bawah
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.32, -this.floorY - (H / 2 + 0.13), 0.55), matDark);
      foot.position.set(hx, this.floorY + (-this.floorY - (H / 2 + 0.13)) / 2, 0);
      headGrp.add(foot);
    });

    // Rel bingkai atas & bawah
    [-H / 2 - 0.09, H / 2 + 0.09].forEach((ry) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(W + 0.1, 0.08, D + 0.06), matAlum);
      rail.position.y = ry;
      headGrp.add(rail);
    });

    this.registerPartMesh(headGrp, 'headers');
    this.rootGroup.add(headGrp);
    this.registerExplodable(headGrp, new THREE.Vector3(0, 0, -1.1));
    this.addLabelAnchor('headers', partsMeta.headers.num, partsMeta.headers.short, headGrp, new THREE.Vector3(-W / 2 - 0.22, H / 2 + 0.25, 0.2));
    this.addNozzleTag(() => 'Coolant Masuk (Th,in) →', 'bg-rose-50 text-rose-700 border-rose-300', headGrp, new THREE.Vector3(-W / 2 - 0.85, H * 0.32 + 0.30, 0));
    this.addNozzleTag(() => '→ Coolant Keluar (Th,out)', 'bg-orange-50 text-orange-700 border-orange-300', headGrp, new THREE.Vector3(W / 2 + 0.85, -H * 0.32 - 0.30, 0));

    // 2. Berkas Tiub Tembaga Mendatar (6 baris x 2 lajur)
    const tubeGrp = new THREE.Group();
    for (let r = 0; r < 6; r++) {
      const ty = -H * 0.40 + (r / 5) * (H * 0.80);
      [-0.22, 0.22].forEach((tz) => {
        const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.076, W, 20).rotateZ(Math.PI / 2), matCopper);
        tube.position.set(0, ty, tz);
        this.translucentTubes.push(tube);
        tubeGrp.add(tube);
      });
    }
    this.registerPartMesh(tubeGrp, 'tubes');
    this.rootGroup.add(tubeGrp);
    this.registerExplodable(tubeGrp, new THREE.Vector3(0, 0.95, 0));
    this.addLabelAnchor('tubes', partsMeta.tubes.num, partsMeta.tubes.short, tubeGrp, new THREE.Vector3(0.6, H * 0.40 + 0.1, 0.35));

    // 3. Sirip Penyejuk Aluminium Menegak (24 keping nipis — mod keratan buka separuh kanan)
    const finGrp = new THREE.Group();
    const nFins = 24;
    for (let i = 0; i < nFins; i++) {
      const fx = -W * 0.47 + (i / (nFins - 1)) * (W * 0.94);
      const isCutRegion = i >= Math.floor(nFins * 0.45);
      const fMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.72, roughness: 0.30, transparent: isCutRegion, opacity: 1.0 });
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.022, H, D), fMat);
      fin.position.x = fx;
      if (isCutRegion) this.cutawayMeshes.push(fin);
      finGrp.add(fin);
    }
    this.registerPartMesh(finGrp, 'fins');
    this.rootGroup.add(finGrp);
    this.registerExplodable(finGrp, new THREE.Vector3(0, 0, 1.35));
    this.addLabelAnchor('fins', partsMeta.fins.num, partsMeta.fins.short, finGrp, new THREE.Vector3(-W * 0.25, -H * 0.45, D * 0.55));
    this.addNozzleTag(() => '↗ Angin Melintang 90° (Tc,in → Tc,out)', 'bg-sky-50 text-sky-700 border-sky-300', finGrp, new THREE.Vector3(0, -H / 2 - 0.35, 0.55));
  }

  // =========================================================================
  // ANAK PANAH ALIRAN 3D BERWARNA TERMA (GANTI BEBOLA)
  // =========================================================================
  buildFlowArrows() {
    const geom = createFlowArrowGeometry(1.0);
    const makeArrowPool = (count, isHot) => {
      const list = [];
      for (let i = 0; i < count; i++) {
        const mat = new THREE.MeshStandardMaterial({ color: isHot ? 0xdc2626 : 0x0284c7, roughness: 0.35, metalness: 0.15 });
        const grp = new THREE.Group();
        grp.add(new THREE.Mesh(geom.shaft, mat), new THREE.Mesh(geom.head, mat));
        this.arrowGroup.add(grp);
        list.push({
          mesh: grp,
          mat,
          t: Math.random(),
          lane: Math.random(),
          row: i % 6,
          sub: i % 4,
          speed: 0.0042 + Math.random() * 0.0020
        });
      }
      return list;
    };

    this.hotArrows = makeArrowPool(40, true);
    this.coldArrows = makeArrowPool(48, false);
  }

  orientArrow(mesh, dx, dy, dz) {
    const dir = new THREE.Vector3(dx, dy, dz);
    if (dir.lengthSq() > 1e-6) {
      dir.normalize();
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir);
    }
  }

  updateFlowArrows() {
    this.arrowGroup.visible = this.showArrows;
    if (!this.showArrows) return;

    const dt = this.isPaused ? 0 : 1;

    if (this.modelType === 'shell_tube') {
      const L = 4.6;
      // Panas: Aliran zig-zag merentasi 4 sesekat dalam kerang
      for (const p of this.hotArrows) {
        p.t = (p.t + p.speed * dt) % 1;
        const x = -L * 0.44 + p.t * (L * 0.88);
        const y = Math.sin(p.t * Math.PI * 5) * 0.68 + (p.lane - 0.5) * 0.18;
        const z = ((p.sub - 1.5) * 0.30);
        const dx = L * 0.88;
        const dy = Math.cos(p.t * Math.PI * 5) * Math.PI * 5 * 0.68;
        p.mesh.position.set(x, y, z);
        this.orientArrow(p.mesh, dx, dy, 0);
        p.mat.color.copy(tempColor(p.t, true));
      }
      // Sejuk: Pass 1 bawah (+X) -> pusingan U -> Pass 2 atas (-X)
      const zVals = [-0.46, -0.15, 0.15, 0.46];
      for (const p of this.coldArrows) {
        p.t = (p.t + p.speed * 1.15 * dt) % 1;
        const z = zVals[p.sub];
        const yOff = p.row % 2 === 0 ? 0.22 : 0.54;
        let x, y, dx = 1, dy = 0;
        if (p.t < 0.45) {
          const f = p.t / 0.45;
          x = -L / 2 + f * (L - 0.18);
          y = -yOff;
          dx = 1; dy = 0;
        } else if (p.t < 0.55) {
          const ang = -Math.PI / 2 + ((p.t - 0.45) / 0.10) * Math.PI;
          x = (L / 2 - 0.18) + Math.cos(ang) * yOff;
          y = Math.sin(ang) * yOff;
          dx = -Math.sin(ang); dy = Math.cos(ang);
        } else {
          const f = (p.t - 0.55) / 0.45;
          x = (L / 2 - 0.18) - f * (L - 0.18);
          y = yOff;
          dx = -1; dy = 0;
        }
        p.mesh.position.set(x, y, z);
        this.orientArrow(p.mesh, dx, dy, 0);
        p.mat.color.copy(tempColor(p.t, false));
      }
    } else if (this.modelType === 'double_pipe') {
      const L = 5.0;
      for (const p of this.hotArrows) {
        p.t = (p.t + p.speed * dt) % 1;
        const ang = p.lane * Math.PI * 2;
        const rad = 0.08 + (p.row / 6) * 0.14;
        p.mesh.position.set(-L * 0.54 + p.t * (L * 1.08), Math.sin(ang) * rad, Math.cos(ang) * rad);
        this.orientArrow(p.mesh, 1, 0, 0);
        p.mat.color.copy(tempColor(p.t, true));
      }
      const isPar = this.flowMode === 'parallel';
      for (const p of this.coldArrows) {
        p.t = (p.t + p.speed * dt) % 1;
        const prog = isPar ? p.t : (1 - p.t);
        const ang = p.lane * Math.PI * 2;
        const rad = 0.48 + (p.sub / 4) * 0.22;
        p.mesh.position.set(-L * 0.46 + prog * (L * 0.92), Math.sin(ang) * rad, Math.cos(ang) * rad);
        this.orientArrow(p.mesh, isPar ? 1 : -1, 0, 0);
        p.mat.color.copy(tempColor(p.t, false));
      }
    } else {
      // Cross-Flow Radiator: Panas (+X dalam tiub), Angin Sejuk (+Z melintang 90°!)
      const W = 4.2, H = 2.1;
      for (const p of this.hotArrows) {
        p.t = (p.t + p.speed * dt) % 1;
        const ty = -H * 0.40 + (p.row / 5) * (H * 0.80);
        const tz = p.sub % 2 === 0 ? -0.22 : 0.22;
        p.mesh.position.set(-W / 2 + p.t * W, ty, tz);
        this.orientArrow(p.mesh, 1, 0, 0);
        p.mat.color.copy(tempColor(p.t, true));
      }
      for (const p of this.coldArrows) {
        p.t = (p.t + p.speed * 1.3 * dt) % 1;
        const x = -W * 0.44 + p.lane * (W * 0.88);
        const y = -H * 0.42 + (p.row / 5) * (H * 0.84);
        const z = -1.2 + p.t * 2.4;
        p.mesh.position.set(x, y, z);
        this.orientArrow(p.mesh, 0, 0, 1);
        p.mat.color.copy(tempColor(p.t, false));
      }
    }
  }

  applyCutMode(mode) {
    this.cutMode = mode;
    for (const m of this.cutawayMeshes) {
      if (mode === 'solid') {
        m.visible = true;
        m.material.transparent = false;
        m.material.opacity = 1.0;
        m.material.needsUpdate = true;
      } else if (mode === 'xray') {
        m.visible = true;
        m.material.transparent = true;
        m.material.opacity = 0.24;
        m.material.depthWrite = false;
        m.material.needsUpdate = true;
      } else {
        // Keratan 180° — sembunyikan kulit depan supaya nampak ketebalan dinding belakang & dalaman penuh!
        m.visible = false;
      }
    }
    for (const t of this.translucentTubes) {
      if (mode === 'solid') {
        t.material.transparent = false;
        t.material.opacity = 1.0;
        t.material.depthWrite = true;
      } else {
        t.material.transparent = true;
        t.material.opacity = 0.38;
        t.material.depthWrite = false;
      }
      t.material.needsUpdate = true;
    }
  }

  setExploded(isExploded) {
    this.targetExplode = isExploded ? 1.0 : 0.0;
  }

  highlightPart(partId) {
    this.selectedPartId = partId;
    this.partMeshes.forEach((meshes, id) => {
      const isSel = id === partId;
      meshes.forEach((m) => {
        if (m.material && m.material.emissive) {
          m.material.emissive.setHex(isSel ? 0x1d4ed8 : 0x000000);
          m.material.emissiveIntensity = isSel ? 0.35 : 0;
        }
      });
    });

    for (const a of this.labelAnchors) {
      const active = a.partId === partId;
      a.el.className = active
        ? 'callout-pill flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-600 border border-blue-700 shadow-md text-[10.5px] font-bold text-white z-30'
        : 'callout-pill flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white/95 border border-slate-300 shadow-sm text-[10.5px] font-bold text-slate-800 hover:border-blue-500';
      const badge = a.el.querySelector('span');
      if (badge) {
        badge.className = active
          ? 'w-4 h-4 rounded-full bg-white text-blue-700 text-[9.5px] flex items-center justify-center font-mono'
          : 'w-4 h-4 rounded-full bg-blue-600 text-white text-[9.5px] flex items-center justify-center font-mono';
      }
    }
  }

  updateProjectedLabels() {
    if (!this.overlayEl) return;
    this.overlayEl.style.display = this.showLabels ? 'block' : 'none';
    if (!this.showLabels) return;

    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    const v = new THREE.Vector3();

    const projectItem = (item) => {
      v.copy(item.localPos);
      item.obj.localToWorld(v);
      v.project(this.camera);
      if (v.z > 1) {
        item.el.style.display = 'none';
      } else {
        item.el.style.display = 'flex';
        item.el.style.left = `${(v.x * 0.5 + 0.5) * w}px`;
        item.el.style.top = `${(-v.y * 0.5 + 0.5) * h}px`;
      }
    };

    for (const a of this.labelAnchors) projectItem(a);
    for (const n of this.nozzleAnchors) projectItem(n);
  }

  handlePick(e) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    this.raycaster.setFromCamera(mouse, this.camera);
    const hits = this.raycaster.intersectObjects(this.rootGroup.children, true);
    for (const hit of hits) {
      if (hit.object.visible && hit.object.userData.partId) {
        this.highlightPart(hit.object.userData.partId);
        if (this.onSelectPart) this.onSelectPart(hit.object.userData.partId);
        break;
      }
    }
  }

  animate() {
    requestAnimationFrame(() => this.animate());

    // Animasi lembut Cerai Komponen (Exploded View lerp)
    if (Math.abs(this.currentExplode - this.targetExplode) > 0.002) {
      this.currentExplode += (this.targetExplode - this.currentExplode) * 0.10;
      for (const grp of this.explodableGroups) {
        grp.position.copy(grp.userData.basePos).addScaledVector(grp.userData.explodeOffset, this.currentExplode);
      }
    }

    this.controls.update();
    this.updateFlowArrows();
    this.renderer.render(this.scene, this.camera);
    this.updateProjectedLabels();
  }
}
