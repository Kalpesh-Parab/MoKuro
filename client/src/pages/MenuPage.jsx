import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, CheckCircle2, XCircle } from 'lucide-react';
import api from '../api/axiosInstance';
import { formatINR } from '../utils/formatCurrency';
import MenuFormModal from '../components/menu/MenuFormModal';

export default function MenuPage() {
  const [menuItems, setMenuItems] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  const loadData = async () => {
    const [menuRes, ingRes] = await Promise.all([
      api.get('/menu'),
      api.get('/inventory'),
    ]);
    setMenuItems(menuRes.data);
    setIngredients(ingRes.data);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSave = async (payload, id) => {
    if (id) {
      await api.put(`/menu/${id}`, payload);
    } else {
      await api.post('/menu', payload);
    }
    await loadData();
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this item from Mo-Kuro menu?')) return;
    await api.delete(`/menu/${id}`);
    await loadData();
  };

  return (
    <div className='space-y-4 sm:space-y-6'>
      <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4'>
        <div>
          <h1 className='text-xl sm:text-2xl font-bold text-white'>
            Menu & Recipe Mapping
          </h1>
          <p className='text-xs text-neutral-400 mt-1'>
            Edit prices (including Matcha), add Cookies/Waffles/Sandwiches, or
            adjust recipes
          </p>
        </div>

        <button
          onClick={() => {
            setEditingItem(null);
            setModalOpen(true);
          }}
          className='inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white text-black font-semibold text-sm hover:bg-neutral-200 cursor-pointer w-full sm:w-auto'
        >
          <Plus className='w-4 h-4' /> Add Menu Item
        </button>
      </div>

      <div className='grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4'>
        {menuItems.map((item) => (
          <div
            key={item._id}
            className='bg-[#0F0F0F] border border-neutral-800/90 rounded-2xl p-4 sm:p-5 flex flex-col justify-between'
          >
            <div>
              <div className='flex items-start justify-between gap-2'>
                <span className='text-[11px] uppercase tracking-wider text-neutral-500 truncate'>
                  {item.category}
                </span>
                {item.isAvailable ? (
                  <span className='inline-flex items-center gap-1 text-[11px] text-emerald-400 shrink-0'>
                    <CheckCircle2 className='w-3.5 h-3.5' /> Ready
                  </span>
                ) : (
                  <span className='inline-flex items-center gap-1 text-[11px] text-red-400 shrink-0'>
                    <XCircle className='w-3.5 h-3.5' /> Low Stock
                  </span>
                )}
              </div>

              <div className='flex items-baseline justify-between gap-2 mt-1.5'>
                <h3 className='text-base font-bold text-white truncate'>
                  {item.name}
                </h3>
                <span className='text-base font-bold text-amber-400 shrink-0'>
                  {formatINR(item.price)}
                </span>
              </div>

              <div className='mt-3 pt-3 border-t border-neutral-800/70 space-y-1'>
                <p className='text-[11px] font-medium text-neutral-400'>
                  Recipe Deduction:
                </p>
                {item.recipe.length === 0 ? (
                  <p className='text-xs text-neutral-600'>
                    No ingredients linked
                  </p>
                ) : (
                  <div className='flex flex-wrap gap-1.5 pt-1'>
                    {item.recipe.map((r, i) => (
                      <span
                        key={i}
                        className='text-[11px] px-2 py-0.5 rounded-md bg-[#171717] border border-neutral-800 text-neutral-300'
                      >
                        {r.ingredient?.name || 'Item'}: {r.quantityRequired}
                        {r.ingredient?.baseUnit || ''}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className='mt-4 pt-3 border-t border-neutral-800/70 flex justify-end gap-2'>
              <button
                onClick={() => {
                  setEditingItem(item);
                  setModalOpen(true);
                }}
                className='inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs font-medium text-white cursor-pointer'
              >
                <Pencil className='w-3.5 h-3.5' /> Edit
              </button>
              <button
                onClick={() => handleDelete(item._id)}
                className='p-1.5 rounded-lg text-neutral-500 hover:text-red-400 cursor-pointer'
              >
                <Trash2 className='w-4 h-4' />
              </button>
            </div>
          </div>
        ))}
      </div>

      <MenuFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
        editingItem={editingItem}
        ingredients={ingredients}
      />
    </div>
  );
}
