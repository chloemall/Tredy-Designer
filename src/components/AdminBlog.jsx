 import React, { useState, useEffect } from 'react';
import Sidebar from './Sidebar';
import { db } from '../firebase';
import { collection, getDocs } from 'firebase/firestore';
import {
  Calendar,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Wallet,
  Receipt,
  Loader2,
  BarChart3,
  PieChart as PieChartIcon,
  Package,
  Zap,
  Clock,
  Archive,
  LayoutDashboard,
  Boxes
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
  ComposedChart,
  PieChart,
  Pie,
  Cell
} from 'recharts';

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

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16'];

const Report = () => {
  const { collapsed, setCollapsed, mobileMenuOpen, setMobileMenuOpen } = useSidebar();
  const [loading, setLoading] = useState(true);
  const [activeMainTab, setActiveMainTab] = useState('analytics');
  const [activeInventoryTab, setActiveInventoryTab] = useState('fast');
  
  const [sales, setSales] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [products, setProducts] = useState([]);
  
  const [filteredData, setFilteredData] = useState([]);
  const [categorySales, setCategorySales] = useState([]);
  const [expenseCategories, setExpenseCategories] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [monthlyTrends, setMonthlyTrends] = useState([]);
  const [summary, setSummary] = useState({
    revenue: 0,
    productProfit: 0,
    operatingExpenses: 0,
    turnoverTax: 0,
    netProfitAfterTax: 0,
    profitMargin: 0,
  });
  const [period, setPeriod] = useState('month');
  const [customMonth, setCustomMonth] = useState('');
  const [customYear, setCustomYear] = useState(new Date().getFullYear());
  const [predictions, setPredictions] = useState([]);
  
  const [fastMovingProducts, setFastMovingProducts] = useState([]);
  const [slowMovingProducts, setSlowMovingProducts] = useState([]);
  const [dormantProducts, setDormantProducts] = useState([]);

  const getDateRange = () => {
    const now = new Date();
    let startDate = new Date();
    let endDate = new Date();

    if (period === 'day') {
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
    } else if (period === 'week') {
      const day = now.getDay();
      startDate = new Date(now);
      startDate.setDate(now.getDate() - day);
      startDate.setHours(0, 0, 0, 0);
      endDate = new Date(startDate);
      endDate.setDate(startDate.getDate() + 6);
      endDate.setHours(23, 59, 59, 59);
    } else if (period === 'month') {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
    } else if (period === 'halfYear') {
      const half = now.getMonth() < 6 ? 0 : 6;
      startDate = new Date(now.getFullYear(), half, 1);
      endDate = new Date(now.getFullYear(), half + 6, 0, 23, 59, 59);
    } else if (period === 'year') {
      startDate = new Date(now.getFullYear(), 0, 1);
      endDate = new Date(now.getFullYear(), 11, 31, 23, 59, 59);
    } else if (period === 'custom' && customMonth && customYear) {
      const monthIndex = parseInt(customMonth) - 1;
      startDate = new Date(customYear, monthIndex, 1);
      endDate = new Date(customYear, monthIndex + 1, 0, 23, 59, 59);
    }
    return { startDate, endDate };
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const [salesSnap, expensesSnap, productsSnap] = await Promise.all([
        getDocs(collection(db, 'sales')),
        getDocs(collection(db, 'expenses')),
        getDocs(collection(db, 'products'))
      ]);
      
      const salesData = salesSnap.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        date: doc.data().createdAt?.toDate?.() || new Date(doc.data().createdAt),
        amount: doc.data().total || 0,
        totalProfit: doc.data().totalProfit || 0,
      }));
      
      const expensesData = expensesSnap.docs.map(doc => {
        const data = doc.data();
        let expenseDate = null;
        if (data.expenseTimestamp) {
          expenseDate = data.expenseTimestamp.toDate();
        } else if (data.expenseDate) {
          expenseDate = new Date(data.expenseDate);
        }
        return {
          id: doc.id,
          ...data,
          date: expenseDate,
          amount: data.amount || 0,
          category: data.category || 'Other',
        };
      }).filter(exp => exp.date !== null);
      
      const productsData = productsSnap.docs.map(doc => {
        const data = doc.data();
        let warehouseQty = data.warehouseQuantity;
        let stockQty = data.stock_quantity;
        if (stockQty === undefined && data.shopQuantity !== undefined) {
          stockQty = data.shopQuantity;
        } else if (stockQty === undefined) {
          stockQty = 0;
        }
        if (warehouseQty === undefined && data.quantity !== undefined) {
          warehouseQty = data.quantity;
        } else if (warehouseQty === undefined) {
          warehouseQty = 0;
        }
        return {
          id: doc.id,
          ...data,
          category: data.category || 'Uncategorized',
          warehouseQuantity: warehouseQty,
          stock_quantity: stockQty,
        };
      });
      
      setSales(salesData);
      setExpenses(expensesData);
      setProducts(productsData);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    const { startDate, endDate } = getDateRange();
    const filteredSales = sales.filter(sale => sale.date >= startDate && sale.date <= endDate);
    const filteredExpenses = expenses.filter(exp => exp.date && exp.date >= startDate && exp.date <= endDate);
    
    const revenue = filteredSales.reduce((sum, s) => sum + s.amount, 0);
    const productProfit = filteredSales.reduce((sum, s) => sum + (s.totalProfit || 0), 0);
    const operatingExpenses = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);
    const turnoverTax = revenue * 0.015;
    const netProfitAfterTax = productProfit - operatingExpenses - turnoverTax;
    const profitMargin = revenue ? (netProfitAfterTax / revenue) * 100 : 0;
    
    setSummary({
      revenue,
      productProfit,
      operatingExpenses,
      turnoverTax,
      netProfitAfterTax,
      profitMargin,
    });
    
    // Daily chart
    const chartMap = new Map();
    const currentDate = new Date(startDate);
    while (currentDate <= endDate) {
      const key = currentDate.toISOString().slice(0, 10);
      chartMap.set(key, { date: key, sales: 0, expenses: 0, profit: 0 });
      currentDate.setDate(currentDate.getDate() + 1);
    }
    filteredSales.forEach(sale => {
      const key = sale.date.toISOString().slice(0, 10);
      if (chartMap.has(key)) chartMap.get(key).sales += sale.amount;
    });
    filteredExpenses.forEach(exp => {
      const key = exp.date.toISOString().slice(0, 10);
      if (chartMap.has(key)) chartMap.get(key).expenses += exp.amount;
    });
    const chartData = Array.from(chartMap.values()).map(item => ({
      ...item,
      profit: item.sales - item.expenses,
    }));
    setFilteredData(chartData);
    
    // Sales by category (revenue)
    const categoryRevenue = {};
    filteredSales.forEach(sale => {
      (sale.items || []).forEach(item => {
        const product = products.find(p => p.id === item.id || p.productNo === item.id);
        const cat = product?.category || 'Uncategorized';
        const itemTotal = (item.price || 0) * (item.quantity || 1);
        categoryRevenue[cat] = (categoryRevenue[cat] || 0) + itemTotal;
      });
    });
    setCategorySales(
      Object.entries(categoryRevenue)
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value)
    );
    
    // Expenses by category
    const expCatMap = {};
    filteredExpenses.forEach(exp => {
      const cat = exp.category || 'Other';
      expCatMap[cat] = (expCatMap[cat] || 0) + exp.amount;
    });
    setExpenseCategories(
      Object.entries(expCatMap)
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value)
    );
    
    // Top 5 products by revenue
    const productRevenue = {};
    filteredSales.forEach(sale => {
      (sale.items || []).forEach(item => {
        const id = item.id || item.productNo;
        const title = item.title || 'Unknown';
        const itemTotal = (item.price || 0) * (item.quantity || 1);
        productRevenue[id] = productRevenue[id] || { title, revenue: 0 };
        productRevenue[id].revenue += itemTotal;
      });
    });
    setTopProducts(
      Object.values(productRevenue)
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 5)
    );
    
    // Monthly trends (last 6 months)
    const monthlyMap = new Map();
    sales.forEach(sale => {
      const monthKey = `${sale.date.getFullYear()}-${sale.date.getMonth() + 1}`;
      if (!monthlyMap.has(monthKey)) monthlyMap.set(monthKey, { month: monthKey, revenue: 0, profit: 0 });
      monthlyMap.get(monthKey).revenue += sale.amount;
    });
    expenses.forEach(exp => {
      if (!exp.date) return;
      const monthKey = `${exp.date.getFullYear()}-${exp.date.getMonth() + 1}`;
      if (monthlyMap.has(monthKey)) {
        monthlyMap.get(monthKey).profit -= exp.amount;
      } else {
        monthlyMap.set(monthKey, { month: monthKey, revenue: 0, profit: -exp.amount });
      }
    });
    for (let [key, val] of monthlyMap.entries()) {
      val.profit = val.revenue + val.profit;
    }
    const trends = Array.from(monthlyMap.values())
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-6);
    setMonthlyTrends(trends);
    
    // Predictions
    if (period === 'month' || period === 'custom') {
      generatePredictions(filteredSales);
    } else {
      setPredictions([]);
    }
    
    analyzeInventory();
  };
  
  const generatePredictions = (filteredSales) => {
    const monthly = {};
    filteredSales.forEach(sale => {
      const monthKey = `${sale.date.getFullYear()}-${sale.date.getMonth() + 1}`;
      monthly[monthKey] = (monthly[monthKey] || 0) + sale.amount;
    });
    const months = Object.keys(monthly).sort();
    if (months.length < 2) {
      setPredictions([]);
      return;
    }
    const values = months.map(m => monthly[m]);
    const n = values.length;
    let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
    for (let i = 0; i < n; i++) {
      sumX += i;
      sumY += values[i];
      sumXY += i * values[i];
      sumX2 += i * i;
    }
    const b = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const a = (sumY - b * sumX) / n;
    const lastMonth = new Date();
    let nextMonth = new Date(lastMonth.getFullYear(), lastMonth.getMonth() + 1, 1);
    const pred = [];
    for (let i = 1; i <= 3; i++) {
      const forecast = a + b * (n + i - 1);
      pred.push({
        month: nextMonth.toLocaleString('default', { month: 'short', year: 'numeric' }),
        sales: Math.max(0, Math.round(forecast)),
      });
      nextMonth.setMonth(nextMonth.getMonth() + 1);
    }
    setPredictions(pred);
  };
  
  const analyzeInventory = () => {
    const threeMonthsAgo = new Date();
    threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
    
    const productSalesQty = {};
    const productRevenueTotal = {};
    
    sales.forEach(sale => {
      if (sale.date >= threeMonthsAgo) {
        (sale.items || []).forEach(item => {
          const id = item.id || item.productNo;
          const qty = item.quantity || 1;
          const revenue = (item.price || 0) * qty;
          productSalesQty[id] = (productSalesQty[id] || 0) + qty;
          productRevenueTotal[id] = (productRevenueTotal[id] || 0) + revenue;
        });
      }
    });
    
    const fast = [];
    const slow = [];
    const dormant = [];
    
    products.forEach(product => {
      const soldQty = productSalesQty[product.id] || 0;
      const revenue = productRevenueTotal[product.id] || 0;
      const shopStock = product.stock_quantity ?? 0;
      const warehouseStock = product.warehouseQuantity ?? 0;
      
      if (soldQty === 0) {
        dormant.push({ ...product, soldQty, revenue, shopStock, warehouseStock });
      } else if (soldQty > 10) {
        fast.push({ ...product, soldQty, revenue, shopStock, warehouseStock });
      } else {
        slow.push({ ...product, soldQty, revenue, shopStock, warehouseStock });
      }
    });
    
    fast.sort((a, b) => b.soldQty - a.soldQty);
    slow.sort((a, b) => b.soldQty - a.soldQty);
    dormant.sort((a, b) => a.title.localeCompare(b.title));
    
    setFastMovingProducts(fast);
    setSlowMovingProducts(slow);
    setDormantProducts(dormant);
  };
  
  const formatCurrency = (value) => `KSh ${value.toLocaleString()}`;
  
  useEffect(() => {
    fetchData();
  }, []);
  
  useEffect(() => {
    if (sales.length && expenses.length && products.length) {
      applyFilters();
    }
  }, [period, customMonth, customYear, sales, expenses, products]);
  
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
        <div className="p-4 md:p-6 lg:p-8 overflow-y-auto">
          <div className="mb-6">
            <h1 className="text-2xl md:text-3xl font-bold text-gray-800">Reports & Analytics</h1>
            <p className="text-gray-500 text-sm">Financial performance and inventory insights</p>
          </div>
          
          {/* Main Tabs - Responsive */}
          <div className="flex flex-wrap gap-2 border-b border-gray-200 mb-6">
            <button
              onClick={() => setActiveMainTab('analytics')}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
                activeMainTab === 'analytics'
                  ? 'bg-white text-blue-600 border-b-2 border-blue-500 -mb-px'
                  : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
              }`}
            >
              <LayoutDashboard size={18} /> Analytics
            </button>
            <button
              onClick={() => setActiveMainTab('inventory')}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
                activeMainTab === 'inventory'
                  ? 'bg-white text-blue-600 border-b-2 border-blue-500 -mb-px'
                  : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
              }`}
            >
              <Boxes size={18} /> Inventory Analysis
            </button>
          </div>
          
          {/* Analytics Tab */}
          {activeMainTab === 'analytics' && (
            <>
              {/* Period Filter - Responsive */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6">
                <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-end">
                  <div className="w-full sm:w-auto">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Period</label>
                    <select
                      value={period}
                      onChange={(e) => setPeriod(e.target.value)}
                      className="w-full sm:w-48 px-3 py-2 bg-white border border-gray-300 rounded-lg text-gray-700 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="day">Daily</option>
                      <option value="week">Weekly</option>
                      <option value="month">Monthly</option>
                      <option value="halfYear">Half Year</option>
                      <option value="year">Full Year</option>
                      <option value="custom">Custom Month/Year</option>
                    </select>
                  </div>
                  {period === 'custom' && (
                    <>
                      <div className="w-full sm:w-auto">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Month</label>
                        <select
                          value={customMonth}
                          onChange={(e) => setCustomMonth(e.target.value)}
                          className="w-full sm:w-40 px-3 py-2 bg-white border border-gray-300 rounded-lg"
                        >
                          <option value="">Select</option>
                          {Array.from({ length: 12 }, (_, i) => (
                            <option key={i+1} value={i+1}>{new Date(2000, i, 1).toLocaleString('default', { month: 'long' })}</option>
                          ))}
                        </select>
                      </div>
                      <div className="w-full sm:w-auto">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Year</label>
                        <input
                          type="number"
                          value={customYear}
                          onChange={(e) => setCustomYear(parseInt(e.target.value))}
                          className="w-full sm:w-24 px-3 py-2 bg-white border border-gray-300 rounded-lg"
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>
              
              {/* Summary Cards - Responsive Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-6">
                <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-200 hover:shadow-md transition">
                  <div className="flex items-center gap-2 text-gray-600 mb-2"><DollarSign size={20} /> Revenue</div>
                  <p className="text-2xl font-bold text-gray-800">{formatCurrency(summary.revenue)}</p>
                </div>
                <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-200 hover:shadow-md transition">
                  <div className="flex items-center gap-2 text-gray-600 mb-2"><TrendingUp size={20} /> Product Profit</div>
                  <p className="text-2xl font-bold text-green-600">{formatCurrency(summary.productProfit)}</p>
                </div>
                <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-200 hover:shadow-md transition">
                  <div className="flex items-center gap-2 text-gray-600 mb-2"><Wallet size={20} /> Operating Expenses</div>
                  <p className="text-2xl font-bold text-orange-600">{formatCurrency(summary.operatingExpenses)}</p>
                </div>
                <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-200 hover:shadow-md transition">
                  <div className="flex items-center gap-2 text-gray-600 mb-2"><Receipt size={20} /> Turnover Tax (1.5%)</div>
                  <p className="text-2xl font-bold text-yellow-600">{formatCurrency(summary.turnoverTax)}</p>
                  <p className="text-xs text-gray-400 mt-1">(Small business under 5M Kenya)</p>
                </div>
                <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-200 hover:shadow-md transition">
                  <div className="flex items-center gap-2 text-gray-600 mb-2"><TrendingUp size={20} /> Net Profit After Tax</div>
                  <p className={`text-2xl font-bold ${summary.netProfitAfterTax >= 0 ? 'text-blue-600' : 'text-red-600'}`}>
                    {formatCurrency(summary.netProfitAfterTax)}
                  </p>
                </div>
                <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-200 hover:shadow-md transition">
                  <div className="flex items-center gap-2 text-gray-600 mb-2"><PieChartIcon size={20} /> Profit Margin</div>
                  <p className={`text-2xl font-bold ${summary.profitMargin >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {summary.profitMargin.toFixed(2)}%
                  </p>
                </div>
              </div>
              
              {/* Main Chart - Responsive */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6">
                <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2"><BarChart3 size={20} /> Revenue vs Expenses vs Profit</h2>
                <div className="w-full h-80 md:h-96">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={filteredData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="date" tick={{ fontSize: 10 }} angle={-45} textAnchor="end" height={60} />
                      <YAxis tickFormatter={(v) => `KSh ${v/1000}k`} width={60} />
                      <Tooltip formatter={(value) => formatCurrency(value)} />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Bar dataKey="sales" fill="#10b981" name="Sales" />
                      <Bar dataKey="expenses" fill="#f59e0b" name="Expenses" />
                      <Line type="monotone" dataKey="profit" stroke="#6366f1" strokeWidth={2} name="Profit" dot={false} />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </div>
              
              {/* Pie Charts - Responsive */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
                  <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2"><PieChartIcon size={20} /> Sales by Category</h2>
                  <div className="w-full h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={categorySales} cx="50%" cy="50%" innerRadius={60} outerRadius={90} dataKey="value" label={({ name, percent }) => percent > 0.05 ? `${(percent * 100).toFixed(0)}%` : ''}>
                          {categorySales.map((entry, idx) => <Cell key={`cell-${idx}`} fill={COLORS[idx % COLORS.length]} />)}
                        </Pie>
                        <Tooltip formatter={(value) => formatCurrency(value)} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
                  <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2"><PieChartIcon size={20} /> Expenses by Category</h2>
                  <div className="w-full h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={expenseCategories} cx="50%" cy="50%" innerRadius={60} outerRadius={90} dataKey="value" label={({ name, percent }) => percent > 0.05 ? `${(percent * 100).toFixed(0)}%` : ''}>
                          {expenseCategories.map((entry, idx) => <Cell key={`cell-${idx}`} fill={COLORS[(idx+3) % COLORS.length]} />)}
                        </Pie>
                        <Tooltip formatter={(value) => formatCurrency(value)} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
              
              {/* Top Products & Monthly Trends - Responsive */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
                  <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2"><Package size={20} /> Top Selling Products</h2>
                  <div className="w-full h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={topProducts} layout="vertical" margin={{ left: 80, right: 10 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                        <XAxis type="number" tickFormatter={(v) => `KSh ${v/1000}k`} />
                        <YAxis type="category" dataKey="title" width={80} tick={{ fontSize: 11 }} />
                        <Tooltip formatter={(value) => formatCurrency(value)} />
                        <Bar dataKey="revenue" fill="#8b5cf6" radius={[0, 8, 8, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
                  <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2"><TrendingUp size={20} /> Monthly Trends (Last 6 Months)</h2>
                  <div className="w-full h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={monthlyTrends}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                        <XAxis dataKey="month" tick={{ fontSize: 10 }} angle={-45} textAnchor="end" height={60} />
                        <YAxis tickFormatter={(v) => `KSh ${v/1000}k`} />
                        <Tooltip formatter={(value) => formatCurrency(value)} />
                        <Legend />
                        <Line type="monotone" dataKey="revenue" stroke="#10b981" name="Revenue" strokeWidth={2} />
                        <Line type="monotone" dataKey="profit" stroke="#6366f1" name="Profit" strokeWidth={2} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
              
              {/* Predictions */}
              {(period === 'month' || period === 'custom') && predictions.length > 0 && (
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6">
                  <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2"><TrendingUp size={20} /> 3‑Month Sales Forecast</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {predictions.map((pred, idx) => (
                      <div key={idx} className="bg-blue-50 rounded-lg p-4 text-center border border-blue-100">
                        <p className="text-sm text-gray-600">{pred.month}</p>
                        <p className="text-xl font-bold text-blue-700">{formatCurrency(pred.sales)}</p>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-gray-500 mt-3">*Based on linear regression of past monthly sales. Actual results may vary.</p>
                </div>
              )}
            </>
          )}
          
          {/* Inventory Analysis Tab - Responsive */}
          {activeMainTab === 'inventory' && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Product Movement Analysis (Last 3 Months)</h2>
              
              {/* Sub-tabs - Responsive */}
              <div className="flex flex-wrap gap-2 border-b border-gray-200 mb-4">
                <button
                  onClick={() => setActiveInventoryTab('fast')}
                  className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
                    activeInventoryTab === 'fast'
                      ? 'bg-white text-blue-600 border-b-2 border-blue-500 -mb-px'
                      : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <Zap size={16} /> Fast Moving ({fastMovingProducts.length})
                </button>
                <button
                  onClick={() => setActiveInventoryTab('slow')}
                  className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
                    activeInventoryTab === 'slow'
                      ? 'bg-white text-blue-600 border-b-2 border-blue-500 -mb-px'
                      : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <Clock size={16} /> Slow Moving ({slowMovingProducts.length})
                </button>
                <button
                  onClick={() => setActiveInventoryTab('dormant')}
                  className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
                    activeInventoryTab === 'dormant'
                      ? 'bg-white text-blue-600 border-b-2 border-blue-500 -mb-px'
                      : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <Archive size={16} /> Dormant ({dormantProducts.length})
                </button>
              </div>
              
              {/* Fast Moving Table */}
              {activeInventoryTab === 'fast' && (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="text-left py-3 px-3 font-semibold text-gray-600">Product Name</th>
                        <th className="text-left py-3 px-3 font-semibold text-gray-600">Category</th>
                        <th className="text-right py-3 px-3 font-semibold text-gray-600">Qty Sold (3 mo)</th>
                        <th className="text-right py-3 px-3 font-semibold text-gray-600">Revenue (KSh)</th>
                        <th className="text-right py-3 px-3 font-semibold text-gray-600">Shop Stock</th>
                        <th className="text-right py-3 px-3 font-semibold text-gray-600">Warehouse Stock</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {fastMovingProducts.map(product => (
                        <tr key={product.id} className="hover:bg-gray-50">
                          <td className="py-2 px-3 text-gray-800 font-medium">{product.title}</td>
                          <td className="py-2 px-3 text-gray-600">{product.category}</td>
                          <td className="py-2 px-3 text-right font-semibold text-green-600">{product.soldQty}</td>
                          <td className="py-2 px-3 text-right text-gray-800">{formatCurrency(product.revenue)}</td>
                          <td className="py-2 px-3 text-right text-gray-600">{product.shopStock}</td>
                          <td className="py-2 px-3 text-right text-gray-600">{product.warehouseStock}</td>
                        </tr>
                      ))}
                      {fastMovingProducts.length === 0 && (
                        <tr><td colSpan="6" className="text-center py-8 text-gray-400">No fast moving products found</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
              
              {/* Slow Moving Table */}
              {activeInventoryTab === 'slow' && (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="text-left py-3 px-3 font-semibold text-gray-600">Product Name</th>
                        <th className="text-left py-3 px-3 font-semibold text-gray-600">Category</th>
                        <th className="text-right py-3 px-3 font-semibold text-gray-600">Qty Sold (3 mo)</th>
                        <th className="text-right py-3 px-3 font-semibold text-gray-600">Revenue (KSh)</th>
                        <th className="text-right py-3 px-3 font-semibold text-gray-600">Shop Stock</th>
                        <th className="text-right py-3 px-3 font-semibold text-gray-600">Warehouse Stock</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {slowMovingProducts.map(product => (
                        <tr key={product.id} className="hover:bg-gray-50">
                          <td className="py-2 px-3 text-gray-800 font-medium">{product.title}</td>
                          <td className="py-2 px-3 text-gray-600">{product.category}</td>
                          <td className="py-2 px-3 text-right text-yellow-600">{product.soldQty}</td>
                          <td className="py-2 px-3 text-right text-gray-800">{formatCurrency(product.revenue)}</td>
                          <td className="py-2 px-3 text-right text-gray-600">{product.shopStock}</td>
                          <td className="py-2 px-3 text-right text-gray-600">{product.warehouseStock}</td>
                        </tr>
                      ))}
                      {slowMovingProducts.length === 0 && (
                        <tr><td colSpan="6" className="text-center py-8 text-gray-400">No slow moving products found</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
              
              {/* Dormant Table */}
              {activeInventoryTab === 'dormant' && (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="text-left py-3 px-3 font-semibold text-gray-600">Product Name</th>
                        <th className="text-left py-3 px-3 font-semibold text-gray-600">Category</th>
                        <th className="text-right py-3 px-3 font-semibold text-gray-600">Shop Stock</th>
                        <th className="text-right py-3 px-3 font-semibold text-gray-600">Warehouse Stock</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {dormantProducts.map(product => (
                        <tr key={product.id} className="hover:bg-gray-50">
                          <td className="py-2 px-3 text-gray-800 font-medium">{product.title}</td>
                          <td className="py-2 px-3 text-gray-600">{product.category}</td>
                          <td className="py-2 px-3 text-right text-red-600">{product.shopStock}</td>
                          <td className="py-2 px-3 text-right text-gray-600">{product.warehouseStock}</td>
                        </tr>
                      ))}
                      {dormantProducts.length === 0 && (
                        <tr><td colSpan="4" className="text-center py-8 text-gray-400">No dormant products found</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Report;