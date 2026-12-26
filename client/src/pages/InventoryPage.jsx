import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import api from '../api/axiosInstance';
import StockTable from '../components/inventory/StockTable';
import IngredientModal from '../components/inventory/IngredientModal';

export default function InventoryPage() {
  const [ingredients, setIngredients] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadInventory = async () => {
    try {
      const { data } = await api.get('/inventory');
      setIngredients(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInventory();
  }, []);

  const handleCreate = async (payload) => {
    await api.post('/inventory', payload);
    await loadInventory();
  };

  const handleRestock = async (id, payload) => {
    await api.patch(`/inventory/${id}/restock`, payload);
    await loadInventory();
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this raw material from inventory?')) return;
    await api.delete(`/inventory/${id}`);
    await loadInventory();
  };

  const lowCount = ingredients.filter(
    (i) => i.currentStock <= i.lowStockThreshold,
  ).length;

  return (
    <div className='space-y-4 sm:space-y-6'>
      <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4'>
        <div>
          <h1 className='text-xl sm:text-2xl font-bold text-white'>
            Raw Inventory
          </h1>
          <p className='text-xs text-neutral-400 mt-1'>
            Auto-deducted per order recipe •{' '}
            <span
              className={
                lowCount > 0 ? 'text-red-400 font-semibold' : 'text-emerald-400'
              }
            >
              {lowCount} low-stock alert{lowCount === 1 ? '' : 's'}
            </span>
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className='inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white text-black font-semibold text-sm hover:bg-neutral-200 transition-colors cursor-pointer w-full sm:w-auto'
        >
          <Plus className='w-4 h-4' /> Add Ingredient
        </button>
      </div>

      {loading ? (
        <div className='text-sm text-neutral-500'>Loading inventory...</div>
      ) : (
        <StockTable
          ingredients={ingredients}
          onRestock={handleRestock}
          onDelete={handleDelete}
        />
      )}

      <IngredientModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleCreate}
      />
    </div>
  );
}
