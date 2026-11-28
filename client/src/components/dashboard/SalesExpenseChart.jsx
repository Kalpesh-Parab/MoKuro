import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';

export default function SalesExpenseChart({ trend = [] }) {
  return (
    <div className="bg-[#0F0F0F] border border-neutral-800/90 rounded-2xl p-5">
      <h3 className="text-sm font-bold text-white mb-4">
        Sales vs Expenses Trend
      </h3>

      {trend.length === 0 ? (
        <div className="h-64 flex items-center justify-center text-xs text-neutral-500">
          No transactions recorded for this date filter yet.
        </div>
      ) : (
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={trend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f1f1f" />
              <XAxis dataKey="date" stroke="#737373" fontSize={11} />
              <YAxis stroke="#737373" fontSize={11} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#121212',
                  borderColor: '#262626',
                  borderRadius: '12px',
                  fontSize: '12px',
                  color: '#fff',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar
                dataKey="revenue"
                name="Sales (₹)"
                fill="#10b981"
                radius={[6, 6, 0, 0]}
              />
              <Bar
                dataKey="expenses"
                name="Expenses (₹)"
                fill="#ef4444"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}