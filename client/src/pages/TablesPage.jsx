import { useEffect, useState } from 'react';
import { Plus, Link2, Check, X, Tag } from 'lucide-react';
import api from '../api/axiosInstance';
import OrderCart from '../components/pos/OrderCart';
import ReceiptPreview from '../components/pos/ReceiptPreview';
import TableMenuModal from '../components/tables/TableMenuModal';

export default function TablesPage() {
  const [tables, setTables] = useState([]);
  const [menu, setMenu] = useState([]);
  const [selectedCode, setSelectedCode] = useState(null);
  const [mergeCodes, setMergeCodes] = useState([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [draftCart, setDraftCart] = useState([]);

  const [promoModalOpen, setPromoModalOpen] = useState(false);
  const [defaultPromo, setDefaultPromo] = useState({
    defaultDiscountActive: false,
    defaultDiscountLabel: '',
    defaultDiscountType: 'percent',
    defaultDiscountValue: 0,
  });

  const [receiptData, setReceiptData] = useState(null);
  const [busy, setBusy] = useState(false);

  const loadData = async () => {
    const [tRes, mRes, dRes] = await Promise.all([
      api.get('/tables'),
      api.get('/menu'),
      api.get('/tables/discount-setting'),
    ]);
    setTables(tRes.data);
    setMenu(mRes.data);
    setDefaultPromo(dRes.data);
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
  };

  const openEditModal = () => {
    setDraftCart(
      (activeTable?.items || []).map((it) => ({
        menuItemId: it.menuItem || null,
        isCustom: Boolean(it.isCustom),
        name: it.name,
        price: it.basePrice,
        addons: it.addons || [],
        quantity: it.quantity,
      })),
    );
    setMenuOpen(true);
  };

  const syncTable = async (code, nextItems) => {
    setBusy(true);
    try {
      const { data } = await api.put(`/tables/${code}/items`, {
        items: nextItems,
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

  const handleExternalQtyChange = async (item, delta) => {
    const tbl = byCode(item.fromTable);
    const updated = tbl.items
      .map((it, i) =>
        i === item.idx ? { ...it, quantity: it.quantity + delta } : it,
      )
      .filter((it) => it.quantity > 0);
    await syncTable(item.fromTable, updated);
  };

  const handleExternalRemove = async (item) => {
    const tbl = byCode(item.fromTable);
    const updated = tbl.items.filter((_, i) => i !== item.idx);
    await syncTable(item.fromTable, updated);
  };

  const handleExternalAddCustom = async (newItem) => {
    const tbl = byCode(selectedCode);
    const updated = [
      ...tbl.items,
      {
        menuItemId: null,
        isCustom: true,
        name: newItem.name,
        basePrice: newItem.basePrice,
        price: newItem.basePrice,
        addons: [],
        quantity: 1,
      },
    ];
    await syncTable(selectedCode, updated);
  };

  const handleSavePromo = async (e) => {
    e.preventDefault();
    const { data } = await api.put('/tables/discount-setting', defaultPromo);
    setDefaultPromo(data);
    setPromoModalOpen(false);
  };

  const handleBillAndMerge = async ({
    customerName,
    customerPhone,
    discount,
    discountType,
    discountValue,
    discountReason,
    paymentMethod,
    paymentBreakdown,
    sendWhatsapp,
    resetForm,
  }) => {
    setBusy(true);
    try {
      const { data } = await api.post('/tables/bill', {
        tableCodes: mergeCodes,
        customerName: customerName || 'Walk-in Guest',
        customerPhone,
        discount,
        discountType,
        discountValue,
        discountReason,
        paymentMethod,
        paymentBreakdown,
        sendWhatsapp,
      });
      setReceiptData(data);
      setSelectedCode(null);
      setMergeCodes([]);
      resetForm?.();
      await loadData();
    } catch (err) {
      alert(err.response?.data?.message || 'Billing failed');
    } finally {
      setBusy(false);
    }
  };

  const selectedData = tables.filter((t) => mergeCodes.includes(t.code));
  const combinedItems = selectedData.flatMap((t) =>
    t.items.map((it, idx) => ({
      ...it,
      fromTable: t.code,
      tableLabel: mergeCodes.length > 1 ? t.code : '',
      idx,
    })),
  );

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
      <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-3'>
        <div>
          <h1 className='text-xl sm:text-2xl font-bold text-white'>
            Table Live Tabs
          </h1>
          <p className='text-xs text-neutral-400 mt-1'>
            Tap any stool or table to add/edit drinks, merge open tabs, and
            generate one combined bill
          </p>
        </div>

        <button
          onClick={() => setPromoModalOpen(true)}
          className={`inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer shrink-0 ${
            defaultPromo.defaultDiscountActive
              ? 'bg-amber-500/15 border-amber-500 text-amber-300'
              : 'bg-[#111111] border-neutral-800 text-neutral-300 hover:text-white'
          }`}
        >
          <Tag className='w-3.5 h-3.5' />
          {defaultPromo.defaultDiscountActive
            ? `Auto: ${defaultPromo.defaultDiscountLabel || 'Special'} (${
                defaultPromo.defaultDiscountType === 'percent'
                  ? `${defaultPromo.defaultDiscountValue}%`
                  : `₹${defaultPromo.defaultDiscountValue}`
              })`
            : 'Special Day Discount'}
        </button>
      </div>

      <div className='grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-6'>
        {/* Floor Map — Mobile: T9 top, T6-T8/T3-T5 middle, S1-S4/T1-T2 bottom | Desktop: unchanged */}
        <div className='xl:col-span-7 bg-[#0F0F0F] border border-neutral-800 rounded-2xl p-4 sm:p-5'>
          <div className='flex flex-col-reverse lg:flex-row items-center justify-between gap-6 lg:gap-4 py-2 lg:py-4'>
            {/* Bottom on mobile (Left on desktop): S1-S4 left + T1-T2 right */}
            <div className='flex flex-row lg:flex-col items-start justify-between lg:justify-start gap-8 w-full max-w-[240px] lg:max-w-none lg:w-auto'>
              <div className='flex flex-col items-center lg:items-start'>
                <div className='flex flex-col lg:flex-row gap-2'>
                  {['S1', 'S2', 'S3', 'S4'].map((c) => renderSeat(c, true))}
                </div>
                <p className='text-[10px] text-neutral-500 mt-2 uppercase tracking-wider'>
                  Single Stools
                </p>
              </div>
              <div className='flex flex-col lg:flex-row gap-5 lg:pl-1'>
                {['T1', 'T2'].map((c) => renderSeat(c))}
              </div>
            </div>

            {/* Middle on mobile & desktop: T6-T8 left + T3-T5 right */}
            <div className='flex flex-row lg:flex-col-reverse justify-between lg:justify-start gap-8 lg:gap-8 w-full max-w-[240px] lg:max-w-none lg:w-auto'>
              <div className='flex flex-col lg:flex-row gap-3'>
                {['T6', 'T7', 'T8'].map((c) => renderSeat(c))}
              </div>
              <div className='flex flex-col lg:flex-row gap-3'>
                {['T3', 'T4', 'T5'].map((c) => renderSeat(c))}
              </div>
            </div>

            {/* Top on mobile (Right on desktop): T9 */}
            <div className='flex items-center justify-center'>
              {renderSeat('T9')}
            </div>
          </div>
        </div>

        {/* Active Table Panel — Reuses OrderCart */}
        <div className='xl:col-span-5 flex flex-col gap-3 min-h-[300px]'>
          {!activeTable ? (
            <div className='flex-1 bg-[#0F0F0F] border border-neutral-800 rounded-2xl p-6 flex items-center justify-center text-neutral-500 text-xs text-center'>
              Select a stool or table on the floor map.
            </div>
          ) : (
            <>
              <div className='bg-[#0F0F0F] border border-neutral-800 rounded-2xl px-4 py-3 space-y-2.5'>
                <div className='flex items-center justify-between gap-2'>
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
                    <div className='space-y-1.5 pt-2 border-t border-neutral-800/80'>
                      <label className='text-[11px] text-amber-400 font-semibold flex items-center gap-1'>
                        <Link2 className='w-3 h-3' /> Merge open table:
                      </label>
                      <div className='flex flex-wrap gap-1.5'>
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
              </div>

              <div className='flex-1'>
                <OrderCart
                  hideChannels
                  externalItems={combinedItems}
                  onExternalQtyChange={handleExternalQtyChange}
                  onExternalRemove={handleExternalRemove}
                  onExternalAddCustom={handleExternalAddCustom}
                  initialCustomerName={activeTable.customerName}
                  initialCustomerPhone={activeTable.customerPhone}
                  onCheckout={handleBillAndMerge}
                  submitting={busy}
                  checkoutLabel={
                    mergeCodes.length > 1 ? 'Merge & Bill' : 'Generate Bill'
                  }
                />
              </div>
            </>
          )}
        </div>
      </div>

      {/* Special Day Default Discount Modal */}
      {promoModalOpen && (
        <div className='fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-3'>
          <form
            onSubmit={handleSavePromo}
            className='w-full max-w-sm bg-[#111111] border border-neutral-800 rounded-2xl p-5 space-y-4'
          >
            <div className='flex items-center justify-between pb-3 border-b border-neutral-800'>
              <h3 className='text-sm font-bold text-white'>
                Special Day Default Discount
              </h3>
              <button
                type='button'
                onClick={() => setPromoModalOpen(false)}
                className='text-neutral-400 hover:text-white cursor-pointer'
              >
                <X className='w-4 h-4' />
              </button>
            </div>
            <label className='flex items-center gap-2 text-xs text-neutral-200 cursor-pointer'>
              <input
                type='checkbox'
                checked={defaultPromo.defaultDiscountActive}
                onChange={(e) =>
                  setDefaultPromo({
                    ...defaultPromo,
                    defaultDiscountActive: e.target.checked,
                  })
                }
                className='accent-amber-500'
              />
              Auto-apply this discount to every bill
            </label>
            <input
              placeholder='Label (e.g., Weekend Special)'
              value={defaultPromo.defaultDiscountLabel}
              onChange={(e) =>
                setDefaultPromo({
                  ...defaultPromo,
                  defaultDiscountLabel: e.target.value,
                })
              }
              className='w-full bg-[#171717] border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white'
            />
            <div className='grid grid-cols-2 gap-2'>
              <select
                value={defaultPromo.defaultDiscountType}
                onChange={(e) =>
                  setDefaultPromo({
                    ...defaultPromo,
                    defaultDiscountType: e.target.value,
                  })
                }
                className='bg-[#171717] border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white'
              >
                <option value='percent'>Percentage (%)</option>
                <option value='flat'>Flat Amount (₹)</option>
              </select>
              <input
                type='number'
                min='0'
                placeholder='Value'
                value={defaultPromo.defaultDiscountValue}
                onChange={(e) =>
                  setDefaultPromo({
                    ...defaultPromo,
                    defaultDiscountValue: e.target.value,
                  })
                }
                className='bg-[#171717] border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white'
              />
            </div>
            <button
              type='submit'
              className='w-full py-2.5 rounded-xl bg-white text-black font-bold text-xs cursor-pointer'
            >
              Save Default Discount
            </button>
          </form>
        </div>
      )}

      <TableMenuModal
        isOpen={menuOpen && Boolean(activeTable)}
        onClose={() => setMenuOpen(false)}
        selectedCode={selectedCode}
        menu={menu}
        draftCart={draftCart}
        setDraftCart={setDraftCart}
        onSave={handleSaveDraft}
        busy={busy}
      />

      {receiptData && (
        <ReceiptPreview
          receiptData={receiptData}
          onClose={() => setReceiptData(null)}
        />
      )}
    </div>
  );
}
