import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

export interface AtmosphereCanvasHandle {
  /** Trigger a silky burst of scattered perfume mist droplets */
  burstMist: (originXRatio?: number, originYRatio?: number, count?: number) => void;
}

interface MistParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  maxAlpha: number;
  life: number;
  maxLife: number;
  hue: 'pearl' | 'gold' | 'rose';
  isBurst: boolean;
  twinklePhase: number;
  twinkleSpeed: number;
  blur: boolean;
}

interface AtmosphereCanvasProps {
  nightAmount: number;
  tintRgb?: [number, number, number];
}

export const AtmosphereCanvas = forwardRef<AtmosphereCanvasHandle, AtmosphereCanvasProps>(
  function AtmosphereCanvas({ nightAmount, tintRgb = [230, 175, 185] }, ref) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const nightRef = useRef(nightAmount);
    const tintRef = useRef(tintRgb);
    const particlesRef = useRef<MistParticle[]>([]);
    const reducedRef = useRef(false);

    nightRef.current = nightAmount;
    tintRef.current = tintRgb;

    const createAmbientParticle = (w: number, h: number): MistParticle => {
      const r = Math.random();
      const hue: MistParticle['hue'] = r < 0.48 ? 'pearl' : r < 0.78 ? 'rose' : 'gold';
      const blur = Math.random() < 0.42;
      return {
        x: Math.random() * w,
        y: Math.random() * h,
        vx: 0.10 + Math.random() * 0.24,
        vy: -0.06 - Math.random() * 0.20,
        size: blur ? 3.5 + Math.random() * 7.5 : 1.0 + Math.random() * 2.8,
        alpha: 0,
        maxAlpha: blur ? 0.12 + Math.random() * 0.16 : 0.34 + Math.random() * 0.44,
        life: Math.random() * 380,
        maxLife: 320 + Math.random() * 360,
        hue,
        isBurst: false,
        twinklePhase: Math.random() * Math.PI * 2,
        twinkleSpeed: 0.015 + Math.random() * 0.032,
        blur,
      };
    };

    const spawnBurst = (originXRatio = 0.5, originYRatio = 0.36, count = 46) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      const ox = w * originXRatio;
      const oy = h * originYRatio;

      if (reducedRef.current) return;

      for (let i = 0; i < count; i++) {
        const angle = -Math.PI * 0.18 - Math.random() * Math.PI * 0.64 + (Math.random() - 0.5) * 1.4;
        const speed = 1.1 + Math.random() * 4.4;
        const isCloud = i % 3 === 0;
        const r = Math.random();
        const hue: MistParticle['hue'] = r < 0.42 ? 'pearl' : r < 0.72 ? 'gold' : 'rose';
        particlesRef.current.push({
          x: ox + (Math.random() - 0.5) * 28,
          y: oy + (Math.random() - 0.5) * 22,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed * 0.85 - 0.4,
          size: isCloud ? 9 + Math.random() * 20 : 1.1 + Math.random() * 2.9,
          alpha: 0,
          maxAlpha: isCloud ? 0.14 + Math.random() * 0.14 : 0.55 + Math.random() * 0.38,
          life: 0,
          maxLife: isCloud ? 95 + Math.random() * 85 : 68 + Math.random() * 90,
          hue,
          isBurst: true,
          twinklePhase: Math.random() * Math.PI * 2,
          twinkleSpeed: 0.05 + Math.random() * 0.07,
          blur: isCloud,
        });
      }
    };

    useImperativeHandle(ref, () => ({
      burstMist: (ox, oy, count) => spawnBurst(ox, oy, count),
    }));

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      reducedRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      let rafId = 0;
      let width = window.innerWidth;
      let height = window.innerHeight;

      const resize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = Math.max(1, Math.round(width * dpr));
        canvas.height = Math.max(1, Math.round(height * dpr));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      resize();

      // Seed delicate ambient floating perfume droplets
      const ambientCount = width < 768 ? 46 : 82;
      particlesRef.current = Array.from({ length: ambientCount }, () =>
        createAmbientParticle(width, height)
      );

      const drawParticle = (p: MistParticle) => {
        const night = nightRef.current;
        const [tr, tg, tb] = tintRef.current;
        const twinkle = 0.72 + 0.28 * Math.sin(p.twinklePhase);
        const a = p.alpha * twinkle;
        if (a <= 0.004) return;

        let rgb = '255,248,242';
        if (p.hue === 'gold') {
          rgb = night > 0.5 ? '250,218,170' : '228,178,118';
        } else if (p.hue === 'rose') {
          rgb = night > 0.5 ? '248,172,196' : `${tr},${tg},${tb}`;
        }

        if (p.blur) {
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
          grad.addColorStop(0, `rgba(${rgb}, ${a.toFixed(3)})`);
          grad.addColorStop(0.5, `rgba(${rgb}, ${(a * 0.42).toFixed(3)})`);
          grad.addColorStop(1, `rgba(${rgb}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Crisp glistening micro-droplet with soft pinpoint halo
          const halo = p.size * 2.5;
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, halo);
          grad.addColorStop(0, `rgba(255,252,248, ${Math.min(1, a * 1.15).toFixed(3)})`);
          grad.addColorStop(0.35, `rgba(${rgb}, ${(a * 0.65).toFixed(3)})`);
          grad.addColorStop(1, `rgba(${rgb}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, halo, 0, Math.PI * 2);
          ctx.fill();
        }
      };

      const renderStatic = () => {
        ctx.clearRect(0, 0, width, height);
        for (const p of particlesRef.current) {
          p.alpha = p.maxAlpha * 0.7;
          drawParticle(p);
        }
      };

      if (reducedRef.current) {
        const onReducedResize = () => {
          resize();
          renderStatic();
        };
        renderStatic();
        window.addEventListener('resize', onReducedResize);
        return () => {
          window.removeEventListener('resize', onReducedResize);
        };
      }

      const tick = () => {
        ctx.clearRect(0, 0, width, height);
        const list = particlesRef.current;

        for (let i = list.length - 1; i >= 0; i--) {
          const p = list[i];
          p.life += 1;
          p.twinklePhase += p.twinkleSpeed;

          if (p.isBurst) {
            p.vx *= 0.962;
            p.vy *= 0.962;
            p.vy += 0.012; // subtle air settling
            p.x += p.vx;
            p.y += p.vy;
            if (p.blur) p.size += 0.14;
            const prog = p.life / p.maxLife;
            if (prog < 0.16) p.alpha = p.maxAlpha * (prog / 0.16);
            else p.alpha = p.maxAlpha * Math.max(0, 1 - (prog - 0.16) / 0.84);
            drawParticle(p);
            if (p.life >= p.maxLife) {
              list.splice(i, 1);
            }
          } else {
            p.x += p.vx + Math.sin(p.life * 0.014 + p.twinklePhase) * 0.12;
            p.y += p.vy + Math.cos(p.life * 0.011 + p.twinklePhase) * 0.08;

            const prog = p.life / p.maxLife;
            if (prog < 0.15) p.alpha = p.maxAlpha * (prog / 0.15);
            else if (prog > 0.82) p.alpha = p.maxAlpha * ((1 - prog) / 0.18);
            else p.alpha = p.maxAlpha;

            drawParticle(p);

            if (p.life >= p.maxLife || p.x > width + 30 || p.y < -30) {
              list[i] = createAmbientParticle(width, height);
              list[i].life = 0;
              list[i].x = Math.random() < 0.45 ? -15 : Math.random() * width;
              list[i].y = Math.random() < 0.45 ? height + 15 : Math.random() * height;
            }
          }
        }

        rafId = requestAnimationFrame(tick);
      };

      rafId = requestAnimationFrame(tick);
      window.addEventListener('resize', resize);

      return () => {
        cancelAnimationFrame(rafId);
        window.removeEventListener('resize', resize);
      };
    }, []);

    return (
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[25] h-full w-full"
      />
    );
  }
);
