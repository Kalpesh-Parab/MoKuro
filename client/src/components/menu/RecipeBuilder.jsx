import { Plus, Trash2 } from 'lucide-react';

export default function RecipeBuilder({ ingredients, recipe, setRecipe }) {
  const addRow = () => {
    if (ingredients.length === 0) return;
    setRecipe([
      ...recipe,
      { ingredient: ingredients[0]._id, quantityRequired: 10 },
    ]);
  };

  const updateRow = (index, field, value) => {
    const updated = recipe.map((row, idx) =>
      idx === index ? { ...row, [field]: value } : row,
    );
    setRecipe(updated);
  };

  const removeRow = (index) => {
    setRecipe(recipe.filter((_, idx) => idx !== index));
  };

  return (
    <div className='space-y-2.5'>
      <div className='flex items-center justify-between gap-2'>
        <label className='text-xs font-medium text-neutral-300'>
          Recipe Ingredients (Per 1 item sold)
        </label>
        <button
          type='button'
          onClick={addRow}
          className='inline-flex items-center gap-1 text-xs font-semibold text-amber-400 hover:text-amber-300 cursor-pointer shrink-0'
        >
          <Plus className='w-3.5 h-3.5' /> Add Ingredient
        </button>
      </div>

      {recipe.length === 0 ? (
        <p className='text-xs text-neutral-500 bg-[#151515] border border-dashed border-neutral-800 rounded-xl p-3'>
          No ingredients linked yet. Add coffee beans, milk, matcha, or
          packaging.
        </p>
      ) : (
        <div className='space-y-2 max-h-48 overflow-y-auto pr-1'>
          {recipe.map((row, index) => {
            const selectedIng = ingredients.find(
              (i) => i._id === (row.ingredient?._id || row.ingredient),
            );
            return (
              <div
                key={index}
                className='flex flex-col sm:flex-row sm:items-center gap-2 bg-[#151515] sm:bg-transparent p-2.5 sm:p-0 rounded-xl border border-neutral-800/70 sm:border-0'
              >
                <select
                  value={row.ingredient?._id || row.ingredient}
                  onChange={(e) =>
                    updateRow(index, 'ingredient', e.target.value)
                  }
                  className='w-full sm:flex-1 bg-[#171717] border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none'
                >
                  {ingredients.map((ing) => (
                    <option key={ing._id} value={ing._id}>
                      {ing.name} ({ing.baseUnit})
                    </option>
                  ))}
                </select>

                <div className='flex items-center gap-2'>
                  <div className='relative flex-1 sm:w-28 sm:flex-none'>
                    <input
                      type='number'
                      min='1'
                      required
                      value={row.quantityRequired}
                      onChange={(e) =>
                        updateRow(
                          index,
                          'quantityRequired',
                          Number(e.target.value),
                        )
                      }
                      className='w-full bg-[#171717] border border-neutral-800 rounded-xl pl-3 pr-8 py-2 text-xs text-white focus:outline-none'
                    />
                    <span className='absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] text-neutral-500'>
                      {selectedIng?.baseUnit || 'g'}
                    </span>
                  </div>

                  <button
                    type='button'
                    onClick={() => removeRow(index)}
                    className='p-2 text-neutral-500 hover:text-red-400 cursor-pointer shrink-0'
                  >
                    <Trash2 className='w-4 h-4' />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
