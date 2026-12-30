interface BotanicalBackdropProps {
  nightAmount: number;
}

/**
 * Volumetric diagonal sunlit rays and flowing velvet silk drapery
 * rendered smoothly behind the live perfume bottle stage.
 */
export function BotanicalBackdrop({ nightAmount }: BotanicalBackdropProps) {
  const daySilkOpacity = Math.max(0.08, 1 - nightAmount * 0.65);

  return (
    <div className="pointer-events-none fixed inset-0 z-[2] overflow-hidden" aria-hidden="true">
      {/* Diagonal sunlit volumetric shafts (warm ivory-rose by day, soft moonlight violet by night) */}
      <div
        className="sun-rays absolute inset-[-20%]"
        style={{
          opacity: 1 - nightAmount * 0.58,
          background:
            'repeating-linear-gradient(124deg, rgba(255,248,244,0) 0%, rgba(255,248,244,0) 7%, rgba(255,245,240,0.42) 11%, rgba(255,248,244,0) 16%, rgba(255,248,244,0) 24%, rgba(255,240,236,0.28) 28%, rgba(255,248,244,0) 34%)',
          mixBlendMode: 'soft-light',
        }}
      />

      {/* Extra warm luminous diagonal highlight beam descending toward the bottle */}
      <div
        className="sun-beam-pulse absolute inset-0"
        style={{
          opacity: 1 - nightAmount * 0.62,
          background:
            'linear-gradient(128deg, rgba(255,247,242,0.52) 0%, rgba(255,236,232,0.24) 24%, rgba(255,220,224,0) 56%)',
        }}
      />

      {/* Night-time subtle iridescent rose-moonlight sheen */}
      <div
        className="absolute inset-0"
        style={{
          opacity: nightAmount * 0.55,
          background:
            'linear-gradient(124deg, rgba(246,190,210,0.16) 0%, rgba(210,120,165,0.06) 35%, rgba(69,19,49,0) 68%)',
        }}
      />

      {/* Flowing satin/velvet crimson silk drapery hugging bottom-left & bottom-right corners */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-x-0 bottom-0 h-[52vh] w-full"
        style={{ opacity: daySilkOpacity }}
      >
        <defs>
          <linearGradient id="silkDeepRight" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#9c2146" />
            <stop offset="42%" stopColor="#720c2c" />
            <stop offset="82%" stopColor="#4c061d" />
            <stop offset="100%" stopColor="#380416" />
          </linearGradient>
          <linearGradient id="silkFoldHighlight" x1="15%" y1="0%" x2="85%" y2="100%">
            <stop offset="0%" stopColor="#e88aa0" stopOpacity="0.88" />
            <stop offset="40%" stopColor="#c44468" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#6a0c2b" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="silkLeft" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#e79aa8" stopOpacity="0.72" />
            <stop offset="48%" stopColor="#bc3d62" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#6e0e2d" stopOpacity="0.95" />
          </linearGradient>
          <linearGradient id="silkLeftSheen" x1="0%" y1="0%" x2="100%" y2="90%">
            <stop offset="0%" stopColor="#f9d8dc" stopOpacity="0.78" />
            <stop offset="55%" stopColor="#d9728f" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#7d1235" stopOpacity="0" />
          </linearGradient>
          <filter id="silkBlurSoft" x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation="2.5" />
          </filter>
        </defs>

        {/* Right draped velvet silk */}
        <path
          d="M930,900 C985,785 1085,685 1190,645 C1275,612 1365,565 1440,515 L1440,900 Z"
          fill="url(#silkDeepRight)"
        />
        <path
          d="M1010,900 C1080,765 1165,705 1265,675 C1340,652 1395,605 1440,565 L1440,760 C1345,765 1225,815 1120,900 Z"
          fill="url(#silkFoldHighlight)"
          filter="url(#silkBlurSoft)"
        />
        <path
          d="M845,900 C935,840 1015,825 1120,828 C1225,830 1345,755 1440,715 L1440,900 Z"
          fill="#4a071d"
          opacity="0.78"
        />
        <path
          d="M965,868 C1050,790 1160,745 1255,738 C1330,732 1388,690 1440,648"
          fill="none"
          stroke="#f3bdc8"
          strokeOpacity="0.48"
          strokeWidth="10"
          strokeLinecap="round"
          filter="url(#silkBlurSoft)"
        />

        {/* Left sweeping satin silk ribbon */}
        <path
          d="M0,695 C105,655 215,698 335,775 C425,832 515,865 625,900 L0,900 Z"
          fill="url(#silkLeft)"
        />
        <path
          d="M0,742 C125,708 245,758 375,838 C435,875 495,892 565,900 L185,900 C115,865 55,838 0,835 Z"
          fill="url(#silkLeftSheen)"
          filter="url(#silkBlurSoft)"
        />
        <path
          d="M0,715 C115,672 225,716 345,792"
          fill="none"
          stroke="#fce2e6"
          strokeOpacity="0.55"
          strokeWidth="8"
          strokeLinecap="round"
          filter="url(#silkBlurSoft)"
        />
      </svg>

      {/* Soft reflective horizon surface line for studio elegance */}
      <div
        className="absolute inset-x-0 bottom-0 h-[20vh]"
        style={{
          background:
            nightAmount < 0.5
              ? 'linear-gradient(180deg, rgba(255,244,240,0) 0%, rgba(246,226,224,0.34) 48%, rgba(235,204,206,0.52) 100%)'
              : 'linear-gradient(180deg, rgba(53,16,43,0) 0%, rgba(69,19,49,0.28) 100%)',
        }}
      />
    </div>
  );
}

/**
 * Sculptural pale travertine stone pedestal rendered cleanly beneath the bottle on Section 1
 * with fine mineral grain texture and soft resting contact shadows.
 */
export function TravertinePedestal({ isPortrait }: { isPortrait: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute left-1/2 -translate-x-1/2"
      style={
        !isPortrait
          ? {
              width: 'calc(760 * var(--u))',
              height: 'calc(185 * var(--u))',
              top: 'calc(50% + 206 * var(--u))',
            }
          : {
              width: 'calc(300 * var(--u))',
              height: 'calc(78 * var(--u))',
              top: 'calc(50% + 86 * var(--u))',
            }
      }
    >
      {/* Wide grounded pedestal shadow */}
      <div
        className="absolute left-1/2 -translate-x-1/2 rounded-full"
        style={{
          width: '92%',
          height: '32%',
          bottom: '-6%',
          background:
            'radial-gradient(ellipse at center, rgba(94, 11, 38, 0.24) 0%, rgba(94, 11, 38, 0.08) 55%, rgba(94, 11, 38, 0) 78%)',
          filter: 'blur(10px)',
        }}
      />

      <svg
        viewBox="0 0 760 185"
        fill="none"
        className="relative h-full w-full overflow-visible"
      >
        <defs>
          <linearGradient id="stoneTop" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fdf5ec" />
            <stop offset="55%" stopColor="#f3e1d4" />
            <stop offset="100%" stopColor="#e5cbbe" />
          </linearGradient>
          <linearGradient id="stoneFront" x1="0%" y1="0%" x2="100%" y2="20%">
            <stop offset="0%" stopColor="#eed8ca" />
            <stop offset="32%" stopColor="#e0c3b5" />
            <stop offset="72%" stopColor="#cca99c" />
            <stop offset="100%" stopColor="#bc958b" />
          </linearGradient>
          <linearGradient id="stoneSide" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#d4b2a5" />
            <stop offset="100%" stopColor="#b88f86" />
          </linearGradient>
          <filter id="travertineGrain" x="0%" y="0%" width="100%" height="100%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.65 0.14"
              numOctaves="3"
              seed="7"
              result="noise"
            />
            <feColorMatrix
              type="matrix"
              values="0.28 0 0 0 0.62  0.22 0 0 0 0.50  0.18 0 0 0 0.44  0 0 0 0.28 0"
              in="noise"
              result="colored"
            />
            <feComposite in="colored" in2="SourceGraphic" operator="in" />
          </filter>
          <clipPath id="pedestalClip">
            <path d="M24,38 L734,36 L750,52 L758,158 L732,168 L28,168 L6,154 L14,50 Z" />
          </clipPath>
        </defs>

        {/* Top lit slab plane */}
        <path
          d="M24,38 L734,36 L750,52 L14,50 Z"
          fill="url(#stoneTop)"
        />

        {/* Chiseled front face */}
        <path
          d="M14,50 L750,52 L758,158 L732,168 L28,168 L6,154 Z"
          fill="url(#stoneFront)"
        />

        {/* Right slight chiseled bevel */}
        <path
          d="M718,52 L750,52 L758,158 L732,168 L716,156 Z"
          fill="url(#stoneSide)"
          opacity="0.72"
        />

        {/* Subtle tactile stone fracture lines & travertine pores */}
        <g clipPath="url(#pedestalClip)">
          <rect
            x="0"
            y="30"
            width="760"
            height="145"
            fill="#d9b7aa"
            filter="url(#travertineGrain)"
            opacity="0.58"
          />
          <path d="M48,74 Q190,66 365,78 T710,68" stroke="#fff7ef" strokeOpacity="0.45" strokeWidth="1.4" fill="none" />
          <path d="M26,108 Q210,118 440,104 T742,116" stroke="#996d66" strokeOpacity="0.22" strokeWidth="1.6" fill="none" />
          <path d="M62,138 Q265,129 495,142 T720,132" stroke="#855a55" strokeOpacity="0.24" strokeWidth="1.2" fill="none" />
          <path d="M18,50 L748,52" stroke="#fffaf4" strokeOpacity="0.72" strokeWidth="2.2" />
        </g>

        {/* Subtle wine-tinted bottle resting shadow on the stone top */}
        <ellipse
          cx="380"
          cy="44"
          rx="145"
          ry="11"
          fill="rgba(94, 11, 38, 0.28)"
          style={{ filter: 'blur(4px)' }}
        />
      </svg>

      {/* Fallen crimson petals resting artistically on the pedestal ledge */}
      <div
        className="flower-sprite absolute"
        style={{
          width: 'calc(146 * var(--u))',
          height: 'calc(146 * var(--u))',
          left: 'calc(68 * var(--u))',
          top: 'calc(-58 * var(--u))',
          backgroundPosition: '100% 100%',
          transform: 'rotate(-24deg) scaleY(0.55)',
          filter: 'saturate(1.28) brightness(0.76) drop-shadow(0 8px 6px rgba(72,6,26,0.32))',
        }}
      />
      <div
        className="flower-sprite absolute"
        style={{
          width: 'calc(138 * var(--u))',
          height: 'calc(138 * var(--u))',
          right: 'calc(84 * var(--u))',
          top: 'calc(-52 * var(--u))',
          backgroundPosition: '0 100%',
          transform: 'rotate(28deg) scaleY(0.58)',
          filter: 'saturate(1.26) brightness(0.78) drop-shadow(0 8px 6px rgba(72,6,26,0.30))',
        }}
      />
      {/* Draped foreground petal cascading off right stone edge */}
      <div
        className="flower-sprite absolute petal-float-c"
        style={{
          width: 'calc(132 * var(--u))',
          height: 'calc(132 * var(--u))',
          right: 'calc(22 * var(--u))',
          top: 'calc(22 * var(--u))',
          backgroundPosition: '0 100%',
          transform: 'rotate(66deg)',
          filter: 'saturate(1.32) brightness(0.80) drop-shadow(0 12px 10px rgba(72,6,26,0.34))',
        }}
      />
      {/* Small resting petal at bottom left base */}
      <div
        className="flower-sprite absolute"
        style={{
          width: 'calc(96 * var(--u))',
          height: 'calc(96 * var(--u))',
          left: 'calc(38 * var(--u))',
          bottom: 'calc(-16 * var(--u))',
          backgroundPosition: '100% 100%',
          transform: 'rotate(16deg) scaleY(0.52)',
          filter: 'saturate(1.24) brightness(0.82) drop-shadow(0 6px 6px rgba(72,6,26,0.28))',
        }}
      />
    </div>
  );
}
