"use client";

import { useEffect, useRef } from "react";

const accents = ["#d8baff", "#a9edd3", "#f4daa8"];

export function LearningMap({ phase }: { phase: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const stage = canvas?.parentElement;
    const context = canvas?.getContext("2d");
    if (!canvas || !stage || !context) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0;
    let height = 0;
    let ratio = 1;
    let frame = 0;
    let started = 0;
    let visible = true;
    let pointerX = 0;
    let pointerY = 0;

    function paint(progress: number) {
      if (!context || !width || !height) return;
      const accent = accents[phase];
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);
      const x = width * .52 + pointerX;
      const y = height * .44 + pointerY;
      const radius = Math.min(width * .43, height * .76);
      const glow = context.createRadialGradient(x, y, 3, x, y, radius * 1.23);
      glow.addColorStop(0, accent + "46");
      glow.addColorStop(.48, accent + "15");
      glow.addColorStop(1, accent + "00");
      context.fillStyle = glow;
      context.fillRect(0, 0, width, height);

      for (let index = 0; index < 43; index++) {
        const px = ((index * 139 + 31) % 997) / 997 * width;
        const py = ((index * 223 + 53) % 701) / 701 * height;
        context.fillStyle = index % 8 === 0 ? accent + "b0" : "#cbc1e042";
        context.fillRect(px, py, index % 8 === 0 ? 2 : 1, index % 8 === 0 ? 2 : 1);
      }

      for (let orbit = 0; orbit < 5; orbit++) {
        const scale = .43 + orbit * .18;
        const tilt = -.74 + orbit * .22;
        context.save();
        context.translate(x, y);
        context.rotate(tilt);
        const rx = radius * scale;
        const ry = rx * .51;
        context.beginPath();
        context.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        context.strokeStyle = orbit === phase + 1 ? accent : "#b9a5e553";
        context.lineWidth = orbit === phase + 1 ? 1.45 : 1;
        context.stroke();

        const angle = orbit * 1.69 + phase * .65 + progress * 1.65;
        const nodeX = Math.cos(angle) * rx;
        const nodeY = Math.sin(angle) * ry;
        context.beginPath();
        context.arc(nodeX, nodeY, orbit === phase + 1 ? 4.8 : 2.5, 0, Math.PI * 2);
        context.fillStyle = orbit === phase + 1 ? accent : "#cdbcf3";
        context.fill();
        context.restore();
      }
    }

    const animate = (time: number) => {
      if (!started) started = time;
      const elapsed = Math.min(1, (time - started) / 1250);
      paint(1 - (1 - elapsed) ** 3);
      frame = elapsed < 1 && visible && !document.hidden && !motion.matches ? requestAnimationFrame(animate) : 0;
    };

    const stop = () => { cancelAnimationFrame(frame); frame = 0; };
    const resize = () => {
      width = stage.clientWidth;
      height = stage.clientHeight;
      ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      paint(1);
    };
    const point = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || frame || motion.matches) return;
      const bounds = stage.getBoundingClientRect();
      pointerX = (event.clientX - bounds.left - width / 2) * .035;
      pointerY = (event.clientY - bounds.top - height / 2) * .035;
      frame = requestAnimationFrame(() => { frame = 0; paint(1); });
    };
    const reset = () => { pointerX = 0; pointerY = 0; paint(1); };
    const settle = () => { stop(); reset(); };
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) settle();
    });
    const observer = new ResizeObserver(resize);
    observer.observe(stage);
    intersection.observe(stage);
    resize();
    if (!motion.matches && !document.hidden) frame = requestAnimationFrame(animate);
    stage.addEventListener("pointermove", point);
    stage.addEventListener("pointerleave", reset);
    motion.addEventListener("change", settle);
    document.addEventListener("visibilitychange", settle);

    return () => {
      stop();
      observer.disconnect();
      intersection.disconnect();
      stage.removeEventListener("pointermove", point);
      stage.removeEventListener("pointerleave", reset);
      motion.removeEventListener("change", settle);
      document.removeEventListener("visibilitychange", settle);
    };
  }, [phase]);

  return <canvas ref={ref} className="learning-map" aria-hidden="true" />;
}
