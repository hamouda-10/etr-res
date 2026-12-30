import { useState } from 'react';
import {
  CATEGORY_FILTERS,
  formatEgp,
  type PerfumeCategory,
  type PerfumeProduct,
} from '../data/catalog';
import { CheckIcon, CloseIcon, RotateBottleIcon } from './Icons';

interface ShopDrawerProps {
  open: boolean;
  perfumes: PerfumeProduct[];
  activePerfumeId: string;
  onClose: () => void;
  onPreviewPerfume: (perfume: PerfumeProduct) => void;
  onAddToCart: (perfume: PerfumeProduct, ml: 50 | 100) => void;
}

export function ShopDrawer({
  open,
  perfumes,
  activePerfumeId,
  onClose,
  onPreviewPerfume,
  onAddToCart,
}: ShopDrawerProps) {
  const [category, setCategory] = useState<PerfumeCategory>('all');
  const [selectedSizes, setSelectedSizes] = useState<Record<string, 50 | 100>>({});
  const [addedKey, setAddedKey] = useState<string | null>(null);

  if (!open) return null;

  const filtered =
    category === 'all' ? perfumes : perfumes.filter((p) => p.category === category);

  const getSize = (id: string): 50 | 100 => selectedSizes[id] ?? 100;

  const handleAdd = (perfume: PerfumeProduct) => {
    const ml = getSize(perfume.id);
    onAddToCart(perfume, ml);
    const key = `${perfume.id}-${ml}`;
    setAddedKey(key);
    window.setTimeout(() => {
      setAddedKey((curr) => (curr === key ? null : curr));
    }, 1200);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-5 md:p-8"
      role="dialog"
      aria-modal="true"
      aria-label="متجر عطور إيسولفي"
      onWheel={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      onTouchMove={(e) => e.stopPropagation()}
      onTouchEnd={(e) => e.stopPropagation()}
    >
      <div
        className="animate-backdrop-in fixed inset-0 bg-[#2b0817]/55 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="animate-modal-in relative flex h-full w-full max-w-6xl flex-col overflow-hidden bg-[#f5ebe1] text-[#5e0b26] shadow-2xl sm:h-[90vh] sm:rounded-2xl sm:border sm:border-[#5e0b26]/20">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-[#5e0b26]/20 px-5 py-4 sm:px-8 sm:py-5">
          <div>
            <h2 className="font-ruqaa text-3xl leading-tight sm:text-4xl">
              مجموعة عطور إيسولفي
            </h2>
            <p className="mt-1 text-xs text-[#5e0b26]/70 sm:text-sm">
              جميع الأسعار بالجنيه المصري · شحن مجاني للطلبات فوق 3,000 ج.م · دفع محلي متنوع
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق المتجر"
            className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#5e0b26]/25 text-[#5e0b26] transition-colors hover:bg-[#5e0b26] hover:text-[#f6ead9]"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        {/* Category segmented filters */}
        <div className="flex shrink-0 items-center gap-2 overflow-x-auto border-b border-[#5e0b26]/15 px-5 py-3 sm:px-8">
          {CATEGORY_FILTERS.map((f) => {
            const active = category === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setCategory(f.id)}
                className={`cursor-pointer whitespace-nowrap rounded-full px-4 py-2 text-xs font-medium transition-colors sm:text-sm ${
                  active
                    ? 'bg-[#5e0b26] text-[#f6ead9]'
                    : 'bg-[#5e0b26]/6 text-[#5e0b26] hover:bg-[#5e0b26]/14'
                }`}
              >
                {f.label}
              </button>
            );
          })}
          <span className="mr-auto whitespace-nowrap text-xs text-[#5e0b26]/60 tabular-nums">
            {filtered.length} إصدارات
          </span>
        </div>

        {/* Product Grid */}
        <div className="drawer-scroll flex-1 px-5 py-6 sm:px-8 sm:py-7">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((perfume) => {
              const ml = getSize(perfume.id);
              const sizeObj = perfume.sizes.find((s) => s.ml === ml) ?? perfume.sizes[0];
              const isAdded = addedKey === `${perfume.id}-${ml}`;
              const isLive = activePerfumeId === perfume.id;

              return (
                <article
                  key={perfume.id}
                  className="group flex h-full flex-col overflow-hidden rounded-xl border border-[#5e0b26]/15 bg-[#fbf6f0] transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#5e0b26]/35"
                >
                  {/* Studio Product Image */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#f0e6da]">
                    <img
                      src={perfume.image}
                      alt={`عطر ${perfume.name} من إيسولفي`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                    <button
                      type="button"
                      onClick={() => onPreviewPerfume(perfume)}
                      className="absolute bottom-3 left-3 flex cursor-pointer items-center gap-1.5 rounded-full border border-[#5e0b26]/20 bg-[#f6ead9]/92 px-3 py-1.5 text-xs font-medium text-[#5e0b26] backdrop-blur-sm transition-colors hover:bg-[#5e0b26] hover:text-[#f6ead9]"
                    >
                      <RotateBottleIcon className="h-3.5 w-3.5" />
                      <span>{isLive ? 'معروض الآن' : 'معاينة حية'}</span>
                    </button>
                  </div>

                  {/* Card Details */}
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center gap-1.5 text-xs text-[#5e0b26]/65">
                      <span>{perfume.categoryLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{perfume.concentration}</span>
                    </div>

                    <div className="mt-1.5 flex items-baseline justify-between gap-2">
                      <h3 className="font-ruqaa text-2xl leading-snug text-[#5e0b26]">
                        {perfume.name}
                      </h3>
                      <span className="whitespace-nowrap text-[11px] text-[#5e0b26]/65">
                        {perfume.longevity}
                      </span>
                    </div>

                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#5e0b26]/80 sm:text-[13px]">
                      {perfume.shortDescription}
                    </p>

                    {/* Size selector */}
                    <div className="mt-4 flex items-center gap-2">
                      {perfume.sizes.map((s) => {
                        const selected = s.ml === ml;
                        return (
                          <button
                            key={s.ml}
                            type="button"
                            onClick={() =>
                              setSelectedSizes((prev) => ({ ...prev, [perfume.id]: s.ml }))
                            }
                            className={`flex-1 cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium tabular-nums transition-colors ${
                              selected
                                ? 'border-[#5e0b26] bg-[#5e0b26] text-[#f6ead9]'
                                : 'border-[#5e0b26]/20 bg-transparent text-[#5e0b26] hover:border-[#5e0b26]/50'
                            }`}
                          >
                            {s.label}
                          </button>
                        );
                      })}
                    </div>

                    {/* Price & Primary CTA pinned to bottom */}
                    <div className="mt-auto flex items-center justify-between gap-3 border-t border-[#5e0b26]/12 pt-4">
                      <div>
                        <div className="text-base font-semibold text-[#5e0b26] tabular-nums">
                          {formatEgp(sizeObj.priceEgp)}
                        </div>
                        {sizeObj.compareAtEgp && (
                          <div className="text-xs text-[#5e0b26]/50 line-through tabular-nums">
                            {formatEgp(sizeObj.compareAtEgp)}
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleAdd(perfume)}
                        className="flex cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#5e0b26] px-4 py-2.5 text-xs font-medium text-[#f6ead9] transition-colors hover:bg-[#7d1235] whitespace-nowrap sm:text-sm"
                      >
                        {isAdded ? (
                          <>
                            <CheckIcon className="h-4 w-4" />
                            <span>أُضيف للسلة</span>
                          </>
                        ) : (
                          <span>أضف للسلة</span>
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
