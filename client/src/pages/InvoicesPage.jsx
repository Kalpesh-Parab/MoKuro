import { useEffect, useState, useMemo } from 'react';
import { Pencil, Trash2, FileText, X, Minus, Plus, Search } from 'lucide-react';
import api from '../api/axiosInstance';
import { formatINR } from '../utils/formatCurrency';

export default function InvoicesPage() {
  const [orders, setOrders] = useState([]);
  const [editingOrder, setEditingOrder] = useState(null);
  const [saving, setSaving] = useState(false);

  // Instant real-time filters
  const [search, setSearch] = useState('');
  const [minAmount, setMinAmount] = useState('');
  const [discountOnly, setDiscountOnly] = useState(false);
  const [sortBy, setSortBy] = useState('newest'); // newest | discount_desc | total_desc | total_asc

  const loadOrders = async () => {
    const { data } = await api.get('/orders');
    setOrders(data);
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    const min = Number(minAmount) || 0;

    return orders
      .filter((o) => {
        if (q) {
          const match =
            o.orderNumber?.toLowerCase().includes(q) ||
            o.customerName?.toLowerCase().includes(q) ||
            o.customerPhone?.includes(q) ||
            o.discountReason?.toLowerCase().includes(q);
          if (!match) return false;
        }
        if (min > 0 && o.grandTotal < min) return false;
        if (discountOnly && !(o.discount > 0)) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'discount_desc')
          return (b.discount || 0) - (a.discount || 0);
        if (sortBy === 'total_desc') return b.grandTotal - a.grandTotal;
        if (sortBy === 'total_asc') return a.grandTotal - b.grandTotal;
        return new Date(b.createdAt) - new Date(a.createdAt);
      });
  }, [orders, search, minAmount, discountOnly, sortBy]);

  const handleOpenPdf = async (orderId) => {
    const res = await api.get(`/orders/${orderId}/receipt`, {
      responseType: 'blob',
    });
    window.open(URL.createObjectURL(res.data), '_blank');
  };

  const handleDelete = async (order) => {
    if (
      !window.confirm(
        `Delete invoice ${order.orderNumber} (₹${order.grandTotal})? Consumed ingredients will be restored to inventory and logged.`,
      )
    ) {
      return;
    }
    await api.delete(`/orders/${order._id}`);
    await loadOrders();
  };

  const updateEditItemQty = (index, delta) => {
    setEditingOrder((prev) => {
      const updatedItems = prev.items
        .map((it, idx) =>
          idx === index ? { ...it, quantity: it.quantity + delta } : it,
        )
        .filter((it) => it.quantity > 0);
      return { ...prev, items: updatedItems };
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingOrder || editingOrder.items.length === 0) return;
    setSaving(true);
    try {
      await api.put(`/orders/${editingOrder._id}`, {
        customerName: editingOrder.customerName,
        customerPhone: editingOrder.customerPhone,
        channel: editingOrder.channel,
        paymentMethod: editingOrder.paymentMethod,
        discount: Number(editingOrder.discount) || 0,
        discountReason: editingOrder.discountReason || '',
        items: editingOrder.items,
      });
      setEditingOrder(null);
      await loadOrders();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update invoice');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className='space-y-4 sm:space-y-6'>
      <div>
        <h1 className='text-xl sm:text-2xl font-bold text-white'>
          Invoices & Bill History
        </h1>
        <p className='text-xs text-neutral-400 mt-1'>
          Showing {filteredOrders.length} of {orders.length} invoices •
          Inventory auto-adjusts on edit/delete
        </p>
      </div>

      {/* Real-Time Filter Bar */}
      <div className='bg-[#0F0F0F] border border-neutral-800/90 rounded-2xl p-3 sm:p-4 flex flex-col lg:flex-row gap-2.5 lg:items-center'>
        <div className='relative flex-1'>
          <Search className='w-4 h-4 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2' />
          <input
            type='text'
            placeholder='Search bill no, guest, phone, or discount reason...'
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className='w-full bg-[#151515] border border-neutral-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-neutral-600'
          />
        </div>

        <div className='flex flex-wrap sm:flex-nowrap items-center gap-2'>
          <input
            type='number'
            min='0'
            placeholder='Min ₹ amount'
            value={minAmount}
            onChange={(e) => setMinAmount(e.target.value)}
            className='w-32 bg-[#151515] border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none'
          />

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className='bg-[#151515] border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none'
          >
            <option value='newest'>Sort: Newest</option>
            <option value='discount_desc'>Sort: Highest Discount</option>
            <option value='total_desc'>Sort: Highest Total</option>
            <option value='total_asc'>Sort: Lowest Total</option>
          </select>

          <button
            type='button'
            onClick={() => setDiscountOnly((v) => !v)}
            className={`px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer whitespace-nowrap ${
              discountOnly
                ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                : 'bg-[#151515] border-neutral-800 text-neutral-400 hover:text-white'
            }`}
          >
            Discounted Only
          </button>
        </div>
      </div>

      <div className='bg-[#0F0F0F] border border-neutral-800/90 rounded-2xl overflow-hidden'>
        <div className='overflow-x-auto'>
          <table className='w-full text-left border-collapse whitespace-nowrap'>
            <thead>
              <tr className='border-b border-neutral-800 text-[11px] uppercase tracking-wider text-neutral-400 bg-[#121212]'>
                <th className='py-3 px-3 sm:py-3.5 sm:px-5'>Bill No</th>
                <th className='py-3 px-3 sm:py-3.5 sm:px-5'>Date & Time</th>
                <th className='py-3 px-3 sm:py-3.5 sm:px-5'>Guest</th>
                <th className='py-3 px-3 sm:py-3.5 sm:px-5'>Items</th>
                <th className='py-3 px-3 sm:py-3.5 sm:px-5'>Discount</th>
                <th className='py-3 px-3 sm:py-3.5 sm:px-5'>Channel / Pay</th>
                <th className='py-3 px-3 sm:py-3.5 sm:px-5'>Total</th>
                <th className='py-3 px-3 sm:py-3.5 sm:px-5 text-right'>
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className='divide-y divide-neutral-800/60 text-sm'>
              {filteredOrders.map((order) => {
                const discPct =
                  order.subtotal > 0
                    ? Math.round(((order.discount || 0) / order.subtotal) * 100)
                    : 0;
                const isHighDiscount = discPct >= 50;

                return (
                  <tr key={order._id} className='hover:bg-[#141414]'>
                    <td className='py-3 px-3 sm:py-3.5 sm:px-5 font-mono font-bold text-white'>
                      {order.orderNumber}
                    </td>
                    <td className='py-3 px-3 sm:py-3.5 sm:px-5 text-xs text-neutral-400'>
                      {new Date(order.createdAt).toLocaleString('en-IN')}
                    </td>
                    <td className='py-3 px-3 sm:py-3.5 sm:px-5 text-xs'>
                      <p className='text-white font-medium'>
                        {order.customerName}
                      </p>
                      {order.customerPhone && (
                        <p className='text-neutral-500'>
                          {order.customerPhone}
                        </p>
                      )}
                    </td>
                    <td className='py-3 px-3 sm:py-3.5 sm:px-5 text-xs text-neutral-300'>
                      {order.items.map((it, i) => (
                        <div key={i}>
                          {it.name} ×{it.quantity}
                          {it.isCustom && (
                            <span className='ml-1 text-[10px] text-amber-400'>
                              (Custom)
                            </span>
                          )}
                        </div>
                      ))}
                    </td>
                    <td className='py-3 px-3 sm:py-3.5 sm:px-5 text-xs'>
                      {order.discount > 0 ? (
                        <div>
                          <span
                            className={`font-semibold ${
                              isHighDiscount ? 'text-red-400' : 'text-amber-400'
                            }`}
                          >
                            −{formatINR(order.discount)} ({discPct}%)
                          </span>
                          {order.discountReason && (
                            <p className='text-[10px] text-neutral-400 max-w-[160px] truncate'>
                              {order.discountReason}
                            </p>
                          )}
                        </div>
                      ) : (
                        <span className='text-neutral-600'>—</span>
                      )}
                    </td>
                    <td className='py-3 px-3 sm:py-3.5 sm:px-5 text-xs text-neutral-400'>
                      {order.channel} • {order.paymentMethod}
                    </td>
                    <td className='py-3 px-3 sm:py-3.5 sm:px-5 font-bold text-amber-400'>
                      {formatINR(order.grandTotal)}
                    </td>
                    <td className='py-3 px-3 sm:py-3.5 sm:px-5 text-right space-x-1.5'>
                      <button
                        onClick={() => handleOpenPdf(order._id)}
                        className='p-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 cursor-pointer'
                        title='View PDF'
                      >
                        <FileText className='w-3.5 h-3.5' />
                      </button>
                      <button
                        onClick={() =>
                          setEditingOrder(JSON.parse(JSON.stringify(order)))
                        }
                        className='p-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-amber-400 cursor-pointer'
                        title='Edit Invoice'
                      >
                        <Pencil className='w-3.5 h-3.5' />
                      </button>
                      <button
                        onClick={() => handleDelete(order)}
                        className='p-2 rounded-lg bg-neutral-800 hover:bg-red-950/60 text-red-400 cursor-pointer'
                        title='Delete Invoice'
                      >
                        <Trash2 className='w-3.5 h-3.5' />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Invoice Modal */}
      {editingOrder && (
        <div className='fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4'>
          <form
            onSubmit={handleSaveEdit}
            className='w-full max-w-lg bg-[#111111] border border-neutral-800 rounded-2xl p-4 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto'
          >
            <div className='flex items-center justify-between pb-3 border-b border-neutral-800'>
              <h3 className='text-base font-bold text-white'>
                Edit Invoice {editingOrder.orderNumber}
              </h3>
              <button
                type='button'
                onClick={() => setEditingOrder(null)}
                className='p-1 text-neutral-400 hover:text-white cursor-pointer'
              >
                <X className='w-5 h-5' />
              </button>
            </div>

            <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
              <div>
                <label className='block text-xs text-neutral-400 mb-1'>
                  Guest Name
                </label>
                <input
                  type='text'
                  value={editingOrder.customerName}
                  onChange={(e) =>
                    setEditingOrder({
                      ...editingOrder,
                      customerName: e.target.value,
                    })
                  }
                  className='w-full bg-[#171717] border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white'
                />
              </div>
              <div>
                <label className='block text-xs text-neutral-400 mb-1'>
                  Channel
                </label>
                <select
                  value={editingOrder.channel}
                  onChange={(e) =>
                    setEditingOrder({
                      ...editingOrder,
                      channel: e.target.value,
                    })
                  }
                  className='w-full bg-[#171717] border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white'
                >
                  {['Counter', 'Takeaway', 'Zomato', 'Swiggy'].map((ch) => (
                    <option key={ch} value={ch}>
                      {ch}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
              <div>
                <label className='block text-xs text-neutral-400 mb-1'>
                  Payment Method
                </label>
                <select
                  value={editingOrder.paymentMethod}
                  onChange={(e) =>
                    setEditingOrder({
                      ...editingOrder,
                      paymentMethod: e.target.value,
                    })
                  }
                  className='w-full bg-[#171717] border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white'
                >
                  {['UPI', 'Cash', 'Card', 'Split', 'Online Platform'].map(
                    (pm) => (
                      <option key={pm} value={pm}>
                        {pm}
                      </option>
                    ),
                  )}
                </select>
              </div>
              <div>
                <label className='block text-xs text-neutral-400 mb-1'>
                  Discount (₹)
                </label>
                <input
                  type='number'
                  min='0'
                  value={editingOrder.discount}
                  onChange={(e) =>
                    setEditingOrder({
                      ...editingOrder,
                      discount: e.target.value,
                    })
                  }
                  className='w-full bg-[#171717] border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white'
                />
              </div>
            </div>

            {Number(editingOrder.discount) > 0 && (
              <div>
                <label className='block text-xs text-neutral-400 mb-1'>
                  Discount Reason
                </label>
                <input
                  type='text'
                  placeholder='Why was this discount given?'
                  value={editingOrder.discountReason || ''}
                  onChange={(e) =>
                    setEditingOrder({
                      ...editingOrder,
                      discountReason: e.target.value,
                    })
                  }
                  className='w-full bg-[#171717] border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white'
                />
              </div>
            )}

            <div className='space-y-2'>
              <label className='block text-xs text-neutral-400'>
                Order Items (Stock auto-adjusts on save)
              </label>
              {editingOrder.items.map((it, idx) => (
                <div
                  key={idx}
                  className='flex items-center justify-between gap-2 bg-[#171717] border border-neutral-800 rounded-xl px-3 py-2 text-xs'
                >
                  <span className='text-white font-medium truncate'>
                    {it.name}
                  </span>
                  <div className='flex items-center gap-2 shrink-0'>
                    <button
                      type='button'
                      onClick={() => updateEditItemQty(idx, -1)}
                      className='w-6 h-6 rounded bg-neutral-800 flex items-center justify-center cursor-pointer'
                    >
                      <Minus className='w-3 h-3' />
                    </button>
                    <span className='font-bold w-4 text-center'>
                      {it.quantity}
                    </span>
                    <button
                      type='button'
                      onClick={() => updateEditItemQty(idx, 1)}
                      className='w-6 h-6 rounded bg-neutral-800 flex items-center justify-center cursor-pointer'
                    >
                      <Plus className='w-3 h-3' />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <button
              type='submit'
              disabled={saving || editingOrder.items.length === 0}
              className='w-full py-3 rounded-xl bg-white text-black font-bold text-xs hover:bg-neutral-200 cursor-pointer disabled:opacity-40'
            >
              {saving ? 'Updating Bill & Stock...' : 'Save Changes'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
