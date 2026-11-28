import Order from '../models/Order.js';
import Expense from '../models/Expense.js';

const getDateRange = (filter, startDate, endDate) => {
  const now = new Date();
  let start = new Date();
  let end = new Date();
  end.setHours(23, 59, 59, 999);

  switch (filter) {
    case 'daily':
      start.setHours(0, 0, 0, 0);
      break;
    case 'weekly':
      start.setDate(now.getDate() - 6);
      start.setHours(0, 0, 0, 0);
      break;
    case 'monthly':
      start = new Date(now.getFullYear(), now.getMonth(), 1);
      break;
    case 'annually':
      start = new Date(now.getFullYear(), 0, 1);
      break;
    case 'custom':
      if (startDate) start = new Date(startDate);
      if (endDate) {
        end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
      }
      break;
    default:
      start.setHours(0, 0, 0, 0);
  }

  return { start, end };
};

export const getDashboardAnalytics = async (req, res, next) => {
  try {
    const { filter = 'daily', startDate, endDate } = req.query;
    const { start, end } = getDateRange(filter, startDate, endDate);

    const [orders, expenses] = await Promise.all([
      Order.find({ createdAt: { $gte: start, $lte: end } }).sort({ createdAt: 1 }),
      Expense.find({ date: { $gte: start, $lte: end } }).sort({ date: 1 }),
    ]);

    const totalRevenue = orders.reduce((sum, o) => sum + o.grandTotal, 0);
    const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
    const netProfit = totalRevenue - totalExpenses;

    // Channel breakdown (Counter, Takeaway, Zomato, Swiggy)
    const channelStats = orders.reduce((acc, o) => {
      acc[o.channel] = (acc[o.channel] || 0) + o.grandTotal;
      return acc;
    }, {});

    // Top selling items
    const itemSales = {};
    for (const order of orders) {
      for (const item of order.items) {
        itemSales[item.name] = (itemSales[item.name] || 0) + item.quantity;
      }
    }
    const topItems = Object.entries(itemSales)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // Daily trend series for charts
    const trendMap = {};
    for (const o of orders) {
      const dayKey = new Date(o.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
      if (!trendMap[dayKey]) trendMap[dayKey] = { date: dayKey, revenue: 0, expenses: 0 };
      trendMap[dayKey].revenue += o.grandTotal;
    }
    for (const e of expenses) {
      const dayKey = new Date(e.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
      if (!trendMap[dayKey]) trendMap[dayKey] = { date: dayKey, revenue: 0, expenses: 0 };
      trendMap[dayKey].expenses += e.amount;
    }

    res.json({
      summary: {
        totalRevenue,
        totalExpenses,
        netProfit,
        orderCount: orders.length,
      },
      channelStats,
      topItems,
      trend: Object.values(trendMap),
      recentOrders: orders.slice(-10).reverse(),
      recentExpenses: expenses.slice(-10).reverse(),
    });
  } catch (error) {
    next(error);
  }
};