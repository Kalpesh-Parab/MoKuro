import { useState } from 'react';
import { Plus, Minus, X, PlusCircle } from 'lucide-react';
import { formatINR } from '../../utils/formatCurrency';

export default function TableMenuModal({
  isOpen,
  onClose,
  selectedCode,
  menu,
  draftCart,
  setDraftCart,
  onSave,
  busy,
}) {
  const [mobileModalTab, setMobileModalTab] = useState('menu');
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customPrice, setCustomPrice] = useState('');

  if (!isOpen) return null;

  const getItemKey = (it) =>
    it.isCustom || !it.menuItemId
      ? `custom_${it.name}_${it.price}`
      : String(it.menuItemId);

  const adjustDraft = (item, delta) => {
    const isCustom = Boolean(item.isCustom);
    const id = isCustom ? null : item._id || item.menuItemId;
    const key = isCustom ? getItemKey(item) : String(id);

    setDraftCart((prev) => {
      const idx = prev.findIndex((x) => getItemKey(x) === key);
      if (idx === -1) {
        return delta > 0
          ? [
              ...prev,
              {
                menuItemId: id,
                isCustom,
                name: item.name,
                price: Number(item.price),
                addons: [],
                quantity: 1,
              },
            ]
          : prev;
      }
      return prev
        .map((x, i) => (i === idx ? { ...x, quantity: x.quantity + delta } : x))
        .filter((x) => x.quantity > 0);
    });
  };

  const handleAddCustomItem = (e) => {
    e.preventDefault();
    const priceNum = Number(customPrice);
    if (!customName.trim() || !priceNum || priceNum <= 0) return;

    setDraftCart((prev) => [
      ...prev,
      {
        menuItemId: null,
        isCustom: true,
        name: customName.trim(),
        price: priceNum,
        addons: [],
        quantity: 1,
      },
    ]);

    setCustomName('');
    setCustomPrice('');
    setShowCustomForm(false);
    setMobileModalTab('order');
  };

  const draftTotal = draftCart.reduce((s, d) => s + d.price * d.quantity, 0);
  const draftQty = draftCart.reduce((s, d) => s + d.quantity, 0);

  return (
    <div className='fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4'>
      <div className='w-full max-w-5xl bg-[#111111] border border-neutral-800 rounded-2xl overflow-hidden flex flex-col lg:grid lg:grid-cols-12 max-h-[92vh] sm:max-h-[88vh]'>
        {/* Mobile/Tablet Header + Tabs */}
        <div className='lg:hidden p-4 border-b border-neutral-800 space-y-3 shrink-0'>
          <div className='flex items-center justify-between'>
            <h3 className='text-sm font-bold text-white'>
              Add / Edit Items for {selectedCode}
            </h3>
            <button
              onClick={onClose}
              className='text-neutral-400 hover:text-white cursor-pointer'
            >
              <X className='w-5 h-5' />
            </button>
          </div>
          <div className='grid grid-cols-2 gap-1.5 bg-[#080808] p-1 rounded-xl border border-neutral-800'>
            <button
              type='button'
              onClick={() => setMobileModalTab('menu')}
              className={`py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                mobileModalTab === 'menu'
                  ? 'bg-white text-black'
                  : 'text-neutral-400'
              }`}
            >
              Menu
            </button>
            <button
              type='button'
              onClick={() => setMobileModalTab('order')}
              className={`py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                mobileModalTab === 'order'
                  ? 'bg-amber-500 text-black'
                  : 'text-neutral-400'
              }`}
            >
              Order ({draftQty}) • {formatINR(draftTotal)}
            </button>
          </div>
        </div>

        {/* Left: Menu Grid + Custom Item */}
        <div
          className={`${
            mobileModalTab === 'menu' ? 'flex' : 'hidden'
          } lg:flex lg:col-span-8 p-4 sm:p-5 flex-col flex-1 min-h-0 lg:max-h-[88vh]`}
        >
          <div className='hidden lg:flex items-center justify-between pb-3 border-b border-neutral-800'>
            <h3 className='text-base font-bold text-white'>
              Add / Edit Items for {selectedCode}
            </h3>
            <button
              type='button'
              onClick={() => setShowCustomForm((v) => !v)}
              className='inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-dashed border-neutral-700 hover:border-amber-500 text-xs font-semibold text-neutral-300 hover:text-amber-300 cursor-pointer'
            >
              <PlusCircle className='w-3.5 h-3.5' /> Custom Item
            </button>
          </div>

          {/* Mobile Custom Item Toggle */}
          <div className='lg:hidden mb-3'>
            <button
              type='button'
              onClick={() => setShowCustomForm((v) => !v)}
              className='w-full py-2 rounded-xl border border-dashed border-neutral-700 hover:border-amber-500 text-xs font-semibold text-neutral-300 hover:text-amber-300 flex items-center justify-center gap-1.5 cursor-pointer'
            >
              <PlusCircle className='w-3.5 h-3.5' /> Add Custom Item
            </button>
          </div>

          {showCustomForm && (
            <form
              onSubmit={handleAddCustomItem}
              className='my-3 p-3 rounded-xl bg-[#171717] border border-amber-500/40 flex flex-col sm:flex-row gap-2'
            >
              <input
                type='text'
                required
                placeholder='Custom item name (e.g., Extra Packaging)'
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                className='flex-1 bg-[#0D0D0D] border border-neutral-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none'
              />
              <input
                type='number'
                required
                min='1'
                placeholder='₹ Price'
                value={customPrice}
                onChange={(e) => setCustomPrice(e.target.value)}
                className='w-full sm:w-24 bg-[#0D0D0D] border border-neutral-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none'
              />
              <button
                type='submit'
                className='px-4 py-2 rounded-lg bg-amber-500 text-black text-xs font-bold cursor-pointer shrink-0'
              >
                Add
              </button>
            </form>
          )}

          <div className='grid grid-cols-2 sm:grid-cols-3 gap-2.5 lg:pt-4 overflow-y-auto pr-1 flex-1'>
            {menu.map((item) => {
              const ok = item.inStock !== false && item.isAvailable !== false;
              const qty =
                draftCart.find(
                  (d) =>
                    !d.isCustom && String(d.menuItemId) === String(item._id),
                )?.quantity || 0;
              return (
                <button
                  key={item._id}
                  disabled={!ok}
                  onClick={() => adjustDraft(item, 1)}
                  className={`relative p-3 rounded-xl border text-left transition-all ${
                    !ok
                      ? 'bg-neutral-950 border-neutral-900 opacity-40 cursor-not-allowed'
                      : qty > 0
                        ? 'bg-amber-500/10 border-amber-500/70 cursor-pointer'
                        : 'bg-[#171717] border-neutral-800 hover:border-amber-500 cursor-pointer'
                  }`}
                >
                  {qty > 0 && (
                    <span className='absolute -top-1.5 -right-1.5 px-1.5 py-0.5 rounded-full bg-amber-500 text-black text-[10px] font-bold'>
                      ×{qty}
                    </span>
                  )}
                  <p className='text-xs font-bold text-white truncate'>
                    {item.name}
                  </p>
                  <p className='text-[11px] text-amber-400 font-semibold mt-0.5'>
                    {formatINR(item.price)}
                  </p>
                </button>
              );
            })}
          </div>

          <div className='lg:hidden pt-3 mt-3 border-t border-neutral-800 shrink-0'>
            <button
              onClick={onSave}
              disabled={busy}
              className='w-full py-2.5 rounded-xl bg-white text-black font-bold text-xs cursor-pointer'
            >
              {busy ? 'Saving...' : `Save Changes • ${formatINR(draftTotal)}`}
            </button>
          </div>
        </div>

        {/* Right: Order List */}
        <div
          className={`${
            mobileModalTab === 'order' ? 'flex' : 'hidden'
          } lg:flex lg:col-span-4 bg-[#0B0B0B] lg:border-l border-neutral-800 p-4 sm:p-5 flex-col justify-between flex-1 min-h-0 lg:max-h-[88vh]`}
        >
          <div className='flex flex-col min-h-0 flex-1'>
            <div className='hidden lg:flex items-center justify-between pb-3 border-b border-neutral-800'>
              <h4 className='text-sm font-bold text-white'>
                {selectedCode} Order ({draftQty})
              </h4>
              <button
                onClick={onClose}
                className='text-neutral-400 hover:text-white cursor-pointer'
              >
                <X className='w-5 h-5' />
              </button>
            </div>
            <div className='space-y-2 py-2 lg:py-4 overflow-y-auto flex-1 pr-1'>
              {draftCart.length === 0 ? (
                <p className='text-xs text-neutral-500 text-center py-8'>
                  No items selected yet.
                </p>
              ) : (
                draftCart.map((it) => (
                  <div
                    key={getItemKey(it)}
                    className='flex items-center justify-between bg-[#151515] border border-neutral-800 rounded-xl px-3 py-2 text-xs'
                  >
                    <div className='min-w-0 pr-2'>
                      <p className='text-white font-medium truncate'>
                        {it.name}
                        {it.isCustom && (
                          <span className='ml-1 text-[10px] text-amber-400'>
                            (Custom)
                          </span>
                        )}
                      </p>
                      <p className='text-[10px] text-amber-400 font-semibold'>
                        {formatINR(it.price * it.quantity)}
                      </p>
                    </div>
                    <div className='flex items-center gap-1.5 shrink-0'>
                      <button
                        onClick={() => adjustDraft(it, -1)}
                        className='w-7 h-7 rounded bg-neutral-800 flex items-center justify-center cursor-pointer'
                      >
                        <Minus className='w-3 h-3' />
                      </button>
                      <span className='font-bold text-white w-4 text-center'>
                        {it.quantity}
                      </span>
                      <button
                        onClick={() => adjustDraft(it, 1)}
                        className='w-7 h-7 rounded bg-neutral-800 flex items-center justify-center cursor-pointer'
                      >
                        <Plus className='w-3 h-3' />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
          <div className='pt-3 border-t border-neutral-800 space-y-3 shrink-0'>
            <div className='flex justify-between text-sm'>
              <span className='text-neutral-400'>Table Total</span>
              <span className='font-bold text-amber-400'>
                {formatINR(draftTotal)}
              </span>
            </div>
            <button
              onClick={onSave}
              disabled={busy}
              className='w-full py-2.5 rounded-xl bg-white text-black font-bold text-xs hover:bg-neutral-200 cursor-pointer'
            >
              {busy ? 'Saving...' : `Save Changes • ${formatINR(draftTotal)}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
