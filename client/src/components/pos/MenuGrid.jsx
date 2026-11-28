import { AlertCircle, Plus } from 'lucide-react';
import { formatINR } from '../../utils/formatCurrency';

export default function MenuGrid({ items, activeCategory, onSelectItem }) {
  const filtered =
    activeCategory === 'All'
      ? items
      : items.filter((item) => item.category === activeCategory);

  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5">
      {filtered.map((item) => {
        const disabled = !item.isAvailable;

        return (
          <button
            key={item._id}
            disabled={disabled}
            onClick={() => onSelectItem(item)}
            className={`text-left p-4 rounded-2xl border transition-all flex flex-col justify-between min-h-[128px] ${
              disabled
                ? 'bg-[#0B0B0B] border-neutral-900 opacity-45 cursor-not-allowed'
                : 'bg-[#111111] border-neutral-800/90 hover:border-neutral-600 hover:bg-[#161616] cursor-pointer active:scale-[0.99]'
            }`}
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <span className="text-[11px] uppercase tracking-wider text-neutral-500 font-medium">
                  {item.category.split(' ')[0]}
                </span>
                {disabled ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-red-950/60 text-red-400 border border-red-900/50">
                    <AlertCircle className="w-3 h-3" /> Out of Stock
                  </span>
                ) : (
                  <span className="w-6 h-6 rounded-lg bg-neutral-800/80 flex items-center justify-center text-neutral-300">
                    <Plus className="w-3.5 h-3.5" />
                  </span>
                )}
              </div>

              <h3 className="text-base font-semibold text-white mt-1.5 leading-snug">
                {item.name}
              </h3>

              {disabled && item.missingIngredients?.length > 0 && (
                <p className="text-[11px] text-red-400/90 mt-1">
                  Low: {item.missingIngredients.join(', ')}
                </p>
              )}
            </div>

            <div className="mt-3 pt-2 border-t border-neutral-800/60 flex items-center justify-between">
              <span className="text-sm font-bold text-amber-400">
                {formatINR(item.price)}
              </span>
              {item.allowFlavourAddons && !disabled && (
                <span className="text-[11px] text-neutral-500">+ Flavours</span>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}