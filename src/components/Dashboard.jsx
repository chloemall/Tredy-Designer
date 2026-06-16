 import React, { useState, useEffect } from 'react';
import Sidebar from './Sidebar';
import { db } from '../firebase';
import { collection, getDocs } from 'firebase/firestore';
import {
  ShoppingBag,
  ShoppingCart,
  DollarSign,
  TrendingUp,
  Package,
  AlertCircle,
  Loader2,
  Calendar,
  Wallet,
  BarChart3,
  PieChart,
} from 'lucide-react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart as RePieChart,
  Pie,
  Cell
} from 'recharts';

// Custom hook for sidebar state
const useSidebar = () => {
  const [collapsed, setCollapsed] = useState(() => {
    const saved = localStorage.getItem('sidebarCollapsed');
    return saved === 'true';
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem('sidebarCollapsed', collapsed);
  }, [collapsed]);

  return { collapsed, setCollapsed, mobileMenuOpen, setMobileMenuOpen };
};

const Dashboard = () => {
  const { collapsed, setCollapsed, mobileMenuOpen, setMobileMenuOpen } = useSidebar();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalProducts: 0,
    lowStockProducts: 0,
    totalSales: 0,
    totalRevenue: 0,
    totalProductProfit: 0,
    totalExpenses: 0,
    turnoverTax: 0,
    netProfitAfterTax: 0,
    profitMargin: 0,
    averageOrderValue: 0
  });
  const [recentSales, setRecentSales] = useState([]);
  const [dailyData, setDailyData] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [categoryData, setCategoryData] = useState([]);
  const [expenseCategories, setExpenseCategories] = useState([]);

  const getDateKey = (date) => new Date(date).toISOString().split('T')[0];

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);

      const productsSnap = await getDocs(collection(db, 'products'));
      const products = productsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      const totalProducts = products.length;
      const lowStockProducts = products.filter(p => (p.stock_quantity || 0) < 5).length;

      const salesSnap = await getDocs(collection(db, 'sales'));
      const sales = salesSnap.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        totalProfit: doc.data().totalProfit || 0
      }));
      const totalSales = sales.length;
      const totalRevenue = sales.reduce((sum, sale) => sum + (sale.total || 0), 0);
      const totalProductProfit = sales.reduce((sum, sale) => sum + (sale.totalProfit || 0), 0);
      const averageOrderValue = totalSales > 0 ? totalRevenue / totalSales : 0;

      const expensesSnap = await getDocs(collection(db, 'expenses'));
      const expenses = expensesSnap.docs.map(doc => ({ id: doc.id, ...doc.data(), amount: doc.data().amount || 0 }));
      const totalExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0);

      const turnoverTax = totalRevenue * 0.015;
      const netProfitAfterTax = totalProductProfit - totalExpenses - turnoverTax;
      const profitMargin = totalRevenue > 0 ? (netProfitAfterTax / totalRevenue) * 100 : 0;

      // Last 7 days
      const last7Days = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        last7Days.push(getDateKey(d));
      }

      const salesByDate = {};
      sales.forEach(sale => {
        const dateKey = getDateKey(sale.createdAt);
        if (last7Days.includes(dateKey)) salesByDate[dateKey] = (salesByDate[dateKey] || 0) + (sale.total || 0);
      });
      const expensesByDate = {};
      expenses.forEach(exp => {
        if (exp.expenseTimestamp) {
          const dateKey = getDateKey(exp.expenseTimestamp.toDate());
          if (last7Days.includes(dateKey)) expensesByDate[dateKey] = (expensesByDate[dateKey] || 0) + (exp.amount || 0);
        }
      });

      const dailyChartData = last7Days.map(date => ({
        date: date.slice(5),
        sales: salesByDate[date] || 0,
        expenses: expensesByDate[date] || 0,
        profit: (salesByDate[date] || 0) - (expensesByDate[date] || 0)
      }));

      // Top products
      const productSalesCount = {};
      sales.forEach(sale => {
        (sale.items || []).forEach(item => {
          const id = item.id || item.productNo;
          if (id) productSalesCount[id] = (productSalesCount[id] || 0) + (item.quantity || 1);
        });
      });
      const top5 = Object.entries(productSalesCount)
        .map(([id, count]) => {
          const product = products.find(p => p.id === id || p.productNo === id);
          return { title: product?.title || 'Unknown', count, price: product?.price || 0 };
        })
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      // Category sales
      const categoryVolume = {};
      sales.forEach(sale => {
        (sale.items || []).forEach(item => {
          const product = products.find(p => p.id === item.id || p.productNo === item.id);
          const cat = product?.category || 'Other';
          categoryVolume[cat] = (categoryVolume[cat] || 0) + (item.quantity || 1);
        });
      });
      const categoryChartData = Object.entries(categoryVolume)
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 5);

      // Expense categories
      const expenseCatMap = {};
      expenses.forEach(exp => {
        const cat = exp.category || 'Miscellaneous';
        expenseCatMap[cat] = (expenseCatMap[cat] || 0) + (exp.amount || 0);
      });
      const expenseCategoryData = Object.entries(expenseCatMap)
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 5);

      const recent = [...sales].sort((a, b) => b.createdAt - a.createdAt).slice(0, 5);

      setStats({
        totalProducts,
        lowStockProducts,
        totalSales,
        totalRevenue,
        totalProductProfit,
        totalExpenses,
        turnoverTax,
        netProfitAfterTax,
        profitMargin,
        averageOrderValue
      });
      setRecentSales(recent);
      setDailyData(dailyChartData);
      setTopProducts(top5);
      setCategoryData(categoryChartData);
      setExpenseCategories(expenseCategoryData);
    } catch (error) {
      console.error('Dashboard error:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value) => `KSh ${value.toLocaleString()}`;

  const statCards = [
    { title: 'Total Products', value: stats.totalProducts, icon: <ShoppingBag size={24} />, color: 'bg-blue-100 text-blue-600' },
    { title: 'Low Stock', value: stats.lowStockProducts, icon: <AlertCircle size={24} />, color: 'bg-red-100 text-red-600' },
    { title: 'Total Sales', value: stats.totalSales, icon: <ShoppingCart size={24} />, color: 'bg-emerald-100 text-emerald-600' },
    { title: 'Revenue', value: formatCurrency(stats.totalRevenue), icon: <DollarSign size={24} />, color: 'bg-purple-100 text-purple-600' },
    { title: 'Product Profit', value: formatCurrency(stats.totalProductProfit), icon: <TrendingUp size={24} />, color: 'bg-green-100 text-green-600' },
    { title: 'Expenses', value: formatCurrency(stats.totalExpenses), icon: <Wallet size={24} />, color: 'bg-orange-100 text-orange-600' },
    { title: 'Turnover Tax (1.5%)', value: formatCurrency(stats.turnoverTax), icon: <PieChart size={24} />, color: 'bg-yellow-100 text-yellow-600' },
    { title: 'Net Profit After Tax', value: formatCurrency(stats.netProfitAfterTax), icon: <TrendingUp size={24} />, color: stats.netProfitAfterTax >= 0 ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600' },
  ];

  if (loading) {
    return (
      <div className="relative min-h-screen bg-gray-50">
        <div className="fixed inset-y-0 left-0 z-20">
          <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} mobileMenuOpen={mobileMenuOpen} setMobileMenuOpen={setMobileMenuOpen} />
        </div>
        <div className={`flex items-center justify-center min-h-screen p-4 transition-all duration-300 ${collapsed ? 'lg:ml-20' : 'lg:ml-64'} ml-0`}>
          <Loader2 className="animate-spin h-10 w-10 text-blue-500" />
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-gray-50">
      <div className="fixed inset-y-0 left-0 z-20">
        <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} mobileMenuOpen={mobileMenuOpen} setMobileMenuOpen={setMobileMenuOpen} />
      </div>
      <div className={`transition-all duration-300 ${collapsed ? 'lg:ml-20' : 'lg:ml-64'} ml-0`}>
        <div className="p-3 sm:p-4 md:p-6 lg:p-8 overflow-x-hidden">
          {/* Header Banner */}
          <div className="relative mb-6 sm:mb-8 rounded-xl sm:rounded-2xl overflow-hidden bg-gradient-to-r from-blue-500 to-indigo-600 shadow-lg">
            <div className="absolute inset-0 bg-black/20"></div>
            <div className="relative p-4 sm:p-6 md:p-8 flex flex-col sm:flex-row justify-between items-center gap-4">
              <div className="text-center sm:text-left">
                <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-white">Welcome back, Admin</h1>
                <p className="text-blue-100 text-sm sm:text-base mt-1">Here's what's happening with your store today.</p>
                <div className="mt-3 flex items-center justify-center sm:justify-start gap-2 text-white/80 text-xs sm:text-sm">
                  <Calendar size={14} />
                  <span>{new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
                </div>
              </div>
              <img
                src="https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=150&h=150&fit=crop"
                alt="Dashboard"
                className="hidden sm:block w-20 h-20 md:w-24 md:h-24 rounded-full object-cover border-4 border-white/30 shadow-lg"
              />
            </div>
          </div>

          {/* Stat Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4 gap-3 sm:gap-4 mb-6 sm:mb-8">
            {statCards.map((card, idx) => (
              <div key={idx} className="bg-white rounded-lg sm:rounded-xl shadow-sm border border-gray-100 p-3 sm:p-4 hover:shadow-md transition">
                <div className="flex items-center justify-between mb-2">
                  <div className={`p-1.5 sm:p-2 rounded-lg ${card.color}`}>{card.icon}</div>
                </div>
                <p className="text-gray-500 text-xs sm:text-sm">{card.title}</p>
                <p className="text-sm sm:text-lg md:text-xl font-bold text-gray-800 break-words">{card.value}</p>
              </div>
            ))}
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-6 sm:mb-8">
            {/* Daily Performance Chart */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-3 sm:p-5">
              <div className="flex items-center justify-between mb-3 sm:mb-4">
                <h2 className="text-base sm:text-lg font-semibold text-gray-800">Daily Performance (7 days)</h2>
                <BarChart3 size={18} className="text-gray-400 sm:w-5 sm:h-5" />
              </div>
              <div className="w-full h-64 sm:h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={dailyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="#9ca3af" />
                    <YAxis tick={{ fontSize: 10 }} tickFormatter={(v) => `KSh ${v/1000}k`} />
                    <Tooltip formatter={(value) => [`KSh ${value.toLocaleString()}`, '']} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Line type="monotone" dataKey="sales" stroke="#10b981" strokeWidth={2} name="Sales" dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="expenses" stroke="#f59e0b" strokeWidth={2} name="Expenses" dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="profit" stroke="#6366f1" strokeWidth={2} name="Profit" strokeDasharray="5 5" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Top Products Bar Chart */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-3 sm:p-5">
              <div className="flex items-center justify-between mb-3 sm:mb-4">
                <h2 className="text-base sm:text-lg font-semibold text-gray-800">Top Selling Products</h2>
                <Package size={18} className="text-gray-400 sm:w-5 sm:h-5" />
              </div>
              <div className="w-full h-64 sm:h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topProducts} layout="vertical" margin={{ left: 40, right: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis type="number" tick={{ fontSize: 10 }} />
                    <YAxis type="category" dataKey="title" width={80} tick={{ fontSize: 10 }} />
                    <Tooltip formatter={(value) => [`${value} units`, 'Sold']} />
                    <Bar dataKey="count" fill="#6366f1" radius={[0, 8, 8, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Pie Charts + Recent Sales */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 mb-6 sm:mb-8">
            {/* Sales by Category */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-3 sm:p-5">
              <h2 className="text-base sm:text-lg font-semibold text-gray-800 mb-3">Sales by Category</h2>
              <div className="w-full h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <RePieChart>
                    <Pie
                      data={categoryData}
                      cx="50%"
                      cy="50%"
                      innerRadius={40}
                      outerRadius={70}
                      fill="#8884d8"
                      paddingAngle={2}
                      dataKey="value"
                      label={({ name, percent }) => percent > 0.05 ? `${(percent * 100).toFixed(0)}%` : ''}
                    >
                      {categoryData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'][index % 5]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => [`${value} units`, 'Sold']} />
                  </RePieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Expenses by Category */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-3 sm:p-5">
              <h2 className="text-base sm:text-lg font-semibold text-gray-800 mb-3">Expenses by Category</h2>
              <div className="w-full h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <RePieChart>
                    <Pie
                      data={expenseCategories}
                      cx="50%"
                      cy="50%"
                      innerRadius={40}
                      outerRadius={70}
                      fill="#8884d8"
                      paddingAngle={2}
                      dataKey="value"
                      label={({ name, percent }) => percent > 0.05 ? `${(percent * 100).toFixed(0)}%` : ''}
                    >
                      {expenseCategories.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={['#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4'][index % 5]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => [`KSh ${value.toLocaleString()}`, 'Amount']} />
                  </RePieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Recent Sales List */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-3 sm:p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base sm:text-lg font-semibold text-gray-800">Recent Sales</h2>
                <ShoppingCart size={18} className="text-gray-400" />
              </div>
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {recentSales.length > 0 ? (
                  recentSales.map((sale, idx) => (
                    <div key={idx} className="flex justify-between items-center p-2 sm:p-3 bg-gray-50 rounded-lg">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-800 text-sm sm:text-base truncate">{sale.customerName || 'Walk-in'}</p>
                        <p className="text-xs text-gray-500">{new Date(sale.createdAt).toLocaleString()}</p>
                      </div>
                      <div className="text-right ml-2">
                        <p className="font-bold text-gray-800 text-sm sm:text-base">{formatCurrency(sale.total)}</p>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${sale.paymentMethod === 'cash' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}`}>
                          {sale.paymentMethod}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-gray-400 text-center py-6">No sales yet</p>
                )}
              </div>
            </div>
          </div>

          {/* Footer Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-3 sm:p-4 flex items-center gap-3 sm:gap-4">
              <div className="p-2 bg-blue-100 rounded-full"><TrendingUp size={20} className="text-blue-600 sm:w-6 sm:h-6" /></div>
              <div><p className="text-gray-500 text-xs sm:text-sm">Avg. Order Value</p><p className="text-base sm:text-xl font-bold text-gray-800">{formatCurrency(stats.averageOrderValue)}</p></div>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-3 sm:p-4 flex items-center gap-3 sm:gap-4">
              <div className="p-2 bg-emerald-100 rounded-full"><DollarSign size={20} className="text-emerald-600 sm:w-6 sm:h-6" /></div>
              <div><p className="text-gray-500 text-xs sm:text-sm">Total Transactions</p><p className="text-base sm:text-xl font-bold text-gray-800">{stats.totalSales}</p></div>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-3 sm:p-4 flex items-center gap-3 sm:gap-4">
              <div className="p-2 bg-purple-100 rounded-full"><PieChart size={20} className="text-purple-600 sm:w-6 sm:h-6" /></div>
              <div><p className="text-gray-500 text-xs sm:text-sm">Profit Margin (After Tax)</p><p className="text-base sm:text-xl font-bold text-gray-800">{stats.profitMargin.toFixed(1)}%</p></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;