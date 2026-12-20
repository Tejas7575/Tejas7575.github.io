/* =====================================================================
   Interactive Visuals:
   1. Hero Synapse Ambient Overlay (delicate cobalt/mint orbiting nodes)
   2. 3D Exploded-Layer AI Pipeline Observatory (Canvas 3D projection)
   ===================================================================== */
(function () {
  "use strict";

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function hexToRgba(hex, alpha) {
    const clean = hex.replace("#", "");
    const n = parseInt(clean, 16);
    const r = (n >> 16) & 255;
    const g = (n >> 8) & 255;
    const b = n & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  /* ---------------- 1. HERO SYNAPSE OVERLAY ---------------- */
  window.initHeroSynapse = function (canvas, getPaused) {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let pointer = { x: 0.5, y: 0.5, active: false };
    let t = 0;

    const nodes = Array.from({ length: 18 }, (_, i) => ({
      angle: (i / 18) * Math.PI * 2,
      radiusX: 115 + (i % 4) * 34,
      radiusY: 78 + (i % 3) * 28,
      speed: 0.18 + (i % 5) * 0.045,
      size: 2.2 + (i % 3) * 1.1,
      color: i % 3 === 0 ? "#2563EB" : i % 3 === 1 ? "#14B8A6" : "#6366F1",
    }));

    function resize() {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const parent = canvas.parentElement;
    if (parent) {
      parent.addEventListener("pointermove", (e) => {
        const rect = canvas.getBoundingClientRect();
        pointer.x = (e.clientX - rect.left) / rect.width;
        pointer.y = (e.clientY - rect.top) / rect.height;
        pointer.active = true;
      });
      parent.addEventListener("pointerleave", () => {
        pointer.active = false;
      });
    }

    resize();
    window.addEventListener("resize", resize);

    function frame() {
      if (!getPaused()) t += 0.012;
      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.56 + (pointer.active ? (pointer.x - 0.5) * 16 : 0);
      const cy = height * 0.5 + (pointer.active ? (pointer.y - 0.5) * 12 : 0);

      const projected = nodes.map((n, idx) => {
        const a = n.angle + t * n.speed * (idx % 2 === 0 ? 1 : -0.7);
        return {
          x: cx + Math.cos(a) * n.radiusX * (width / 580),
          y: cy + Math.sin(a) * n.radiusY * (height / 435),
          size: n.size,
          color: n.color,
        };
      });

      // Subtle synaptic links between nearby orbiting nodes
      for (let i = 0; i < projected.length; i++) {
        for (let j = i + 1; j < projected.length; j++) {
          const dx = projected[i].x - projected[j].x;
          const dy = projected[i].y - projected[j].y;
          const dist = Math.hypot(dx, dy);
          if (dist < 105) {
            const alpha = (1 - dist / 105) * 0.16;
            ctx.strokeStyle = `rgba(37, 99, 235, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(projected[i].x, projected[i].y);
            ctx.lineTo(projected[j].x, projected[j].y);
            ctx.stroke();
          }
        }
      }

      // Draw glowing dots
      projected.forEach((p, idx) => {
        const pulse = 0.72 + Math.sin(t * 2.8 + idx) * 0.28;
        ctx.fillStyle = hexToRgba(p.color, 0.72 * pulse);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      });

      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  };

  /* ---------------- 2. 3D PIPELINE OBSERVATORY ---------------- */
  window.createLabObservatory = function (canvas, callbacks) {
    if (!canvas) return null;
    const ctx = canvas.getContext("2d");
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 900;
    let h = 410;

    let pipeline = null;
    let yaw = -0.56;
    let pitch = 0.36;
    let targetYaw = -0.56;
    let targetPitch = 0.36;
    let zoom = 1.0;
    let exploded = true;
    let explodeMix = 1.0;
    let dataFlow = true;
    let activeStage = "ingest";
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let time = 0;

    const particles = Array.from({ length: 24 }, (_, i) => ({
      t: (i / 24),
      lane: (i % 5) - 2,
      speed: 0.24 + (i % 3) * 0.04,
    }));

    function resize() {
      const rect = canvas.getBoundingClientRect();
      w = Math.max(300, rect.width || 720);
      h = Math.max(260, rect.height || 410);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resize();
    window.addEventListener("resize", resize);

    // Drag to orbit
    canvas.addEventListener("pointerdown", (e) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    });

    canvas.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      targetYaw += dx * 0.009;
      targetPitch = clamp(targetPitch + dy * 0.006, -0.35, 1.05);
    });

    function endDrag(e) {
      if (!dragging) return;
      dragging = false;
      try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
    }
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);

    function project(x, y, z) {
      // Rotate Y (yaw)
      const cy = Math.cos(yaw);
      const sy = Math.sin(yaw);
      const x1 = x * cy - z * sy;
      const z1 = x * sy + z * cy;
      // Rotate X (pitch)
      const cp = Math.cos(pitch);
      const sp = Math.sin(pitch);
      const y2 = y * cp - z1 * sp;
      const z2 = y * sp + z1 * cp;

      const fit = Math.min(w / 620, h / 370, 1.05);
      const fov = 620 * zoom * fit;
      const dist = 620;
      const scale = fov / (dist + z2);
      return {
        x: w * 0.5 + x1 * scale,
        y: h * 0.49 + y2 * scale,
        z: z2,
        scale,
      };
    }

    function drawLayerPlate(layer, idx, total) {
      const spacing = 36 + explodeMix * 60;
      const zOffset = (idx - (total - 1) / 2) * spacing;
      const plateW = 136;
      const plateH = 92;

      // Determine highlight state based on active stage
      const stageMap = {
        ingest: [0, 1],
        reason: [2, 3],
        verify: [4],
      };
      const highlighted = (stageMap[activeStage] || []).includes(idx);

      const corners = [
        project(-plateW / 2, -plateH / 2, zOffset),
        project(plateW / 2, -plateH / 2, zOffset),
        project(plateW / 2, plateH / 2, zOffset),
        project(-plateW / 2, plateH / 2, zOffset),
      ];

      // Subtle glow behind highlighted layer
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(corners[0].x, corners[0].y);
      corners.slice(1).forEach((c) => ctx.lineTo(c.x, c.y));
      ctx.closePath();

      const fillAlpha = highlighted ? 0.28 : 0.11;
      ctx.fillStyle = hexToRgba(layer.color, fillAlpha);
      ctx.fill();

      ctx.strokeStyle = hexToRgba(layer.color, highlighted ? 0.98 : 0.45);
      ctx.lineWidth = highlighted ? 2.4 : 1.25;
      ctx.stroke();

      // Internal miniature grid / neural visual on each plate
      ctx.strokeStyle = hexToRgba(layer.color, highlighted ? 0.36 : 0.14);
      ctx.lineWidth = 0.8;
      for (let g = -1; g <= 1; g++) {
        const a = project(-plateW * 0.42, g * plateH * 0.28, zOffset);
        const b = project(plateW * 0.42, g * plateH * 0.28, zOffset);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      // Draw embedded nodes representing tensors/features inside each plate
      const cols = 4;
      const rows = 3;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const nx = -plateW * 0.34 + (c / (cols - 1)) * plateW * 0.68;
          const ny = -plateH * 0.28 + (r / (rows - 1)) * plateH * 0.56;
          const p = project(nx, ny, zOffset);
          const pulse = 0.55 + 0.45 * Math.sin(time * 2.5 + idx * 1.1 + r * 0.7 + c * 0.9);
          ctx.fillStyle = hexToRgba(highlighted ? "#FFFFFF" : layer.color, 0.38 + 0.52 * pulse);
          ctx.beginPath();
          ctx.arc(p.x, p.y, (highlighted ? 3.1 : 2.2) * p.scale, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // Return foreground label metadata to draw in a clean non-overlapping pass
      const leaderTop = project(0, -plateH / 2, zOffset);
      const staggerY = (idx % 2 === 0 ? -16 : -30);
      const labelAnchor = { x: clamp(leaderTop.x, 58, w - 58), y: clamp(leaderTop.y + staggerY, 26, h - 72) };
      return { layer, highlighted, leaderTop, labelAnchor };
    }

    function drawLayerLabels(labels) {
      // Draw subtle pill-backed labels cleanly after all plates; hide secondary non-highlighted if too close
      const placed = [];
      const sorted = [...labels].sort((a, b) => Number(b.highlighted) - Number(a.highlighted));
      sorted.forEach((item) => {
        ctx.save();
        ctx.font = `${item.highlighted ? 700 : 500} ${w < 480 ? 9.5 : 10.5}px "JetBrains Mono", monospace`;
        const text = item.layer.name.toUpperCase();
        const tw = ctx.measureText(text).width + 14;
        const th = 20;
        let lx = clamp(item.labelAnchor.x, tw / 2 + 8, w - tw / 2 - 8);
        let ly = clamp(item.labelAnchor.y, th / 2 + 8, h - 56);

        // Collision avoidance nudge upwards/downwards
        for (const rect of placed) {
          const overlapX = Math.abs(lx - rect.x) < (tw + rect.w) / 2 + 4;
          const overlapY = Math.abs(ly - rect.y) < (th + rect.h) / 2 + 2;
          if (overlapX && overlapY) {
            if (!item.highlighted) {
              ctx.restore();
              return;
            }
            ly = clamp(rect.y - th - 6, th / 2 + 8, h - 56);
          }
        }
        placed.push({ x: lx, y: ly, w: tw, h: th });

        // Leader hairline
        ctx.strokeStyle = hexToRgba(item.layer.color, item.highlighted ? 0.8 : 0.35);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(item.leaderTop.x, item.leaderTop.y);
        ctx.lineTo(lx, ly + th / 2);
        ctx.stroke();

        // Pill background
        const rx = lx - tw / 2;
        const ry = ly - th / 2;
        ctx.fillStyle = item.highlighted ? "rgba(11, 16, 28, 0.94)" : "rgba(11, 16, 28, 0.72)";
        ctx.strokeStyle = hexToRgba(item.layer.color, item.highlighted ? 0.95 : 0.35);
        ctx.lineWidth = item.highlighted ? 1.2 : 0.8;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(rx, ry, tw, th, 999);
        else ctx.rect(rx, ry, tw, th);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = item.highlighted ? "#FFFFFF" : hexToRgba("#DBEAFE", 0.82);
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(text, lx, ly + 0.5);
        ctx.restore();
      });

      // Clean bottom pill bar for highlighted layer details (zero overlap at any orbit angle!)
      const activeItems = labels.filter((l) => l.highlighted);
      if (activeItems.length && w >= 360) {
        const summary = activeItems.map((a) => `${a.layer.name}: ${a.layer.detail}`).join("   ·   ");
        ctx.save();
        ctx.font = `500 ${w < 540 ? 9.5 : 11}px "JetBrains Mono", monospace`;
        const maxW = w - 28;
        let display = summary;
        while (ctx.measureText(display).width + 26 > maxW && display.length > 20) {
          display = activeItems[0].layer.name + ": " + activeItems[0].layer.detail;
          break;
        }
        const pw = Math.min(maxW, ctx.measureText(display).width + 28);
        const ph = 26;
        const px = (w - pw) / 2;
        const py = h - 34;
        ctx.fillStyle = "rgba(11, 16, 28, 0.88)";
        ctx.strokeStyle = "rgba(56, 189, 248, 0.38)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(px, py, pw, ph, 999);
        else ctx.rect(px, py, pw, ph);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#E0F2FE";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(display, w / 2, py + ph / 2 + 0.5);
        ctx.restore();
      }
    }

    function drawFlowRails(total) {
      const spacing = 36 + explodeMix * 60;
      const zStart = -((total - 1) / 2) * spacing;
      const zEnd = ((total - 1) / 2) * spacing;

      for (let lane = -2; lane <= 2; lane++) {
        const ly = lane * 18;
        const p0 = project(-22 + lane * 9, ly, zStart);
        const p1 = project(-22 + lane * 9, ly, zEnd);
        ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      if (!dataFlow) return;
      particles.forEach((pt) => {
        pt.t = (pt.t + 0.0045 * pt.speed * 3.5) % 1;
        const z = zStart + (zEnd - zStart) * pt.t;
        const x = -22 + pt.lane * 9;
        const y = pt.lane * 18;
        const p = project(x, y, z);
        const layerIdx = clamp(Math.floor(pt.t * total), 0, total - 1);
        const color = pipeline.layers[layerIdx]?.color || "#2DD4BF";

        ctx.fillStyle = hexToRgba(color, 0.92);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3.2 * p.scale, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = hexToRgba(color, 0.25);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 7.5 * p.scale, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    function render() {
      time += 0.016;
      if (!dragging) {
        targetYaw += 0.0014;
      }
      yaw += (targetYaw - yaw) * 0.08;
      pitch += (targetPitch - pitch) * 0.08;
      explodeMix += ((exploded ? 1 : 0) - explodeMix) * 0.1;

      ctx.clearRect(0, 0, w, h);

      // Soft ambient floor ring / radial glow
      const glow = ctx.createRadialGradient(w * 0.5, h * 0.52, 20, w * 0.5, h * 0.52, w * 0.45);
      glow.addColorStop(0, "rgba(56, 189, 248, 0.12)");
      glow.addColorStop(0.55, "rgba(99, 102, 241, 0.06)");
      glow.addColorStop(1, "rgba(11, 16, 28, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      if (pipeline && pipeline.layers.length) {
        const total = pipeline.layers.length;
        const spacing = 36 + explodeMix * 60;

        // Back-to-front depth sort for plates
        const order = pipeline.layers
          .map((layer, idx) => {
            const zOffset = (idx - (total - 1) / 2) * spacing;
            const centerProj = project(0, 0, zOffset);
            return { layer, idx, depth: centerProj.z };
          })
          .sort((a, b) => b.depth - a.depth);

        drawFlowRails(total);
        const labels = order.map(({ layer, idx }) => drawLayerPlate(layer, idx, total));
        drawLayerLabels(labels);
      }

      if (callbacks && callbacks.onOrbit) {
        const deg = (((Math.round((-yaw * 180) / Math.PI) % 360) + 360) % 360)
          .toString()
          .padStart(3, "0");
        callbacks.onOrbit(deg);
      }

      requestAnimationFrame(render);
    }

    requestAnimationFrame(render);

    return {
      setPipeline(p) {
        pipeline = p;
      },
      setExploded(val) {
        exploded = val;
      },
      setDataFlow(val) {
        dataFlow = val;
      },
      setZoom(val) {
        zoom = val;
      },
      setStage(stageId) {
        activeStage = stageId;
      },
      reset() {
        targetYaw = -0.56;
        targetPitch = 0.36;
        zoom = 1.0;
        exploded = true;
      },
      resize,
    };
  };
})();
