import { useState } from 'react';
import { AlertTriangle, PlusCircle, Trash2 } from 'lucide-react';
import { formatStock } from '../../utils/formatCurrency';

export default function StockTable({ ingredients, onRestock, onDelete }) {
  const [restockTarget, setRestockTarget] = useState(null);
  const [addQty, setAddQty] = useState('');
  const [addUnit, setAddUnit] = useState('g');

  const openRestock = (ing) => {
    setRestockTarget(ing);
    setAddQty('');
    setAddUnit(
      ing.baseUnit === 'g' ? 'kg' : ing.baseUnit === 'ml' ? 'L' : 'pcs',
    );
  };

  const submitRestock = async (e) => {
    e.preventDefault();
    if (!restockTarget || !addQty) return;
    await onRestock(restockTarget._id, {
      quantity: Number(addQty),
      unit: addUnit,
      mode: 'add',
    });
    setRestockTarget(null);
  };

  return (
    <div className='bg-[#0F0F0F] border border-neutral-800/90 rounded-2xl overflow-hidden'>
      <div className='overflow-x-auto'>
        <table className='w-full text-left border-collapse'>
          <thead>
            <tr className='border-b border-neutral-800 text-[11px] uppercase tracking-wider text-neutral-400 bg-[#121212] whitespace-nowrap'>
              <th className='py-3 px-3 sm:py-3.5 sm:px-5'>Ingredient</th>
              <th className='py-3 px-3 sm:py-3.5 sm:px-5'>Category</th>
              <th className='py-3 px-3 sm:py-3.5 sm:px-5'>Available Stock</th>
              <th className='py-3 px-3 sm:py-3.5 sm:px-5'>Status</th>
              <th className='py-3 px-3 sm:py-3.5 sm:px-5 text-right'>
                Actions
              </th>
            </tr>
          </thead>
          <tbody className='divide-y divide-neutral-800/60 text-sm whitespace-nowrap'>
            {ingredients.map((ing) => {
              const isLow = ing.currentStock <= ing.lowStockThreshold;
              return (
                <tr
                  key={ing._id}
                  className='hover:bg-[#141414] transition-colors'
                >
                  <td className='py-3 px-3 sm:py-3.5 sm:px-5 font-medium text-white'>
                    {ing.name}
                  </td>
                  <td className='py-3 px-3 sm:py-3.5 sm:px-5 text-neutral-400 text-xs'>
                    {ing.category}
                  </td>
                  <td className='py-3 px-3 sm:py-3.5 sm:px-5 font-mono font-semibold text-white'>
                    {formatStock(ing.currentStock, ing.baseUnit)}
                    <span className='text-[11px] text-neutral-500 ml-1.5 hidden sm:inline'>
                      ({ing.currentStock} {ing.baseUnit})
                    </span>
                  </td>
                  <td className='py-3 px-3 sm:py-3.5 sm:px-5'>
                    {isLow ? (
                      <span className='inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-medium bg-red-950/60 text-red-400 border border-red-900/50'>
                        <AlertTriangle className='w-3 h-3' /> Low Stock
                      </span>
                    ) : (
                      <span className='inline-flex items-center px-2 sm:px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-medium bg-emerald-950/40 text-emerald-400 border border-emerald-900/40'>
                        In Stock
                      </span>
                    )}
                  </td>
                  <td className='py-3 px-3 sm:py-3.5 sm:px-5 text-right space-x-1.5 sm:space-x-2'>
                    <button
                      onClick={() => openRestock(ing)}
                      className='inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs font-medium text-white cursor-pointer'
                    >
                      <PlusCircle className='w-3.5 h-3.5 text-amber-400' />{' '}
                      Restock
                    </button>
                    <button
                      onClick={() => onDelete(ing._id)}
                      className='p-1.5 rounded-lg text-neutral-500 hover:text-red-400 cursor-pointer'
                      title='Delete Ingredient'
                    >
                      <Trash2 className='w-4 h-4' />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Inline Restock Modal */}
      {restockTarget && (
        <div className='fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4'>
          <form
            onSubmit={submitRestock}
            className='w-full max-w-sm bg-[#111111] border border-neutral-800 rounded-2xl p-4 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto'
          >
            <h4 className='text-base font-bold text-white'>
              Restock: {restockTarget.name}
            </h4>
            <p className='text-xs text-neutral-400'>
              Current:{' '}
              {formatStock(restockTarget.currentStock, restockTarget.baseUnit)}
            </p>

            <div className='grid grid-cols-1 sm:grid-cols-2 gap-2.5'>
              <input
                type='number'
                step='any'
                required
                min='0.01'
                placeholder='Quantity'
                value={addQty}
                onChange={(e) => setAddQty(e.target.value)}
                className='bg-[#171717] border border-neutral-800 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none'
              />
              <select
                value={addUnit}
                onChange={(e) => setAddUnit(e.target.value)}
                className='bg-[#171717] border border-neutral-800 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none'
              >
                {restockTarget.baseUnit === 'g' && (
                  <>
                    <option value='kg'>kg</option>
                    <option value='g'>g</option>
                  </>
                )}
                {restockTarget.baseUnit === 'ml' && (
                  <>
                    <option value='L'>L</option>
                    <option value='ml'>ml</option>
                  </>
                )}
                {restockTarget.baseUnit === 'pcs' && (
                  <option value='pcs'>pcs</option>
                )}
              </select>
            </div>

            <div className='flex gap-2 pt-2'>
              <button
                type='button'
                onClick={() => setRestockTarget(null)}
                className='flex-1 py-2.5 rounded-xl bg-neutral-800 text-xs font-semibold text-neutral-300 cursor-pointer'
              >
                Cancel
              </button>
              <button
                type='submit'
                className='flex-1 py-2.5 rounded-xl bg-white text-black text-xs font-bold cursor-pointer'
              >
                Add Stock
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
