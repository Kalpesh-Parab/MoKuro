// Converts display units (kg, L, pcs) into smallest atomic base units (g, ml, pcs)
export const toBaseUnit = (quantity, displayUnit) => {
  const qty = Number(quantity) || 0;
  switch (displayUnit) {
    case 'kg':
      return { baseQuantity: Math.round(qty * 1000), baseUnit: 'g' };
    case 'g':
      return { baseQuantity: Math.round(qty), baseUnit: 'g' };
    case 'L':
      return { baseQuantity: Math.round(qty * 1000), baseUnit: 'ml' };
    case 'ml':
      return { baseQuantity: Math.round(qty), baseUnit: 'ml' };
    default:
      return { baseQuantity: Math.round(qty), baseUnit: 'pcs' };
  }
};

export const formatStockDisplay = (baseQuantity, baseUnit) => {
  if (baseUnit === 'g' && baseQuantity >= 1000) {
    return `${(baseQuantity / 1000).toFixed(2).replace(/\.00$/, '')} kg`;
  }
  if (baseUnit === 'ml' && baseQuantity >= 1000) {
    return `${(baseQuantity / 1000).toFixed(2).replace(/\.00$/, '')} L`;
  }
  return `${baseQuantity} ${baseUnit}`;
};
