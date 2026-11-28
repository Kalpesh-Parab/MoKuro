import { useEffect, useState } from 'react';
import { X, Check } from 'lucide-react';
import { formatINR } from '../../utils/formatCurrency';

export default function AddonModal({ item, addons, onClose, onConfirm }) {
  const [selectedIds, setSelectedIds] = useState([]);

  // Reset selected flavours whenever modal opens for a new coffee
  useEffect(() => {
    setSelectedIds([]);
  }, [item]);

  if (!item) return null;

  const toggleAddon = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const selectedAddons = addons.filter((a) => selectedIds.includes(a._id));
  const total =
    item.price + selectedAddons.reduce((sum, a) => sum + a.price, 0);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#111111] border border-neutral-800 rounded-2xl p-6">
        <div className="flex items-center justify-between pb-4 border-b border-neutral-800">
          <div>
            <h3 className="text-lg font-bold text-white">{item.name}</h3>
            <p className="text-xs text-neutral-400">
              Base Price: {formatINR(item.price)} • Select optional flavours
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="py-4 space-y-2">
          {addons.map((addon) => {
            const checked = selectedIds.includes(addon._id);
            const outOfSyrup =
              addon.ingredient &&
              addon.ingredient.currentStock < addon.quantityRequired;

            return (
              <button
                key={addon._id}
                disabled={outOfSyrup}
                onClick={() => toggleAddon(addon._id)}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-sm transition-all ${
                  outOfSyrup
                    ? 'bg-neutral-950 border-neutral-900 opacity-40 cursor-not-allowed'
                    : checked
                    ? 'bg-amber-500/15 border-amber-500 text-white cursor-pointer'
                    : 'bg-[#171717] border-neutral-800 text-neutral-300 hover:border-neutral-700 cursor-pointer'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`w-4 h-4 rounded flex items-center justify-center border ${
                      checked
                        ? 'bg-amber-500 border-amber-500 text-black'
                        : 'border-neutral-600'
                    }`}
                  >
                    {checked && <Check className="w-3 h-3 stroke-[3]" />}
                  </span>
                  <span className="font-medium">{addon.name}</span>
                  {outOfSyrup && (
                    <span className="text-[10px] text-red-400">(Out of stock)</span>
                  )}
                </div>
                <span className="font-semibold text-amber-400">
                  +{formatINR(addon.price)}
                </span>
              </button>
            );
          })}
        </div>

        <div className="pt-4 border-t border-neutral-800 flex items-center justify-between gap-3">
          <div>
            <span className="text-xs text-neutral-400 block">Item Total</span>
            <span className="text-xl font-bold text-white">{formatINR(total)}</span>
          </div>
          <button
            onClick={() => onConfirm(item, selectedAddons)}
            className="px-6 py-3 rounded-xl bg-white text-black font-semibold text-sm hover:bg-neutral-200 transition-colors cursor-pointer"
          >
            Add to Bill
          </button>
        </div>
      </div>
    </div>
  );
}