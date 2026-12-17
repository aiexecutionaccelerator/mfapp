// Card coordinates are 300 × 420 with the strike centred over the portrait.
const TAU = Math.PI * 2;
const TARGET = 60;
const clamp = (t: number) => Math.max(0, Math.min(1, t));
type Point = [number, number];
type Paint = CanvasRenderingContext2D;
export type Hit = "early" | "perfect" | "late";

function circle(ctx: Paint, r: number) {
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
}

function glow(ctx: Paint, r: number, core: string, mid: string) {
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  gradient.addColorStop(0, core);
  gradient.addColorStop(.4, mid);
  gradient.addColorStop(1, "transparent");
  ctx.fillStyle = gradient;
  ctx.fillRect(-r, -r, r * 2, r * 2);
}

function sight(ctx: Paint, radius: number, width: number, aligned: boolean) {
  glow(ctx, 158, "#080610ce", "#08060f85");
  circle(ctx, TARGET);
  ctx.lineWidth = 2 * width;
  ctx.strokeStyle = aligned ? "#ffcf55eb" : "#ee9d228f";
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "#ffd473";
  for (const r of [TARGET - width, TARGET + width]) {
    circle(ctx, r);
    ctx.stroke();
  }
  ctx.save();
  for (let i = 0; i < 32; i++) {
    ctx.rotate(TAU / 32);
    ctx.fillStyle = i % 4 ? "#ffcd76a0" : "#ffe8ae";
    ctx.fillRect(-1, TARGET + width + 3, 2, i % 4 ? 3 : 8);
  }
  ctx.restore();
  ctx.save();
  ctx.shadowColor = aligned ? "#ffb000" : "#ffffff";
  ctx.shadowBlur = aligned ? 16 : 6;
  circle(ctx, radius);
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = aligned ? 5 : 3;
  ctx.stroke();
  ctx.fillStyle = "#ffe4a2";
  ctx.beginPath();
  for (let j = 0; j < 8; j++) {
    const r = j % 2 ? 5 : aligned ? 27 : 16;
    ctx.lineTo(Math.cos(j * TAU / 8) * r, Math.sin(j * TAU / 8) * r);
  }
  ctx.fill();
  ctx.restore();
}

// Read the three existing image layers once. Only the temporary flying
// fragments need a texture. Both complete cards and all type stay in HTML.
function shell(source: HTMLElement) {
  const buffer = document.createElement("canvas");
  buffer.width = 600;
  buffer.height = 840;
  const c = buffer.getContext("2d");
  if (!c) return null;
  c.scale(2, 2);
  c.fillStyle = "#14131a";
  c.fillRect(6, 7, 288, 406);
  const bounds = source.getBoundingClientRect();
  const scale = 300 / bounds.width;
  for (const img of source.querySelectorAll<HTMLImageElement>("img[data-layer]")) {
    if (!img.complete || !img.naturalWidth) continue;
    if (img.dataset.layer === "frame") {
      c.drawImage(img, 0, 0, 300, 420);
      continue;
    }
    const b = img.getBoundingClientRect();
    const ratio = Math.max(b.width / img.naturalWidth, b.height / img.naturalHeight);
    const w = img.naturalWidth * ratio;
    const h = img.naturalHeight * ratio;
    const x = b.x - bounds.x + (b.width - w) / 2;
    const y = b.y - bounds.y + (img.dataset.layer === "stone" ? (b.height - h) / 2 : 0);
    c.save();
    c.beginPath();
    c.rect(7, 9, 286, 305);
    c.clip();
    c.drawImage(img, x * scale, y * scale, w * scale, h * scale);
    c.restore();
  }
  return buffer;
}

// Neighbouring fragments share the same broken edges, so the cracks that
// form on impact become the seams that actually separate in the burst.
function fracture() {
  const edge: Point[] = [[-150,-175],[-71,-175],[25,-175],[97,-175],[150,-175],
    [150,-95],[150,-16],[150,81],[150,166],[150,245],[57,245],[-56,245],
    [-150,245],[-150,111],[-150,26],[-150,-83]];
  const spokes = edge.map(([x,y]) => {
    const t = .25 + Math.random() * .32;
    return [[0,0], [x * .15 + Math.random()*18-9, y * .15 + Math.random()*18-9],
      [x*t,y*t], [x*.71 + Math.random()*20-10, y*.71 + Math.random()*20-10], [x,y]] as Point[];
  });
  return spokes.flatMap((ray,i) => {
    const next = spokes[(i + 1) % spokes.length];
    return [0,2].map(start => {
      const points = [...ray.slice(start,start+3), ...next.slice(start,start+3).reverse()];
      const path = new Path2D();
      let x = 0, y = 0;
      for (const [a,b] of points) {
        path.lineTo(a,b);
        x += a / points.length;
        y += b / points.length;
      }
      path.closePath();
      const speed = (190 + Math.random() * 250) / Math.hypot(x,y);
      return { path, x, y, vx:x*speed, vy:y*speed - 75, spin:Math.random()*10-5, flip:3+Math.random()*9 };
    });
  });
}

function burst(ctx: Paint, source: HTMLElement, perfect: boolean) {
  const texture = shell(source);
  const pieces = fracture();
  const sparks = Array.from({length: perfect ? 165 : 100}, (_, i) => {
    const angle = Math.random()*TAU;
    const speed = 90 + Math.random()**2 * 670;
    return {vx:Math.cos(angle)*speed, vy:Math.sin(angle)*speed-105, life:.42+Math.random()*1.18,
      size:.7+Math.random()*2.8, color:perfect && i%4 === 0 ? "#98ffff" : i%3 ? "#ffbe48" : "#fffce3"};
  });
  return (elapsed: number) => {
    const t = (elapsed - 460) / 1000;
    ctx.save();
    if (t < 0) {
      const spread = clamp(elapsed/380);
      circle(ctx, 304*spread);
      ctx.clip();
      const lines = new Path2D();
      for (const piece of pieces) lines.addPath(piece.path);
      ctx.strokeStyle = "#ff861a";
      ctx.shadowColor = "#ffab1a";
      ctx.shadowBlur = 12;
      ctx.lineWidth = 1.5 + 3*spread;
      ctx.stroke(lines);
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "#fffbce";
      ctx.lineWidth = 1.7;
      ctx.stroke(lines);
      glow(ctx, 30 + 154*spread**3, "#fff", "#ffb510a0");
    } else {
      if (t < .85 && texture) {
        for (const piece of pieces) {
          const {x,y,vx,vy,flip,spin,path} = piece;
          ctx.save();
          ctx.globalAlpha = clamp(1 - t/.82)**1.4;
          ctx.translate(x + vx*t, y + vy*t + 275*t*t);
          ctx.rotate(spin*t);
          ctx.scale(Math.cos(t*flip)*(1-.69*t), 1-.68*t);
          ctx.translate(-x,-y);
          ctx.clip(path);
          ctx.drawImage(texture,-150,-175,300,420);
          ctx.strokeStyle="#ffe475";
          ctx.lineWidth=3;
          ctx.stroke(path);
          ctx.restore();
        }
      }
      ctx.globalCompositeOperation = "lighter";
      if (t < .48) {
        ctx.globalAlpha = (1-t/.48)**2;
        glow(ctx, 340, "#fffae2", perfect ? "#fff59cd0" : "#ff9e29cb");
        circle(ctx, 28 + 410*(1-(1-t/.48)**2));
        ctx.strokeStyle="#ffe6b1";
        ctx.lineWidth=5;
        ctx.stroke();
      }
      for (const {vx,vy,size,life,color} of sparks) {
        if (t >= life) continue;
        const d = 1 - Math.exp(-2.65*t);
        const x = vx*d, y = vy*d + 98*t*t;
        ctx.globalAlpha = 1-t/life;
        ctx.strokeStyle=color;
        ctx.lineWidth=size*(1-.45*t);
        ctx.beginPath();
        ctx.moveTo(x,y);
        ctx.lineTo(x-vx*.085*(1-d), y-vy*.085*(1-d)-size);
        ctx.stroke();
      }
    }
    ctx.restore();
  };
}

export function startStrike(canvas: HTMLCanvasElement, source: HTMLElement, period: number, retries: number, automatic = false) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let frame = 0;
  let hit: Hit = "perfect";
  const started = performance.now();
  let aiming = true;
  const width = 11 + Math.min(9, retries*3);
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvas.clientWidth*dpr);
    canvas.height = Math.round(canvas.clientHeight*dpr);
    const unit = source.offsetWidth*dpr/300;
    ctx!.setTransform(unit,0,0,unit,canvas.width/2,canvas.height/2 - 35*unit);
    if (!automatic && aiming && motion.matches) sight(ctx!, TARGET, width, true);
  }
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(source);

  function paint(draw: () => void) {
    ctx!.clearRect(-600,-700,1200,1400);
    draw();
  }
  function aim(now: number) {
    const phase = ((now-started) % period)/period;
    const r = motion.matches ? TARGET : 144 - 135*phase;
    hit = r > TARGET+width ? "early" : r < TARGET-width ? "late" : "perfect";
    paint(() => sight(ctx!, r, width, hit === "perfect"));
    if (!motion.matches) frame = requestAnimationFrame(aim);
  }
  if (!automatic) aim(started);

  return {
    // Score the ring the player actually saw, even on a dropped frame.
    strike() {
      aiming = false;
      cancelAnimationFrame(frame);
      if (motion.matches) return "perfect" as const;
      const draw = burst(ctx!, source, !automatic && hit === "perfect");
      const start = performance.now();
      function animate(now: number) {
        const elapsed = now - start;
        paint(() => draw(elapsed));
        if (elapsed < 2110) frame = requestAnimationFrame(animate);
      }
      frame = requestAnimationFrame(animate);
      return hit;
    },
    stop() { cancelAnimationFrame(frame); observer.disconnect(); },
  };
}
