export const formatINR = (amount) => {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
};

export const formatStock = (baseQty, baseUnit) => {
  const qty = Number(baseQty) || 0;
  if (baseUnit === 'g' && qty >= 1000) {
    return `${(qty / 1000).toFixed(2).replace(/\.00$/, '')} kg`;
  }
  if (baseUnit === 'ml' && qty >= 1000) {
    return `${(qty / 1000).toFixed(2).replace(/\.00$/, '')} L`;
  }
  return `${qty} ${baseUnit}`;
};