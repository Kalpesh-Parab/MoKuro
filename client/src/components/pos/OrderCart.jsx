import { useEffect, useState } from 'react';
import { Minus, Plus, Trash2, Send, Receipt } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { formatINR } from '../../utils/formatCurrency';
import api from '../../api/axiosInstance';

const CHANNELS = ['Counter', 'Takeaway', 'Zomato', 'Swiggy'];
const PAYMENTS = ['UPI', 'Cash', 'Card', 'Split', 'Online Platform'];

export default function OrderCart({ onCheckout, submitting }) {
  const {
    cart,
    channel,
    setChannel,
    updateQuantity,
    removeFromCart,
    subtotal,
  } = useCart();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [discountType, setDiscountType] = useState('flat'); // 'flat' | 'percent'
  const [discountValue, setDiscountValue] = useState(0);
  const [defaultPromo, setDefaultPromo] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [splitPay, setSplitPay] = useState({ upi: '', cash: '', card: '' });
  const [sendWhatsapp, setSendWhatsapp] = useState(true);

  const loadDefaultDiscount = async () => {
    try {
      const { data } = await api.get('/tables/discount-setting');
      setDefaultPromo(data);
      if (data.defaultDiscountActive && data.defaultDiscountValue > 0) {
        setDiscountType(data.defaultDiscountType);
        setDiscountValue(data.defaultDiscountValue);
      }
    } catch {
      // ignore silently if setting endpoint isn't reachable yet
    }
  };

  useEffect(() => {
    loadDefaultDiscount();
  }, []);

  const discountAmount =
    discountType === 'percent'
      ? Math.round(
          (subtotal * Math.min(100, Math.max(0, Number(discountValue) || 0))) /
            100,
        )
      : Math.max(0, Number(discountValue) || 0);

  const grandTotal = Math.max(0, subtotal - discountAmount);

  const splitSum =
    (Number(splitPay.upi) || 0) +
    (Number(splitPay.cash) || 0) +
    (Number(splitPay.card) || 0);
  const splitRemaining = grandTotal - splitSum;

  const handlePlaceOrder = () => {
    if (paymentMethod === 'Split' && Math.abs(splitRemaining) > 0.5) {
      alert(
        `Split payments must equal ₹${grandTotal} (Remaining: ₹${splitRemaining})`,
      );
      return;
    }

    onCheckout({
      channel,
      customerName,
      customerPhone,
      discount: discountAmount,
      discountType,
      discountValue: Number(discountValue) || 0,
      paymentMethod,
      paymentBreakdown: paymentMethod === 'Split' ? splitPay : null,
      sendWhatsapp,
      resetForm: () => {
        setCustomerName('');
        setCustomerPhone('');
        setSplitPay({ upi: '', cash: '', card: '' });
        if (
          defaultPromo?.defaultDiscountActive &&
          defaultPromo?.defaultDiscountValue > 0
        ) {
          setDiscountType(defaultPromo.defaultDiscountType);
          setDiscountValue(defaultPromo.defaultDiscountValue);
        } else {
          setDiscountType('flat');
          setDiscountValue(0);
        }
      },
    });
  };

  return (
    <div className='bg-[#0F0F0F] border border-neutral-800/90 rounded-2xl p-4 sm:p-5 flex flex-col h-full'>
      {/* Order Channel Switcher */}
      <div className='grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-[#080808] p-1 rounded-xl border border-neutral-800/80 mb-4'>
        {CHANNELS.map((ch) => (
          <button
            key={ch}
            onClick={() => {
              setChannel(ch);
              if (ch === 'Zomato' || ch === 'Swiggy') {
                setPaymentMethod('Online Platform');
              } else if (paymentMethod === 'Online Platform') {
                setPaymentMethod('UPI');
              }
            }}
            className={`py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              channel === ch
                ? 'bg-white text-black'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            {ch}
          </button>
        ))}
      </div>

      {/* Customer Info */}
      <div className='grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-4'>
        <input
          type='text'
          placeholder='Guest Name (Optional)'
          value={customerName}
          onChange={(e) => setCustomerName(e.target.value)}
          className='bg-[#151515] border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white placeholder:text-neutral-500 focus:outline-none focus:border-neutral-600'
        />
        <input
          type='tel'
          placeholder='WhatsApp (10-digit)'
          maxLength={10}
          value={customerPhone}
          onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, ''))}
          className='bg-[#151515] border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white placeholder:text-neutral-500 focus:outline-none focus:border-neutral-600'
        />
      </div>

      {/* Cart Items */}
      <div className='flex-1 overflow-y-auto space-y-2.5 min-h-[160px] max-h-[320px] pr-1'>
        {cart.length === 0 ? (
          <div className='h-40 flex flex-col items-center justify-center text-neutral-600 text-xs text-center'>
            <Receipt className='w-8 h-8 mb-2 opacity-40' />
            <span>Tap any coffee or matcha item to start billing</span>
          </div>
        ) : (
          cart.map((item) => (
            <div
              key={item.cartKey}
              className='bg-[#151515] border border-neutral-800/80 rounded-xl p-3 flex items-center justify-between gap-2'
            >
              <div className='min-w-0'>
                <p className='text-sm font-medium text-white truncate'>
                  {item.name}
                </p>
                {item.addons.length > 0 && (
                  <p className='text-[11px] text-amber-400 truncate'>
                    + {item.addons.map((a) => a.name).join(', ')}
                  </p>
                )}
                <p className='text-xs text-neutral-400 mt-0.5'>
                  {formatINR(item.unitPrice)} × {item.quantity} ={' '}
                  <span className='text-white font-semibold'>
                    {formatINR(item.unitPrice * item.quantity)}
                  </span>
                </p>
              </div>

              <div className='flex items-center gap-1 sm:gap-1.5 shrink-0'>
                <button
                  onClick={() => updateQuantity(item.cartKey, -1)}
                  className='w-7 h-7 rounded-lg bg-neutral-800 hover:bg-neutral-700 flex items-center justify-center text-white cursor-pointer'
                >
                  <Minus className='w-3.5 h-3.5' />
                </button>
                <span className='w-5 sm:w-6 text-center text-xs font-bold'>
                  {item.quantity}
                </span>
                <button
                  onClick={() => updateQuantity(item.cartKey, 1)}
                  className='w-7 h-7 rounded-lg bg-neutral-800 hover:bg-neutral-700 flex items-center justify-center text-white cursor-pointer'
                >
                  <Plus className='w-3.5 h-3.5' />
                </button>
                <button
                  onClick={() => removeFromCart(item.cartKey)}
                  className='w-7 h-7 rounded-lg text-neutral-500 hover:text-red-400 flex items-center justify-center cursor-pointer ml-0.5'
                >
                  <Trash2 className='w-3.5 h-3.5' />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Totals & Payment */}
      <div className='pt-4 mt-4 border-t border-neutral-800 space-y-3'>
        <div className='flex items-center justify-between text-xs text-neutral-400'>
          <span>Subtotal</span>
          <span className='text-white font-medium'>{formatINR(subtotal)}</span>
        </div>

        {/* Flat ₹ / Percent % Discount */}
        <div className='flex items-center justify-between gap-2 text-xs text-neutral-400'>
          <div className='flex items-center gap-1.5'>
            <span>Discount</span>
            <div className='flex bg-[#080808] border border-neutral-800 rounded-lg p-0.5'>
              <button
                type='button'
                onClick={() => setDiscountType('flat')}
                className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer ${
                  discountType === 'flat'
                    ? 'bg-white text-black'
                    : 'text-neutral-400'
                }`}
              >
                ₹
              </button>
              <button
                type='button'
                onClick={() => setDiscountType('percent')}
                className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer ${
                  discountType === 'percent'
                    ? 'bg-white text-black'
                    : 'text-neutral-400'
                }`}
              >
                %
              </button>
            </div>
          </div>

          <div className='flex items-center gap-2'>
            <input
              type='number'
              min='0'
              max={discountType === 'percent' ? 100 : undefined}
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              className='w-20 bg-[#151515] border border-neutral-800 rounded-lg px-2.5 py-1 text-right text-white focus:outline-none'
            />
            {discountAmount > 0 && (
              <span className='text-[11px] text-amber-400 font-semibold'>
                −{formatINR(discountAmount)}
              </span>
            )}
          </div>
        </div>

        {/* Payment Modes */}
        <div className='grid grid-cols-3 sm:grid-cols-5 gap-1.5'>
          {PAYMENTS.map((pm) => (
            <button
              key={pm}
              type='button'
              onClick={() => setPaymentMethod(pm)}
              className={`py-1.5 rounded-lg text-[10px] sm:text-[11px] font-medium border cursor-pointer truncate px-1 ${
                paymentMethod === pm
                  ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                  : 'bg-[#151515] border-neutral-800 text-neutral-400'
              }`}
            >
              {pm === 'Online Platform' ? 'Online' : pm}
            </button>
          ))}
        </div>

        {/* Split / Part Payment Breakdown */}
        {paymentMethod === 'Split' && (
          <div className='p-2.5 rounded-xl bg-[#151515] border border-neutral-800 space-y-2'>
            <div className='grid grid-cols-3 gap-2'>
              <input
                type='number'
                min='0'
                placeholder='UPI ₹'
                value={splitPay.upi}
                onChange={(e) =>
                  setSplitPay({ ...splitPay, upi: e.target.value })
                }
                className='bg-[#0D0D0D] border border-neutral-700 rounded-lg px-2 py-1.5 text-xs text-white'
              />
              <input
                type='number'
                min='0'
                placeholder='Cash ₹'
                value={splitPay.cash}
                onChange={(e) =>
                  setSplitPay({ ...splitPay, cash: e.target.value })
                }
                className='bg-[#0D0D0D] border border-neutral-700 rounded-lg px-2 py-1.5 text-xs text-white'
              />
              <input
                type='number'
                min='0'
                placeholder='Card ₹'
                value={splitPay.card}
                onChange={(e) =>
                  setSplitPay({ ...splitPay, card: e.target.value })
                }
                className='bg-[#0D0D0D] border border-neutral-700 rounded-lg px-2 py-1.5 text-xs text-white'
              />
            </div>
            <p
              className={`text-[11px] font-medium ${
                Math.abs(splitRemaining) <= 0.5
                  ? 'text-emerald-400'
                  : 'text-amber-400'
              }`}
            >
              {Math.abs(splitRemaining) <= 0.5
                ? `✓ Matched ₹${grandTotal}`
                : `Remaining to allocate: ₹${splitRemaining}`}
            </p>
          </div>
        )}

        <label className='flex items-center gap-2 text-xs text-neutral-300 cursor-pointer select-none'>
          <input
            type='checkbox'
            checked={sendWhatsapp}
            onChange={(e) => setSendWhatsapp(e.target.checked)}
            className='accent-emerald-500 rounded shrink-0'
          />
          <span>Auto-send WhatsApp bill receipt</span>
        </label>

        <div className='flex items-center justify-between gap-3 pt-2 border-t border-neutral-800'>
          <div className='min-w-0'>
            <span className='text-[11px] text-neutral-400 block'>
              Grand Total
            </span>
            <span className='text-xl sm:text-2xl font-black text-white truncate block'>
              {formatINR(grandTotal)}
            </span>
          </div>

          <button
            disabled={cart.length === 0 || submitting}
            onClick={handlePlaceOrder}
            className='px-4 sm:px-6 py-3 sm:py-3.5 rounded-xl bg-white text-black font-bold text-xs sm:text-sm hover:bg-neutral-200 transition-colors disabled:opacity-40 flex items-center gap-2 cursor-pointer shrink-0'
          >
            <Send className='w-4 h-4' />
            <span>{submitting ? 'Billing...' : 'Generate Bill'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
