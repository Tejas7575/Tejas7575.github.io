/* =====================================================================
   LUXURY 60 FPS VISUAL SYSTEMS
   1. Ambient Museum Gold Dust Atmosphere (full-viewport canvas)
   2. Hero Synapse Constellation (champagne-gold & pearl-sapphire)
   3. 3D Exploded-Layer AI Observatory (Obsidian, Gold & Crystal Glass)
   ===================================================================== */
(function () {
  "use strict";

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function hexToRgba(hex, alpha) {
    const clean = (hex || "#D6B274").replace("#", "");
    const n = parseInt(clean, 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
  }

  /* ---------------- 1. AMBIENT MUSEUM GOLD DUST ---------------- */
  window.initAmbientAtmosphere = function (canvas, getPaused) {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0;
    let h = 0;
    let pointer = { x: 0.5, y: 0.5 };

    const motes = Array.from({ length: 42 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.8 + Math.random() * 1.9,
      vx: (Math.random() - 0.5) * 0.00018,
      vy: -0.00012 - Math.random() * 0.00024,
      phase: i * 1.3,
      gold: i % 4 !== 0,
    }));

    function resize() {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", (e) => {
      pointer.x = e.clientX / Math.max(1, w);
      pointer.y = e.clientY / Math.max(1, h);
    }, { passive: true });
    resize();

    let t = 0;
    function frame() {
      if (!getPaused()) t += 0.012;
      ctx.clearRect(0, 0, w, h);

      motes.forEach((m) => {
        if (!getPaused()) {
          m.x += m.vx + Math.sin(t + m.phase) * 0.00004;
          m.y += m.vy;
          if (m.y < -0.04) { m.y = 1.04; m.x = Math.random(); }
          if (m.x < -0.04) m.x = 1.04;
          if (m.x > 1.04) m.x = -0.04;
        }
        const px = m.x * w + (pointer.x - 0.5) * (m.r * 10);
        const py = m.y * h + (pointer.y - 0.5) * (m.r * 8);
        const twinkle = 0.22 + 0.5 * (0.5 + 0.5 * Math.sin(t * 1.4 + m.phase));
        ctx.fillStyle = m.gold
          ? `rgba(244, 226, 190, ${(twinkle * 0.5).toFixed(3)})`
          : `rgba(168, 199, 250, ${(twinkle * 0.35).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, m.r, 0, Math.PI * 2);
        ctx.fill();
      });

      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  };

  /* ---------------- 2. HERO SYNAPSE CONSTELLATION ---------------- */
  window.initHeroSynapse = function (canvas, getPaused) {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = 0;
    let height = 0;
    let pointer = { x: 0.5, y: 0.5, active: false };
    let t = 0;

    const nodes = Array.from({ length: 16 }, (_, i) => ({
      angle: (i / 16) * Math.PI * 2,
      radiusX: 145 + (i % 4) * 32,
      radiusY: 96 + (i % 3) * 28,
      speed: 0.14 + (i % 5) * 0.032,
      size: 1.6 + (i % 3) * 0.9,
      color: i % 3 === 0 ? "#F7E6C4" : i % 3 === 1 ? "#D6B274" : "#A8C7FA",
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
      parent.addEventListener("pointerleave", () => { pointer.active = false; });
    }

    resize();
    window.addEventListener("resize", resize);

    function frame() {
      if (!getPaused()) t += 0.009;
      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5 + (pointer.active ? (pointer.x - 0.5) * 14 : 0);
      const cy = height * 0.5 + (pointer.active ? (pointer.y - 0.5) * 10 : 0);

      const projected = nodes.map((n, idx) => {
        const a = n.angle + t * n.speed * (idx % 2 === 0 ? 1 : -0.7);
        return {
          x: cx + Math.cos(a) * n.radiusX * (width / 560),
          y: cy + Math.sin(a) * n.radiusY * (height / 420),
          size: n.size,
          color: n.color,
        };
      });

      for (let i = 0; i < projected.length; i++) {
        for (let j = i + 1; j < projected.length; j++) {
          const dist = Math.hypot(projected[i].x - projected[j].x, projected[i].y - projected[j].y);
          if (dist < 110) {
            const alpha = (1 - dist / 110) * 0.16;
            ctx.strokeStyle = `rgba(214, 178, 116, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 0.85;
            ctx.beginPath();
            ctx.moveTo(projected[i].x, projected[i].y);
            ctx.lineTo(projected[j].x, projected[j].y);
            ctx.stroke();
          }
        }
      }

      projected.forEach((p, idx) => {
        const pulse = 0.55 + Math.sin(t * 2.4 + idx) * 0.45;
        ctx.fillStyle = hexToRgba(p.color, 0.72 * pulse);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      });

      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  };

  /* ---------------- 3. 3D PIPELINE OBSERVATORY ---------------- */
  window.createLabObservatory = function (canvas, callbacks) {
    if (!canvas) return null;
    const ctx = canvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 900;
    let h = 410;

    let pipeline = null;
    let yaw = -0.56;
    let pitch = 0.34;
    let targetYaw = -0.56;
    let targetPitch = 0.34;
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
      t: i / 24,
      lane: (i % 5) - 2,
      speed: 0.22 + (i % 3) * 0.04,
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

    canvas.addEventListener("pointerdown", (e) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    });

    canvas.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      targetYaw += (e.clientX - lastX) * 0.0085;
      targetPitch = clamp(targetPitch + (e.clientY - lastY) * 0.006, -0.35, 1.05);
      lastX = e.clientX;
      lastY = e.clientY;
    });

    function endDrag(e) {
      if (!dragging) return;
      dragging = false;
      try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
    }
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);

    function project(x, y, z) {
      const cy = Math.cos(yaw);
      const sy = Math.sin(yaw);
      const x1 = x * cy - z * sy;
      const z1 = x * sy + z * cy;
      const cp = Math.cos(pitch);
      const sp = Math.sin(pitch);
      const y2 = y * cp - z1 * sp;
      const z2 = y * sp + z1 * cp;

      const fit = Math.min(w / 620, h / 370, 1.05);
      const fov = 620 * zoom * fit;
      const dist = 620;
      const scale = fov / (dist + z2);
      return { x: w * 0.5 + x1 * scale, y: h * 0.49 + y2 * scale, z: z2, scale };
    }

    function drawLayerPlate(layer, idx, total) {
      const spacing = 36 + explodeMix * 60;
      const zOffset = (idx - (total - 1) / 2) * spacing;
      const plateW = 136;
      const plateH = 92;
      const stageMap = { ingest: [0, 1], reason: [2, 3], verify: [4] };
      const highlighted = (stageMap[activeStage] || []).includes(idx);

      const corners = [
        project(-plateW / 2, -plateH / 2, zOffset),
        project(plateW / 2, -plateH / 2, zOffset),
        project(plateW / 2, plateH / 2, zOffset),
        project(-plateW / 2, plateH / 2, zOffset),
      ];

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(corners[0].x, corners[0].y);
      corners.slice(1).forEach((c) => ctx.lineTo(c.x, c.y));
      ctx.closePath();

      ctx.fillStyle = hexToRgba(layer.color, highlighted ? 0.25 : 0.09);
      ctx.fill();
      ctx.strokeStyle = hexToRgba(layer.color, highlighted ? 0.96 : 0.42);
      ctx.lineWidth = highlighted ? 2.2 : 1.15;
      ctx.stroke();

      ctx.strokeStyle = hexToRgba(layer.color, highlighted ? 0.34 : 0.14);
      ctx.lineWidth = 0.75;
      for (let g = -1; g <= 1; g++) {
        const a = project(-plateW * 0.42, g * plateH * 0.28, zOffset);
        const b = project(plateW * 0.42, g * plateH * 0.28, zOffset);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 4; c++) {
          const nx = -plateW * 0.34 + (c / 3) * plateW * 0.68;
          const ny = -plateH * 0.28 + (r / 2) * plateH * 0.56;
          const p = project(nx, ny, zOffset);
          const pulse = 0.55 + 0.45 * Math.sin(time * 2.2 + idx * 1.1 + r * 0.7 + c * 0.9);
          ctx.fillStyle = hexToRgba(highlighted ? "#FFF5DE" : layer.color, 0.38 + 0.52 * pulse);
          ctx.beginPath();
          ctx.arc(p.x, p.y, (highlighted ? 3.0 : 2.1) * p.scale, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      const leaderTop = project(0, -plateH / 2, zOffset);
      const staggerY = idx % 2 === 0 ? -16 : -30;
      return {
        layer,
        highlighted,
        leaderTop,
        labelAnchor: { x: clamp(leaderTop.x, 58, w - 58), y: clamp(leaderTop.y + staggerY, 26, h - 72) },
      };
    }

    function drawLayerLabels(labels) {
      const placed = [];
      const sorted = [...labels].sort((a, b) => Number(b.highlighted) - Number(a.highlighted));
      sorted.forEach((item) => {
        ctx.save();
        ctx.font = `${item.highlighted ? 600 : 500} ${w < 480 ? 9.5 : 10.5}px "JetBrains Mono", monospace`;
        const text = item.layer.name.toUpperCase();
        const tw = ctx.measureText(text).width + 14;
        const th = 20;
        const lx = clamp(item.labelAnchor.x, tw / 2 + 8, w - tw / 2 - 8);
        let ly = clamp(item.labelAnchor.y, th / 2 + 8, h - 56);

        for (const rect of placed) {
          if (Math.abs(lx - rect.x) < (tw + rect.w) / 2 + 4 && Math.abs(ly - rect.y) < (th + rect.h) / 2 + 2) {
            if (!item.highlighted) { ctx.restore(); return; }
            ly = clamp(rect.y - th - 6, th / 2 + 8, h - 56);
          }
        }
        placed.push({ x: lx, y: ly, w: tw, h: th });

        ctx.strokeStyle = hexToRgba(item.layer.color, item.highlighted ? 0.8 : 0.35);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(item.leaderTop.x, item.leaderTop.y);
        ctx.lineTo(lx, ly + th / 2);
        ctx.stroke();

        ctx.fillStyle = item.highlighted ? "rgba(18, 13, 9, 0.94)" : "rgba(18, 13, 9, 0.72)";
        ctx.strokeStyle = hexToRgba(item.layer.color, item.highlighted ? 0.95 : 0.36);
        ctx.lineWidth = item.highlighted ? 1.2 : 0.8;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(lx - tw / 2, ly - th / 2, tw, th, 999);
        else ctx.rect(lx - tw / 2, ly - th / 2, tw, th);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = item.highlighted ? "#FFF5DE" : hexToRgba("#E9DFCE", 0.85);
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(text, lx, ly + 0.5);
        ctx.restore();
      });

      const activeItems = labels.filter((l) => l.highlighted);
      if (activeItems.length && w >= 360) {
        let display = activeItems.map((a) => `${a.layer.name}: ${a.layer.detail}`).join("   ·   ");
        ctx.save();
        ctx.font = `500 ${w < 540 ? 9.5 : 10.5}px "JetBrains Mono", monospace`;
        const maxW = w - 28;
        if (ctx.measureText(display).width + 28 > maxW) {
          display = `${activeItems[0].layer.name}: ${activeItems[0].layer.detail}`;
        }
        const pw = Math.min(maxW, ctx.measureText(display).width + 28);
        const ph = 26;
        const px = (w - pw) / 2;
        const py = h - 34;
        ctx.fillStyle = "rgba(16, 12, 9, 0.90)";
        ctx.strokeStyle = "rgba(214, 178, 116, 0.42)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(px, py, pw, ph, 999);
        else ctx.rect(px, py, pw, ph);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#F7E6C4";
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
        ctx.strokeStyle = "rgba(214, 178, 116, 0.14)";
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 7]);
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      if (!dataFlow) return;
      particles.forEach((pt) => {
        pt.t = (pt.t + 0.0042 * pt.speed * 3.2) % 1;
        const z = zStart + (zEnd - zStart) * pt.t;
        const p = project(-22 + pt.lane * 9, pt.lane * 18, z);
        const layerIdx = clamp(Math.floor(pt.t * total), 0, total - 1);
        const color = pipeline.layers[layerIdx]?.color || "#D6B274";

        ctx.fillStyle = hexToRgba(color, 0.92);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3.0 * p.scale, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = hexToRgba(color, 0.24);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 7.2 * p.scale, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    function render() {
      time += 0.014;
      if (!dragging) targetYaw += 0.0012;
      yaw += (targetYaw - yaw) * 0.065;
      pitch += (targetPitch - pitch) * 0.065;
      explodeMix += ((exploded ? 1 : 0) - explodeMix) * 0.08;

      ctx.clearRect(0, 0, w, h);

      const glow = ctx.createRadialGradient(w * 0.5, h * 0.52, 20, w * 0.5, h * 0.52, w * 0.45);
      glow.addColorStop(0, "rgba(214, 178, 116, 0.14)");
      glow.addColorStop(0.55, "rgba(168, 199, 250, 0.04)");
      glow.addColorStop(1, "rgba(12, 9, 7, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      if (pipeline && pipeline.layers.length) {
        const total = pipeline.layers.length;
        const spacing = 36 + explodeMix * 60;
        const order = pipeline.layers
          .map((layer, idx) => ({
            layer,
            idx,
            depth: project(0, 0, (idx - (total - 1) / 2) * spacing).z,
          }))
          .sort((a, b) => b.depth - a.depth);

        drawFlowRails(total);
        const labels = order.map(({ layer, idx }) => drawLayerPlate(layer, idx, total));
        drawLayerLabels(labels);
      }

      if (callbacks && callbacks.onOrbit) {
        const deg = (((Math.round((-yaw * 180) / Math.PI) % 360) + 360) % 360).toString().padStart(3, "0");
        callbacks.onOrbit(deg);
      }

      requestAnimationFrame(render);
    }

    requestAnimationFrame(render);

    return {
      setPipeline(p) { pipeline = p; },
      setExploded(val) { exploded = val; },
      setDataFlow(val) { dataFlow = val; },
      setZoom(val) { zoom = val; },
      setStage(stageId) { activeStage = stageId; },
      reset() { targetYaw = -0.56; targetPitch = 0.34; zoom = 1.0; exploded = true; },
      resize,
    };
  };
})();
