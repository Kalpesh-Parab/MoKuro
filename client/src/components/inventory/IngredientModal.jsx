import { useState } from 'react';
import { X } from 'lucide-react';

const CATEGORIES = [
  'Coffee & Tea',
  'Dairy & Alternatives',
  'Syrups & Sauces',
  'Packaging',
  'Bakery & Food',
  'Other',
];

export default function IngredientModal({ isOpen, onClose, onSave }) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Coffee & Tea');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('kg');
  const [lowStockThreshold, setLowStockThreshold] = useState('');
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        name,
        category,
        quantity: Number(quantity),
        unit,
        lowStockThreshold: Number(lowStockThreshold) || 0,
      });
      setName('');
      setQuantity('');
      setLowStockThreshold('');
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
            Add New Raw Material
          </h3>
          <button
            onClick={onClose}
            className='p-1.5 rounded-lg text-neutral-400 hover:text-white cursor-pointer'
          >
            <X className='w-5 h-5' />
          </button>
        </div>

        <form onSubmit={handleSubmit} className='space-y-4 mt-4'>
          <div>
            <label className='block text-xs text-neutral-400 mb-1'>
              Item Name
            </label>
            <input
              type='text'
              required
              placeholder='e.g., Oat Milk, Whipping Cream, Sugar'
              value={name}
              onChange={(e) => setName(e.target.value)}
              className='w-full bg-[#171717] border border-neutral-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-neutral-600'
            />
          </div>

          <div>
            <label className='block text-xs text-neutral-400 mb-1'>
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className='w-full bg-[#171717] border border-neutral-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none'
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
            <div>
              <label className='block text-xs text-neutral-400 mb-1'>
                Opening Stock
              </label>
              <input
                type='number'
                step='any'
                required
                min='0'
                placeholder='e.g., 5'
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className='w-full bg-[#171717] border border-neutral-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none'
              />
            </div>

            <div>
              <label className='block text-xs text-neutral-400 mb-1'>
                Unit
              </label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className='w-full bg-[#171717] border border-neutral-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none'
              >
                <option value='kg'>Kilograms (kg)</option>
                <option value='g'>Grams (g)</option>
                <option value='L'>Liters (L)</option>
                <option value='ml'>Milliliters (ml)</option>
                <option value='pcs'>Pieces (pcs)</option>
              </select>
            </div>
          </div>

          <div>
            <label className='block text-xs text-neutral-400 mb-1'>
              Low-Stock Alert Threshold (in {unit})
            </label>
            <input
              type='number'
              step='any'
              min='0'
              placeholder={
                unit === 'kg' || unit === 'L' ? 'e.g., 1' : 'e.g., 200'
              }
              value={lowStockThreshold}
              onChange={(e) => setLowStockThreshold(e.target.value)}
              className='w-full bg-[#171717] border border-neutral-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none'
            />
          </div>

          <button
            type='submit'
            disabled={saving}
            className='w-full bg-white text-black font-semibold py-3 rounded-xl hover:bg-neutral-200 transition-colors cursor-pointer mt-2'
          >
            {saving ? 'Saving...' : 'Save to Inventory'}
          </button>
        </form>
      </div>
    </div>
  );
}
