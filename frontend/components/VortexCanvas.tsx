'use client';

import React, { useEffect, useRef } from 'react';

export function VortexCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = canvas.parentElement?.clientWidth || 500);
    let height = (canvas.height = canvas.parentElement?.clientHeight || 500);

    const handleResize = () => {
      if (!canvas || !canvas.parentElement) return;
      width = canvas.width = canvas.parentElement.clientWidth;
      height = canvas.height = canvas.parentElement.clientHeight;
    };

    window.addEventListener('resize', handleResize);

    // Particle setup
    const particleCount = 75;
    const particles: Particle[] = [];

    class Particle {
      radius: number;
      angle: number;
      speed: number;
      size: number;
      color: string;
      alpha: number;
      pulseSpeed: number;

      constructor() {
        this.radius = Math.random() * 190 + 30;
        this.angle = Math.random() * Math.PI * 2;
        this.speed = (0.003 + Math.random() * 0.008) * (Math.random() > 0.5 ? 1 : -1);
        this.size = Math.random() * 2.5 + 1;
        const colors = ['#10B981', '#2D6A4F', '#059669', '#34D399', '#A7F3D0'];
        this.color = colors[Math.floor(Math.random() * colors.length)];
        this.alpha = Math.random() * 0.7 + 0.3;
        this.pulseSpeed = 0.02 + Math.random() * 0.03;
      }

      update(centerX: number, centerY: number) {
        this.angle += this.speed;
        this.alpha += Math.sin(Date.now() * this.pulseSpeed * 0.05) * 0.01;
        if (this.alpha < 0.2) this.alpha = 0.2;
        if (this.alpha > 0.9) this.alpha = 0.9;
      }

      draw(ctx: CanvasRenderingContext2D, centerX: number, centerY: number) {
        const x = centerX + Math.cos(this.angle) * this.radius;
        const y = centerY + Math.sin(this.angle) * (this.radius * 0.85);

        ctx.save();
        ctx.globalAlpha = this.alpha;
        ctx.beginPath();
        ctx.arc(x, y, this.size, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.shadowColor = '#10B981';
        ctx.shadowBlur = 12;
        ctx.fill();
        ctx.restore();
      }
    }

    for (let i = 0; i < particleCount; i++) {
      particles.push(new Particle());
    }

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      const centerX = width * 0.52;
      const centerY = height * 0.5;

      // Draw ambient core glow
      const radialGlow = ctx.createRadialGradient(
        centerX,
        centerY,
        10,
        centerX,
        centerY,
        width * 0.45
      );
      radialGlow.addColorStop(0, 'rgba(16, 185, 129, 0.28)');
      radialGlow.addColorStop(0.35, 'rgba(22, 60, 39, 0.12)');
      radialGlow.addColorStop(0.7, 'rgba(16, 185, 129, 0.03)');
      radialGlow.addColorStop(1, 'rgba(247, 244, 236, 0)');

      ctx.fillStyle = radialGlow;
      ctx.fillRect(0, 0, width, height);

      // Draw subtle energy streams extending leftward towards text
      const time = Date.now() * 0.0015;
      for (let r = 0; r < 3; r++) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        const rayAngle = Math.PI + (r - 1) * 0.35 + Math.sin(time + r) * 0.1;
        const targetX = centerX + Math.cos(rayAngle) * (width * 0.6);
        const targetY = centerY + Math.sin(rayAngle) * (height * 0.4);

        const rayGrad = ctx.createLinearGradient(centerX, centerY, targetX, targetY);
        rayGrad.addColorStop(0, 'rgba(16, 185, 129, 0.25)');
        rayGrad.addColorStop(0.5, 'rgba(45, 106, 79, 0.08)');
        rayGrad.addColorStop(1, 'rgba(247, 244, 236, 0)');

        ctx.strokeStyle = rayGrad;
        ctx.lineWidth = 30 + r * 15;
        ctx.lineCap = 'round';
        ctx.filter = 'blur(12px)';
        ctx.lineTo(targetX, targetY);
        ctx.stroke();
        ctx.restore();
      }

      // Draw particles
      particles.forEach((p) => {
        p.update(centerX, centerY);
        p.draw(ctx, centerX, centerY);
      });

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none z-0"
    />
  );
}
