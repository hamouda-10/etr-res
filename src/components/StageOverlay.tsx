import { formatEgp, type PerfumeProduct } from '../data/catalog';
import { TravertinePedestal } from './BotanicalBackdrop';
import {
  BagIcon,
  DownArrowIcon,
  GridShopIcon,
  PlusIcon,
  RotateBottleIcon,
} from './Icons';

export interface SectionVisualState {
  opacity: number;
  offsetYPercent: number;
  interactive: boolean;
}

interface StageOverlayProps {
  isPortrait: boolean;
  activePerfume: PerfumeProduct;
  selectedHeroMl: 50 | 100;
  onSelectHeroMl: (ml: 50 | 100) => void;
  navActiveSection: number;
  nextSectionLabel: string;
  onGoSection: (idx: number) => void;
  onNextControl: () => void;
  onTurnYourself: () => void;
  onOpenShop: () => void;
  onOpenCart: () => void;
  cartCount: number;
  addedFeedback: boolean;
  onAddHeroBottle: () => void;
  openNoteIndex: number | null;
  onToggleNote: (idx: number) => void;
  isNightMode: boolean;
  nightAmount: number;
  onToggleDayNight: (night: boolean) => void;
  frameOpacity: number;
  sectionStates: [
    SectionVisualState,
    SectionVisualState,
    SectionVisualState,
    SectionVisualState,
  ];
  bgShiftLeft: boolean;
  bottleCursor: 'default' | 'grab' | 'grabbing';
}

export function StageLayer({
  isPortrait,
  activePerfume,
  selectedHeroMl,
  onSelectHeroMl,
  addedFeedback,
  onAddHeroBottle,
  onOpenShop,
  openNoteIndex,
  onToggleNote,
  isNightMode,
  nightAmount,
  onToggleDayNight,
  sectionStates,
}: Pick<
  StageOverlayProps,
  | 'isPortrait'
  | 'activePerfume'
  | 'selectedHeroMl'
  | 'onSelectHeroMl'
  | 'addedFeedback'
  | 'onAddHeroBottle'
  | 'onOpenShop'
  | 'openNoteIndex'
  | 'onToggleNote'
  | 'isNightMode'
  | 'nightAmount'
  | 'onToggleDayNight'
  | 'sectionStates'
>) {
  const heroSize =
    activePerfume.sizes.find((s) => s.ml === selectedHeroMl) ?? activePerfume.sizes[0];

  const sectionStyle = (s: SectionVisualState) => ({
    opacity: s.opacity,
    transform: `translate3d(0, ${s.offsetYPercent}%, 0)`,
    pointerEvents: (s.interactive ? 'auto' : 'none') as 'auto' | 'none',
    visibility: (s.opacity <= 0.002 ? 'hidden' : 'visible') as 'hidden' | 'visible',
  });

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
      {/* SECTION 1: THE BOTTLE */}
      <section
        aria-label="الزجاجة"
        className="absolute inset-0"
        style={sectionStyle(sectionStates[0])}
      >
        {/* Lush multi-layered floral framing & depth-of-field drifting petals (behind the bottle canvas) */}
        {!isPortrait ? (
          <>
            {/* Left main iris bouquet */}
            <div
              className="flower-sprite bloom-breathe absolute"
              style={{
                ['--r' as string]: '14deg',
                width: 'calc(580 * var(--u))',
                height: 'calc(580 * var(--u))',
                left: 'calc(-225 * var(--u))',
                bottom: 'calc(90 * var(--u))',
                backgroundPosition: '0 0',
                filter: 'drop-shadow(0 18px 28px rgba(94, 11, 38, 0.16))',
              }}
            />
            {/* Secondary softer lower-left iris bloom for fullness */}
            <div
              className="flower-sprite absolute"
              style={{
                width: 'calc(380 * var(--u))',
                height: 'calc(380 * var(--u))',
                left: 'calc(-145 * var(--u))',
                bottom: 'calc(-42 * var(--u))',
                backgroundPosition: '0 0',
                transform: 'rotate(-16deg) scaleX(-1)',
                filter: 'brightness(0.95) saturate(1.12) blur(1.2px) drop-shadow(0 12px 20px rgba(94, 11, 38, 0.14))',
              }}
            />

            {/* Right main iris bouquet */}
            <div
              className="flower-sprite bloom-breathe absolute"
              style={{
                ['--r' as string]: '-5deg',
                width: 'calc(560 * var(--u))',
                height: 'calc(560 * var(--u))',
                right: 'calc(-210 * var(--u))',
                top: 'calc(168 * var(--u))',
                backgroundPosition: '100% 0',
                filter: 'drop-shadow(0 20px 30px rgba(94, 11, 38, 0.18))',
              }}
            />
            {/* Right upper secondary iris peeking behind the header margin */}
            <div
              className="flower-sprite absolute"
              style={{
                width: 'calc(420 * var(--u))',
                height: 'calc(420 * var(--u))',
                right: 'calc(-195 * var(--u))',
                top: 'calc(40 * var(--u))',
                backgroundPosition: '100% 0',
                transform: 'rotate(-22deg)',
                filter: 'brightness(1.03) saturate(1.08)',
              }}
            />
            {/* Lower-right velvet rose petal cluster tucked against silk drapery */}
            <div
              className="flower-sprite absolute"
              style={{
                width: 'calc(340 * var(--u))',
                height: 'calc(340 * var(--u))',
                right: 'calc(-80 * var(--u))',
                bottom: 'calc(-35 * var(--u))',
                backgroundPosition: '0 0',
                transform: 'rotate(-42deg) scaleX(-1)',
                filter: 'brightness(1.06) saturate(0.86) hue-rotate(-8deg)',
              }}
            />

            {/* Floating bokeh & sharp petals scattered across the depth field */}
            <div
              className="flower-sprite petal-float-a absolute"
              style={{
                ['--r' as string]: '22deg',
                width: 'calc(182 * var(--u))',
                height: 'calc(182 * var(--u))',
                left: 'calc(50% - 418 * var(--u))',
                top: 'calc(50% - 348 * var(--u))',
                backgroundPosition: '0 100%',
                filter: 'saturate(1.18) drop-shadow(0 12px 18px rgba(94, 11, 38, 0.16))',
              }}
            />
            <div
              className="flower-sprite petal-float-b absolute"
              style={{
                ['--r' as string]: '-28deg',
                width: 'calc(126 * var(--u))',
                height: 'calc(126 * var(--u))',
                left: 'calc(50% - 560 * var(--u))',
                top: 'calc(50% - 280 * var(--u))',
                backgroundPosition: '100% 100%',
                filter: 'blur(3.6px) saturate(1.15)',
                opacity: 0.78,
              }}
            />
            <div
              className="flower-sprite petal-float-b absolute"
              style={{
                ['--r' as string]: '-18deg',
                width: 'calc(148 * var(--u))',
                height: 'calc(148 * var(--u))',
                left: 'calc(50% + 185 * var(--u))',
                top: 'calc(50% - 265 * var(--u))',
                backgroundPosition: '100% 100%',
                filter: 'blur(2.4px) saturate(1.16)',
                opacity: 0.85,
              }}
            />
            <div
              className="flower-sprite petal-float-a absolute"
              style={{
                ['--r' as string]: '40deg',
                width: 'calc(112 * var(--u))',
                height: 'calc(112 * var(--u))',
                left: 'calc(50% + 365 * var(--u))',
                top: 'calc(50% - 45 * var(--u))',
                backgroundPosition: '0 100%',
                filter: 'blur(4.2px) saturate(1.18)',
                opacity: 0.68,
              }}
            />
            <div
              className="flower-sprite petal-float-a absolute"
              style={{
                ['--r' as string]: '-44deg',
                width: 'calc(94 * var(--u))',
                height: 'calc(94 * var(--u))',
                left: 'calc(50% - 465 * var(--u))',
                top: 'calc(50% + 122 * var(--u))',
                backgroundPosition: '100% 100%',
                filter: 'blur(2.8px) saturate(1.22)',
                opacity: 0.76,
              }}
            />
          </>
        ) : (
          <>
            <div
              className="flower-sprite bloom-breathe absolute"
              style={{
                ['--r' as string]: '14deg',
                width: 'calc(280 * var(--u))',
                height: 'calc(280 * var(--u))',
                left: 'calc(-118 * var(--u))',
                bottom: 'calc(138 * var(--u))',
                backgroundPosition: '0 0',
                filter: 'drop-shadow(0 12px 18px rgba(94, 11, 38, 0.14))',
              }}
            />
            <div
              className="flower-sprite bloom-breathe absolute"
              style={{
                ['--r' as string]: '-6deg',
                width: 'calc(280 * var(--u))',
                height: 'calc(280 * var(--u))',
                right: 'calc(-122 * var(--u))',
                top: 'calc(50% - 310 * var(--u))',
                backgroundPosition: '100% 0',
                filter: 'drop-shadow(0 12px 18px rgba(94, 11, 38, 0.14))',
              }}
            />
            <div
              className="flower-sprite petal-float-a absolute"
              style={{
                ['--r' as string]: '18deg',
                width: 'calc(98 * var(--u))',
                height: 'calc(98 * var(--u))',
                left: 'calc(50% - 152 * var(--u))',
                top: 'calc(50% - 228 * var(--u))',
                backgroundPosition: '0 100%',
                filter: 'saturate(1.16)',
              }}
            />
            <div
              className="flower-sprite petal-float-b absolute"
              style={{
                ['--r' as string]: '-24deg',
                width: 'calc(112 * var(--u))',
                height: 'calc(112 * var(--u))',
                left: 'calc(50% + 56 * var(--u))',
                top: 'calc(50% + 148 * var(--u))',
                backgroundPosition: '100% 100%',
                filter: 'blur(1.4px) saturate(1.15)',
              }}
            />
          </>
        )}

        {/* Sculptural Travertine Stone Pedestal beneath the tilted bottle */}
        <TravertinePedestal isPortrait={isPortrait} />

        {/* Giant split Arabic Ruq'ah word around the live bottle */}
        <h1
          aria-label={activePerfume.name}
          className="font-ruqaa m-0 select-none text-[#5e0b26]"
          style={{
            fontWeight: 400,
            lineHeight: 0,
            textShadow: '0 6px 26px rgba(94, 11, 38, 0.10)',
          }}
        >
          {!isPortrait ? (
            <>
              <span
                className="absolute whitespace-nowrap"
                style={{
                  fontSize: 'calc(340 * var(--u))',
                  left: 'calc(50% + 195 * var(--u))',
                  top: 'calc(50% + 14 * var(--u))',
                  transform: 'translateY(-50%)',
                }}
              >
                {activePerfume.splitRight}
              </span>
              <span
                className="absolute whitespace-nowrap"
                style={{
                  fontSize: 'calc(340 * var(--u))',
                  right: 'calc(50% + 205 * var(--u))',
                  top: 'calc(50% + 14 * var(--u))',
                  transform: 'translateY(-50%)',
                }}
              >
                {activePerfume.splitLeft}
              </span>
            </>
          ) : (
            <>
              <span
                className="absolute whitespace-nowrap"
                style={{
                  fontSize: 'calc(118 * var(--u))',
                  left: 'calc(50% + 80 * var(--u))',
                  top: 'calc(50% + 4 * var(--u))',
                  transform: 'translateY(-50%)',
                }}
              >
                {activePerfume.splitRight}
              </span>
              <span
                className="absolute whitespace-nowrap"
                style={{
                  fontSize: 'calc(118 * var(--u))',
                  right: 'calc(50% + 80 * var(--u))',
                  top: 'calc(50% + 4 * var(--u))',
                  transform: 'translateY(-50%)',
                }}
              >
                {activePerfume.splitLeft}
              </span>
            </>
          )}
        </h1>

        {/* Product name heading */}
        <div
          className="absolute whitespace-nowrap text-[#5e0b26]"
          style={
            !isPortrait
              ? {
                  right: 'calc(104 * var(--u))',
                  top: 'calc(50% - 280 * var(--u))',
                }
              : {
                  right: 'calc(20 * var(--u))',
                  top: 'calc(50% - 292 * var(--u))',
                }
          }
        >
          <p
            className="font-ruqaa m-0 leading-tight"
            style={{
              fontSize: !isPortrait
                ? 'max(26px, calc(48 * var(--u)))'
                : 'max(22px, calc(31 * var(--u)))',
            }}
          >
            {activePerfume.subtitle}
          </p>
          <div
            className="mt-2 flex items-center gap-2 text-[#5e0b26]/80"
            style={{ fontSize: !isPortrait ? 'max(12px, calc(15 * var(--u)))' : '11px' }}
          >
            <span>{activePerfume.concentration}</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onOpenShop}
              className="pointer-events-auto cursor-pointer underline underline-offset-4 transition-opacity hover:opacity-75"
            >
              تصفّح المجموعة
            </button>
          </div>
          {/* Delicate editorial hairline accent */}
          <div
            aria-hidden="true"
            className="mt-3 h-[1px] w-28 bg-[#5e0b26]/40"
          />
        </div>

        {/* Frosted Size switcher + Primary Add Bottle Pill Button with Bag Icon */}
        <div
          className="pointer-events-auto absolute left-1/2 flex -translate-x-1/2 flex-col items-center gap-2.5"
          style={{
            bottom: !isPortrait ? 'calc(44 * var(--u))' : 'calc(92 * var(--u))',
          }}
        >
          <div className="flex items-center gap-1 rounded-full border border-[#5e0b26]/14 bg-[#faf1eb]/78 p-1 text-xs text-[#5e0b26] backdrop-blur-sm shadow-sm">
            {activePerfume.sizes.map((s) => {
              const active = s.ml === selectedHeroMl;
              return (
                <button
                  key={s.ml}
                  type="button"
                  onClick={() => onSelectHeroMl(s.ml)}
                  className={`cursor-pointer rounded-full px-3.5 py-1 tabular-nums transition-colors ${
                    active
                      ? 'bg-[#5e0b26] font-semibold text-[#f6ead9]'
                      : 'text-[#5e0b26]/80 hover:text-[#5e0b26]'
                  }`}
                >
                  {s.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onAddHeroBottle}
            className="flex cursor-pointer items-center justify-center rounded-full bg-[#5e0b26] text-[#f6ead9] shadow-[0_14px_30px_rgba(94,11,38,0.28)] transition-all duration-200 hover:bg-[#7d1235] hover:shadow-[0_18px_36px_rgba(94,11,38,0.34)] whitespace-nowrap tabular-nums"
            style={{
              width: !isPortrait
                ? 'max(252px, calc(352 * var(--u)))'
                : 'max(220px, calc(260 * var(--u)))',
              height: !isPortrait
                ? 'max(44px, calc(64 * var(--u)))'
                : 'max(42px, calc(50 * var(--u)))',
              fontSize: !isPortrait
                ? 'max(14px, calc(20 * var(--u)))'
                : 'max(14px, calc(16 * var(--u)))',
              fontWeight: 500,
              gap: '0.58em',
            }}
          >
            <BagIcon className="h-[1.05em] w-[1.05em] shrink-0" />
            <span>{addedFeedback ? 'أُضيفت للسلة' : 'أضف الزجاجة'}</span>
            <span aria-hidden="true">—</span>
            <span>{formatEgp(heroSize.priceEgp)}</span>
          </button>
        </div>
      </section>

      {/* SECTION 2: NOTES ACCORDION */}
      <section
        aria-label="مكونات العطر"
        className="absolute inset-0"
        style={sectionStyle(sectionStates[1])}
      >
        {/* Botanical iris blooms & floating petals framing the bottle on the left */}
        {!isPortrait && (
          <>
            <div
              className="flower-sprite bloom-breathe absolute"
              style={{
                ['--r' as string]: '10deg',
                width: 'calc(440 * var(--u))',
                height: 'calc(440 * var(--u))',
                left: 'calc(-155 * var(--u))',
                bottom: 'calc(60 * var(--u))',
                backgroundPosition: '0 0',
                filter: 'drop-shadow(0 16px 26px rgba(94, 11, 38, 0.14))',
              }}
            />
            <div
              className="flower-sprite petal-float-a absolute"
              style={{
                ['--r' as string]: '-22deg',
                width: 'calc(150 * var(--u))',
                height: 'calc(150 * var(--u))',
                left: 'calc(50% - 540 * var(--u))',
                top: 'calc(50% - 310 * var(--u))',
                backgroundPosition: '0 100%',
                filter: 'saturate(1.18) drop-shadow(0 12px 16px rgba(94, 11, 38, 0.14))',
              }}
            />
            <div
              className="flower-sprite petal-float-b absolute"
              style={{
                ['--r' as string]: '30deg',
                width: 'calc(115 * var(--u))',
                height: 'calc(115 * var(--u))',
                left: 'calc(50% - 125 * var(--u))',
                top: 'calc(50% + 210 * var(--u))',
                backgroundPosition: '100% 100%',
                filter: 'blur(2.4px) saturate(1.14)',
                opacity: 0.78,
              }}
            />
            <div
              className="flower-sprite petal-float-b absolute"
              style={{
                ['--r' as string]: '-12deg',
                width: 'calc(110 * var(--u))',
                height: 'calc(110 * var(--u))',
                right: 'calc(55 * var(--u))',
                top: 'calc(120 * var(--u))',
                backgroundPosition: '0 100%',
                filter: 'blur(3.2px)',
                opacity: 0.65,
              }}
            />
          </>
        )}

        <div
          className="pointer-events-auto absolute text-[#5e0b26]"
          style={
            !isPortrait
              ? {
                  right: 'calc(50% - 598 * var(--u))',
                  top: 'calc(50% - 4 * var(--u))',
                  transform: 'translateY(-50%)',
                  width: 'calc(528 * var(--u))',
                  maxWidth: '46vw',
                }
              : {
                  left: '50%',
                  transform: 'translateX(-50%)',
                  top: 'calc(50% - 316 * var(--u))',
                  width: 'min(calc(342 * var(--u)), calc(100vw - 44px))',
                }
          }
        >
          <h2
            className="font-ruqaa m-0 leading-none"
            style={{
              fontSize: !isPortrait
                ? 'max(36px, calc(78 * var(--u)))'
                : 'max(30px, calc(46 * var(--u)))',
              fontWeight: 400,
            }}
          >
            خلف الزهرة
          </h2>

          <div
            className="border-t border-[#5e0b26]/27"
            style={{
              marginTop: !isPortrait ? 'calc(36 * var(--u))' : 'calc(16 * var(--u))',
            }}
          >
            {activePerfume.notes.map((note, idx) => {
              const isOpen = openNoteIndex === idx;
              return (
                <div key={note.title} className="border-b border-[#5e0b26]/27">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => onToggleNote(idx)}
                    className="accordion-trigger flex w-full cursor-pointer items-center justify-between gap-4 bg-transparent text-right text-[#5e0b26]"
                    style={{
                      paddingTop: !isPortrait ? 'calc(18 * var(--u))' : 'calc(10 * var(--u))',
                      paddingBottom: !isPortrait ? 'calc(20 * var(--u))' : 'calc(11 * var(--u))',
                    }}
                  >
                    <span
                      className="accordion-title-text font-ruqaa leading-tight"
                      style={{
                        fontSize: !isPortrait
                          ? 'max(22px, calc(40 * var(--u)))'
                          : 'max(18px, calc(24 * var(--u)))',
                      }}
                    >
                      {note.title}
                    </span>
                    <PlusIcon
                      style={{
                        width: !isPortrait ? 'calc(18 * var(--u))' : '15px',
                        height: !isPortrait ? 'calc(18 * var(--u))' : '15px',
                      }}
                      className="shrink-0"
                    />
                  </button>
                  <div className="accordion-panel" data-open={isOpen ? 'true' : 'false'}>
                    <div className="accordion-inner">
                      <p
                        className="accordion-body-text m-0 leading-[1.55] text-[#5e0b26]/85"
                        style={{
                          fontSize: !isPortrait
                            ? 'max(13px, calc(19 * var(--u)))'
                            : 'max(12px, calc(13.5 * var(--u)))',
                          paddingBottom: !isPortrait ? 'calc(20 * var(--u))' : 'calc(10 * var(--u))',
                        }}
                      >
                        {note.body}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 3: WEARING */}
      <section
        aria-label="طريقة التعطر"
        className="absolute inset-0"
        style={sectionStyle(sectionStates[2])}
      >
        {/* Iris flower & swirling mist petals behind the open bottle */}
        {!isPortrait ? (
          <>
            {/* Radiant rose-gold spray halo behind the nozzle & lifted cap */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute rounded-full"
              style={{
                width: 'calc(540 * var(--u))',
                height: 'calc(540 * var(--u))',
                left: 'calc(50% - 216 * var(--u))',
                top: 'calc(50% - 120 * var(--u))',
                transform: 'translate(-50%, -50%)',
                background:
                  'radial-gradient(circle, rgba(255,244,238,0.68) 0%, rgba(242,190,202,0.34) 40%, rgba(242,190,202,0) 74%)',
                filter: 'blur(14px)',
              }}
            />
            <div
              className="flower-sprite bloom-breathe absolute"
              style={{
                ['--r' as string]: '4deg',
                width: 'calc(590 * var(--u))',
                height: 'calc(590 * var(--u))',
                left: 'calc(-210 * var(--u))',
                top: 'calc(50% - 372 * var(--u))',
                backgroundPosition: '0 0',
                filter: 'drop-shadow(0 18px 28px rgba(94, 11, 38, 0.16))',
              }}
            />
            <div
              className="flower-sprite petal-float-a absolute"
              style={{
                ['--r' as string]: '-28deg',
                width: 'calc(162 * var(--u))',
                height: 'calc(162 * var(--u))',
                left: 'calc(50% - 40 * var(--u))',
                top: 'calc(50% - 295 * var(--u))',
                backgroundPosition: '0 100%',
                filter: 'saturate(1.22) drop-shadow(0 12px 18px rgba(94, 11, 38, 0.14))',
              }}
            />
            <div
              className="flower-sprite petal-float-b absolute"
              style={{
                ['--r' as string]: '20deg',
                width: 'calc(140 * var(--u))',
                height: 'calc(140 * var(--u))',
                left: 'calc(50% - 540 * var(--u))',
                top: 'calc(50% + 140 * var(--u))',
                backgroundPosition: '100% 100%',
                filter: 'blur(1.8px) saturate(1.16)',
              }}
            />
            <div
              className="flower-sprite petal-float-a absolute"
              style={{
                ['--r' as string]: '48deg',
                width: 'calc(110 * var(--u))',
                height: 'calc(110 * var(--u))',
                right: 'calc(40 * var(--u))',
                bottom: 'calc(140 * var(--u))',
                backgroundPosition: '0 100%',
                filter: 'blur(2.8px)',
                opacity: 0.72,
              }}
            />
          </>
        ) : (
          <div
            className="flower-sprite bloom-breathe absolute"
            style={{
              ['--r' as string]: '4deg',
              width: 'calc(270 * var(--u))',
              height: 'calc(270 * var(--u))',
              left: 'calc(-128 * var(--u))',
              top: 'calc(50% - 300 * var(--u))',
              backgroundPosition: '0 0',
            }}
          />
        )}

        <div
          className="absolute text-[#5e0b26]"
          style={
            !isPortrait
              ? {
                  right: 'calc(50% - 598 * var(--u))',
                  top: 'calc(50% - 128 * var(--u))',
                  maxWidth: 'calc(540 * var(--u))',
                }
              : {
                  right: 'calc(24 * var(--u))',
                  left: 'calc(24 * var(--u))',
                  top: 'calc(50% + 156 * var(--u))',
                  textAlign: 'center',
                }
          }
        >
          <h2
            className="font-ruqaa m-0 leading-none"
            style={{
              fontSize: !isPortrait
                ? 'max(48px, calc(114 * var(--u)))'
                : 'max(36px, calc(52 * var(--u)))',
              fontWeight: 400,
            }}
          >
            هالة العطر
          </h2>
          <p
            className="m-0 leading-[1.6] text-[#5e0b26]/90"
            style={{
              marginTop: !isPortrait ? 'calc(32 * var(--u))' : 'calc(14 * var(--u))',
              fontSize: !isPortrait
                ? 'max(16px, calc(27 * var(--u)))'
                : 'max(14px, calc(17 * var(--u)))',
            }}
          >
            رشة واحدة في الهواء،
            <br />
            ثم امشِ خلالها بهدوء.
          </p>
        </div>
      </section>

      {/* SECTION 4: DAWN & DARK */}
      <section
        aria-label="الفجر والليل"
        className="absolute inset-0"
        style={sectionStyle(sectionStates[3])}
      >
        {/* Luminous disc behind bottle */}
        <div
          className="dawn-disc absolute rounded-full"
          style={
            !isPortrait
              ? {
                  width: 'calc(656 * var(--u))',
                  height: 'calc(656 * var(--u))',
                  left: 'calc(50% - 294 * var(--u))',
                  top: 'calc(50% + 14 * var(--u))',
                  transform: 'translate(-50%, -50%)',
                }
              : {
                  width: 'calc(330 * var(--u))',
                  height: 'calc(330 * var(--u))',
                  left: '50%',
                  top: 'calc(50% - 128 * var(--u))',
                  transform: 'translate(-50%, -50%)',
                }
          }
        >
          <div
            className="dawn-disc-glow pointer-events-none absolute inset-0 rounded-full"
            style={{ opacity: nightAmount }}
          />
        </div>

        {/* Flat petals & night-kissed iris blooms framing the glowing disc */}
        <div
          className="flower-sprite petal-float-a absolute"
          style={
            !isPortrait
              ? {
                  ['--r' as string]: '-12deg',
                  width: 'calc(230 * var(--u))',
                  height: 'calc(230 * var(--u))',
                  left: 'calc(50% - 690 * var(--u))',
                  top: 'calc(50% - 322 * var(--u))',
                  backgroundPosition: '100% 100%',
                  filter: 'drop-shadow(0 16px 24px rgba(53, 16, 43, 0.25))',
                }
              : {
                  ['--r' as string]: '-10deg',
                  width: 'calc(110 * var(--u))',
                  height: 'calc(110 * var(--u))',
                  left: 'calc(50% - 170 * var(--u))',
                  top: 'calc(50% - 318 * var(--u))',
                  backgroundPosition: '100% 100%',
                }
          }
        />
        {!isPortrait && (
          <>
            <div
              className="flower-sprite bloom-breathe absolute"
              style={{
                ['--r' as string]: '-14deg',
                width: 'calc(440 * var(--u))',
                height: 'calc(440 * var(--u))',
                left: 'calc(-140 * var(--u))',
                bottom: 'calc(-40 * var(--u))',
                backgroundPosition: '0 0',
                opacity: 0.78,
                filter: nightAmount > 0.5 ? 'brightness(0.76) saturate(1.22)' : 'none',
              }}
            />
            <div
              className="flower-sprite petal-float-b absolute"
              style={{
                ['--r' as string]: '28deg',
                width: 'calc(146 * var(--u))',
                height: 'calc(146 * var(--u))',
                left: 'calc(50% - 92 * var(--u))',
                top: 'calc(50% + 225 * var(--u))',
                backgroundPosition: '0 100%',
                filter: 'blur(1.8px) saturate(1.2)',
                opacity: 0.85,
              }}
            />
            <div
              className="flower-sprite petal-float-a absolute"
              style={{
                ['--r' as string]: '42deg',
                width: 'calc(124 * var(--u))',
                height: 'calc(124 * var(--u))',
                right: 'calc(48 * var(--u))',
                bottom: 'calc(150 * var(--u))',
                backgroundPosition: '100% 100%',
                filter: 'blur(2.8px)',
                opacity: 0.65,
              }}
            />
          </>
        )}

        {/* Copy + Switch (uses blended foreground variable --fg) */}
        <div
          className="pointer-events-auto absolute"
          style={{
            color: 'var(--fg)',
            ...(!isPortrait
              ? {
                  right: 'calc(50% - 598 * var(--u))',
                  top: 'calc(50% - 158 * var(--u))',
                  width: 'calc(520 * var(--u))',
                }
              : {
                  right: 'calc(20 * var(--u))',
                  left: 'calc(20 * var(--u))',
                  top: 'calc(50% + 76 * var(--u))',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  textAlign: 'center',
                }),
          }}
        >
          <h2
            className="font-ruqaa m-0 whitespace-nowrap leading-none"
            style={{
              fontSize: !isPortrait
                ? 'max(42px, calc(88 * var(--u)))'
                : 'max(34px, calc(50 * var(--u)))',
              fontWeight: 400,
            }}
          >
            الفجر والليل
          </h2>

          {/* Sliding Pill Switch */}
          <div
            role="tablist"
            aria-label="وقت الاستخدام"
            className="relative grid grid-cols-2 items-center rounded-full border p-[3px]"
            style={{
              marginTop: !isPortrait ? 'calc(34 * var(--u))' : 'calc(18 * var(--u))',
              height: !isPortrait
                ? 'max(42px, calc(74 * var(--u)))'
                : 'max(42px, calc(46 * var(--u)))',
              width: !isPortrait
                ? 'max(260px, calc(398 * var(--u)))'
                : 'max(224px, calc(230 * var(--u)))',
              borderColor: 'var(--hairline-dynamic)',
            }}
          >
            <div
              aria-hidden="true"
              className="mode-switch-thumb absolute top-[3px] bottom-[3px] right-[3px] w-[calc(50%-3px)] rounded-full"
              style={{
                backgroundColor: isNightMode ? '#f6ead9' : '#5e0b26',
                transform: isNightMode ? 'translateX(-100%)' : 'translateX(0)',
              }}
            />
            <button
              type="button"
              role="tab"
              aria-selected={!isNightMode}
              onClick={() => onToggleDayNight(false)}
              className="relative z-10 h-full cursor-pointer rounded-full bg-transparent font-medium transition-colors duration-200 whitespace-nowrap"
              style={{
                fontSize: !isPortrait
                  ? 'max(14px, calc(24 * var(--u)))'
                  : 'max(13px, calc(15 * var(--u)))',
                color: !isNightMode ? '#f6ead9' : 'var(--fg)',
              }}
            >
              نهاراً
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isNightMode}
              onClick={() => onToggleDayNight(true)}
              className="relative z-10 h-full cursor-pointer rounded-full bg-transparent font-medium transition-colors duration-200 whitespace-nowrap"
              style={{
                fontSize: !isPortrait
                  ? 'max(14px, calc(24 * var(--u)))'
                  : 'max(13px, calc(15 * var(--u)))',
                color: isNightMode ? '#5e0b26' : 'var(--fg)',
              }}
            >
              مساءً
            </button>
          </div>

          {/* Crossfading lines */}
          <div
            className="relative w-full"
            style={{
              marginTop: !isPortrait ? 'calc(32 * var(--u))' : 'calc(18 * var(--u))',
              minHeight: !isPortrait ? 'calc(84 * var(--u))' : '54px',
            }}
          >
            <p
              className="m-0 leading-[1.55] transition-opacity duration-200"
              style={{
                fontSize: !isPortrait
                  ? 'max(15px, calc(26 * var(--u)))'
                  : 'max(14px, calc(17 * var(--u)))',
                opacity: isNightMode ? 0 : 1,
                position: 'absolute',
                inset: 0,
              }}
            >
              رشة واحدة على كل معصم، خفيفة لترافقك طوال اليوم.
            </p>
            <p
              className="m-0 leading-[1.55] transition-opacity duration-200"
              style={{
                fontSize: !isPortrait
                  ? 'max(15px, calc(26 * var(--u)))'
                  : 'max(14px, calc(17 * var(--u)))',
                opacity: isNightMode ? 1 : 0,
                position: 'absolute',
                inset: 0,
              }}
            >
              رشتان عند الترقوة، قبل أن تخرج بلحظات.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

export function PermanentFrame({
  isPortrait,
  navActiveSection,
  nextSectionLabel,
  onGoSection,
  onNextControl,
  onTurnYourself,
  onOpenShop,
  onOpenCart,
  cartCount,
  frameOpacity,
}: Pick<
  StageOverlayProps,
  | 'isPortrait'
  | 'navActiveSection'
  | 'nextSectionLabel'
  | 'onGoSection'
  | 'onNextControl'
  | 'onTurnYourself'
  | 'onOpenShop'
  | 'onOpenCart'
  | 'cartCount'
  | 'frameOpacity'
>) {
  const isLast = navActiveSection === 3;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-30"
      style={{ color: 'var(--fg)', opacity: frameOpacity }}
    >
      {/* Top Permanent Nav */}
      <header
        className="pointer-events-auto grid w-full items-center"
        style={
          !isPortrait
            ? {
                height: 'max(56px, calc(96 * var(--u)))',
                paddingInline: 'max(18px, calc(52 * var(--u)))',
                gridTemplateColumns: '1fr auto 1fr',
                fontSize: 'max(12px, calc(17.5 * var(--u)))',
                fontWeight: 500,
              }
            : {
                height: 'max(52px, calc(58 * var(--u)))',
                paddingInline: 'max(14px, calc(18 * var(--u)))',
                gridTemplateColumns: 'auto 1fr auto',
                gap: 'calc(10 * var(--u))',
                fontSize: 'max(11px, calc(12 * var(--u)))',
                fontWeight: 500,
              }
        }
      >
        {!isPortrait ? (
          <>
            {/* Right zone (RTL start) */}
            <nav
              aria-label="أقسام العرض"
              className="flex items-center justify-start"
              style={{ gap: 'max(18px, calc(36 * var(--u)))' }}
            >
              <button
                type="button"
                className="nav-link"
                data-active={navActiveSection === 1}
                onClick={() => onGoSection(1)}
              >
                المكونات
              </button>
              <button
                type="button"
                className="nav-link"
                data-active={navActiveSection === 2}
                onClick={() => onGoSection(2)}
              >
                طريقة التعطر
              </button>
              <button
                type="button"
                className="nav-link"
                data-active={false}
                onClick={() => onGoSection(0)}
              >
                الزجاجة
              </button>
              <button
                type="button"
                className="nav-link flex items-center gap-1.5"
                onClick={onOpenShop}
              >
                <GridShopIcon className="h-[1.05em] w-[1.05em]" />
                <span>المتجر</span>
              </button>
            </nav>

            {/* Center Brand Wordmark */}
            <button
              type="button"
              onClick={() => onGoSection(0)}
              className="font-ruqaa cursor-pointer border-0 bg-transparent p-0 text-inherit whitespace-nowrap leading-none"
              style={{
                fontSize: 'max(32px, calc(56 * var(--u)))',
                fontWeight: 400,
              }}
            >
              إيسولفي
            </button>

            {/* Left zone (RTL end) */}
            <div
              className="flex items-center justify-end"
              style={{ gap: 'max(18px, calc(36 * var(--u)))' }}
            >
              <button
                type="button"
                className="nav-link"
                data-active={navActiveSection === 3}
                onClick={() => onGoSection(3)}
              >
                الفجر والليل
              </button>
              <button
                type="button"
                onClick={onOpenCart}
                className="nav-link flex items-center gap-2 tabular-nums"
              >
                <BagIcon className="h-[1.2em] w-[1.2em]" />
                <span>السلة ({cartCount})</span>
              </button>
            </div>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => onGoSection(0)}
              className="font-ruqaa cursor-pointer border-0 bg-transparent p-0 text-inherit whitespace-nowrap leading-none"
              style={{
                fontSize: 'max(24px, calc(28 * var(--u)))',
              }}
            >
              إيسولفي
            </button>

            <nav
              aria-label="تنقل الجوال"
              className="flex items-center justify-center"
              style={{ gap: 'calc(12 * var(--u))' }}
            >
              <button
                type="button"
                className="nav-link"
                data-active={navActiveSection === 1}
                onClick={() => onGoSection(1)}
              >
                المكونات
              </button>
              <button
                type="button"
                className="nav-link"
                data-active={navActiveSection === 2}
                onClick={() => onGoSection(2)}
              >
                التعطر
              </button>
              <button
                type="button"
                className="nav-link"
                data-active={navActiveSection === 3}
                onClick={() => onGoSection(3)}
              >
                الليل
              </button>
              <button type="button" className="nav-link" onClick={onOpenShop}>
                المتجر
              </button>
            </nav>

            <button
              type="button"
              onClick={onOpenCart}
              className="nav-link flex items-center gap-1 tabular-nums"
            >
              <BagIcon className="h-[1.25em] w-[1.25em]" />
              <span className="max-[359px]:hidden">السلة</span>
              <span>({cartCount})</span>
            </button>
          </>
        )}
      </header>

      {/* Bottom Right (in RTL start corner): Next Section Circle Control */}
      <button
        type="button"
        onClick={onNextControl}
        className="group pointer-events-auto fixed flex cursor-pointer items-center border-0 bg-transparent p-0 text-inherit"
        style={
          !isPortrait
            ? {
                right: 'max(18px, calc(52 * var(--u)))',
                bottom: 'max(18px, calc(40 * var(--u)))',
                height: 'max(46px, calc(64 * var(--u)))',
                gap: 'calc(16 * var(--u))',
                fontSize: 'max(13px, calc(18 * var(--u)))',
                fontWeight: 500,
              }
            : {
                right: 'calc(18 * var(--u))',
                bottom: 'calc(22 * var(--u))',
                gap: 'calc(10 * var(--u))',
                fontSize: 'max(11.5px, calc(12.5 * var(--u)))',
                fontWeight: 500,
              }
        }
      >
        <span
          className="flex shrink-0 items-center justify-center rounded-full border transition-colors duration-200 group-hover:bg-[var(--circle-hover)]"
          style={{
            width: !isPortrait
              ? 'max(42px, calc(62 * var(--u)))'
              : 'max(38px, calc(42 * var(--u)))',
            height: !isPortrait
              ? 'max(42px, calc(62 * var(--u)))'
              : 'max(38px, calc(42 * var(--u)))',
            borderColor: 'var(--hairline-dynamic)',
          }}
        >
          <DownArrowIcon
            className="transition-transform duration-[400ms]"
            style={{
              width: !isPortrait ? 'calc(22 * var(--u))' : '16px',
              height: !isPortrait ? 'calc(22 * var(--u))' : '16px',
              transform: isLast ? 'rotate(180deg)' : 'rotate(0deg)',
            }}
          />
        </span>
        <span className="whitespace-nowrap">{nextSectionLabel}</span>
      </button>

      {/* Bottom Left (in RTL end corner): Turn it yourself */}
      <button
        type="button"
        onClick={onTurnYourself}
        className="group pointer-events-auto fixed flex cursor-pointer items-center border-0 bg-transparent p-0 text-inherit"
        style={
          !isPortrait
            ? {
                left: 'max(18px, calc(52 * var(--u)))',
                bottom: 'max(24px, calc(56 * var(--u)))',
                gap: 'calc(12 * var(--u))',
                fontSize: 'max(13px, calc(18 * var(--u)))',
                fontWeight: 500,
              }
            : {
                left: 'calc(18 * var(--u))',
                bottom: 'calc(30 * var(--u))',
                gap: 'calc(8 * var(--u))',
                fontSize: 'max(11.5px, calc(12.5 * var(--u)))',
                fontWeight: 500,
              }
        }
      >
        <RotateBottleIcon
          className="shrink-0 transition-transform duration-[600ms] ease-out group-hover:rotate-[120deg]"
          style={{
            width: !isPortrait ? 'max(20px, calc(27 * var(--u)))' : '19px',
            height: !isPortrait ? 'max(20px, calc(27 * var(--u)))' : '19px',
          }}
        />
        <span className="whitespace-nowrap">أدرها بنفسك</span>
      </button>
    </div>
  );
}
