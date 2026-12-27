// Builds all 84 interactive Survey No. 77 plots with exact row proportions,
// glowing borders (Red = Sold, Emerald = Available, Amber = On Hold), pegs & decals.
import * as THREE from "three";
import { CORRIDOR_YAW, DIMENSIONS, SPINE_LENGTH, STATUS_COLORS, corridorToXZ } from "./config.js";
import { createPlotLabelTexture } from "./textures.js";

export function buildPlotsSystem(scene, plotsData) {
  const group = new THREE.Group();
  group.name = "AudambarPlots";
  scene.add(group);

  const byPlotNo = new Map();
  const pickMeshes = [];

  // Calculate proportional row lengths along SPINE_LENGTH matching Survey No. 77
  // Row 0 (Plot 1 = 520m², Plot 84 = 564m²) is ~2.6× taller than rows 1..41 (~200m²)
  const startS = 10.0; // space after Grand Entrance Gate
  const usableLen = SPINE_LENGTH - 22.0; // leave breathing room near gate & river

  const eastPlots = plotsData.filter((p) => p.side === "east").sort((a, b) => a.row_index - b.row_index);
  const westPlots = plotsData.filter((p) => p.side === "west").sort((a, b) => a.row_index - b.row_index);

  function layoutSide(sidePlots, sideSign) {
    const totalGross = sidePlots.reduce((acc, p) => acc + p.gross_area_sqm, 0);
    let cursorS = startS;
    const gapS = 0.28;
    const tCenter = sideSign * (DIMENSIONS.plotOffsetFromCenter + DIMENSIONS.plotDepth * 0.5);

    for (const plot of sidePlots) {
      const len = (plot.gross_area_sqm / totalGross) * usableLen;
      const plotLen = Math.max(4.5, len - gapS);
      const sMid = cursorS + len * 0.5;
      cursorS += len;

      const worldPos = corridorToXZ(sMid, tCenter);
      const st = STATUS_COLORS[plot.status] || STATUS_COLORS.available;

      const holder = new THREE.Group();
      holder.position.set(worldPos.x, 0, worldPos.z);
      holder.rotation.y = CORRIDOR_YAW;

      // Raised plot slab
      const slabGeo = new THREE.BoxGeometry(DIMENSIONS.plotDepth, 0.22, plotLen);
      const slabMat = new THREE.MeshStandardMaterial({
        color: st.fill,
        emissive: st.emissive,
        emissiveIntensity: plot.status === "sold" ? 0.52 : 0.34,
        roughness: 0.45,
        metalness: 0.12,
        transparent: true,
        opacity: 0.86,
      });
      const slab = new THREE.Mesh(slabGeo, slabMat);
      slab.position.y = 0.12;
      slab.castShadow = false;
      slab.receiveShadow = true;
      slab.userData = { plotNo: plot.plot_no };
      holder.add(slab);
      pickMeshes.push(slab);

      // Glowing crisp perimeter outline
      const edgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(DIMENSIONS.plotDepth + 0.08, 0.26, plotLen + 0.08));
      const edgeMat = new THREE.LineBasicMaterial({ color: st.border, transparent: true, opacity: 0.95 });
      const border = new THREE.LineSegments(edgeGeo, edgeMat);
      border.position.y = 0.14;
      holder.add(border);

      // Crisp plot number & Guntha decal plate on top
      const decalW = Math.min(7.4, DIMENSIONS.plotDepth * 0.55);
      const decalH = decalW * 0.5;
      const decalTex = createPlotLabelTexture(plot.plot_no, plot.net_area_sqm, plot.status);
      const decalMat = new THREE.MeshBasicMaterial({
        map: decalTex,
        transparent: true,
        depthWrite: false,
      });
      const decal = new THREE.Mesh(new THREE.PlaneGeometry(decalW, decalH), decalMat);
      decal.rotation.x = -Math.PI / 2;
      decal.position.y = 0.26;
      holder.add(decal);

      // Authentic red/white site boundary peg on road-facing front corner
      const pegX = -sideSign * (DIMENSIONS.plotDepth * 0.5 + 0.18);
      const pegZ = -plotLen * 0.5;
      const pegWhite = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 0.56, 6),
        new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.7 })
      );
      pegWhite.position.set(pegX, 0.28, pegZ);
      const pegRed = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.085, 0.16, 6),
        new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6 })
      );
      pegRed.position.set(pegX, 0.62, pegZ);
      holder.add(pegWhite, pegRed);

      group.add(holder);
      byPlotNo.set(plot.plot_no, {
        data: plot,
        holder,
        slab,
        slabMat,
        edgeMat,
        decalMat,
        worldPos: new THREE.Vector3(worldPos.x, 0.5, worldPos.z),
        baseY: 0.12,
      });
    }
  }

  layoutSide(eastPlots, 1);
  layoutSide(westPlots, -1);

  let hoveredNo = null;
  let activeFilter = null;
  let currentMode = "night";

  function applyEntryVisual(entry) {
    const st = STATUS_COLORS[entry.data.status] || STATUS_COLORS.available;
    const isHovered = entry.data.plot_no === hoveredNo;
    const dimmed = activeFilter && entry.data.status !== activeFilter;
    const nightBoost = currentMode === "night" ? 1.0 : currentMode === "sunset" ? 0.55 : 0.28;

    entry.slabMat.color.setHex(isHovered ? 0xf6cf7f : st.fill);
    entry.slabMat.emissive.setHex(isHovered ? 0xd97706 : st.emissive);
    entry.slabMat.emissiveIntensity = isHovered
      ? 0.92
      : dimmed
        ? 0.05
        : (entry.data.status === "sold" ? 0.52 : 0.34) * nightBoost;
    entry.slabMat.opacity = isHovered ? 0.96 : dimmed ? 0.24 : currentMode === "night" ? 0.84 : 0.78;
    entry.edgeMat.color.setHex(isHovered ? 0xfff3c4 : st.border);
    entry.edgeMat.opacity = dimmed ? 0.2 : 0.95;
    entry.slab.position.y = isHovered ? 0.34 : entry.baseY;
    entry.decalMat.opacity = dimmed ? 0.32 : 1.0;
  }

  return {
    pickMeshes,
    getPlot(plotNo) {
      return byPlotNo.get(plotNo)?.data ?? null;
    },
    getWorldPos(plotNo) {
      return byPlotNo.get(plotNo)?.worldPos ?? null;
    },
    getAllData() {
      return Array.from(byPlotNo.values()).map((e) => e.data);
    },
    setHovered(plotNo) {
      if (hoveredNo === plotNo) return;
      const prev = hoveredNo;
      hoveredNo = plotNo;
      if (prev !== null && byPlotNo.has(prev)) applyEntryVisual(byPlotNo.get(prev));
      if (plotNo !== null && byPlotNo.has(plotNo)) applyEntryVisual(byPlotNo.get(plotNo));
    },
    setStatusFilter(status) {
      activeFilter = activeFilter === status ? null : status;
      byPlotNo.forEach((entry) => applyEntryVisual(entry));
      return activeFilter;
    },
    applyMode(mode) {
      currentMode = mode;
      byPlotNo.forEach((entry) => applyEntryVisual(entry));
    },
    updatePlot(plotData) {
      const entry = byPlotNo.get(plotData.plot_no);
      if (!entry) return;
      const statusChanged = entry.data.status !== plotData.status;
      entry.data = plotData;
      if (statusChanged) {
        const oldMap = entry.decalMat.map;
        entry.decalMat.map = createPlotLabelTexture(
          plotData.plot_no,
          plotData.net_area_sqm,
          plotData.status
        );
        entry.decalMat.needsUpdate = true;
        if (oldMap) oldMap.dispose();
      }
      applyEntryVisual(entry);
    },
  };
}
