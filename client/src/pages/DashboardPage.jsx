import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import api from '../api/axiosInstance';
import { formatINR } from '../utils/formatCurrency';
import KpiCards from '../components/dashboard/KpiCards';
import SalesExpenseChart from '../components/dashboard/SalesExpenseChart';
import ExpenseModal from '../components/dashboard/ExpenseModal';

const FILTERS = [
  { id: 'daily', label: 'Today' },
  { id: 'weekly', label: 'Last 7 Days' },
  { id: 'monthly', label: 'This Month' },
  { id: 'annually', label: 'This Year' },
  { id: 'custom', label: 'Custom' },
];

export default function DashboardPage() {
  const [filter, setFilter] = useState('daily');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [data, setData] = useState(null);
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);

  const loadAnalytics = async () => {
    const params = { filter };
    if (filter === 'custom' && startDate && endDate) {
      params.startDate = startDate;
      params.endDate = endDate;
    }
    const res = await api.get('/analytics', { params });
    setData(res.data);
  };

  useEffect(() => {
    if (filter !== 'custom' || (startDate && endDate)) {
      loadAnalytics();
    }
  }, [filter, startDate, endDate]);

  const handleAddExpense = async (payload) => {
    await api.post('/expenses', payload);
    await loadAnalytics();
  };

  const handleDeleteExpense = async (id) => {
    if (!window.confirm('Delete this expense entry?')) return;
    await api.delete(`/expenses/${id}`);
    await loadAnalytics();
  };

  return (
    <div className='space-y-5 sm:space-y-6'>
      {/* Top Bar + Date Range Filters */}
      <div className='flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4'>
        <div>
          <h1 className='text-xl sm:text-2xl font-bold text-white'>
            Sales & Expenses
          </h1>
          <p className='text-xs text-neutral-400 mt-1'>
            Real-time financial overview across Counter, Takeaway, Zomato &
            Swiggy
          </p>
        </div>

        <div className='flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2'>
          <div className='flex bg-[#0F0F0F] border border-neutral-800 p-1 rounded-xl overflow-x-auto max-w-full'>
            {FILTERS.map((f) => (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  filter === f.id
                    ? 'bg-white text-black'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {filter === 'custom' && (
            <div className='flex items-center gap-2 flex-wrap'>
              <input
                type='date'
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className='flex-1 sm:flex-none bg-[#111111] border border-neutral-800 rounded-xl px-3 py-1.5 text-xs text-white'
              />
              <span className='text-neutral-500 text-xs'>to</span>
              <input
                type='date'
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className='flex-1 sm:flex-none bg-[#111111] border border-neutral-800 rounded-xl px-3 py-1.5 text-xs text-white'
              />
            </div>
          )}

          <button
            onClick={() => setExpenseModalOpen(true)}
            className='inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs cursor-pointer shrink-0 self-start sm:self-auto'
          >
            <Plus className='w-4 h-4' /> Add Expense
          </button>
        </div>
      </div>

      {/* KPIs */}
      <KpiCards summary={data?.summary} />

      {/* Chart + Channel & Top Items */}
      <div className='grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-6'>
        <div className='xl:col-span-8 min-w-0'>
          <SalesExpenseChart trend={data?.trend} />
        </div>

        <div className='xl:col-span-4 space-y-4'>
          <div className='bg-[#0F0F0F] border border-neutral-800/90 rounded-2xl p-4 sm:p-5'>
            <h3 className='text-sm font-bold text-white mb-3'>
              Sales by Channel
            </h3>
            <div className='space-y-2.5 text-xs'>
              {['Counter', 'Takeaway', 'Zomato', 'Swiggy'].map((ch) => (
                <div key={ch} className='flex items-center justify-between'>
                  <span className='text-neutral-400'>{ch}</span>
                  <span className='font-semibold text-white'>
                    {formatINR(data?.channelStats?.[ch] || 0)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Payment Breakdown Card (unpacks Split orders) */}
          <div className='bg-[#0F0F0F] border border-neutral-800/90 rounded-2xl p-4 sm:p-5'>
            <h3 className='text-sm font-bold text-white mb-3'>
              Payment Breakdown
            </h3>
            <div className='space-y-2 text-xs'>
              {['UPI', 'Cash', 'Card', 'Online Platform'].map((pm) => (
                <div key={pm} className='flex items-center justify-between'>
                  <span className='text-neutral-400'>
                    {pm === 'Online Platform' ? 'Online' : pm}
                  </span>
                  <span className='font-semibold text-white'>
                    {formatINR(data?.paymentStats?.[pm] || 0)}
                  </span>
                </div>
              ))}
              <div className='pt-2 mt-2 border-t border-neutral-800 flex items-center justify-between'>
                <span className='text-amber-400 font-medium'>
                  Discounts ({data?.summary?.discountedOrdersCount || 0} bills)
                </span>
                <span className='font-bold text-amber-400'>
                  −{formatINR(data?.summary?.totalDiscounts || 0)}
                </span>
              </div>
            </div>
          </div>

          <div className='bg-[#0F0F0F] border border-neutral-800/90 rounded-2xl p-4 sm:p-5'>
            <h3 className='text-sm font-bold text-white mb-3'>
              Top Selling Drinks
            </h3>
            {data?.topItems?.length ? (
              <div className='space-y-2 text-xs'>
                {data.topItems.map((it) => (
                  <div
                    key={it.name}
                    className='flex items-center justify-between gap-2'
                  >
                    <span className='text-neutral-300 truncate'>{it.name}</span>
                    <span className='px-2 py-0.5 rounded bg-neutral-800 text-amber-400 font-semibold shrink-0'>
                      {it.count} sold
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className='text-xs text-neutral-500'>
                No sales in selected range.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* High Discount Alert (50%+ Off) */}
      {data?.highDiscountOrders?.length > 0 && (
        <div className='bg-red-950/20 border border-red-900/60 rounded-2xl p-4 sm:p-5 space-y-2.5'>
          <h3 className='text-sm font-bold text-red-400'>
            High Discount Alert (50%+ Off • {data.highDiscountOrders.length})
          </h3>
          <div className='space-y-2 text-xs'>
            {data.highDiscountOrders.map((o) => {
              const pct = Math.round(((o.discount || 0) / o.subtotal) * 100);
              return (
                <div
                  key={o._id}
                  className='flex items-center justify-between gap-3 p-3 rounded-xl bg-[#151515] border border-red-900/40'
                >
                  <div className='min-w-0'>
                    <p className='font-semibold text-white truncate'>
                      {o.orderNumber} • {o.customerName}
                    </p>
                    <p className='text-[11px] text-red-300 truncate'>
                      {pct}% off (−{formatINR(o.discount)})
                      {o.discountReason
                        ? ` • ${o.discountReason}`
                        : ' • No reason logged'}
                    </p>
                  </div>
                  <span className='font-bold text-white shrink-0'>
                    {formatINR(o.grandTotal)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Recent Orders & Recent Expenses */}
      <div className='grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6'>
        <div className='bg-[#0F0F0F] border border-neutral-800/90 rounded-2xl p-4 sm:p-5'>
          <h3 className='text-sm font-bold text-white mb-3'>Recent Bills</h3>
          <div className='space-y-2.5 text-xs'>
            {data?.recentOrders?.length ? (
              data.recentOrders.map((o) => (
                <div
                  key={o._id}
                  className='flex items-center justify-between gap-3 p-3 rounded-xl bg-[#151515] border border-neutral-800/60'
                >
                  <div className='min-w-0'>
                    <p className='font-semibold text-white truncate'>
                      {o.orderNumber} • {o.customerName}
                    </p>
                    <p className='text-neutral-500 text-[11px] truncate'>
                      {o.channel} • {o.paymentMethod} •{' '}
                      {new Date(o.createdAt).toLocaleTimeString('en-IN', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                    {o.discount > 0 && (
                      <p className='text-[10px] text-amber-400/90 mt-0.5 truncate'>
                        Discount −{formatINR(o.discount)}
                        {o.discountReason ? ` • ${o.discountReason}` : ''}
                      </p>
                    )}
                  </div>
                  <span className='font-bold text-emerald-400 shrink-0'>
                    {formatINR(o.grandTotal)}
                  </span>
                </div>
              ))
            ) : (
              <p className='text-neutral-500'>No orders yet.</p>
            )}
          </div>
        </div>

        <div className='bg-[#0F0F0F] border border-neutral-800/90 rounded-2xl p-4 sm:p-5'>
          <h3 className='text-sm font-bold text-white mb-3'>Recent Expenses</h3>
          <div className='space-y-2.5 text-xs'>
            {data?.recentExpenses?.length ? (
              data.recentExpenses.map((ex) => (
                <div
                  key={ex._id}
                  className='flex items-center justify-between gap-3 p-3 rounded-xl bg-[#151515] border border-neutral-800/60'
                >
                  <div className='min-w-0'>
                    <p className='font-semibold text-white truncate'>
                      {ex.title}
                    </p>
                    <p className='text-neutral-500 text-[11px] truncate'>
                      {ex.category} •{' '}
                      {new Date(ex.date).toLocaleDateString('en-IN')}
                    </p>
                  </div>
                  <div className='flex items-center gap-2.5 shrink-0'>
                    <span className='font-bold text-red-400'>
                      -{formatINR(ex.amount)}
                    </span>
                    <button
                      onClick={() => handleDeleteExpense(ex._id)}
                      className='text-neutral-500 hover:text-red-400 cursor-pointer'
                    >
                      <Trash2 className='w-3.5 h-3.5' />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <p className='text-neutral-500'>
                No expenses logged in this period.
              </p>
            )}
          </div>
        </div>
      </div>

      <ExpenseModal
        isOpen={expenseModalOpen}
        onClose={() => setExpenseModalOpen(false)}
        onSave={handleAddExpense}
      />
    </div>
  );
}