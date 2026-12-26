import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import RecipeBuilder from './RecipeBuilder';

const MENU_CATEGORIES = [
  'Matcha',
  'Tsumetai Kohi (Iced Coffee)',
  'Hotto Kohi (Hot Coffee)',
  'Bakery & Food',
];

export default function MenuFormModal({
  isOpen,
  onClose,
  onSave,
  editingItem,
  ingredients,
}) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Hotto Kohi (Hot Coffee)');
  const [price, setPrice] = useState('');
  const [allowFlavourAddons, setAllowFlavourAddons] = useState(true);
  const [recipe, setRecipe] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editingItem) {
      setName(editingItem.name);
      setCategory(editingItem.category);
      setPrice(editingItem.price);
      setAllowFlavourAddons(editingItem.allowFlavourAddons);
      setRecipe(
        editingItem.recipe.map((r) => ({
          ingredient: r.ingredient?._id || r.ingredient,
          quantityRequired: r.quantityRequired,
        })),
      );
    } else {
      setName('');
      setCategory('Hotto Kohi (Hot Coffee)');
      setPrice('');
      setAllowFlavourAddons(true);
      setRecipe([]);
    }
  }, [editingItem, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(
        {
          name,
          category,
          price: Number(price),
          allowFlavourAddons,
          recipe: recipe.map((r) => ({
            ingredient: r.ingredient?._id || r.ingredient,
            quantityRequired: Number(r.quantityRequired),
          })),
        },
        editingItem?._id,
      );
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className='fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4'>
      <div className='w-full max-w-lg bg-[#111111] border border-neutral-800 rounded-2xl p-4 sm:p-6 max-h-[90vh] overflow-y-auto'>
        <div className='flex items-center justify-between gap-2 pb-3 sm:pb-4 border-b border-neutral-800'>
          <h3 className='text-base sm:text-lg font-bold text-white'>
            {editingItem ? 'Edit Menu Item & Recipe' : 'Add New Menu Item'}
          </h3>
          <button
            onClick={onClose}
            className='p-1.5 text-neutral-400 hover:text-white cursor-pointer shrink-0'
          >
            <X className='w-5 h-5' />
          </button>
        </div>

        <form onSubmit={handleSubmit} className='space-y-4 mt-4'>
          <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
            <div>
              <label className='block text-xs text-neutral-400 mb-1'>
                Item Name
              </label>
              <input
                type='text'
                required
                placeholder='e.g., Belgian Waffle'
                value={name}
                onChange={(e) => setName(e.target.value)}
                className='w-full bg-[#171717] border border-neutral-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none'
              />
            </div>

            <div>
              <label className='block text-xs text-neutral-400 mb-1'>
                Price (₹)
              </label>
              <input
                type='number'
                required
                min='0'
                placeholder='e.g., 180'
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className='w-full bg-[#171717] border border-neutral-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none'
              />
            </div>
          </div>

          <div>
            <label className='block text-xs text-neutral-400 mb-1'>
              Menu Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className='w-full bg-[#171717] border border-neutral-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none'
            >
              {MENU_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <label className='flex items-start sm:items-center gap-2 text-xs text-neutral-300 cursor-pointer'>
            <input
              type='checkbox'
              checked={allowFlavourAddons}
              onChange={(e) => setAllowFlavourAddons(e.target.checked)}
              className='accent-amber-500 mt-0.5 sm:mt-0 shrink-0'
            />
            <span>
              Allow +₹40 Flavour Add-ons (Vanilla, Hazelnut, Caramel, Irish,
              Tiramisu)
            </span>
          </label>

          <RecipeBuilder
            ingredients={ingredients}
            recipe={recipe}
            setRecipe={setRecipe}
          />

          <button
            type='submit'
            disabled={saving}
            className='w-full bg-white text-black font-semibold py-3 rounded-xl hover:bg-neutral-200 transition-colors cursor-pointer'
          >
            {saving
              ? 'Saving...'
              : editingItem
                ? 'Update Menu Item'
                : 'Create Menu Item'}
          </button>
        </form>
      </div>
    </div>
  );
}
