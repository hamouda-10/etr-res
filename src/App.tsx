import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AtmosphereCanvas,
  type AtmosphereCanvasHandle,
} from './components/AtmosphereCanvas';
import { BotanicalBackdrop } from './components/BotanicalBackdrop';
import { CartDrawer, type CartItem } from './components/CartDrawer';
import { CheckoutModal, type SavedOrder } from './components/CheckoutModal';
import { ShopDrawer } from './components/ShopDrawer';
import {
  PermanentFrame,
  StageLayer,
  type SectionVisualState,
} from './components/StageOverlay';
import {
  FLOWER_SHEET_URL,
  PERFUMES,
  type PerfumeProduct,
} from './data/catalog';
import { BottleRenderer } from './engine/bottleShader';

const STORAGE_CART = 'isolvie_cart_v1';
const STORAGE_ORDERS = 'isolvie_orders_v1';
const STORAGE_PERFUME = 'isolvie_active_perfume_v1';

const MOVE_DURATION_MS = 1500;
const TURN_SELF_DURATION_MS = 2200;
const NIGHT_SHIFT_MS = 310;
const NIGHT_AUTO_DELAY_MS = 900;

const NEXT_LABELS = ['المكونات', 'طريقة التعطر', 'الفجر والليل', 'الزجاجة'];

// Cubic bezier evaluator matching CSS cubic-bezier(x1, y1, x2, y2)
function makeCubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const sampleX = (t: number) =>
    ((1 - 3 * x2 + 3 * x1) * t + (3 * x2 - 6 * x1)) * t * t + 3 * x1 * t;
  const sampleY = (t: number) =>
    ((1 - 3 * y2 + 3 * y1) * t + (3 * y2 - 6 * y1)) * t * t + 3 * y1 * t;
  const slopeX = (t: number) =>
    3 * (1 - 3 * x2 + 3 * x1) * t * t + 2 * (3 * x2 - 6 * x1) * t + 3 * x1;

  return (x: number): number => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 6; i++) {
      const err = sampleX(t) - x;
      const d = slopeX(t);
      if (Math.abs(err) < 1e-5 || Math.abs(d) < 1e-6) break;
      t -= err / d;
    }
    return sampleY(Math.max(0, Math.min(1, t)));
  };
}

const easeMain = makeCubicBezier(0.4, 0.04, 0.32, 1);
const easeCap = makeCubicBezier(0.3, 0.1, 0.4, 1);

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function easeOutQuad(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - (1 - c) * (1 - c);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

interface BottlePose {
  x: number;
  y: number;
  s: number;
  roll: number;
  yaw: number;
  floating: boolean;
  capLift: number;
  capTilt: number;
  capPitch: number;
  capShift: number;
}

// In RTL Arabic layout: copy column sits on the right, bottle glides smoothly to the left
const LANDSCAPE_POSES: BottlePose[] = [
  { x: 0, y: 18, s: 184, roll: 0.13, yaw: 0.24, floating: true, capLift: 0, capTilt: 0, capPitch: 0, capShift: 0 },
  { x: -296, y: 24, s: 176, roll: 0, yaw: 0, floating: false, capLift: 0, capTilt: 0, capPitch: 0, capShift: 0 },
  { x: -216, y: 104, s: 178, roll: 0, yaw: 0, floating: false, capLift: 0.80, capTilt: -0.22, capPitch: 0.30, capShift: -0.05 },
  { x: -294, y: 24, s: 164, roll: -0.13, yaw: -0.20, floating: true, capLift: 0, capTilt: 0, capPitch: 0, capShift: 0 },
];

const PORTRAIT_POSES: BottlePose[] = [
  { x: 4, y: 0, s: 82, roll: 0.13, yaw: 0.24, floating: true, capLift: 0, capTilt: 0, capPitch: 0, capShift: 0 },
  { x: 0, y: 178, s: 83, roll: 0, yaw: 0, floating: false, capLift: 0, capTilt: 0, capPitch: 0, capShift: 0 },
  { x: 8, y: -20, s: 100, roll: 0, yaw: 0, floating: false, capLift: 0.80, capTilt: -0.22, capPitch: 0.30, capShift: -0.05 },
  { x: 0, y: -126, s: 78, roll: -0.13, yaw: -0.20, floating: true, capLift: 0, capTilt: 0, capPitch: 0, capShift: 0 },
];

function computeUnit(w: number, h: number): { u: number; isPortrait: boolean } {
  const isPortrait = w <= h;
  const u = isPortrait ? Math.min(w / 390, h / 800) : Math.min(w / 1440, h / 900);
  return { u, isPortrait };
}

function normalizeAngleDelta(from: number, to: number): number {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<BottleRenderer | null>(null);
  const mistRef = useRef<AtmosphereCanvasHandle | null>(null);
  const bgNightRef = useRef<HTMLDivElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const [isPortrait, setIsPortrait] = useState(() => window.innerWidth <= window.innerHeight);
  const [activePerfume, setActivePerfume] = useState<PerfumeProduct>(() => {
    const savedId = loadJson<string>(STORAGE_PERFUME, PERFUMES[0].id);
    return PERFUMES.find((p) => p.id === savedId) ?? PERFUMES[0];
  });
  const [selectedHeroMl, setSelectedHeroMl] = useState<50 | 100>(100);
  const [cart, setCart] = useState<CartItem[]>(() => loadJson<CartItem[]>(STORAGE_CART, []));
  const [orders, setOrders] = useState<SavedOrder[]>(() => loadJson<SavedOrder[]>(STORAGE_ORDERS, []));
  const [giftWrap, setGiftWrap] = useState(false);
  const [promoCode, setPromoCode] = useState<string | null>(null);

  const [shopOpen, setShopOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutMode, setCheckoutMode] = useState<'checkout' | 'orders' | null>(null);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [openNoteIndex, setOpenNoteIndex] = useState<number | null>(0);
  const [navActiveSection, setNavActiveSection] = useState(0);
  const [isNightMode, setIsNightMode] = useState(false);
  const [nightAmountUI, setNightAmountUI] = useState(0);
  const [frameOpacity, setFrameOpacity] = useState(0);
  const [bottleCursor, setBottleCursor] = useState<'default' | 'grab' | 'grabbing'>('default');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [sectionStates, setSectionStates] = useState<
    [SectionVisualState, SectionVisualState, SectionVisualState, SectionVisualState]
  >([
    { opacity: 0, offsetYPercent: 2.2, interactive: true },
    { opacity: 0, offsetYPercent: 0, interactive: false },
    { opacity: 0, offsetYPercent: 0, interactive: false },
    { opacity: 0, offsetYPercent: 0, interactive: false },
  ]);

  // Ref-based animation engine (single clock, zero idle CPU!)
  const overlayOpenRef = useRef(false);
  overlayOpenRef.current = shopOpen || cartOpen || checkoutMode !== null;

  const reducedMotionRef = useRef(false);
  const currentSectionRef = useRef(0);
  const animRef = useRef<{
    active: boolean;
    startTime: number;
    duration: number;
    from: number;
    to: number;
    dir: 1 | -1;
    fromYaw: number;
    targetYaw: number;
    leavingNight: boolean;
    swappedNav: boolean;
    isIntro: boolean;
  }>({
    active: false,
    startTime: 0,
    duration: MOVE_DURATION_MS,
    from: 0,
    to: 0,
    dir: 1,
    fromYaw: -0.7,
    targetYaw: 0.24,
    leavingNight: false,
    swappedNav: true,
    isIntro: false,
  });

  // Manual yaw + drag momentum + self-turn state
  const manualYawRef = useRef(0);
  const dragRef = useRef<{
    active: boolean;
    lastX: number;
    lastT: number;
    velocity: number; // rad per ms
    pointerId: number;
  }>({ active: false, lastX: 0, lastT: 0, velocity: 0, pointerId: -1 });
  const inertiaRef = useRef<{ active: boolean; velocity: number; lastT: number }>({
    active: false,
    velocity: 0,
    lastT: 0,
  });
  const selfTurnRef = useRef<{
    active: boolean;
    startTime: number;
    startYaw: number;
  }>({ active: false, startTime: 0, startYaw: 0 });

  // Dawn/Dark state machine
  const nightRef = useRef<{
    current: number;
    from: number;
    to: number;
    startTime: number;
    animating: boolean;
    autoTimer: number | null;
    userOverrode: boolean;
  }>({
    current: 0,
    from: 0,
    to: 0,
    startTime: 0,
    animating: false,
    autoTimer: null,
    userOverrode: false,
  });

  // Wheel gesture state machine matching exact section 13 rules
  const wheelRef = useRef({
    lastEventTime: 0,
    lastMoveTime: -99999,
    gestureActive: false,
    recentDeltas: [] as number[],
  });

  const touchStartRef = useRef<{ y: number; x: number; moved: boolean } | null>(null);
  const lastBottleBoundsRef = useRef({ cx: 0, cy: 0, scalePx: 180 });
  const rafRef = useRef<number | null>(null);
  const dirtyRef = useRef(true);
  const introStartedRef = useRef(false);
  const bottleAlphaRef = useRef(0);
  const poseCacheRef = useRef<BottlePose>(LANDSCAPE_POSES[0]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 2200);
  }, []);

  // Persist cart / orders / perfume
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CART, JSON.stringify(cart));
    } catch {
      /* ignore */
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ORDERS, JSON.stringify(orders));
    } catch {
      /* ignore */
    }
  }, [orders]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PERFUME, JSON.stringify(activePerfume.id));
    } catch {
      /* ignore */
    }
    rendererRef.current?.setOptics(activePerfume.optics);
    dirtyRef.current = true;
    scheduleFrameRef.current();
  }, [activePerfume]);

  const applyNightToDom = useCallback((n: number) => {
    if (bgNightRef.current) {
      bgNightRef.current.style.opacity = String(n);
    }
    const r = Math.round(lerp(94, 246, n));
    const g = Math.round(lerp(11, 234, n));
    const b = Math.round(lerp(38, 217, n));
    const root = rootRef.current;
    if (root) {
      root.style.setProperty('--fg', `rgb(${r}, ${g}, ${b})`);
      root.style.setProperty('--night', String(n));
      root.style.setProperty(
        '--hairline-dynamic',
        `rgba(${r}, ${g}, ${b}, ${lerp(0.27, 0.36, n).toFixed(3)})`
      );
      root.style.setProperty(
        '--circle-hover',
        n > 0.5 ? 'rgba(246, 234, 217, 0.16)' : 'rgba(94, 11, 38, 0.09)'
      );
    }
  }, []);

  const clearAutoNightTimer = useCallback(() => {
    if (nightRef.current.autoTimer !== null) {
      window.clearTimeout(nightRef.current.autoTimer);
      nightRef.current.autoTimer = null;
    }
  }, []);

  const triggerNightShift = useCallback((target: boolean) => {
    const nr = nightRef.current;
    const to = target ? 1 : 0;
    if (Math.abs(nr.current - to) < 0.001 && !nr.animating) {
      setIsNightMode(target);
      return;
    }
    setIsNightMode(target);
    if (reducedMotionRef.current) {
      nr.current = to;
      nr.to = to;
      nr.animating = false;
      applyNightToDom(to);
      setNightAmountUI(to);
      dirtyRef.current = true;
      scheduleFrameRef.current();
      return;
    }
    nr.from = nr.current;
    nr.to = to;
    nr.startTime = performance.now();
    nr.animating = true;
    dirtyRef.current = true;
    scheduleFrameRef.current();
  }, [applyNightToDom]);

  // Unified render tick
  const renderTick = useCallback((now: number) => {
    rafRef.current = null;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const { u, isPortrait: portrait } = computeUnit(w, h);
    const poses = portrait ? PORTRAIT_POSES : LANDSCAPE_POSES;

    let moving = false;
    let pose: BottlePose = { ...poses[currentSectionRef.current] };
    let yaw = pose.yaw + manualYawRef.current;

    // 1. Update section transition / intro
    const a = animRef.current;
    if (a.active) {
      const elapsed = now - a.startTime;
      const p = Math.min(1, elapsed / a.duration);
      const tSec = elapsed / 1000;
      moving = p < 1;

      if (a.isIntro) {
        const ep = easeMain(p);
        const fadeInBottle = Math.min(1, tSec / 0.35);
        bottleAlphaRef.current = fadeInBottle;
        const target = poses[0];
        pose = {
          ...target,
          s: target.s * lerp(0.94, 1.0, ep),
          yaw: lerp(-0.7, target.yaw, ep),
        };
        yaw = pose.yaw;

        // First section content enters over 0.25..0.95s
        const contentP = easeOutQuad(Math.max(0, Math.min(1, (tSec - 0.15) / 0.65)));
        setFrameOpacity(contentP);
        setSectionStates([
          {
            opacity: contentP,
            offsetYPercent: lerp(2.2, 0, contentP),
            interactive: true,
          },
          { opacity: 0, offsetYPercent: 0, interactive: false },
          { opacity: 0, offsetYPercent: 0, interactive: false },
          { opacity: 0, offsetYPercent: 0, interactive: false },
        ]);

        if (p >= 1) {
          a.active = false;
          manualYawRef.current = 0;
          bottleAlphaRef.current = 1;
        }
      } else {
        const ep = easeMain(p);
        const fromP = poses[a.from];
        const toP = poses[a.to];

        pose = {
          x: lerp(fromP.x, toP.x, ep),
          y: lerp(fromP.y, toP.y, ep),
          s: lerp(fromP.s, toP.s, ep),
          roll: lerp(fromP.roll, toP.roll, ep),
          yaw: lerp(a.fromYaw, a.targetYaw, ep),
          floating: toP.floating,
          capLift: 0,
          capTilt: 0,
          capPitch: 0,
          capShift: 0,
        };
        yaw = pose.yaw;

        // Cap choreography (opening into section 3 / closing out of section 3)
        if (a.to === 2) {
          const capP = easeCap((p - 0.14) / 0.80);
          pose.capLift = toP.capLift * capP;
          const tipP = Math.max(0, (capP - 0.30) / 0.70);
          pose.capTilt = toP.capTilt * tipP;
          pose.capPitch = toP.capPitch * tipP;
          pose.capShift = toP.capShift * tipP;
        } else if (a.from === 2) {
          const capP = 1 - easeCap((p - 0.03) / 0.60);
          pose.capLift = fromP.capLift * capP;
          const tipP = Math.max(0, (capP - 0.30) / 0.70);
          pose.capTilt = fromP.capTilt * tipP;
          pose.capPitch = fromP.capPitch * tipP;
          pose.capShift = fromP.capShift * tipP;
        }

        // Swap nav underline & next label at 0.65s
        if (!a.swappedNav && tSec >= 0.65) {
          a.swappedNav = true;
          setNavActiveSection(a.to);
        }

        // Leaving section 4 while night: fade night background from 0.45s to 0.85s
        if (a.leavingNight) {
          const fadeOut = 1 - smoothstep(0.45, 0.85, tSec);
          nightRef.current.current = fadeOut;
          applyNightToDom(fadeOut);
          setNightAmountUI(fadeOut);
        }

        // Old content 0..0.42s, New content 0.85..1.40s
        const outP = smoothstep(0, 0.42, tSec);
        const inP = easeOutQuad((tSec - 0.85) / 0.55);
        const nextStates: [
          SectionVisualState,
          SectionVisualState,
          SectionVisualState,
          SectionVisualState,
        ] = [
          { opacity: 0, offsetYPercent: 0, interactive: false },
          { opacity: 0, offsetYPercent: 0, interactive: false },
          { opacity: 0, offsetYPercent: 0, interactive: false },
          { opacity: 0, offsetYPercent: 0, interactive: false },
        ];
        nextStates[a.from] = {
          opacity: 1 - outP,
          offsetYPercent: outP * (a.dir === 1 ? -4.5 : 4.5),
          interactive: false,
        };
        nextStates[a.to] = {
          opacity: tSec >= 0.85 ? inP : 0,
          offsetYPercent: (1 - inP) * (a.dir === 1 ? 2.2 : -2.2),
          interactive: p >= 0.9,
        };
        setSectionStates(nextStates);

        if (p >= 1) {
          a.active = false;
          currentSectionRef.current = a.to;
          manualYawRef.current = 0;
          if (!a.swappedNav) {
            setNavActiveSection(a.to);
          }
          if (a.leavingNight) {
            nightRef.current.current = 0;
            applyNightToDom(0);
            setNightAmountUI(0);
            setIsNightMode(false);
          }
          const finalStates: [
            SectionVisualState,
            SectionVisualState,
            SectionVisualState,
            SectionVisualState,
          ] = [
            { opacity: 0, offsetYPercent: 0, interactive: false },
            { opacity: 0, offsetYPercent: 0, interactive: false },
            { opacity: 0, offsetYPercent: 0, interactive: false },
            { opacity: 0, offsetYPercent: 0, interactive: false },
          ];
          finalStates[a.to] = { opacity: 1, offsetYPercent: 0, interactive: true };
          setSectionStates(finalStates);

          // Section 4 always arrives in daytime, then shifts to night automatically after 0.9s
          if (a.to === 3 && !nightRef.current.userOverrode) {
            clearAutoNightTimer();
            nightRef.current.autoTimer = window.setTimeout(() => {
              if (currentSectionRef.current === 3 && !nightRef.current.userOverrode) {
                triggerNightShift(true);
              }
            }, NIGHT_AUTO_DELAY_MS);
          }
        }
      }
    }

    // 2. Self-turn (2.2s smooth full 360 turn)
    if (selfTurnRef.current.active) {
      const p = Math.min(1, (now - selfTurnRef.current.startTime) / TURN_SELF_DURATION_MS);
      const ep = easeMain(p);
      manualYawRef.current = selfTurnRef.current.startYaw + Math.PI * 2 * ep;
      yaw = pose.yaw + manualYawRef.current;
      moving = true;
      if (p >= 1) {
        selfTurnRef.current.active = false;
        manualYawRef.current = 0;
      }
    }

    // 3. Drag momentum slowdown (~260ms decay)
    if (inertiaRef.current.active && !dragRef.current.active) {
      const dt = Math.min(50, now - inertiaRef.current.lastT);
      inertiaRef.current.lastT = now;
      manualYawRef.current += inertiaRef.current.velocity * dt;
      inertiaRef.current.velocity *= Math.exp(-dt / 95);
      yaw = pose.yaw + manualYawRef.current;
      moving = true;
      if (Math.abs(inertiaRef.current.velocity) < 0.00005) {
        inertiaRef.current.active = false;
      }
    }

    if (dragRef.current.active) {
      moving = true;
    }

    // 4. Night mode smoothstep animation (310ms)
    const nr = nightRef.current;
    if (nr.animating) {
      const p = Math.min(1, (now - nr.startTime) / NIGHT_SHIFT_MS);
      const sp = smoothstep(0, 1, p);
      nr.current = lerp(nr.from, nr.to, sp);
      applyNightToDom(nr.current);
      setNightAmountUI(nr.current);
      moving = true;
      if (p >= 1) {
        nr.animating = false;
        nr.current = nr.to;
      }
    }

    // Compute screen-space coordinates for WebGL renderer
    const centerX = pose.x * u;
    const centerY = pose.y * u;
    const scalePx = pose.s * u;
    lastBottleBoundsRef.current = {
      cx: w * 0.5 + centerX,
      cy: h * 0.5 - centerY,
      scalePx,
    };
    poseCacheRef.current = pose;

    // Render bottle shader frame
    let needsMore = moving;
    if (rendererRef.current) {
      const renderMore = rendererRef.current.render({
        centerX,
        centerY,
        scalePx,
        yaw,
        roll: pose.roll,
        floatY: pose.floating ? 0.04 : 0.0,
        capLift: pose.capLift,
        capTilt: pose.capTilt,
        capPitch: pose.capPitch,
        capShift: pose.capShift,
        night: nr.current,
        alpha: bottleAlphaRef.current,
        moving: moving || dirtyRef.current,
      });
      dirtyRef.current = false;
      needsMore = needsMore || renderMore;
    }

    if (needsMore) {
      rafRef.current = requestAnimationFrame(renderTick);
    }
  }, [applyNightToDom, clearAutoNightTimer, triggerNightShift]);

  const scheduleFrameRef = useRef<() => void>(() => {});
  scheduleFrameRef.current = () => {
    if (rafRef.current === null) {
      rafRef.current = requestAnimationFrame(renderTick);
    }
  };

  // Navigate cleanly to another section with single 360-degree spin
  const goToSection = useCallback(
    (targetIdx: number) => {
      const clamped = Math.max(0, Math.min(3, targetIdx));
      const from = currentSectionRef.current;
      if (clamped === from && !animRef.current.active) return;
      if (animRef.current.active && animRef.current.to === clamped) return;

      clearAutoNightTimer();
      inertiaRef.current.active = false;
      selfTurnRef.current.active = false;
      wheelRef.current.lastMoveTime = performance.now();

      if (clamped === 3) {
        nightRef.current.userOverrode = false;
        setIsNightMode(false);
      }

      const portrait = window.innerWidth <= window.innerHeight;
      const poses = portrait ? PORTRAIT_POSES : LANDSCAPE_POSES;
      const dir: 1 | -1 = clamped > from || (from === 3 && clamped === 0) ? 1 : -1;

      if (reducedMotionRef.current) {
        currentSectionRef.current = clamped;
        manualYawRef.current = 0;
        animRef.current.active = false;
        setNavActiveSection(clamped);
        if (from === 3 && clamped !== 3) {
          nightRef.current.current = 0;
          applyNightToDom(0);
          setNightAmountUI(0);
          setIsNightMode(false);
        }
        const instant: [
          SectionVisualState,
          SectionVisualState,
          SectionVisualState,
          SectionVisualState,
        ] = [
          { opacity: 0, offsetYPercent: 0, interactive: false },
          { opacity: 0, offsetYPercent: 0, interactive: false },
          { opacity: 0, offsetYPercent: 0, interactive: false },
          { opacity: 0, offsetYPercent: 0, interactive: false },
        ];
        instant[clamped] = { opacity: 1, offsetYPercent: 0, interactive: true };
        setSectionStates(instant);
        dirtyRef.current = true;
        scheduleFrameRef.current();
        return;
      }

      const startYaw = poses[from].yaw + manualYawRef.current;
      const endPoseYaw = poses[clamped].yaw;
      // If user left it rotated by hand, turn the rest of the way smoothly to front;
      // otherwise perform one crisp 360-degree spin!
      let targetYaw = endPoseYaw;
      if (Math.abs(manualYawRef.current) > 0.15) {
        targetYaw = startYaw + normalizeAngleDelta(startYaw, endPoseYaw);
      } else {
        targetYaw = endPoseYaw + dir * Math.PI * 2;
      }

      animRef.current = {
        active: true,
        startTime: performance.now(),
        duration: MOVE_DURATION_MS,
        from,
        to: clamped,
        dir,
        fromYaw: startYaw,
        targetYaw,
        leavingNight: from === 3 && nightRef.current.current > 0.01,
        swappedNav: false,
        isIntro: false,
      };
      // Trigger silky perfume spray cloud when cap lifts on section 3 ("هالة العطر")
      if (clamped === 2) {
        window.setTimeout(() => {
          mistRef.current?.burstMist(portrait ? 0.52 : 0.35, portrait ? 0.34 : 0.30, 56);
        }, 880);
      }
      dirtyRef.current = true;
      scheduleFrameRef.current();
    },
    [applyNightToDom, clearAutoNightTimer]
  );

  const handleNextControl = useCallback(() => {
    const curr = currentSectionRef.current;
    goToSection(curr === 3 ? 0 : curr + 1);
  }, [goToSection]);

  const handleTurnYourself = useCallback(() => {
    if (reducedMotionRef.current) return;
    if (animRef.current.active) return;
    inertiaRef.current.active = false;
    selfTurnRef.current = {
      active: true,
      startTime: performance.now(),
      startYaw: manualYawRef.current,
    };
    const b = lastBottleBoundsRef.current;
    mistRef.current?.burstMist(b.cx / Math.max(1, window.innerWidth), b.cy / Math.max(1, window.innerHeight), 28);
    dirtyRef.current = true;
    scheduleFrameRef.current();
  }, []);

  const handleToggleDayNight = useCallback(
    (night: boolean) => {
      nightRef.current.userOverrode = true;
      clearAutoNightTimer();
      triggerNightShift(night);
    },
    [clearAutoNightTimer, triggerNightShift]
  );

  // Initialize WebGL2 renderer & wait for fonts + flower sheet (max 2.5s)
  useEffect(() => {
    document.body.classList.add('stage-locked');
    reducedMotionRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const canvas = canvasRef.current;
    if (canvas) {
      const renderer = new BottleRenderer(canvas, activePerfume.optics);
      renderer.resize(window.innerWidth, window.innerHeight);
      rendererRef.current = renderer;
    }

    const startIntro = () => {
      if (introStartedRef.current) return;
      introStartedRef.current = true;
      rendererRef.current?.refreshLabelFont();
      if (reducedMotionRef.current) {
        bottleAlphaRef.current = 1;
        setFrameOpacity(1);
        setSectionStates([
          { opacity: 1, offsetYPercent: 0, interactive: true },
          { opacity: 0, offsetYPercent: 0, interactive: false },
          { opacity: 0, offsetYPercent: 0, interactive: false },
          { opacity: 0, offsetYPercent: 0, interactive: false },
        ]);
        dirtyRef.current = true;
        scheduleFrameRef.current();
        return;
      }
      animRef.current = {
        active: true,
        startTime: performance.now(),
        duration: MOVE_DURATION_MS,
        from: 0,
        to: 0,
        dir: 1,
        fromYaw: -0.7,
        targetYaw: 0.24,
        leavingNight: false,
        swappedNav: true,
        isIntro: true,
      };
      dirtyRef.current = true;
      scheduleFrameRef.current();
    };

    const fontReady = document.fonts?.ready ?? Promise.resolve();
    const sheetReady = new Promise<void>((resolve) => {
      const img = new Image();
      img.onload = () => resolve();
      img.onerror = () => resolve();
      img.src = FLOWER_SHEET_URL;
      window.setTimeout(resolve, 2500);
    });

    const maxWait = window.setTimeout(startIntro, 2600);
    Promise.all([fontReady, sheetReady]).then(() => {
      window.clearTimeout(maxWait);
      startIntro();
    });

    const onResize = () => {
      setIsPortrait(window.innerWidth <= window.innerHeight);
      rendererRef.current?.resize(window.innerWidth, window.innerHeight);
      dirtyRef.current = true;
      scheduleFrameRef.current();
    };
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      clearAutoNightTimer();
      window.clearTimeout(maxWait);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rendererRef.current?.dispose();
      rendererRef.current = null;
      document.body.classList.remove('stage-locked');
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Wheel & trackpad gesture gating (Section 13 exact spec)
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      if (overlayOpenRef.current) return;
      e.preventDefault();

      let dy = e.deltaY;
      if (e.deltaMode === 1) dy *= 32;
      else if (e.deltaMode === 2) dy *= window.innerHeight;
      const absDy = Math.abs(dy);
      if (absDy < 2) return;

      const now = performance.now();
      const ws = wheelRef.current;
      const sinceLast = now - ws.lastEventTime;
      const sinceMove = now - ws.lastMoveTime;

      ws.lastEventTime = now;

      // Ignore all wheel input for 1.65s after a move starts
      if (sinceMove < 1650) return;

      const pauseThreshold = sinceMove < 3200 ? 480 : 180;
      const isPauseReset = sinceLast > pauseThreshold;

      // Calculate recent average delta for surge detection after 2.2s
      const avg =
        ws.recentDeltas.length > 0
          ? ws.recentDeltas.reduce((s, v) => s + v, 0) / ws.recentDeltas.length
          : 999;
      const isSurge = sinceMove >= 2200 && absDy > 30 && absDy > avg * 3.2;
      const isTimeoutHold = sinceMove >= 4000;

      ws.recentDeltas.push(absDy);
      if (ws.recentDeltas.length > 8) ws.recentDeltas.shift();

      if (isPauseReset || isSurge || isTimeoutHold || !ws.gestureActive) {
        ws.gestureActive = true;
        const dir = dy > 0 ? 1 : -1;
        const target = currentSectionRef.current + dir;
        if (target >= 0 && target <= 3) {
          goToSection(target);
        }
      }
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    return () => window.removeEventListener('wheel', onWheel);
  }, [goToSection]);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (overlayOpenRef.current) {
        if (e.key === 'Escape') {
          setShopOpen(false);
          setCartOpen(false);
          setCheckoutMode(null);
        }
        return;
      }

      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        goToSection(currentSectionRef.current + 1);
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        goToSection(currentSectionRef.current - 1);
      } else if (e.key === 'Home') {
        e.preventDefault();
        goToSection(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        goToSection(3);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        inertiaRef.current = {
          active: true,
          velocity: (e.key === 'ArrowRight' ? 1 : -1) * 0.0045,
          lastT: performance.now(),
        };
        dirtyRef.current = true;
        scheduleFrameRef.current();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goToSection]);

  // Hit-test over the bottle center area for drag-to-turn cursor
  const isOverBottle = (x: number, y: number): boolean => {
    const b = lastBottleBoundsRef.current;
    const dx = (x - b.cx) / b.scalePx;
    const dy = (b.cy - y) / b.scalePx;
    return Math.abs(dx) < 1.15 && dy > -1.35 && dy < 1.85;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (overlayOpenRef.current) return;
    if (e.pointerType === 'mouse' && isOverBottle(e.clientX, e.clientY)) {
      if ((e.target as HTMLElement).closest('button, a, input, select')) return;
      dragRef.current = {
        active: true,
        lastX: e.clientX,
        lastT: performance.now(),
        velocity: 0,
        pointerId: e.pointerId,
      };
      inertiaRef.current.active = false;
      selfTurnRef.current.active = false;
      setBottleCursor('grabbing');
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (overlayOpenRef.current) {
      if (bottleCursor !== 'default') setBottleCursor('default');
      return;
    }

    if (dragRef.current.active && dragRef.current.pointerId === e.pointerId) {
      const now = performance.now();
      const dx = e.clientX - dragRef.current.lastX;
      const dt = Math.max(1, now - dragRef.current.lastT);
      const rad = (dx / Math.max(40, lastBottleBoundsRef.current.scalePx)) * 1.05;
      manualYawRef.current += rad;
      dragRef.current.velocity = Math.max(-0.012, Math.min(0.012, rad / dt));
      dragRef.current.lastX = e.clientX;
      dragRef.current.lastT = now;
      dirtyRef.current = true;
      scheduleFrameRef.current();
      return;
    }

    if (e.pointerType === 'mouse') {
      const over = isOverBottle(e.clientX, e.clientY);
      const nextCursor = over ? 'grab' : 'default';
      if (bottleCursor !== nextCursor) setBottleCursor(nextCursor);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current.active && dragRef.current.pointerId === e.pointerId) {
      const vel = dragRef.current.velocity;
      dragRef.current.active = false;
      if (Math.abs(vel) > 0.0002) {
        inertiaRef.current = {
          active: true,
          velocity: vel,
          lastT: performance.now(),
        };
        dirtyRef.current = true;
        scheduleFrameRef.current();
      }
      setBottleCursor(isOverBottle(e.clientX, e.clientY) ? 'grab' : 'default');
    }
  };

  // Touch vertical swipe (>36px) moves one section anywhere without triggering button taps
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (overlayOpenRef.current || e.touches.length !== 1) return;
    touchStartRef.current = {
      y: e.touches[0].clientY,
      x: e.touches[0].clientX,
      moved: false,
    };
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!touchStartRef.current || overlayOpenRef.current || e.touches.length !== 1) return;
    const dy = e.touches[0].clientY - touchStartRef.current.y;
    if (Math.abs(dy) > 36 && !touchStartRef.current.moved) {
      touchStartRef.current.moved = true;
      const dir = dy < 0 ? 1 : -1;
      goToSection(currentSectionRef.current + dir);
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartRef.current?.moved) {
      e.preventDefault();
    }
    touchStartRef.current = null;
  };

  // Cart actions
  const addToCart = useCallback(
    (perfume: PerfumeProduct, ml: 50 | 100) => {
      setCart((prev) => {
        const idx = prev.findIndex((i) => i.perfumeId === perfume.id && i.ml === ml);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
          return next;
        }
        return [...prev, { perfumeId: perfume.id, ml, quantity: 1 }];
      });
      showToast(`تمت إضافة ${perfume.name} (${ml} مل) إلى السلة`);
    },
    [showToast]
  );

  const handleAddHeroBottle = () => {
    addToCart(activePerfume, selectedHeroMl);
    const b = lastBottleBoundsRef.current;
    mistRef.current?.burstMist(
      b.cx / Math.max(1, window.innerWidth),
      Math.max(0.2, (b.cy - b.scalePx * 0.45) / Math.max(1, window.innerHeight)),
      38
    );
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 1400);
  };

  const handleUpdateQty = (perfumeId: string, ml: 50 | 100, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) =>
          i.perfumeId === perfumeId && i.ml === ml
            ? { ...i, quantity: i.quantity + delta }
            : i
        )
        .filter((i) => i.quantity > 0)
    );
  };

  const handleRemoveCartItem = (perfumeId: string, ml: 50 | 100) => {
    setCart((prev) => prev.filter((i) => !(i.perfumeId === perfumeId && i.ml === ml)));
  };

  const handlePreviewPerfume = (perfume: PerfumeProduct) => {
    setActivePerfume(perfume);
    setOpenNoteIndex(0);
    setShopOpen(false);
    if (currentSectionRef.current !== 0) {
      goToSection(0);
    } else {
      handleTurnYourself();
    }
    showToast(`يتم الآن عرض زجاجة ${perfume.name}`);
  };

  const handleOrderComplete = (order: SavedOrder) => {
    setOrders((prev) => [order, ...prev]);
    setCart([]);
    setPromoCode(null);
    setGiftWrap(false);
  };

  const totalCartCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <div
      ref={rootRef}
      className="relative h-full w-full overflow-hidden"
      style={{
        cursor: bottleCursor,
        ['--hairline-dynamic' as string]: 'rgba(94, 11, 38, 0.27)',
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Layer 1: Day background */}
      <div className="bg-day fixed inset-0 z-0" aria-hidden="true" />

      {/* Layer 2: Night background (opacity driven directly by clock) */}
      <div
        ref={bgNightRef}
        className="bg-night fixed inset-0 z-0"
        style={{
          opacity: 0,
          background:
            'radial-gradient(ellipse 52% 72% at 34% 50%, #5c1a40 0%, #451331 48%, #35102b 100%)',
        }}
        aria-hidden="true"
      />

      {/* Layer 2.5: Volumetric diagonal sunlit rays & velvet silk drapery */}
      <BotanicalBackdrop nightAmount={nightAmountUI} />

      {/* Layer 3: Four choreographed sections (behind the live bottle) */}
      <StageLayer
        isPortrait={isPortrait}
        activePerfume={activePerfume}
        selectedHeroMl={selectedHeroMl}
        onSelectHeroMl={setSelectedHeroMl}
        addedFeedback={addedFeedback}
        onAddHeroBottle={handleAddHeroBottle}
        onOpenShop={() => setShopOpen(true)}
        openNoteIndex={openNoteIndex}
        onToggleNote={(idx) => setOpenNoteIndex((curr) => (curr === idx ? null : idx))}
        isNightMode={isNightMode}
        nightAmount={nightAmountUI}
        onToggleDayNight={handleToggleDayNight}
        sectionStates={sectionStates}
      />

      {/* Layer 4: Transparent full-screen WebGL2 ray-traced perfume bottle canvas */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none fixed inset-0 z-20 h-full w-full"
        aria-hidden="true"
      />

      {/* Layer 4.5: Scattered perfume mist & floating rose-gold shimmer droplets */}
      <AtmosphereCanvas
        ref={mistRef}
        nightAmount={nightAmountUI}
        tintRgb={[
          Math.min(255, activePerfume.optics.shadowRgb[0] + 120),
          Math.min(255, activePerfume.optics.shadowRgb[1] + 135),
          Math.min(255, activePerfume.optics.shadowRgb[2] + 125),
        ]}
      />

      {/* Layer 5: Permanent navigation and bottom controls */}
      <PermanentFrame
        isPortrait={isPortrait}
        navActiveSection={navActiveSection}
        nextSectionLabel={NEXT_LABELS[navActiveSection]}
        onGoSection={goToSection}
        onNextControl={handleNextControl}
        onTurnYourself={handleTurnYourself}
        onOpenShop={() => setShopOpen(true)}
        onOpenCart={() => setCartOpen(true)}
        cartCount={totalCartCount}
        frameOpacity={frameOpacity}
      />

      {/* Subtle transient toast notification */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed top-20 left-1/2 z-40 -translate-x-1/2 rounded-full bg-[#5e0b26] px-5 py-2 text-xs font-medium text-[#f6ead9] shadow-lg sm:text-sm"
        >
          {toastMsg}
        </div>
      )}

      {/* Shop Collection Drawer */}
      <ShopDrawer
        open={shopOpen}
        perfumes={PERFUMES}
        activePerfumeId={activePerfume.id}
        onClose={() => setShopOpen(false)}
        onPreviewPerfume={handlePreviewPerfume}
        onAddToCart={addToCart}
      />

      {/* Cart Slide-over Drawer */}
      <CartDrawer
        open={cartOpen}
        items={cart}
        perfumes={PERFUMES}
        giftWrap={giftWrap}
        promoCode={promoCode}
        ordersCount={orders.length}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemove={handleRemoveCartItem}
        onToggleGiftWrap={() => setGiftWrap((v) => !v)}
        onApplyPromo={setPromoCode}
        onOpenShop={() => {
          setCartOpen(false);
          setShopOpen(true);
        }}
        onOpenCheckout={() => {
          setCartOpen(false);
          setCheckoutMode('checkout');
        }}
        onOpenOrders={() => {
          setCartOpen(false);
          setCheckoutMode('orders');
        }}
      />

      {/* Egyptian Checkout & Order History Modal */}
      <CheckoutModal
        open={checkoutMode !== null}
        mode={checkoutMode ?? 'checkout'}
        items={cart}
        perfumes={PERFUMES}
        giftWrap={giftWrap}
        promoCode={promoCode}
        orders={orders}
        onClose={() => setCheckoutMode(null)}
        onOrderComplete={handleOrderComplete}
      />
    </div>
  );
}
