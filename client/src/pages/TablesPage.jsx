import { useEffect, useState } from 'react';
import { Plus, Minus, Link2, Check, X } from 'lucide-react';
import api from '../api/axiosInstance';
import { formatINR } from '../utils/formatCurrency';
import ReceiptPreview from '../components/pos/ReceiptPreview';

export default function TablesPage() {
  const [tables, setTables] = useState([]);
  const [menu, setMenu] = useState([]);
  const [selectedCode, setSelectedCode] = useState(null);
  const [mergeCodes, setMergeCodes] = useState([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileModalTab, setMobileModalTab] = useState('menu'); // 'menu' | 'order'
  const [draftCart, setDraftCart] = useState([]);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [discount, setDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [sendWhatsapp, setSendWhatsapp] = useState(true);
  const [receiptData, setReceiptData] = useState(null);
  const [busy, setBusy] = useState(false);

  const loadData = async () => {
    const [tRes, mRes] = await Promise.all([
      api.get('/tables'),
      api.get('/menu'),
    ]);
    setTables(tRes.data);
    setMenu(mRes.data);
  };

  useEffect(() => {
    loadData();
  }, []);

  const byCode = (code) =>
    tables.find((t) => t.code === code) || {
      code,
      status: 'vacant',
      items: [],
      subtotal: 0,
    };
  const activeTable = selectedCode ? byCode(selectedCode) : null;

  const openTable = (code) => {
    const t = byCode(code);
    setSelectedCode(code);
    setMergeCodes([code]);
    setCustomerName(t.customerName || '');
    setCustomerPhone(t.customerPhone || '');
    setDiscount(0);
  };

  const openEditModal = () => {
    setDraftCart(
      (activeTable?.items || []).map((it) => ({
        menuItemId: it.menuItem,
        name: it.name,
        price: it.basePrice,
        addons: it.addons || [],
        quantity: it.quantity,
      })),
    );
    setMobileModalTab('menu');
    setMenuOpen(true);
  };

  const adjustDraft = (item, delta) => {
    const id = item._id || item.menuItemId;
    setDraftCart((prev) => {
      const idx = prev.findIndex((x) => String(x.menuItemId) === String(id));
      if (idx === -1) {
        return delta > 0
          ? [
              ...prev,
              {
                menuItemId: id,
                name: item.name,
                price: item.price,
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

  const syncTable = async (code, nextItems) => {
    setBusy(true);
    try {
      const { data } = await api.put(`/tables/${code}/items`, {
        items: nextItems,
        customerName,
        customerPhone,
      });
      setTables((prev) => prev.map((t) => (t.code === code ? data : t)));
      if (data.status === 'vacant' && code !== selectedCode) {
        setMergeCodes((prev) => prev.filter((c) => c !== code));
      }
      return true;
    } catch (err) {
      alert(err.response?.data?.message || 'Could not update table');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleSaveDraft = async () => {
    if (await syncTable(selectedCode, draftCart)) setMenuOpen(false);
  };

  const handleInlineQty = async (tableCode, itemIndex, delta) => {
    const tbl = byCode(tableCode);
    const updated = tbl.items
      .map((it, i) =>
        i === itemIndex ? { ...it, quantity: it.quantity + delta } : it,
      )
      .filter((it) => it.quantity > 0);
    await syncTable(tableCode, updated);
  };

  const handleBillAndMerge = async () => {
    setBusy(true);
    try {
      const { data } = await api.post('/tables/bill', {
        tableCodes: mergeCodes,
        customerName: customerName || 'Walk-in Guest',
        customerPhone,
        discount: Number(discount) || 0,
        paymentMethod,
        sendWhatsapp,
      });
      setReceiptData(data);
      setSelectedCode(null);
      setMergeCodes([]);
      await loadData();
    } catch (err) {
      alert(err.response?.data?.message || 'Billing failed');
    } finally {
      setBusy(false);
    }
  };

  const selectedData = tables.filter((t) => mergeCodes.includes(t.code));
  const combinedItems = selectedData.flatMap((t) =>
    t.items.map((it, idx) => ({ ...it, fromTable: t.code, idx })),
  );
  const grandTotal = Math.max(
    0,
    selectedData.reduce((s, t) => s + (t.subtotal || 0), 0) -
      Number(discount || 0),
  );
  const draftTotal = draftCart.reduce((s, d) => s + d.price * d.quantity, 0);
  const draftQty = draftCart.reduce((s, d) => s + d.quantity, 0);
  const occupiedOthers = tables.filter(
    (t) => t.status === 'occupied' && t.code !== selectedCode,
  );

  const renderSeat = (code, isCircle = false) => {
    const t = byCode(code);
    const active = selectedCode === code;
    const merged =
      mergeCodes.includes(code) && selectedCode && code !== selectedCode;
    return (
      <button
        key={code}
        onClick={() => openTable(code)}
        className={`relative flex flex-col items-center justify-center border-2 transition-all cursor-pointer select-none ${
          isCircle
            ? 'w-13 h-13 sm:w-14 sm:h-14 rounded-full'
            : 'w-15 h-15 sm:w-16 sm:h-16 rounded-2xl'
        } ${
          active
            ? 'bg-amber-500/20 border-amber-400 text-white'
            : merged
              ? 'bg-amber-500/10 border-dashed border-amber-400 text-amber-300'
              : t.status === 'occupied'
                ? 'bg-[#1a150b] border-amber-600/80 text-white'
                : 'bg-[#141414] border-neutral-800 text-neutral-400 hover:border-neutral-600'
        }`}
      >
        <span className='text-xs font-bold'>{code}</span>
        {t.status === 'occupied' && (
          <span className='text-[10px] font-semibold text-amber-400'>
            ₹{t.subtotal}
          </span>
        )}
        {merged && (
          <span className='absolute -top-2 -right-2 w-5 h-5 rounded-full bg-amber-400 text-black flex items-center justify-center'>
            <Link2 className='w-3 h-3' />
          </span>
        )}
      </button>
    );
  };

  return (
    <div className='space-y-4 sm:space-y-6'>
      <div>
        <h1 className='text-xl sm:text-2xl font-bold text-white'>
          Table Live Tabs
        </h1>
        <p className='text-xs text-neutral-400 mt-1'>
          Tap any stool or table to add/edit drinks, merge open tabs, and
          generate one combined bill
        </p>
      </div>

      <div className='grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-6'>
        {/* Floor Map — vertical 90° rotated layout on mobile matching sketch, horizontal on desktop */}
        <div className='xl:col-span-7 bg-[#0F0F0F] border border-neutral-800 rounded-2xl p-4 sm:p-5'>
          <div className='flex flex-col lg:flex-row items-center justify-between gap-6 lg:gap-4 py-2 lg:py-4'>
            {/* Block 1: T1-T2 (left col) + S1-S4 (right col) on mobile | S1-S4 (top) + T1-T2 (bottom) on desktop */}
            <div className='flex flex-row lg:flex-col-reverse items-start lg:items-start justify-between lg:justify-start gap-8 w-full max-w-[240px] lg:max-w-none lg:w-auto'>
              <div className='flex flex-col lg:flex-row gap-5 lg:pl-1'>
                {['T1', 'T2'].map((c) => renderSeat(c))}
              </div>
              <div className='flex flex-col items-center lg:items-start'>
                <div className='flex flex-col lg:flex-row gap-2'>
                  {['S1', 'S2', 'S3', 'S4'].map((c) => renderSeat(c, true))}
                </div>
                <p className='text-[10px] text-neutral-500 mt-2 uppercase tracking-wider'>
                  Single Stools
                </p>
              </div>
            </div>

            {/* Block 2: T6-T8 (left col) + T3-T5 (right col) on mobile | T3-T5 (top) + T6-T8 (bottom) on desktop */}
            <div className='flex flex-row lg:flex-col-reverse justify-between lg:justify-start gap-8 lg:gap-8 w-full max-w-[240px] lg:max-w-none lg:w-auto'>
              <div className='flex flex-col lg:flex-row gap-3'>
                {['T6', 'T7', 'T8'].map((c) => renderSeat(c))}
              </div>
              <div className='flex flex-col lg:flex-row gap-3'>
                {['T3', 'T4', 'T5'].map((c) => renderSeat(c))}
              </div>
            </div>

            {/* Block 3: T9 centered at bottom on mobile | far right on desktop */}
            <div className='flex items-center justify-center'>
              {renderSeat('T9')}
            </div>
          </div>
        </div>

        {/* Active Table Panel */}
        <div className='xl:col-span-5 bg-[#0F0F0F] border border-neutral-800 rounded-2xl p-4 sm:p-5 flex flex-col min-h-[300px] sm:min-h-[400px]'>
          {!activeTable ? (
            <div className='flex-1 flex items-center justify-center text-neutral-500 text-xs text-center'>
              Select a stool or table on the floor map.
            </div>
          ) : (
            <div className='space-y-4'>
              <div className='flex items-center justify-between gap-2 border-b border-neutral-800 pb-3'>
                <div className='min-w-0'>
                  <h2 className='text-base font-bold text-white truncate'>
                    {mergeCodes.length > 1
                      ? `Merged: ${[...mergeCodes].sort().join(' + ')}`
                      : `${activeTable.type === 'single' ? 'Stool' : 'Table'} ${activeTable.code}`}
                  </h2>
                  <p className='text-[11px] text-neutral-400'>
                    {activeTable.status === 'occupied'
                      ? 'Open running tab'
                      : 'Vacant'}
                  </p>
                </div>
                <button
                  onClick={openEditModal}
                  className='inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white text-black text-xs font-bold cursor-pointer hover:bg-neutral-200 shrink-0'
                >
                  <Plus className='w-3.5 h-3.5' /> Add / Edit
                </button>
              </div>

              {occupiedOthers.length > 0 &&
                activeTable.status === 'occupied' && (
                  <div className='space-y-1.5'>
                    <label className='text-[11px] text-amber-400 font-semibold flex items-center gap-1'>
                      <Link2 className='w-3 h-3' /> Tap to merge another open
                      table:
                    </label>
                    <div className='flex flex-wrap gap-2'>
                      {occupiedOthers.map((ot) => {
                        const on = mergeCodes.includes(ot.code);
                        return (
                          <button
                            key={ot.code}
                            onClick={() =>
                              setMergeCodes((p) =>
                                on
                                  ? p.filter((c) => c !== ot.code)
                                  : [...p, ot.code],
                              )
                            }
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer flex items-center gap-1 ${
                              on
                                ? 'bg-amber-500 text-black border-amber-400'
                                : 'bg-[#171717] text-neutral-300 border-neutral-700'
                            }`}
                          >
                            {on && <Check className='w-3 h-3' />} {ot.code} (₹
                            {ot.subtotal})
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

              <div className='space-y-2 max-h-52 overflow-y-auto pr-1'>
                {combinedItems.map((it) => (
                  <div
                    key={`${it.fromTable}-${it.idx}`}
                    className='flex items-center justify-between gap-2 bg-[#151515] border border-neutral-800 rounded-xl px-3 py-2 text-xs'
                  >
                    <div className='min-w-0'>
                      <span className='text-white font-medium truncate block'>
                        {it.name}
                        {mergeCodes.length > 1 && (
                          <span className='ml-1.5 text-[10px] text-amber-400'>
                            ({it.fromTable})
                          </span>
                        )}
                      </span>
                      <p className='text-[10px] text-neutral-400'>
                        {formatINR(it.itemTotal)}
                      </p>
                    </div>
                    <div className='flex items-center gap-1.5 shrink-0'>
                      <button
                        disabled={busy}
                        onClick={() =>
                          handleInlineQty(it.fromTable, it.idx, -1)
                        }
                        className='w-7 h-7 rounded bg-neutral-800 hover:bg-neutral-700 flex items-center justify-center cursor-pointer'
                      >
                        <Minus className='w-3 h-3' />
                      </button>
                      <span className='font-bold text-white w-4 text-center'>
                        {it.quantity}
                      </span>
                      <button
                        disabled={busy}
                        onClick={() => handleInlineQty(it.fromTable, it.idx, 1)}
                        className='w-7 h-7 rounded bg-neutral-800 hover:bg-neutral-700 flex items-center justify-center cursor-pointer'
                      >
                        <Plus className='w-3 h-3' />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {combinedItems.length > 0 && (
                <div className='space-y-3 pt-3 border-t border-neutral-800'>
                  <div className='grid grid-cols-1 sm:grid-cols-2 gap-2'>
                    <input
                      placeholder='Guest Name'
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className='bg-[#151515] border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white'
                    />
                    <input
                      placeholder='WhatsApp (10 digits)'
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className='bg-[#151515] border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white'
                    />
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className='bg-[#151515] border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white'
                    >
                      {['UPI', 'Cash', 'Card'].map((pm) => (
                        <option key={pm}>{pm}</option>
                      ))}
                    </select>
                    <input
                      type='number'
                      min='0'
                      placeholder='Discount (₹)'
                      value={discount}
                      onChange={(e) => setDiscount(e.target.value)}
                      className='bg-[#151515] border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white'
                    />
                  </div>
                  <label className='flex items-center gap-2 text-xs text-neutral-300 cursor-pointer'>
                    <input
                      type='checkbox'
                      checked={sendWhatsapp}
                      onChange={(e) => setSendWhatsapp(e.target.checked)}
                    />
                    Send branded PDF receipt via WhatsApp
                  </label>
                  <button
                    onClick={handleBillAndMerge}
                    disabled={busy}
                    className='w-full py-3 rounded-xl bg-white text-black font-bold text-sm hover:bg-neutral-200 cursor-pointer'
                  >
                    {busy
                      ? 'Processing...'
                      : `${mergeCodes.length > 1 ? 'Merge & ' : ''}Generate Bill • ${formatINR(grandTotal)}`}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Split-Pane Add / Edit Modal (2-tab switcher on mobile/tablet, side-by-side on desktop) */}
      {menuOpen && activeTable && (
        <div className='fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4'>
          <div className='w-full max-w-5xl bg-[#111111] border border-neutral-800 rounded-2xl overflow-hidden flex flex-col lg:grid lg:grid-cols-12 max-h-[92vh] sm:max-h-[88vh]'>
            {/* Mobile/Tablet Header + Tabs */}
            <div className='lg:hidden p-4 border-b border-neutral-800 space-y-3 shrink-0'>
              <div className='flex items-center justify-between'>
                <h3 className='text-sm font-bold text-white'>
                  Add / Edit Items for {selectedCode}
                </h3>
                <button
                  onClick={() => setMenuOpen(false)}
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

            {/* Menu Grid */}
            <div
              className={`${
                mobileModalTab === 'menu' ? 'flex' : 'hidden'
              } lg:flex lg:col-span-8 p-4 sm:p-5 flex-col flex-1 min-h-0 lg:max-h-[88vh]`}
            >
              <h3 className='hidden lg:block text-base font-bold text-white pb-3 border-b border-neutral-800'>
                Add / Edit Items for {selectedCode}
              </h3>
              <div className='grid grid-cols-2 sm:grid-cols-3 gap-2.5 lg:pt-4 overflow-y-auto pr-1 flex-1'>
                {menu.map((item) => {
                  const ok =
                    item.inStock !== false && item.isAvailable !== false;
                  const qty =
                    draftCart.find(
                      (d) => String(d.menuItemId) === String(item._id),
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

              {/* Mobile Save shortcut at bottom of menu tab */}
              <div className='lg:hidden pt-3 mt-3 border-t border-neutral-800 shrink-0'>
                <button
                  onClick={handleSaveDraft}
                  disabled={busy}
                  className='w-full py-2.5 rounded-xl bg-white text-black font-bold text-xs cursor-pointer'
                >
                  {busy
                    ? 'Saving...'
                    : `Save Changes • ${formatINR(draftTotal)}`}
                </button>
              </div>
            </div>

            {/* Order List */}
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
                    onClick={() => setMenuOpen(false)}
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
                        key={it.menuItemId}
                        className='flex items-center justify-between bg-[#151515] border border-neutral-800 rounded-xl px-3 py-2 text-xs'
                      >
                        <div className='min-w-0 pr-2'>
                          <p className='text-white font-medium truncate'>
                            {it.name}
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
                  onClick={handleSaveDraft}
                  disabled={busy}
                  className='w-full py-2.5 rounded-xl bg-white text-black font-bold text-xs hover:bg-neutral-200 cursor-pointer'
                >
                  {busy
                    ? 'Saving...'
                    : `Save Changes • ${formatINR(draftTotal)}`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {receiptData && (
        <ReceiptPreview
          receiptData={receiptData}
          onClose={() => setReceiptData(null)}
        />
      )}
    </div>
  );
}
