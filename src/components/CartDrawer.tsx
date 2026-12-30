import { useState } from 'react';
import {
  formatEgp,
  FREE_SHIPPING_THRESHOLD,
  PROMO_CODES,
  type PerfumeProduct,
} from '../data/catalog';
import {
  CloseIcon,
  GiftIcon,
  MinusIcon,
  ReceiptIcon,
  SimplePlusIcon,
  TrashIcon,
} from './Icons';

export interface CartItem {
  perfumeId: string;
  ml: 50 | 100;
  quantity: number;
}

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  perfumes: PerfumeProduct[];
  giftWrap: boolean;
  promoCode: string | null;
  ordersCount: number;
  onClose: () => void;
  onUpdateQty: (perfumeId: string, ml: 50 | 100, delta: number) => void;
  onRemove: (perfumeId: string, ml: 50 | 100) => void;
  onToggleGiftWrap: () => void;
  onApplyPromo: (code: string | null) => void;
  onOpenShop: () => void;
  onOpenCheckout: () => void;
  onOpenOrders: () => void;
}

export function CartDrawer({
  open,
  items,
  perfumes,
  giftWrap,
  promoCode,
  ordersCount,
  onClose,
  onUpdateQty,
  onRemove,
  onToggleGiftWrap,
  onApplyPromo,
  onOpenShop,
  onOpenCheckout,
  onOpenOrders,
}: CartDrawerProps) {
  const [promoInput, setPromoInput] = useState(promoCode ?? '');
  const [promoError, setPromoError] = useState<string | null>(null);

  if (!open) return null;

  const resolvedItems = items
    .map((item) => {
      const perfume = perfumes.find((p) => p.id === item.perfumeId);
      if (!perfume) return null;
      const size = perfume.sizes.find((s) => s.ml === item.ml) ?? perfume.sizes[0];
      return { ...item, perfume, size };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const subtotal = resolvedItems.reduce(
    (sum, entry) => sum + entry.size.priceEgp * entry.quantity,
    0
  );

  const promoDef = promoCode ? PROMO_CODES[promoCode] : null;
  const discount =
    promoDef && subtotal >= promoDef.minOrder
      ? promoDef.type === 'percent'
        ? Math.round((subtotal * promoDef.value) / 100)
        : promoDef.value
      : 0;

  const afterDiscount = Math.max(0, subtotal - discount);
  const freeShippingRemaining = Math.max(0, FREE_SHIPPING_THRESHOLD - afterDiscount);
  const freeShippingPct = Math.min(100, (afterDiscount / FREE_SHIPPING_THRESHOLD) * 100);

  const handleApplyPromo = () => {
    const cleaned = promoInput.trim().toUpperCase();
    if (!cleaned) {
      onApplyPromo(null);
      setPromoError(null);
      return;
    }
    const def = PROMO_CODES[cleaned];
    if (!def) {
      setPromoError('كود الخصم غير صحيح. جرّب IRIS10 أو EGYPT200');
      return;
    }
    if (subtotal < def.minOrder) {
      setPromoError(`الحد الأدنى لتفعيل هذا الكود هو ${formatEgp(def.minOrder)}`);
      return;
    }
    setPromoError(null);
    onApplyPromo(cleaned);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="سلة التسوق"
      onWheel={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      onTouchMove={(e) => e.stopPropagation()}
      onTouchEnd={(e) => e.stopPropagation()}
    >
      <div
        className="animate-backdrop-in fixed inset-0 bg-[#2b0817]/50 backdrop-blur-sm"
        onClick={onClose}
      />

      <aside className="animate-drawer-in relative flex h-full w-full max-w-md flex-col bg-[#f5ebe1] text-[#5e0b26] shadow-2xl border-r border-[#5e0b26]/20">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#5e0b26]/20 px-6 py-4">
          <div className="flex items-center gap-3">
            <h2 className="font-ruqaa text-3xl">سلة التسوق</h2>
            <span className="text-xs text-[#5e0b26]/65 tabular-nums">
              ({resolvedItems.reduce((a, b) => a + b.quantity, 0)} منتجات)
            </span>
          </div>
          <div className="flex items-center gap-2">
            {ordersCount > 0 && (
              <button
                type="button"
                onClick={onOpenOrders}
                className="flex cursor-pointer items-center gap-1.5 rounded-full border border-[#5e0b26]/20 px-3 py-1.5 text-xs font-medium text-[#5e0b26] transition-colors hover:bg-[#5e0b26]/8"
              >
                <ReceiptIcon className="h-3.5 w-3.5" />
                <span>طلباتي ({ordersCount})</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق السلة"
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#5e0b26]/25 text-[#5e0b26] transition-colors hover:bg-[#5e0b26] hover:text-[#f6ead9]"
            >
              <CloseIcon className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>

        {/* Free shipping indicator */}
        {resolvedItems.length > 0 && (
          <div className="shrink-0 border-b border-[#5e0b26]/12 bg-[#efe3d6]/65 px-6 py-3">
            <div className="flex items-center justify-between text-xs">
              {freeShippingRemaining > 0 ? (
                <span>
                  أضف <strong className="tabular-nums">{formatEgp(freeShippingRemaining)}</strong> للحصول على شحن مجاني داخل مصر
                </span>
              ) : (
                <span className="font-medium">مبروك! حصلت على شحن مجاني داخل مصر</span>
              )}
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#5e0b26]/12">
              <div
                className="h-full rounded-full bg-[#5e0b26] transition-all duration-300"
                style={{ width: `${freeShippingPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Body */}
        <div className="drawer-scroll flex-1 px-6 py-5">
          {resolvedItems.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <p className="font-ruqaa text-3xl text-[#5e0b26]">سلتك فارغة حالياً</p>
              <p className="mt-2 max-w-xs text-sm text-[#5e0b26]/70">
                اختر عطرك المفضل من مجموعة إيسولفي واستمتع بخيارات دفع مصرية مرنة وتوصيل سريع.
              </p>
              <button
                type="button"
                onClick={onOpenShop}
                className="mt-6 cursor-pointer rounded-full bg-[#5e0b26] px-6 py-3 text-sm font-medium text-[#f6ead9] transition-colors hover:bg-[#7d1235]"
              >
                تصفّح العطور
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {resolvedItems.map(({ perfume, size, ml, quantity }) => (
                <div
                  key={`${perfume.id}-${ml}`}
                  className="flex gap-4 border-b border-[#5e0b26]/15 pb-4"
                >
                  <div className="h-20 w-24 shrink-0 overflow-hidden rounded-lg bg-[#f0e6da]">
                    <img
                      src={perfume.image}
                      alt={perfume.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-ruqaa text-xl leading-tight text-[#5e0b26]">
                          {perfume.name}
                        </h3>
                        <p className="text-xs text-[#5e0b26]/65">
                          {size.label} · {formatEgp(size.priceEgp)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemove(perfume.id, ml)}
                        aria-label={`حذف ${perfume.name}`}
                        className="cursor-pointer rounded-full p-1 text-[#5e0b26]/55 transition-colors hover:bg-[#5e0b26]/10 hover:text-[#5e0b26]"
                      >
                        <TrashIcon className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-auto flex items-center justify-between pt-2">
                      <div className="flex items-center gap-2 rounded-full border border-[#5e0b26]/20 px-1.5 py-0.5">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(perfume.id, ml, -1)}
                          aria-label="تقليل الكمية"
                          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-[#5e0b26] hover:bg-[#5e0b26]/10"
                        >
                          <MinusIcon className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-[1.25rem] text-center text-sm font-medium tabular-nums">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(perfume.id, ml, 1)}
                          aria-label="زيادة الكمية"
                          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-[#5e0b26] hover:bg-[#5e0b26]/10"
                        >
                          <SimplePlusIcon className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <span className="text-sm font-semibold tabular-nums">
                        {formatEgp(size.priceEgp * quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}

              {/* Gift Wrap */}
              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#5e0b26]/18 bg-[#fbf6f0] p-3.5 transition-colors hover:border-[#5e0b26]/35">
                <div className="flex items-center gap-3">
                  <GiftIcon className="h-5 w-5 shrink-0 text-[#5e0b26]" />
                  <div>
                    <div className="text-sm font-medium">تغليف هدايا فاخر مجاناً</div>
                    <div className="text-xs text-[#5e0b26]/65">
                      علبة مخملية مع بطاقة إهداء مكتوبة بخط الرقعة
                    </div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={giftWrap}
                  onChange={onToggleGiftWrap}
                  className="h-4 w-4 accent-[#5e0b26]"
                />
              </label>

              {/* Promo code */}
              <div className="pt-2">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => {
                      setPromoInput(e.target.value);
                      if (promoError) setPromoError(null);
                    }}
                    placeholder="كود الخصم (مثال: IRIS10)"
                    className="flex-1 rounded-lg border border-[#5e0b26]/25 bg-[#fbf6f0] px-3 py-2 text-xs text-[#5e0b26] placeholder:text-[#5e0b26]/45"
                  />
                  <button
                    type="button"
                    onClick={handleApplyPromo}
                    className="cursor-pointer rounded-lg border border-[#5e0b26] px-4 py-2 text-xs font-medium text-[#5e0b26] transition-colors hover:bg-[#5e0b26] hover:text-[#f6ead9]"
                  >
                    تطبيق
                  </button>
                </div>
                {promoError && (
                  <p className="mt-1.5 text-xs text-[#9b1c2c]">{promoError}</p>
                )}
                {promoCode && promoDef && !promoError && (
                  <div className="mt-1.5 flex items-center justify-between text-xs text-[#5e0b26]/80">
                    <span>تم تطبيق {promoCode}: {promoDef.label}</span>
                    <button
                      type="button"
                      onClick={() => {
                        onApplyPromo(null);
                        setPromoInput('');
                      }}
                      className="cursor-pointer underline"
                    >
                      إزالة
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer Totals */}
        {resolvedItems.length > 0 && (
          <div className="shrink-0 border-t border-[#5e0b26]/20 bg-[#fbf6f0] px-6 py-5">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-[#5e0b26]/75">المجموع الفرعي</span>
                <span className="tabular-nums">{formatEgp(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-[#5e0b26]">
                  <span>الخصم ({promoCode})</span>
                  <span className="tabular-nums">− {formatEgp(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-xs text-[#5e0b26]/65">
                <span>الشحن</span>
                <span>
                  {freeShippingRemaining === 0
                    ? 'مجاني'
                    : 'يُحسب حسب المحافظة عند إتمام الطلب'}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#5e0b26]/15 pt-2.5 text-base font-semibold">
                <span>الإجمالي التقديري</span>
                <span className="tabular-nums">{formatEgp(afterDiscount)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenCheckout}
              className="mt-4 w-full cursor-pointer rounded-full bg-[#5e0b26] py-3.5 text-sm font-medium text-[#f6ead9] transition-colors hover:bg-[#7d1235]"
            >
              إتمام الطلب والدفع بالجنيه المصري
            </button>

            <p className="mt-2.5 text-center text-[11px] text-[#5e0b26]/60">
              إنستا باي · فودافون كاش · فيزا / ميزة · فوري · الدفع عند الاستلام
            </p>
          </div>
        )}
      </aside>
    </div>
  );
}
