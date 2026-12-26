import { useState } from 'react';
import { X } from 'lucide-react';

const EXPENSE_CATEGORIES = [
  'Inventory Restock',
  'Rent & Utilities',
  'Staff Salary',
  'Equipment & Maintenance',
  'Marketing',
  'Other',
];

export default function ExpenseModal({ isOpen, onClose, onSave }) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Inventory Restock');
  const [amount, setAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState('UPI');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        title,
        category,
        amount: Number(amount),
        paymentMode,
        date,
        notes,
      });
      setTitle('');
      setAmount('');
      setNotes('');
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className='fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4'>
      <div className='w-full max-w-md bg-[#111111] border border-neutral-800 rounded-2xl p-4 sm:p-6 max-h-[90vh] overflow-y-auto'>
        <div className='flex items-center justify-between pb-3 sm:pb-4 border-b border-neutral-800'>
          <h3 className='text-base sm:text-lg font-bold text-white'>
            Record Cafe Expense
          </h3>
          <button
            onClick={onClose}
            className='p-1.5 text-neutral-400 hover:text-white cursor-pointer'
          >
            <X className='w-5 h-5' />
          </button>
        </div>

        <form onSubmit={handleSubmit} className='space-y-4 mt-4'>
          <div>
            <label className='block text-xs text-neutral-400 mb-1'>
              Expense Title
            </label>
            <input
              type='text'
              required
              placeholder='e.g., 10L Full Cream Milk Purchase'
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className='w-full bg-[#171717] border border-neutral-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none'
            />
          </div>

          <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
            <div>
              <label className='block text-xs text-neutral-400 mb-1'>
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className='w-full bg-[#171717] border border-neutral-800 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none'
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className='block text-xs text-neutral-400 mb-1'>
                Amount (₹)
              </label>
              <input
                type='number'
                required
                min='1'
                placeholder='e.g., 650'
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className='w-full bg-[#171717] border border-neutral-800 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none'
              />
            </div>
          </div>

          <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
            <div>
              <label className='block text-xs text-neutral-400 mb-1'>
                Payment Mode
              </label>
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value)}
                className='w-full bg-[#171717] border border-neutral-800 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none'
              >
                <option value='UPI'>UPI</option>
                <option value='Cash'>Cash</option>
                <option value='Bank Transfer'>Bank Transfer</option>
              </select>
            </div>

            <div>
              <label className='block text-xs text-neutral-400 mb-1'>
                Date
              </label>
              <input
                type='date'
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className='w-full bg-[#171717] border border-neutral-800 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none'
              />
            </div>
          </div>

          <div>
            <label className='block text-xs text-neutral-400 mb-1'>
              Notes (Optional)
            </label>
            <input
              type='text'
              placeholder='Vendor name or invoice note'
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className='w-full bg-[#171717] border border-neutral-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none'
            />
          </div>

          <button
            type='submit'
            disabled={saving}
            className='w-full bg-white text-black font-semibold py-3 rounded-xl hover:bg-neutral-200 cursor-pointer'
          >
            {saving ? 'Saving...' : 'Save Expense'}
          </button>
        </form>
      </div>
    </div>
  );
}
