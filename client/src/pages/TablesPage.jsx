import { useEffect, useState } from 'react';
import { Plus, Trash2, Link2, Check, X, Minus } from 'lucide-react';
import api from '../api/axiosInstance';
import { formatINR } from '../utils/formatCurrency';
import ReceiptPreview from '../components/pos/ReceiptPreview';

export default function TablesPage() {
  const [tables, setTables] = useState([]);
  const [menu, setMenu] = useState([]);
  const [selectedCode, setSelectedCode] = useState(null);
  const [mergeCodes, setMergeCodes] = useState([]);
  const [menuOpen, setMenuOpen] = useState(false);

  // Local instant cart for the Add Drinks modal (no API call per tap!)
  const [draftCart, setDraftCart] = useState([]);

  // Billing fields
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
    setSelectedCode(code);
    setMergeCodes([code]);
    const t = byCode(code);
    setCustomerName(t.customerName || '');
    setCustomerPhone(t.customerPhone || '');
    setDiscount(0);
  };

  const openAddMenu = () => {
    setDraftCart([]);
    setMenuOpen(true);
  };

  const toggleMergeTable = (code) => {
    if (code === selectedCode) return;
    setMergeCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code],
    );
  };

  // Instant 0ms local add to draft cart
  const handleAddDraftItem = (menuItem) => {
    setDraftCart((prev) => {
      const idx = prev.findIndex((x) => x.menuItemId === menuItem._id);
      if (idx > -1) {
        const updated = [...prev];
        updated[idx] = {
          ...updated[idx],
          quantity: updated[idx].quantity + 1,
        };
        return updated;
      }
      return [
        ...prev,
        {
          menuItemId: menuItem._id,
          name: menuItem.name,
          price: menuItem.price,
          quantity: 1,
        },
      ];
    });
  };

  // Instant 0ms local qty change in draft cart
  const updateDraftQty = (menuItemId, delta) => {
    setDraftCart((prev) =>
      prev
        .map((x) =>
          x.menuItemId === menuItemId
            ? { ...x, quantity: x.quantity + delta }
            : x,
        )
        .filter((x) => x.quantity > 0),
    );
  };

  // Single batch API call when captain clicks Save to Table
  const handleSaveDraftToTable = async () => {
    if (!selectedCode || draftCart.length === 0 || busy) return;
    setBusy(true);
    try {
      const { data } = await api.post(`/tables/${selectedCode}/items`, {
        items: draftCart.map((d) => ({
          menuItemId: d.menuItemId,
          quantity: d.quantity,
          addonIds: [],
        })),
        customerName,
        customerPhone,
      });
      setTables((prev) =>
        prev.map((t) => (t.code === selectedCode ? data : t)),
      );
      setDraftCart([]);
      setMenuOpen(false);
    } catch (err) {
      alert(err.response?.data?.message || 'Could not save items to table');
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveSavedItem = async (tableCode, itemIndex) => {
    try {
      const { data } = await api.delete(
        `/tables/${tableCode}/items/${itemIndex}`,
      );
      setTables((prev) => prev.map((t) => (t.code === tableCode ? data : t)));
      if (data.status === 'vacant' && tableCode !== selectedCode) {
        setMergeCodes((prev) => prev.filter((c) => c !== tableCode));
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Could not remove item');
    }
  };

  const handleBillAndMerge = async () => {
    if (mergeCodes.length === 0 || busy) return;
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
      setMenuOpen(false);
      await loadData();
    } catch (err) {
      alert(err.response?.data?.message || 'Billing failed');
    } finally {
      setBusy(false);
    }
  };

  const selectedTablesData = tables.filter((t) => mergeCodes.includes(t.code));
  const combinedItems = selectedTablesData.flatMap((t) =>
    t.items.map((it, idx) => ({
      ...it,
      fromTable: t.code,
      tableItemIndex: idx,
    })),
  );
  const combinedSubtotal = selectedTablesData.reduce(
    (sum, t) => sum + (t.subtotal || 0),
    0,
  );
  const grandTotal = Math.max(0, combinedSubtotal - Number(discount || 0));

  const draftTotal = draftCart.reduce((s, d) => s + d.price * d.quantity, 0);
  const getDraftQty = (menuItemId) =>
    draftCart.find((d) => d.menuItemId === menuItemId)?.quantity || 0;

  const renderSeat = (code, isCircle = false) => {
    const t = byCode(code);
    const isOccupied = t.status === 'occupied';
    const isSelected = selectedCode === code;
    const isMerged =
      mergeCodes.includes(code) && selectedCode && code !== selectedCode;

    return (
      <button
        key={code}
        onClick={() => openTable(code)}
        className={`relative flex flex-col items-center justify-center transition-all cursor-pointer border-2 select-none ${
          isCircle ? 'w-14 h-14 rounded-full' : 'w-16 h-16 rounded-2xl'
        } ${
          isSelected
            ? 'bg-amber-500/20 border-amber-400 text-white shadow-lg shadow-amber-500/20'
            : isMerged
              ? 'bg-amber-500/10 border-dashed border-amber-400 text-amber-300'
              : isOccupied
                ? 'bg-[#1a150b] border-amber-600/80 text-white hover:border-amber-400'
                : 'bg-[#141414] border-neutral-800 text-neutral-400 hover:border-neutral-600 hover:text-white'
        }`}
      >
        <span className='text-xs font-bold'>{code}</span>
        {isOccupied && (
          <span className='text-[10px] font-semibold text-amber-400'>
            ₹{t.subtotal}
          </span>
        )}
        {isMerged && (
          <span className='absolute -top-2 -right-2 w-5 h-5 rounded-full bg-amber-400 text-black flex items-center justify-center'>
            <Link2 className='w-3 h-3' />
          </span>
        )}
      </button>
    );
  };

  const occupiedOthers = tables.filter(
    (t) => t.status === 'occupied' && t.code !== selectedCode,
  );

  return (
    <div className='space-y-6'>
      <div>
        <h1 className='text-2xl font-bold text-white'>Table Live Tabs</h1>
        <p className='text-xs text-neutral-400 mt-1'>
          Tap any stool or table to add drinks, merge open tabs, and generate
          one combined bill
        </p>
      </div>

      <div className='grid grid-cols-1 xl:grid-cols-12 gap-6'>
        {/* Visual Floor Map */}
        <div className='xl:col-span-7 bg-[#0F0F0F] border border-neutral-800 rounded-2xl p-5 overflow-x-auto'>
          <div className='flex items-center justify-between mb-5 text-[11px] text-neutral-400'>
            <div className='flex items-center gap-4'>
              <span className='flex items-center gap-1.5'>
                <span className='w-2.5 h-2.5 rounded-full bg-neutral-700' />{' '}
                Vacant
              </span>
              <span className='flex items-center gap-1.5'>
                <span className='w-2.5 h-2.5 rounded-full bg-amber-500' />{' '}
                Occupied
              </span>
              <span className='flex items-center gap-1.5'>
                <span className='w-2.5 h-2.5 rounded-full border border-dashed border-amber-400' />{' '}
                Merged
              </span>
            </div>
            <span>4 Single Stools • 9 Tables (Max 3)</span>
          </div>

          <div className='flex items-center justify-between gap-4 py-3'>
            <div className='space-y-8'>
              <div>
                <div className='flex gap-2'>
                  {['S1', 'S2', 'S3', 'S4'].map((c) => renderSeat(c, true))}
                </div>
                <p className='text-[10px] text-neutral-500 mt-2 uppercase tracking-wider'>
                  Single Stools
                </p>
              </div>
              <div className='flex gap-5 pl-1'>
                {['T1', 'T2'].map((c) => renderSeat(c, false))}
              </div>
            </div>

            <div className='space-y-8'>
              <div className='flex gap-3'>
                {['T3', 'T4', 'T5'].map((c) => renderSeat(c, false))}
              </div>
              <div className='flex gap-3'>
                {['T6', 'T7', 'T8'].map((c) => renderSeat(c, false))}
              </div>
            </div>

            <div className='flex items-center'>{renderSeat('T9', false)}</div>
          </div>
        </div>

        {/* Right Panel: Selected Table Tab + Merge & Bill */}
        <div className='xl:col-span-5 bg-[#0F0F0F] border border-neutral-800 rounded-2xl p-5 flex flex-col justify-between min-h-[420px]'>
          {!activeTable ? (
            <div className='flex-1 flex flex-col items-center justify-center text-center text-neutral-500 text-xs'>
              Select a stool or table on the floor map to open its live tab.
            </div>
          ) : (
            <div className='space-y-4'>
              <div className='flex items-center justify-between border-b border-neutral-800 pb-3'>
                <div>
                  <h2 className='text-base font-bold text-white'>
                    {mergeCodes.length > 1
                      ? `Merged: ${[...mergeCodes].sort().join(' + ')}`
                      : `${activeTable.type === 'single' ? 'Stool' : 'Table'} ${activeTable.code}`}
                  </h2>
                  <p className='text-[11px] text-neutral-400'>
                    {activeTable.status === 'occupied'
                      ? 'Open running tab'
                      : 'Vacant — add drinks to open'}
                  </p>
                </div>
                <button
                  onClick={openAddMenu}
                  className='inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white text-black text-xs font-bold cursor-pointer hover:bg-neutral-200'
                >
                  <Plus className='w-3.5 h-3.5' /> Add Item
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
                        const active = mergeCodes.includes(ot.code);
                        return (
                          <button
                            key={ot.code}
                            type='button'
                            onClick={() => toggleMergeTable(ot.code)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer flex items-center gap-1 ${
                              active
                                ? 'bg-amber-500 text-black border-amber-400'
                                : 'bg-[#171717] text-neutral-300 border-neutral-700 hover:border-amber-500'
                            }`}
                          >
                            {active && <Check className='w-3 h-3' />}
                            {ot.code} (₹{ot.subtotal})
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

              <div className='space-y-2 max-h-48 overflow-y-auto pr-1'>
                {combinedItems.length === 0 ? (
                  <p className='text-xs text-neutral-500 py-4 text-center'>
                    No items added yet.
                  </p>
                ) : (
                  combinedItems.map((it, idx) => (
                    <div
                      key={`${it.fromTable}-${it.tableItemIndex}-${idx}`}
                      className='flex items-center justify-between bg-[#151515] border border-neutral-800 rounded-xl px-3 py-2 text-xs'
                    >
                      <div>
                        <span className='text-white font-medium'>
                          {it.name} ×{it.quantity}
                        </span>
                        {mergeCodes.length > 1 && (
                          <span className='ml-2 text-[10px] text-amber-400'>
                            ({it.fromTable})
                          </span>
                        )}
                      </div>
                      <div className='flex items-center gap-2'>
                        <span className='font-semibold text-white'>
                          {formatINR(it.itemTotal)}
                        </span>
                        <button
                          onClick={() =>
                            handleRemoveSavedItem(
                              it.fromTable,
                              it.tableItemIndex,
                            )
                          }
                          className='text-neutral-500 hover:text-red-400 cursor-pointer'
                          title='Remove & Restore Stock'
                        >
                          <Trash2 className='w-3.5 h-3.5' />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {combinedItems.length > 0 && (
                <div className='space-y-3 pt-3 border-t border-neutral-800'>
                  <div className='grid grid-cols-2 gap-2'>
                    <input
                      type='text'
                      placeholder='Guest Name'
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className='bg-[#151515] border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white'
                    />
                    <input
                      type='tel'
                      placeholder='WhatsApp (10 digits)'
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className='bg-[#151515] border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white'
                    />
                  </div>

                  <div className='grid grid-cols-2 gap-2'>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className='bg-[#151515] border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white'
                    >
                      {['UPI', 'Cash', 'Card'].map((pm) => (
                        <option key={pm} value={pm}>
                          {pm}
                        </option>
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
                      : mergeCodes.length > 1
                        ? `Merge & Generate Bill • ${formatINR(grandTotal)}`
                        : `Generate Bill • ${formatINR(grandTotal)}`}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Zero-Lag Split-Pane Add Drinks Modal (single batch API call on Save) */}
      {menuOpen && activeTable && (
        <div className='fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4'>
          <div className='w-full max-w-5xl bg-[#111111] border border-neutral-800 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 max-h-[88vh]'>
            {/* Left Side: Menu Grid (instant local tap) */}
            <div className='lg:col-span-8 p-5 flex flex-col max-h-[88vh]'>
              <div className='flex items-center justify-between pb-3 border-b border-neutral-800 shrink-0'>
                <h3 className='text-base font-bold text-white'>
                  Add Drinks to {selectedCode}
                </h3>
                <span className='text-[11px] text-neutral-400'>
                  Instant select • Saves in 1 click
                </span>
              </div>

              <div className='grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-4 overflow-y-auto pr-1'>
                {menu.map((item) => {
                  const isAvailable =
                    item.inStock !== false && item.isAvailable !== false;
                  const qtyDraft = getDraftQty(item._id);

                  return (
                    <button
                      key={item._id}
                      disabled={!isAvailable}
                      onClick={() => handleAddDraftItem(item)}
                      className={`relative p-3 rounded-xl border text-left transition-all ${
                        !isAvailable
                          ? 'bg-neutral-950 border-neutral-900 opacity-40 cursor-not-allowed'
                          : qtyDraft > 0
                            ? 'bg-amber-500/10 border-amber-500/70 hover:border-amber-400 cursor-pointer'
                            : 'bg-[#171717] border-neutral-800 hover:border-amber-500 cursor-pointer'
                      }`}
                    >
                      {qtyDraft > 0 && (
                        <span className='absolute -top-1.5 -right-1.5 px-1.5 py-0.5 rounded-full bg-amber-500 text-black text-[10px] font-bold'>
                          +{qtyDraft}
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
            </div>

            {/* Right Side: Local Draft Order Cart */}
            <div className='lg:col-span-4 bg-[#0B0B0B] border-t lg:border-t-0 lg:border-l border-neutral-800 p-5 flex flex-col justify-between max-h-[88vh]'>
              <div className='flex flex-col min-h-0'>
                <div className='flex items-center justify-between pb-3 border-b border-neutral-800 shrink-0'>
                  <div>
                    <h4 className='text-sm font-bold text-white'>
                      New Items for {selectedCode}
                    </h4>
                    <p className='text-[11px] text-neutral-400'>
                      {draftCart.reduce((s, d) => s + d.quantity, 0)} item(s)
                      selected
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setDraftCart([]);
                      setMenuOpen(false);
                    }}
                    className='p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 cursor-pointer'
                  >
                    <X className='w-5 h-5' />
                  </button>
                </div>

                <div className='space-y-2 py-4 overflow-y-auto flex-1 pr-1'>
                  {draftCart.length === 0 ? (
                    <p className='text-xs text-neutral-500 text-center py-8'>
                      Tap drinks on the left to queue them instantly.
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
                            onClick={() => updateDraftQty(it.menuItemId, -1)}
                            className='w-6 h-6 rounded bg-neutral-800 hover:bg-neutral-700 flex items-center justify-center cursor-pointer'
                          >
                            <Minus className='w-3 h-3' />
                          </button>
                          <span className='font-bold text-white w-4 text-center'>
                            {it.quantity}
                          </span>
                          <button
                            onClick={() => updateDraftQty(it.menuItemId, 1)}
                            className='w-6 h-6 rounded bg-neutral-800 hover:bg-neutral-700 flex items-center justify-center cursor-pointer'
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
                <div className='flex items-center justify-between text-sm'>
                  <span className='text-neutral-400'>Batch Total</span>
                  <span className='font-bold text-amber-400'>
                    {formatINR(draftTotal)}
                  </span>
                </div>
                <button
                  onClick={handleSaveDraftToTable}
                  disabled={draftCart.length === 0 || busy}
                  className='w-full py-2.5 rounded-xl bg-white text-black font-bold text-xs hover:bg-neutral-200 cursor-pointer disabled:opacity-40'
                >
                  {busy
                    ? 'Saving...'
                    : draftCart.length > 0
                      ? `Save to ${selectedCode} • ${formatINR(draftTotal)}`
                      : 'Select Drinks First'}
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
