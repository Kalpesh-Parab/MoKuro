import {
  IndianRupee,
  TrendingDown,
  TrendingUp,
  ShoppingBag,
} from 'lucide-react';
import { formatINR } from '../../utils/formatCurrency';

export default function KpiCards({ summary }) {
  const {
    totalRevenue = 0,
    totalExpenses = 0,
    netProfit = 0,
    orderCount = 0,
  } = summary || {};

  const cards = [
    {
      label: 'Total Sales Revenue',
      value: formatINR(totalRevenue),
      icon: IndianRupee,
      accent: 'text-emerald-400',
    },
    {
      label: 'Total Expenses',
      value: formatINR(totalExpenses),
      icon: TrendingDown,
      accent: 'text-red-400',
    },
    {
      label: 'Net Profit / Loss',
      value: formatINR(netProfit),
      icon: TrendingUp,
      accent: netProfit >= 0 ? 'text-amber-400' : 'text-red-400',
    },
    {
      label: 'Completed Orders',
      value: orderCount,
      icon: ShoppingBag,
      accent: 'text-white',
    },
  ];

  return (
    <div className='grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4'>
      {cards.map(({ label, value, icon: Icon, accent }) => (
        <div
          key={label}
          className='bg-[#0F0F0F] border border-neutral-800/90 rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-3'
        >
          <div className='min-w-0'>
            <p className='text-xs text-neutral-400 truncate'>{label}</p>
            <p
              className={`text-xl sm:text-2xl font-black mt-1 sm:mt-1.5 truncate ${accent}`}
            >
              {value}
            </p>
          </div>
          <div className='w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#171717] border border-neutral-800 flex items-center justify-center shrink-0'>
            <Icon className={`w-5 h-5 ${accent}`} />
          </div>
        </div>
      ))}
    </div>
  );
}
