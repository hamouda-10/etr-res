import { useState } from 'react';
import {
  EGYPT_GOVERNORATES,
  formatEgp,
  FREE_SHIPPING_THRESHOLD,
  PAYMENT_METHODS,
  PROMO_CODES,
  type PaymentMethodId,
  type PerfumeProduct,
} from '../data/catalog';
import type { CartItem } from './CartDrawer';
import {
  BankTransferIcon,
  CardIcon,
  CashIcon,
  CheckIcon,
  CloseIcon,
  CopyIcon,
  ReceiptIcon,
  WalletIcon,
} from './Icons';

export interface SavedOrder {
  orderNumber: string;
  createdAt: string;
  customerName: string;
  phone: string;
  governorate: string;
  address: string;
  eta: string;
  paymentMethod: PaymentMethodId;
  paymentLabel: string;
  referenceCode?: string;
  giftWrap: boolean;
  items: {
    name: string;
    ml: 50 | 100;
    quantity: number;
    unitPrice: number;
  }[];
  subtotal: number;
  discount: number;
  shipping: number;
  codFee: number;
  total: number;
}

interface CheckoutModalProps {
  open: boolean;
  mode: 'checkout' | 'orders';
  items: CartItem[];
  perfumes: PerfumeProduct[];
  giftWrap: boolean;
  promoCode: string | null;
  orders: SavedOrder[];
  onClose: () => void;
  onOrderComplete: (order: SavedOrder) => void;
}

const WALLETS = ['فودافون كاش', 'أورنج كاش', 'إتصالات كاش', 'WE Pay'];
const INSTAPAY_HANDLE = 'isolvie.perfumes@instapay';
const WALLET_RECEIVER = '01098765432';

function PaymentIcon({ id, className }: { id: PaymentMethodId; className?: string }) {
  switch (id) {
    case 'instapay':
      return <BankTransferIcon className={className} />;
    case 'wallet':
      return <WalletIcon className={className} />;
    case 'card':
      return <CardIcon className={className} />;
    case 'fawry':
      return <ReceiptIcon className={className} />;
    case 'cod':
      return <CashIcon className={className} />;
  }
}

export function CheckoutModal({
  open,
  mode,
  items,
  perfumes,
  giftWrap,
  promoCode,
  orders,
  onClose,
  onOrderComplete,
}: CheckoutModalProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [governorate, setGovernorate] = useState('القاهرة');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentId, setPaymentId] = useState<PaymentMethodId>('instapay');
  const [walletProvider, setWalletProvider] = useState(WALLETS[0]);
  const [walletNumber, setWalletNumber] = useState('');
  const [instaRef, setInstaRef] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [completedOrder, setCompletedOrder] = useState<SavedOrder | null>(null);

  if (!open) return null;

  const resolvedItems = items
    .map((item) => {
      const perfume = perfumes.find((p) => p.id === item.perfumeId);
      if (!perfume) return null;
      const size = perfume.sizes.find((s) => s.ml === item.ml) ?? perfume.sizes[0];
      return {
        name: perfume.name,
        ml: item.ml,
        quantity: item.quantity,
        unitPrice: size.priceEgp,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const subtotal = resolvedItems.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const promoDef = promoCode ? PROMO_CODES[promoCode] : null;
  const discount =
    promoDef && subtotal >= promoDef.minOrder
      ? promoDef.type === 'percent'
        ? Math.round((subtotal * promoDef.value) / 100)
        : promoDef.value
      : 0;
  const afterDiscount = Math.max(0, subtotal - discount);
  const govObj =
    EGYPT_GOVERNORATES.find((g) => g.name === governorate) ?? EGYPT_GOVERNORATES[0];
  const shipping = afterDiscount >= FREE_SHIPPING_THRESHOLD ? 0 : govObj.feeEgp;
  const payObj = PAYMENT_METHODS.find((m) => m.id === paymentId) ?? PAYMENT_METHODS[0];
  const codFee = payObj.feeEgp;
  const total = afterDiscount + shipping + codFee;

  const copyText = (text: string, key: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((c) => (c === key ? null : c)), 1400);
  };

  const validateStep1 = (): boolean => {
    if (name.trim().length < 3) {
      setFormError('من فضلك أدخل الاسم الكامل (3 أحرف على الأقل).');
      return false;
    }
    const cleanPhone = phone.replace(/\s|-/g, '');
    if (!/^01[0125]\d{8}$/.test(cleanPhone)) {
      setFormError('يرجى إدخال رقم موبايل مصري صحيح (11 رقماً يبدأ بـ 010/011/012/015).');
      return false;
    }
    if (address.trim().length < 8) {
      setFormError('من فضلك أدخل العنوان التفصيلي لتسهيل التوصيل.');
      return false;
    }
    setFormError(null);
    return true;
  };

  const handleConfirmOrder = () => {
    if (paymentId === 'wallet') {
      const wClean = walletNumber.replace(/\s|-/g, '');
      if (!/^01[0125]\d{8}$/.test(wClean)) {
        setFormError('يرجى إدخال رقم المحفظة الإلكترونية المرسل منها (11 رقماً).');
        return;
      }
    }
    if (paymentId === 'card') {
      const digits = cardNumber.replace(/\D/g, '');
      if (digits.length < 12) {
        setFormError('يرجى إدخال رقم بطاقة بنكية أو ميزة صالح.');
        return;
      }
    }

    setFormError(null);
    const orderNum = `ISV-${Math.floor(10000 + Math.random() * 90000)}`;
    const fawryCode =
      paymentId === 'fawry'
        ? `78${Math.floor(10000000 + Math.random() * 90000000)}`
        : paymentId === 'instapay' && instaRef.trim()
          ? instaRef.trim()
          : undefined;

    const order: SavedOrder = {
      orderNumber: orderNum,
      createdAt: new Date().toLocaleDateString('ar-EG', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
      customerName: name.trim(),
      phone: phone.trim(),
      governorate,
      address: `${address.trim()}${notes.trim() ? ` — ${notes.trim()}` : ''}`,
      eta: govObj.eta,
      paymentMethod: paymentId,
      paymentLabel:
        paymentId === 'wallet' ? `${payObj.title} (${walletProvider})` : payObj.title,
      referenceCode: fawryCode,
      giftWrap,
      items: resolvedItems,
      subtotal,
      discount,
      shipping,
      codFee,
      total,
    };

    setCompletedOrder(order);
    setStep(3);
    onOrderComplete(order);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'orders' ? 'سجل الطلبات' : 'إتمام الطلب والدفع'}
      onWheel={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      onTouchMove={(e) => e.stopPropagation()}
      onTouchEnd={(e) => e.stopPropagation()}
    >
      <div
        className="animate-backdrop-in fixed inset-0 bg-[#2b0817]/55 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="animate-modal-in relative flex h-full w-full max-w-2xl flex-col overflow-hidden bg-[#f5ebe1] text-[#5e0b26] shadow-2xl sm:max-h-[90vh] sm:h-auto sm:rounded-2xl sm:border sm:border-[#5e0b26]/20">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#5e0b26]/20 px-6 py-4">
          <div>
            <h2 className="font-ruqaa text-3xl">
              {mode === 'orders'
                ? 'طلباتي السابقة'
                : step === 1
                  ? 'بيانات التوصيل'
                  : step === 2
                    ? 'اختر طريقة الدفع'
                    : 'تم تسجيل طلبك بنجاح'}
            </h2>
            {mode === 'checkout' && step < 3 && (
              <div className="mt-1 flex items-center gap-2 text-xs text-[#5e0b26]/65">
                <span className={step === 1 ? 'font-semibold text-[#5e0b26]' : ''}>
                  1. الشحن
                </span>
                <span aria-hidden="true">·</span>
                <span className={step === 2 ? 'font-semibold text-[#5e0b26]' : ''}>
                  2. الدفع بالجنيه المصري
                </span>
                <span aria-hidden="true">·</span>
                <span>3. التأكيد</span>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#5e0b26]/25 text-[#5e0b26] transition-colors hover:bg-[#5e0b26] hover:text-[#f6ead9]"
          >
            <CloseIcon className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Body */}
        <div className="drawer-scroll flex-1 px-6 py-5">
          {mode === 'orders' ? (
            orders.length === 0 ? (
              <p className="py-12 text-center text-sm text-[#5e0b26]/70">
                لا توجد طلبات مسجلة بعد.
              </p>
            ) : (
              <div className="space-y-4">
                {orders.map((o) => (
                  <div
                    key={o.orderNumber}
                    className="rounded-xl border border-[#5e0b26]/18 bg-[#fbf6f0] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#5e0b26]/12 pb-2.5">
                      <div>
                        <span className="font-semibold tabular-nums">#{o.orderNumber}</span>
                        <span className="mx-2 text-[#5e0b26]/40">·</span>
                        <span className="text-xs text-[#5e0b26]/70">{o.createdAt}</span>
                      </div>
                      <span className="text-sm font-semibold tabular-nums">
                        {formatEgp(o.total)}
                      </span>
                    </div>
                    <div className="mt-2.5 space-y-1 text-xs text-[#5e0b26]/80">
                      <p>
                        {o.items.map((i) => `${i.name} (${i.ml} مل × ${i.quantity})`).join('، ')}
                      </p>
                      <p>
                        {o.governorate} · {o.paymentLabel} · {o.eta}
                      </p>
                      {o.referenceCode && (
                        <p className="tabular-nums font-medium">
                          الرقم المرجعي: {o.referenceCode}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : step === 1 ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium">الاسم بالكامل</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="أحمد محمد علي"
                    className="w-full rounded-lg border border-[#5e0b26]/25 bg-[#fbf6f0] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium">
                    رقم الموبايل المصري
                  </label>
                  <input
                    type="tel"
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01012345678"
                    className="w-full rounded-lg border border-[#5e0b26]/25 bg-[#fbf6f0] px-3.5 py-2.5 text-right text-sm tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium">المحافظة</label>
                  <select
                    value={governorate}
                    onChange={(e) => setGovernorate(e.target.value)}
                    className="w-full rounded-lg border border-[#5e0b26]/25 bg-[#fbf6f0] px-3.5 py-2.5 text-sm"
                  >
                    {EGYPT_GOVERNORATES.map((g) => (
                      <option key={g.name} value={g.name}>
                        {g.name} — {afterDiscount >= FREE_SHIPPING_THRESHOLD ? 'مجاني' : formatEgp(g.feeEgp)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col justify-end pb-1">
                  <div className="rounded-lg border border-[#5e0b26]/15 bg-[#efe3d6]/60 px-3.5 py-2.5 text-xs">
                    مدة التوصيل المتوقعة: <strong>{govObj.eta}</strong>
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium">
                  العنوان بالتفصيل (المنطقة، الشارع، رقم العمارة والشقة)
                </label>
                <textarea
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="الزمالك، شارع 26 يوليو، عمارة 14، الدور الثالث"
                  className="w-full rounded-lg border border-[#5e0b26]/25 bg-[#fbf6f0] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium">
                  ملاحظات للمندوب أو رسالة الإهداء (اختياري)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="مثال: الاتصال قبل الوصول بنصف ساعة"
                  className="w-full rounded-lg border border-[#5e0b26]/25 bg-[#fbf6f0] px-3.5 py-2.5 text-sm"
                />
              </div>

              {formError && (
                <p className="rounded-lg bg-[#9b1c2c]/10 px-3.5 py-2 text-xs text-[#9b1c2c]">
                  {formError}
                </p>
              )}
            </div>
          ) : step === 2 ? (
            <div className="space-y-3">
              {PAYMENT_METHODS.map((method) => {
                const selected = paymentId === method.id;
                return (
                  <div
                    key={method.id}
                    className={`overflow-hidden rounded-xl border transition-colors ${
                      selected
                        ? 'border-[#5e0b26] bg-[#fbf6f0]'
                        : 'border-[#5e0b26]/18 bg-[#fbf6f0]/65 hover:border-[#5e0b26]/40'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setPaymentId(method.id);
                        setFormError(null);
                      }}
                      className="flex w-full cursor-pointer items-center gap-3.5 p-4 text-right"
                    >
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border ${
                          selected
                            ? 'border-[#5e0b26] bg-[#5e0b26] text-[#f6ead9]'
                            : 'border-[#5e0b26]/20 text-[#5e0b26]'
                        }`}
                      >
                        <PaymentIcon id={method.id} className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold">{method.title}</span>
                          <span className="text-[11px] text-[#5e0b26]/65">
                            · {method.badgeText}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-[#5e0b26]/70">
                          {method.subtitle}
                        </p>
                      </div>
                    </button>

                    {/* Expanded Payment Specific Inputs */}
                    {selected && method.id === 'instapay' && (
                      <div className="border-t border-[#5e0b26]/12 bg-[#efe3d6]/45 px-4 py-3.5 text-xs">
                        <p className="text-[#5e0b26]/80">
                          حوّل إجمالي المبلغ ({formatEgp(total)}) عبر إنستا باي إلى العنوان التالي:
                        </p>
                        <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-[#5e0b26]/20 bg-[#fbf6f0] px-3 py-2">
                          <span dir="ltr" className="font-mono text-xs font-medium">
                            {INSTAPAY_HANDLE}
                          </span>
                          <button
                            type="button"
                            onClick={() => copyText(INSTAPAY_HANDLE, 'insta')}
                            className="flex cursor-pointer items-center gap-1 text-xs font-medium text-[#5e0b26]"
                          >
                            {copiedKey === 'insta' ? (
                              <>
                                <CheckIcon className="h-3.5 w-3.5" />
                                <span>تم النسخ</span>
                              </>
                            ) : (
                              <>
                                <CopyIcon className="h-3.5 w-3.5" />
                                <span>نسخ</span>
                              </>
                            )}
                          </button>
                        </div>
                        <input
                          type="text"
                          value={instaRef}
                          onChange={(e) => setInstaRef(e.target.value)}
                          placeholder="رقم العملية أو اسم المرسل على إنستا باي (اختياري الآن)"
                          className="mt-2.5 w-full rounded-lg border border-[#5e0b26]/20 bg-[#fbf6f0] px-3 py-2 text-xs"
                        />
                      </div>
                    )}

                    {selected && method.id === 'wallet' && (
                      <div className="border-t border-[#5e0b26]/12 bg-[#efe3d6]/45 px-4 py-3.5 text-xs space-y-2.5">
                        <div className="flex flex-wrap gap-1.5">
                          {WALLETS.map((w) => (
                            <button
                              key={w}
                              type="button"
                              onClick={() => setWalletProvider(w)}
                              className={`cursor-pointer rounded-full px-3 py-1 text-xs transition-colors ${
                                walletProvider === w
                                  ? 'bg-[#5e0b26] text-[#f6ead9]'
                                  : 'bg-[#5e0b26]/10 text-[#5e0b26]'
                              }`}
                            >
                              {w}
                            </button>
                          ))}
                        </div>
                        <div className="flex items-center justify-between gap-2 rounded-lg border border-[#5e0b26]/20 bg-[#fbf6f0] px-3 py-2">
                          <span>رقم التحويل: <strong dir="ltr" className="tabular-nums">{WALLET_RECEIVER}</strong></span>
                          <button
                            type="button"
                            onClick={() => copyText(WALLET_RECEIVER, 'wallet')}
                            className="flex cursor-pointer items-center gap-1 font-medium"
                          >
                            {copiedKey === 'wallet' ? 'تم النسخ' : 'نسخ'}
                          </button>
                        </div>
                        <input
                          type="tel"
                          dir="ltr"
                          value={walletNumber}
                          onChange={(e) => setWalletNumber(e.target.value)}
                          placeholder="010xxxxxxxx (رقم محفظتك المرسل منها)"
                          className="w-full rounded-lg border border-[#5e0b26]/20 bg-[#fbf6f0] px-3 py-2 text-right text-xs tabular-nums"
                        />
                      </div>
                    )}

                    {selected && method.id === 'card' && (
                      <div className="border-t border-[#5e0b26]/12 bg-[#efe3d6]/45 px-4 py-3.5 text-xs space-y-2.5">
                        <p className="text-[#5e0b26]/70">
                          نقبل بطاقات ميزة والبنوك المصرية (فيزا وماستركارد) بالجنيه المصري.
                        </p>
                        <input
                          type="text"
                          dir="ltr"
                          value={cardNumber}
                          onChange={(e) => setCardNumber(e.target.value)}
                          placeholder="رقم البطاقة (16 رقماً)"
                          className="w-full rounded-lg border border-[#5e0b26]/20 bg-[#fbf6f0] px-3 py-2 text-right text-xs tabular-nums"
                        />
                        <div className="grid grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            dir="ltr"
                            value={cardExpiry}
                            onChange={(e) => setCardExpiry(e.target.value)}
                            placeholder="MM / YY"
                            className="w-full rounded-lg border border-[#5e0b26]/20 bg-[#fbf6f0] px-3 py-2 text-right text-xs tabular-nums"
                          />
                          <input
                            type="text"
                            dir="ltr"
                            value={cardCvv}
                            onChange={(e) => setCardCvv(e.target.value)}
                            placeholder="CVV"
                            className="w-full rounded-lg border border-[#5e0b26]/20 bg-[#fbf6f0] px-3 py-2 text-right text-xs tabular-nums"
                          />
                        </div>
                      </div>
                    )}

                    {selected && method.id === 'fawry' && (
                      <div className="border-t border-[#5e0b26]/12 bg-[#efe3d6]/45 px-4 py-3 text-xs text-[#5e0b26]/80">
                        سيتم إصدار كود دفع مرجعي فوري صالح لمدة 48 ساعة فور تأكيد الطلب لتسدده نقداً في أقرب منفذ فوري داخل مصر.
                      </div>
                    )}

                    {selected && method.id === 'cod' && (
                      <div className="border-t border-[#5e0b26]/12 bg-[#efe3d6]/45 px-4 py-3 text-xs text-[#5e0b26]/80">
                        يمكنك الدفع نقداً للمندوب عند استلام الطلب بعد التأكد من سلامة العبوة والتغليف.
                      </div>
                    )}
                  </div>
                );
              })}

              {formError && (
                <p className="rounded-lg bg-[#9b1c2c]/10 px-3.5 py-2 text-xs text-[#9b1c2c]">
                  {formError}
                </p>
              )}
            </div>
          ) : completedOrder ? (
            <div className="py-4 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#5e0b26] text-[#f6ead9]">
                <CheckIcon className="h-7 w-7" />
              </div>
              <h3 className="font-ruqaa mt-4 text-4xl text-[#5e0b26]">
                شكراً لاختيارك إيسولفي
              </h3>
              <p className="mt-2 text-sm text-[#5e0b26]/80">
                رقم طلبك <strong className="tabular-nums">#{completedOrder.orderNumber}</strong> · التوصيل إلى {completedOrder.governorate} ({completedOrder.eta})
              </p>

              {completedOrder.referenceCode && (
                <div className="mx-auto mt-4 max-w-sm rounded-xl border border-[#5e0b26]/25 bg-[#fbf6f0] p-4">
                  <div className="text-xs text-[#5e0b26]/70">
                    {completedOrder.paymentMethod === 'fawry'
                      ? 'كود الدفع المرجعي عبر فوري باي'
                      : 'مرجع عملية التحويل'}
                  </div>
                  <div className="mt-1.5 flex items-center justify-center gap-3">
                    <span dir="ltr" className="text-xl font-bold tracking-wider tabular-nums">
                      {completedOrder.referenceCode}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyText(completedOrder.referenceCode!, 'ref')}
                      className="cursor-pointer rounded-full border border-[#5e0b26]/25 px-2.5 py-1 text-xs"
                    >
                      {copiedKey === 'ref' ? 'تم النسخ' : 'نسخ'}
                    </button>
                  </div>
                </div>
              )}

              <div className="mx-auto mt-5 max-w-md rounded-xl border border-[#5e0b26]/15 bg-[#fbf6f0] p-4 text-right text-xs space-y-2">
                {completedOrder.items.map((i, idx) => (
                  <div key={idx} className="flex justify-between">
                    <span>
                      {i.name} · {i.ml} مل × {i.quantity}
                    </span>
                    <span className="tabular-nums">{formatEgp(i.unitPrice * i.quantity)}</span>
                  </div>
                ))}
                <div className="border-t border-[#5e0b26]/12 pt-2 flex justify-between">
                  <span>طريقة الدفع</span>
                  <span>{completedOrder.paymentLabel}</span>
                </div>
                <div className="flex justify-between font-semibold text-sm">
                  <span>الإجمالي</span>
                  <span className="tabular-nums">{formatEgp(completedOrder.total)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="mt-6 cursor-pointer rounded-full bg-[#5e0b26] px-8 py-3 text-sm font-medium text-[#f6ead9] transition-colors hover:bg-[#7d1235]"
              >
                العودة إلى التجربة
              </button>
            </div>
          ) : null}
        </div>

        {/* Footer Actions for Steps 1 & 2 */}
        {mode === 'checkout' && step < 3 && (
          <div className="shrink-0 border-t border-[#5e0b26]/20 bg-[#fbf6f0] px-6 py-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[#5e0b26]/70">
                الشحن ({governorate}): {shipping === 0 ? 'مجاني' : formatEgp(shipping)}
                {codFee > 0 ? ` · رسوم تحصيل: ${formatEgp(codFee)}` : ''}
                {discount > 0 ? ` · خصم: −${formatEgp(discount)}` : ''}
              </span>
              <span className="text-base font-semibold tabular-nums">
                الإجمالي: {formatEgp(total)}
              </span>
            </div>

            <div className="flex gap-3">
              {step === 2 && (
                <button
                  type="button"
                  onClick={() => {
                    setStep(1);
                    setFormError(null);
                  }}
                  className="cursor-pointer rounded-full border border-[#5e0b26]/30 px-5 py-3 text-sm font-medium text-[#5e0b26] transition-colors hover:bg-[#5e0b26]/8"
                >
                  السابق
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (step === 1) {
                    if (validateStep1()) setStep(2);
                  } else {
                    handleConfirmOrder();
                  }
                }}
                className="flex-1 cursor-pointer rounded-full bg-[#5e0b26] py-3 text-sm font-medium text-[#f6ead9] transition-colors hover:bg-[#7d1235]"
              >
                {step === 1 ? 'متابعة إلى الدفع' : `تأكيد الطلب — ${formatEgp(total)}`}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
