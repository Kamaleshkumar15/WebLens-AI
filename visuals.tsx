import React, { useEffect, useRef } from "react";
export function Lens({ busy }: { busy: boolean }) {
  let face = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let move = (e: PointerEvent) => {
      let f = face.current;
      if (f) {
        let b = f.getBoundingClientRect();
        f.style.setProperty(
          "--x",
          Math.tanh((e.clientX - b.left - 55) / 180) * 7 + "px",
        );
        f.style.setProperty(
          "--y",
          Math.tanh((e.clientY - b.top - 45) / 160) * 5 + "px",
        );
      }
    };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, []);
  return (
    <div className={"sky" + (busy ? " working" : "")} aria-hidden="true">
      <svg viewBox="0 0 1200 210" preserveAspectRatio="none">
        <defs>
          <linearGradient id="water">
            <stop stopColor="#818cf8" />
            <stop offset=".49" stopColor="#38bdf8" stopOpacity="0" />
            <stop offset="1" stopColor="#34d399" />
          </linearGradient>
        </defs>
        {Array.from({ length: 38 }, (_, i) => (
          <path
            key={i}
            stroke="url(#water)"
            opacity=".32"
            strokeWidth=".85"
            fill="none"
            d={
              "M-10 " +
              (67 + i * 2) +
              " C190 " +
              (250 - i * 6) +
              " 245 " +
              (-80 + i * 6) +
              " 460 106 S740 165 872 " +
              (85 + i) +
              " S1050 " +
              (205 - i * 6) +
              " 1230 " +
              (38 + i * 3)
            }
          />
        ))}
      </svg>
      <div className={"bot " + (busy ? "working" : "")} ref={face}>
        <div className="antenna" />
        <div className="cans" />
        <div className="shell">
          <div className="visor">
            <div className="eyes">
              <i />
              <i />
              <b />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
import land from "./land.json";
export function Globe() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current!,
      ctx = el.getContext("2d")!;
    let phi = -0.6,
      drag = false,
      id = 0,
      last = 0;
    const r = Math.PI / 180,
      points: number[][] = [];
    for (let i = 0; i < land.length; i += 2)
      points.push([
        (land[i] * r) / 10,
        Math.cos((land[i + 1] * r) / 10),
        Math.sin((land[i + 1] * r) / 10),
      ]);
    const reduced = matchMedia("(prefers-reduced-motion:reduce)").matches;
    function draw() {
      ctx.clearRect(0, 0, 480, 480);
      const gradient = ctx.createRadialGradient(122, 111, 10, 230, 230, 225);
      gradient.addColorStop(0, "#ccfbf1");
      gradient.addColorStop(0.48, "#7dd3fc");
      gradient.addColorStop(0.89, "#818cf8");
      gradient.addColorStop(1, "#c4b5fd");
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(240, 240, 210, 0, 7);
      ctx.fill();
      ctx.fillStyle = "#4338ca";
      for (const [a, c, s] of points) {
        let z = c * Math.cos(a + phi),
          f = z * 0.94 + s * 0.34;
        if (f < 0) continue;
        ctx.globalAlpha = 0.4 + 0.49 * f;
        ctx.beginPath();
        ctx.arc(
          240 + c * Math.sin(a + phi) * 208,
          240 - (s * 0.94 - z * 0.34) * 208,
          1 + 2.6 * f,
          0,
          7,
        );
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = "#ffffff99";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(240, 240, 232, 86, -0.55, 0, Math.PI);
      ctx.stroke();
    }
    function animate(t: number) {
      if (
        t - last > 45 &&
        !drag &&
        el.getBoundingClientRect().top < innerHeight
      ) {
        phi += 0.005;
        draw();
        last = t;
      }
      id = requestAnimationFrame(animate);
    }
    el.onpointerdown = (e) => {
      drag = true;
      el.setPointerCapture(e.pointerId);
    };
    el.onlostpointercapture = () => (drag = false);
    el.onpointermove = (e) => {
      if (drag) {
        phi += e.movementX * 0.018;
        draw();
      }
    };
    el.onkeydown = (e) => {
      if (e.key.startsWith("Arrow")) {
        phi += e.key === "ArrowLeft" ? -0.2 : 0.2;
        draw();
      }
    };
    draw();
    if (!reduced) id = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <canvas
      ref={ref}
      width={480}
      height={480}
      tabIndex={0}
      aria-label="Rotate globe using arrow keys or drag"
    />
  );
}
