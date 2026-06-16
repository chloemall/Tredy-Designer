import React, { useState, useEffect } from 'react';
import Sidebar from './Sidebar';
import { db } from '../firebase';
import { collection, getDocs, doc, deleteDoc, addDoc, updateDoc, serverTimestamp, Timestamp, query, orderBy, where } from 'firebase/firestore';
import * as XLSX from 'xlsx';
import {
  Search as SearchIcon,
  Plus as PlusIcon,
  Edit as EditIcon,
  Trash2 as TrashIcon,
  X as CloseIcon,
  Loader2 as LoaderIcon,
  AlertCircle as AlertIcon,
  DollarSign,
  Calendar,
  Clock,
  UserCheck,
  CreditCard,
  Tag,
  FileText,
  Download as DownloadIcon,
  Filter as FilterIcon,
  Truck,
  PackageCheck,
  CheckCircle,
  Handshake,
  Wallet,
  TrendingUp,
  Landmark,
  Banknote,
  Building2,
  Percent,
  CalendarDays,
  ReceiptText,
  Users,
  UserPlus,
  Briefcase,
  Phone,
  Mail,
  Calendar as CalendarIcon
} from 'lucide-react';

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

const AdminExpenses = () => {
  const { collapsed, setCollapsed, mobileMenuOpen, setMobileMenuOpen } = useSidebar();
  
  // ----- TABS -----
  const [activeTab, setActiveTab] = useState('expenses');

  // ----- EXPENSES STATE -----
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('all');
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [formData, setFormData] = useState({
    description: '',
    amount: '',
    category: '',
    paymentMethod: '',
    expenseDateTime: '',
    authorizedBy: '',
    notes: ''
  });

  const categories = [
    'Inventory Purchase',
    'Utilities (Electricity, Water)',
    'Rent',
    'Salaries & Wages',
    'Marketing & Advertising',
    'Maintenance & Repairs',
    'Packaging & Supplies',
    'Transport & Logistics',
    'Bank Charges',
    'Insurance',
    'Taxes & Licenses',
    'Loan Repayment',
    'Miscellaneous'
  ];

  const paymentMethods = ['Cash', 'Bank Transfer', 'Credit Card', 'Mobile Money', 'Cheque', 'Other'];

  // ----- SUPPLIER PURCHASES STATE -----
  const [supplierPurchases, setSupplierPurchases] = useState([]);
  const [loadingSuppliers, setLoadingSuppliers] = useState(false);
  const [supplierSearch, setSupplierSearch] = useState('');
  const [supplierDrawerVisible, setSupplierDrawerVisible] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [deleteSupplierConfirm, setDeleteSupplierConfirm] = useState(null);
  const [supplierFormData, setSupplierFormData] = useState({
    supplierName: '',
    productTitle: '',
    quantity: '',
    unitCost: '',
    totalCost: '',
    amountPaid: '0',
    paymentStatus: 'credit',
    dueDate: '',
    authorizedBy: '',
    notes: ''
  });
  const [supplierSubmitting, setSupplierSubmitting] = useState(false);
  
  // Payment modal for suppliers
  const [paymentModal, setPaymentModal] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethodForSupplier, setPaymentMethodForSupplier] = useState('Bank Transfer');
  const [paymentNotes, setPaymentNotes] = useState('');
  const [processingPayment, setProcessingPayment] = useState(false);

  // ----- DEBTS/LOANS STATE -----
  const [debts, setDebts] = useState([]);
  const [loadingDebts, setLoadingDebts] = useState(false);
  const [debtSearch, setDebtSearch] = useState('');
  const [debtDrawerVisible, setDebtDrawerVisible] = useState(false);
  const [editingDebt, setEditingDebt] = useState(null);
  const [deleteDebtConfirm, setDeleteDebtConfirm] = useState(null);
  const [debtSubmitting, setDebtSubmitting] = useState(false);
  const [debtFormData, setDebtFormData] = useState({
    creditor: '',
    type: 'bank', // bank, saccos, loan
    principal: '',
    interestRate: '',
    totalAmount: '',
    amountPaid: '0',
    dueDate: '',
    status: 'active',
    authorizedBy: '',
    notes: ''
  });
  // Debt payment modal
  const [debtPaymentModal, setDebtPaymentModal] = useState(null);
  const [debtPaymentAmount, setDebtPaymentAmount] = useState('');
  const [debtPaymentMethod, setDebtPaymentMethod] = useState('Bank Transfer');
  const [debtPaymentNotes, setDebtPaymentNotes] = useState('');
  const [processingDebtPayment, setProcessingDebtPayment] = useState(false);
  
  // Pagination for debts
  const [debtCurrentPage, setDebtCurrentPage] = useState(1);
  const debtItemsPerPage = 10;

  // ----- SALARIES STATE -----
  const [workers, setWorkers] = useState([]);
  const [loadingWorkers, setLoadingWorkers] = useState(false);
  const [salaryPayments, setSalaryPayments] = useState([]);
  const [loadingPayments, setLoadingPayments] = useState(false);
  const [workerSearch, setWorkerSearch] = useState('');
  const [salaryFilterWorker, setSalaryFilterWorker] = useState('all');
  const [workerDrawerVisible, setWorkerDrawerVisible] = useState(false);
  const [editingWorker, setEditingWorker] = useState(null);
  const [deleteWorkerConfirm, setDeleteWorkerConfirm] = useState(null);
  const [workerFormData, setWorkerFormData] = useState({
    name: '',
    position: '',
    baseSalary: '',
    phone: '',
    email: '',
    hiredDate: '',
    isActive: true
  });
  const [workerSubmitting, setWorkerSubmitting] = useState(false);
  const [salaryPaymentDrawer, setSalaryPaymentDrawer] = useState(false);
  const [selectedWorkerForPayment, setSelectedWorkerForPayment] = useState(null);
  const [salaryPaymentAmount, setSalaryPaymentAmount] = useState('');
  const [salaryPaymentMethod, setSalaryPaymentMethod] = useState('Cash');
  const [salaryPaymentNotes, setSalaryPaymentNotes] = useState('');
  const [salaryPaymentAuthorizedBy, setSalaryPaymentAuthorizedBy] = useState('');
  const [processingSalaryPayment, setProcessingSalaryPayment] = useState(false);
  const [salaryPaymentsCurrentPage, setSalaryPaymentsCurrentPage] = useState(1);
  const salaryPaymentsPerPage = 10;

  // ----- COMMON -----
  const [products, setProducts] = useState([]);

  useEffect(() => {
    fetchExpenses();
    fetchSupplierPurchases();
    fetchDebts();
    fetchProducts();
    fetchWorkers();
    fetchSalaryPayments();
  }, []);

  // Helper to parse numbers from text (supports commas and decimals)
  const parseNumberFromInput = (value) => {
    if (!value) return NaN;
    const cleaned = value.toString().replace(/,/g, '');
    const num = parseFloat(cleaned);
    return isNaN(num) ? NaN : num;
  };

  // ----- EXPENSES FETCH & HANDLERS (unchanged) -----
  const fetchExpenses = async () => {
    try {
      const snapshot = await getDocs(collection(db, 'expenses'));
      const expensesData = snapshot.docs.map(doc => {
        const data = doc.data();
        let expenseDateObj = null;
        if (data.expenseTimestamp) {
          expenseDateObj = data.expenseTimestamp.toDate();
        }
        return {
          id: doc.id,
          ...data,
          amount: data.amount || 0,
          expenseDateObj,
          expenseTimestamp: data.expenseTimestamp,
          authorizedBy: data.authorizedBy || ''
        };
      });
      expensesData.sort((a, b) => {
        if (a.expenseTimestamp && b.expenseTimestamp) {
          return b.expenseTimestamp.toDate() - a.expenseTimestamp.toDate();
        }
        return 0;
      });
      setExpenses(expensesData);
    } catch (error) {
      console.error('Error fetching expenses:', error);
    } finally {
      setLoading(false);
    }
  };

  const getFilteredByDate = (expensesList) => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    return expensesList.filter(exp => {
      if (!exp.expenseTimestamp) return dateFilter === 'all';
      const expDate = exp.expenseTimestamp.toDate();
      const expDateOnly = new Date(expDate.getFullYear(), expDate.getMonth(), expDate.getDate());

      switch (dateFilter) {
        case 'today':
          return expDateOnly.getTime() === today.getTime();
        case 'week':
          return expDateOnly >= startOfWeek && expDateOnly <= today;
        case 'month':
          return expDateOnly >= startOfMonth && expDateOnly <= today;
        default:
          return true;
      }
    });
  };

  const handleExpenseSubmit = async (e) => {
    e.preventDefault();
    if (!formData.description || !formData.amount || !formData.category || !formData.paymentMethod || !formData.expenseDateTime || !formData.authorizedBy) {
      alert('Please fill all required fields');
      return;
    }

    setSubmitting(true);
    try {
      const expenseDate = new Date(formData.expenseDateTime);
      const expenseTimestamp = Timestamp.fromDate(expenseDate);

      const expenseData = {
        description: formData.description,
        amount: parseFloat(formData.amount),
        category: formData.category,
        paymentMethod: formData.paymentMethod,
        expenseTimestamp: expenseTimestamp,
        authorizedBy: formData.authorizedBy,
        notes: formData.notes || '',
        updatedAt: serverTimestamp()
      };

      if (editingExpense) {
        await updateDoc(doc(db, 'expenses', editingExpense.id), expenseData);
      } else {
        expenseData.createdAt = serverTimestamp();
        await addDoc(collection(db, 'expenses'), expenseData);
      }

      setDrawerVisible(false);
      resetExpenseForm();
      fetchExpenses();
    } catch (error) {
      console.error('Error saving expense:', error);
      alert('Failed to save expense');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExpenseDelete = async (expense) => {
    if (!window.confirm('Delete this expense?')) return;
    try {
      await deleteDoc(doc(db, 'expenses', expense.id));
      setExpenses(prev => prev.filter(e => e.id !== expense.id));
      setDeleteConfirm(null);
    } catch (error) {
      console.error('Error deleting expense:', error);
      alert('Failed to delete expense');
    }
  };

  const resetExpenseForm = () => {
    setFormData({
      description: '',
      amount: '',
      category: '',
      paymentMethod: '',
      expenseDateTime: '',
      authorizedBy: '',
      notes: ''
    });
    setEditingExpense(null);
  };

  const openExpenseDrawer = (expense = null) => {
    if (expense) {
      let dateTimeStr = '';
      if (expense.expenseTimestamp) {
        const date = expense.expenseTimestamp.toDate();
        dateTimeStr = date.toISOString().slice(0, 16);
      }
      setEditingExpense(expense);
      setFormData({
        description: expense.description || '',
        amount: expense.amount?.toString() || '',
        category: expense.category || '',
        paymentMethod: expense.paymentMethod || '',
        expenseDateTime: dateTimeStr,
        authorizedBy: expense.authorizedBy || '',
        notes: expense.notes || ''
      });
    } else {
      resetExpenseForm();
    }
    setDrawerVisible(true);
  };

  let filteredExpenses = expenses.filter(exp =>
    exp.description?.toLowerCase().includes(search.toLowerCase()) ||
    exp.category?.toLowerCase().includes(search.toLowerCase()) ||
    exp.paymentMethod?.toLowerCase().includes(search.toLowerCase()) ||
    exp.authorizedBy?.toLowerCase().includes(search.toLowerCase()) ||
    exp.notes?.toLowerCase().includes(search.toLowerCase())
  );
  filteredExpenses = getFilteredByDate(filteredExpenses);
  filteredExpenses.sort((a, b) => {
    if (a.expenseTimestamp && b.expenseTimestamp) {
      return b.expenseTimestamp.toDate() - a.expenseTimestamp.toDate();
    }
    return 0;
  });
  const totalExpenses = filteredExpenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);

  const exportExpensesToExcel = () => {
    if (filteredExpenses.length === 0) {
      alert('No data to export');
      return;
    }
    const exportData = filteredExpenses.map(exp => ({
      'Description': exp.description,
      'Category': exp.category,
      'Amount (KES)': exp.amount,
      'Payment Method': exp.paymentMethod,
      'Date & Time': exp.expenseTimestamp ? exp.expenseTimestamp.toDate().toLocaleString() : '',
      'Authorized By': exp.authorizedBy || '',
      'Notes': exp.notes || ''
    }));
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Expenses');
    XLSX.writeFile(wb, `expenses_${new Date().toISOString().slice(0,10)}.xlsx`);
  };

  // ----- SUPPLIER PURCHASES HANDLERS (unchanged) -----
  const fetchProducts = async () => {
    try {
      const snapshot = await getDocs(collection(db, 'products'));
      const productsData = snapshot.docs.map(doc => ({
        id: doc.id,
        title: doc.data().title,
        productNo: doc.data().productNo,
        price: doc.data().price,
        costPrice: doc.data().costPrice
      }));
      setProducts(productsData);
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };

  const fetchSupplierPurchases = async () => {
    setLoadingSuppliers(true);
    try {
      const snapshot = await getDocs(collection(db, 'supplier_purchases'));
      const purchases = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          createdAt: data.createdAt?.toDate?.() || new Date(data.createdAt),
          dueDate: data.dueDate ? data.dueDate.toDate() : null,
          amountPaid: data.amountPaid || 0,
          remainingBalance: (data.totalCost || 0) - (data.amountPaid || 0)
        };
      });
      purchases.sort((a, b) => b.createdAt - a.createdAt);
      setSupplierPurchases(purchases);
    } catch (error) {
      console.error('Error fetching supplier purchases:', error);
    } finally {
      setLoadingSuppliers(false);
    }
  };

  useEffect(() => {
    const qty = parseNumberFromInput(supplierFormData.quantity);
    const cost = parseNumberFromInput(supplierFormData.unitCost);
    if (!isNaN(qty) && !isNaN(cost)) {
      const total = qty * cost;
      setSupplierFormData(prev => ({ ...prev, totalCost: total.toString() }));
    } else {
      setSupplierFormData(prev => ({ ...prev, totalCost: '0' }));
    }
  }, [supplierFormData.quantity, supplierFormData.unitCost]);

  const handleSupplierSubmit = async (e) => {
    e.preventDefault();
    const qty = parseNumberFromInput(supplierFormData.quantity);
    const unitCost = parseNumberFromInput(supplierFormData.unitCost);
    if (!supplierFormData.supplierName || !supplierFormData.productTitle || isNaN(qty) || qty <= 0 || isNaN(unitCost) || unitCost <= 0 || !supplierFormData.authorizedBy) {
      alert('Please fill all required fields: Supplier, Product, Quantity (positive number), Unit Cost (positive number), Authorized By');
      return;
    }
    const total = qty * unitCost;
    let amountPaid = parseNumberFromInput(supplierFormData.amountPaid);
    if (isNaN(amountPaid)) amountPaid = 0;
    if (amountPaid > total) amountPaid = total;
    const remaining = total - amountPaid;
    const paymentStatus = remaining === 0 ? 'paid' : (amountPaid > 0 ? 'partial' : 'credit');
    
    setSupplierSubmitting(true);
    try {
      const purchaseData = {
        supplierName: supplierFormData.supplierName,
        productTitle: supplierFormData.productTitle,
        quantity: qty,
        unitCost: unitCost,
        totalCost: total,
        amountPaid: amountPaid,
        paymentStatus: paymentStatus,
        dueDate: supplierFormData.dueDate ? new Date(supplierFormData.dueDate) : null,
        authorizedBy: supplierFormData.authorizedBy,
        notes: supplierFormData.notes || '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      let purchaseId;
      if (editingSupplier) {
        await updateDoc(doc(db, 'supplier_purchases', editingSupplier.id), purchaseData);
        purchaseId = editingSupplier.id;
      } else {
        const docRef = await addDoc(collection(db, 'supplier_purchases'), purchaseData);
        purchaseId = docRef.id;
      }

      if (amountPaid > 0) {
        const expenseDescription = `Supplier: ${supplierFormData.supplierName}, Product: ${supplierFormData.productTitle}, Qty: ${qty} (Partial payment)`;
        const expenseData = {
          description: expenseDescription,
          amount: amountPaid,
          category: 'Inventory Purchase',
          paymentMethod: 'Bank Transfer',
          expenseTimestamp: Timestamp.fromDate(new Date()),
          authorizedBy: supplierFormData.authorizedBy,
          notes: `Auto-generated from supplier purchase ${purchaseId} - Payment of ${amountPaid}`,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        };
        await addDoc(collection(db, 'expenses'), expenseData);
      }

      setSupplierDrawerVisible(false);
      resetSupplierForm();
      fetchSupplierPurchases();
      fetchExpenses();
    } catch (error) {
      console.error('Error saving supplier purchase:', error);
      alert('Failed to save supplier purchase');
    } finally {
      setSupplierSubmitting(false);
    }
  };

  const recordSupplierPayment = async () => {
    if (!paymentModal) return;
    const purchase = paymentModal.purchase;
    const amount = parseNumberFromInput(paymentAmount);
    if (isNaN(amount) || amount <= 0) {
      alert('Please enter a valid amount');
      return;
    }
    const currentPaid = purchase.amountPaid || 0;
    const remaining = purchase.totalCost - currentPaid;
    if (amount > remaining) {
      alert(`Payment cannot exceed remaining balance of KES ${remaining.toLocaleString()}`);
      return;
    }
    setProcessingPayment(true);
    try {
      const newPaid = currentPaid + amount;
      const newStatus = newPaid === purchase.totalCost ? 'paid' : 'partial';
      const purchaseRef = doc(db, 'supplier_purchases', purchase.id);
      await updateDoc(purchaseRef, {
        amountPaid: newPaid,
        paymentStatus: newStatus,
        updatedAt: serverTimestamp()
      });

      const expenseDescription = `Supplier: ${purchase.supplierName}, Product: ${purchase.productTitle} - Payment of KES ${amount}`;
      const expenseData = {
        description: expenseDescription,
        amount: amount,
        category: 'Inventory Purchase',
        paymentMethod: paymentMethodForSupplier,
        expenseTimestamp: Timestamp.fromDate(new Date()),
        authorizedBy: purchase.authorizedBy,
        notes: paymentNotes || `Payment against purchase ${purchase.id}`,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      await addDoc(collection(db, 'expenses'), expenseData);

      await fetchSupplierPurchases();
      await fetchExpenses();
      
      setPaymentModal(null);
      setPaymentAmount('');
      setPaymentMethodForSupplier('Bank Transfer');
      setPaymentNotes('');
      alert('Payment recorded successfully');
    } catch (error) {
      console.error('Error recording payment:', error);
      alert('Failed to record payment');
    } finally {
      setProcessingPayment(false);
    }
  };

  const deleteSupplierPurchase = async (purchase) => {
    if (!window.confirm(`Delete purchase from ${purchase.supplierName}? This action cannot be undone.`)) return;
    try {
      await deleteDoc(doc(db, 'supplier_purchases', purchase.id));
      fetchSupplierPurchases();
    } catch (error) {
      console.error('Error deleting supplier purchase:', error);
      alert('Failed to delete');
    }
  };

  const resetSupplierForm = () => {
    setSupplierFormData({
      supplierName: '',
      productTitle: '',
      quantity: '',
      unitCost: '',
      totalCost: '',
      amountPaid: '0',
      paymentStatus: 'credit',
      dueDate: '',
      authorizedBy: '',
      notes: ''
    });
    setEditingSupplier(null);
  };

  const openSupplierDrawer = (purchase = null) => {
    if (purchase) {
      setEditingSupplier(purchase);
      setSupplierFormData({
        supplierName: purchase.supplierName || '',
        productTitle: purchase.productTitle || '',
        quantity: purchase.quantity?.toString() || '',
        unitCost: purchase.unitCost?.toString() || '',
        totalCost: purchase.totalCost?.toString() || '',
        amountPaid: (purchase.amountPaid || 0).toString(),
        paymentStatus: purchase.paymentStatus || 'credit',
        dueDate: purchase.dueDate ? purchase.dueDate.toISOString().slice(0, 10) : '',
        authorizedBy: purchase.authorizedBy || '',
        notes: purchase.notes || ''
      });
    } else {
      resetSupplierForm();
    }
    setSupplierDrawerVisible(true);
  };

  const filteredSupplierPurchases = supplierPurchases.filter(p =>
    p.supplierName?.toLowerCase().includes(supplierSearch.toLowerCase()) ||
    p.productTitle?.toLowerCase().includes(supplierSearch.toLowerCase()) ||
    p.authorizedBy?.toLowerCase().includes(supplierSearch.toLowerCase())
  );

  const totalOutstandingCredit = filteredSupplierPurchases.reduce((sum, p) => sum + (p.remainingBalance || 0), 0);

  const exportSuppliersToExcel = () => {
    if (filteredSupplierPurchases.length === 0) {
      alert('No supplier data to export');
      return;
    }
    const exportData = filteredSupplierPurchases.map(p => ({
      'Supplier': p.supplierName,
      'Product': p.productTitle,
      'Quantity': p.quantity,
      'Unit Cost (KES)': p.unitCost,
      'Total Cost (KES)': p.totalCost,
      'Amount Paid (KES)': p.amountPaid,
      'Remaining Balance (KES)': p.remainingBalance,
      'Status': p.paymentStatus,
      'Due Date': p.dueDate ? p.dueDate.toLocaleDateString() : '',
      'Authorized By': p.authorizedBy,
      'Notes': p.notes || '',
      'Date Created': new Date(p.createdAt).toLocaleDateString()
    }));
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Supplier Purchases');
    XLSX.writeFile(wb, `supplier_purchases_${new Date().toISOString().slice(0,10)}.xlsx`);
  };

  // ----- DEBTS/LOANS HANDLERS (unchanged) -----
  const fetchDebts = async () => {
    setLoadingDebts(true);
    try {
      const snapshot = await getDocs(collection(db, 'debts'));
      const debtsData = snapshot.docs.map(doc => {
        const data = doc.data();
        let dueDateObj = null;
        if (data.dueDate) {
          dueDateObj = data.dueDate.toDate ? data.dueDate.toDate() : new Date(data.dueDate);
        }
        return {
          id: doc.id,
          ...data,
          principal: data.principal || 0,
          interestRate: data.interestRate || 0,
          totalAmount: data.totalAmount || 0,
          amountPaid: data.amountPaid || 0,
          remainingBalance: (data.totalAmount || 0) - (data.amountPaid || 0),
          dueDate: dueDateObj,
          createdAt: data.createdAt?.toDate?.() || new Date(data.createdAt),
          status: data.status || 'active'
        };
      });
      debtsData.sort((a, b) => b.createdAt - a.createdAt);
      setDebts(debtsData);
    } catch (error) {
      console.error('Error fetching debts:', error);
    } finally {
      setLoadingDebts(false);
    }
  };

  useEffect(() => {
    const principal = parseNumberFromInput(debtFormData.principal);
    const rate = parseNumberFromInput(debtFormData.interestRate);
    if (!isNaN(principal) && !isNaN(rate)) {
      const total = principal + (principal * rate / 100);
      setDebtFormData(prev => ({ ...prev, totalAmount: total.toString() }));
    } else {
      setDebtFormData(prev => ({ ...prev, totalAmount: '0' }));
    }
  }, [debtFormData.principal, debtFormData.interestRate]);

  const handleDebtSubmit = async (e) => {
    e.preventDefault();
    const principal = parseNumberFromInput(debtFormData.principal);
    const totalAmount = parseNumberFromInput(debtFormData.totalAmount);
    let amountPaid = parseNumberFromInput(debtFormData.amountPaid);
    if (!debtFormData.creditor || isNaN(principal) || principal <= 0 || !debtFormData.authorizedBy) {
      alert('Please fill all required fields: Creditor, Principal (positive number), Authorized By');
      return;
    }
    if (isNaN(amountPaid)) amountPaid = 0;
    if (amountPaid > totalAmount) amountPaid = totalAmount;
    const remaining = totalAmount - amountPaid;
    const status = remaining === 0 ? 'paid' : 'active';

    setDebtSubmitting(true);
    try {
      const debtData = {
        creditor: debtFormData.creditor,
        type: debtFormData.type,
        principal: principal,
        interestRate: parseNumberFromInput(debtFormData.interestRate) || 0,
        totalAmount: totalAmount,
        amountPaid: amountPaid,
        remainingBalance: remaining,
        dueDate: debtFormData.dueDate ? new Date(debtFormData.dueDate) : null,
        status: status,
        authorizedBy: debtFormData.authorizedBy,
        notes: debtFormData.notes || '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      let debtId;
      if (editingDebt) {
        await updateDoc(doc(db, 'debts', editingDebt.id), debtData);
        debtId = editingDebt.id;
      } else {
        const docRef = await addDoc(collection(db, 'debts'), debtData);
        debtId = docRef.id;
      }

      if (amountPaid > 0) {
        const expenseDescription = `Debt Repayment: ${debtFormData.creditor} (${debtFormData.type}) - Principal: ${principal}, Interest: ${(principal * (parseNumberFromInput(debtFormData.interestRate)||0)/100).toFixed(2)}`;
        const expenseData = {
          description: expenseDescription,
          amount: amountPaid,
          category: 'Loan Repayment',
          paymentMethod: 'Bank Transfer',
          expenseTimestamp: Timestamp.fromDate(new Date()),
          authorizedBy: debtFormData.authorizedBy,
          notes: `Auto-generated from debt ${debtId} - Initial payment of ${amountPaid}`,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        };
        await addDoc(collection(db, 'expenses'), expenseData);
      }

      setDebtDrawerVisible(false);
      resetDebtForm();
      fetchDebts();
      fetchExpenses();
    } catch (error) {
      console.error('Error saving debt:', error);
      alert('Failed to save debt record');
    } finally {
      setDebtSubmitting(false);
    }
  };

  const recordDebtPayment = async () => {
    if (!debtPaymentModal) return;
    const debt = debtPaymentModal.debt;
    const amount = parseNumberFromInput(debtPaymentAmount);
    if (isNaN(amount) || amount <= 0) {
      alert('Please enter a valid amount');
      return;
    }
    const currentPaid = debt.amountPaid || 0;
    const remaining = debt.totalAmount - currentPaid;
    if (amount > remaining) {
      alert(`Payment cannot exceed remaining balance of KES ${remaining.toLocaleString()}`);
      return;
    }
    setProcessingDebtPayment(true);
    try {
      const newPaid = currentPaid + amount;
      const newRemaining = debt.totalAmount - newPaid;
      const newStatus = newRemaining === 0 ? 'paid' : 'active';
      const debtRef = doc(db, 'debts', debt.id);
      await updateDoc(debtRef, {
        amountPaid: newPaid,
        remainingBalance: newRemaining,
        status: newStatus,
        updatedAt: serverTimestamp()
      });

      const expenseDescription = `Debt Repayment: ${debt.creditor} (${debt.type}) - Payment of KES ${amount}`;
      const expenseData = {
        description: expenseDescription,
        amount: amount,
        category: 'Loan Repayment',
        paymentMethod: debtPaymentMethod,
        expenseTimestamp: Timestamp.fromDate(new Date()),
        authorizedBy: debt.authorizedBy,
        notes: debtPaymentNotes || `Payment against debt ${debt.id}`,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      await addDoc(collection(db, 'expenses'), expenseData);

      await fetchDebts();
      await fetchExpenses();
      
      setDebtPaymentModal(null);
      setDebtPaymentAmount('');
      setDebtPaymentMethod('Bank Transfer');
      setDebtPaymentNotes('');
      alert('Payment recorded successfully');
    } catch (error) {
      console.error('Error recording debt payment:', error);
      alert('Failed to record payment');
    } finally {
      setProcessingDebtPayment(false);
    }
  };

  const deleteDebt = async (debt) => {
    if (!window.confirm(`Delete debt record for ${debt.creditor}? This will NOT delete expense entries already created.`)) return;
    try {
      await deleteDoc(doc(db, 'debts', debt.id));
      fetchDebts();
    } catch (error) {
      console.error('Error deleting debt:', error);
      alert('Failed to delete debt');
    }
  };

  const resetDebtForm = () => {
    setDebtFormData({
      creditor: '',
      type: 'bank',
      principal: '',
      interestRate: '',
      totalAmount: '',
      amountPaid: '0',
      dueDate: '',
      status: 'active',
      authorizedBy: '',
      notes: ''
    });
    setEditingDebt(null);
  };

  const openDebtDrawer = (debt = null) => {
    if (debt) {
      setEditingDebt(debt);
      setDebtFormData({
        creditor: debt.creditor || '',
        type: debt.type || 'bank',
        principal: debt.principal?.toString() || '',
        interestRate: debt.interestRate?.toString() || '',
        totalAmount: debt.totalAmount?.toString() || '',
        amountPaid: debt.amountPaid?.toString() || '0',
        dueDate: debt.dueDate ? debt.dueDate.toISOString().slice(0, 10) : '',
        status: debt.status || 'active',
        authorizedBy: debt.authorizedBy || '',
        notes: debt.notes || ''
      });
    } else {
      resetDebtForm();
    }
    setDebtDrawerVisible(true);
  };

  const filteredDebts = debts.filter(d =>
    d.creditor?.toLowerCase().includes(debtSearch.toLowerCase()) ||
    d.type?.toLowerCase().includes(debtSearch.toLowerCase()) ||
    d.authorizedBy?.toLowerCase().includes(debtSearch.toLowerCase())
  );

  const totalDebtOutstanding = filteredDebts.reduce((sum, d) => sum + (d.remainingBalance || 0), 0);
  const totalDebtPrincipal = filteredDebts.reduce((sum, d) => sum + (d.principal || 0), 0);

  const debtTotalPages = Math.ceil(filteredDebts.length / debtItemsPerPage);
  const paginatedDebts = filteredDebts.slice((debtCurrentPage - 1) * debtItemsPerPage, debtCurrentPage * debtItemsPerPage);

  const exportDebtsToExcel = () => {
    if (filteredDebts.length === 0) {
      alert('No debt data to export');
      return;
    }
    const exportData = filteredDebts.map(d => ({
      'Creditor': d.creditor,
      'Type': d.type,
      'Principal (KES)': d.principal,
      'Interest Rate (%)': d.interestRate,
      'Total Amount (KES)': d.totalAmount,
      'Amount Paid (KES)': d.amountPaid,
      'Remaining Balance (KES)': d.remainingBalance,
      'Status': d.status,
      'Due Date': d.dueDate ? d.dueDate.toLocaleDateString() : '',
      'Authorized By': d.authorizedBy,
      'Notes': d.notes || '',
      'Date Created': new Date(d.createdAt).toLocaleDateString()
    }));
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Debts');
    XLSX.writeFile(wb, `debts_${new Date().toISOString().slice(0,10)}.xlsx`);
  };

  // ----- SALARIES HANDLERS -----
  const fetchWorkers = async () => {
    setLoadingWorkers(true);
    try {
      const q = query(collection(db, 'employees'), orderBy('name', 'asc'));
      const snapshot = await getDocs(q);
      const workersData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        hiredDate: doc.data().hiredDate ? doc.data().hiredDate.toDate() : null,
        baseSalary: doc.data().baseSalary || 0
      }));
      setWorkers(workersData);
    } catch (error) {
      console.error('Error fetching workers:', error);
    } finally {
      setLoadingWorkers(false);
    }
  };

  const fetchSalaryPayments = async () => {
    setLoadingPayments(true);
    try {
      const q = query(collection(db, 'salary_payments'), orderBy('paymentDate', 'desc'));
      const snapshot = await getDocs(q);
      const payments = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        paymentDate: doc.data().paymentDate?.toDate?.() || new Date(doc.data().paymentDate)
      }));
      setSalaryPayments(payments);
    } catch (error) {
      console.error('Error fetching salary payments:', error);
    } finally {
      setLoadingPayments(false);
    }
  };

  const handleWorkerSubmit = async (e) => {
    e.preventDefault();
    if (!workerFormData.name || !workerFormData.position || !workerFormData.baseSalary) {
      alert('Please fill required fields: Name, Position, Base Salary');
      return;
    }
    setWorkerSubmitting(true);
    try {
      const workerData = {
        name: workerFormData.name,
        position: workerFormData.position,
        baseSalary: parseFloat(workerFormData.baseSalary),
        phone: workerFormData.phone || '',
        email: workerFormData.email || '',
        hiredDate: workerFormData.hiredDate ? Timestamp.fromDate(new Date(workerFormData.hiredDate)) : null,
        isActive: workerFormData.isActive,
        updatedAt: serverTimestamp()
      };
      if (editingWorker) {
        await updateDoc(doc(db, 'employees', editingWorker.id), workerData);
      } else {
        workerData.createdAt = serverTimestamp();
        await addDoc(collection(db, 'employees'), workerData);
      }
      setWorkerDrawerVisible(false);
      resetWorkerForm();
      fetchWorkers();
    } catch (error) {
      console.error('Error saving worker:', error);
      alert('Failed to save worker');
    } finally {
      setWorkerSubmitting(false);
    }
  };

  const deleteWorker = async (worker) => {
    if (!window.confirm(`Delete worker ${worker.name}? This will not delete their salary history.`)) return;
    try {
      await deleteDoc(doc(db, 'employees', worker.id));
      fetchWorkers();
      setDeleteWorkerConfirm(null);
    } catch (error) {
      console.error('Error deleting worker:', error);
      alert('Failed to delete worker');
    }
  };

  const resetWorkerForm = () => {
    setWorkerFormData({
      name: '',
      position: '',
      baseSalary: '',
      phone: '',
      email: '',
      hiredDate: '',
      isActive: true
    });
    setEditingWorker(null);
  };

  const openWorkerDrawer = (worker = null) => {
    if (worker) {
      setEditingWorker(worker);
      setWorkerFormData({
        name: worker.name || '',
        position: worker.position || '',
        baseSalary: worker.baseSalary?.toString() || '',
        phone: worker.phone || '',
        email: worker.email || '',
        hiredDate: worker.hiredDate ? worker.hiredDate.toISOString().slice(0,10) : '',
        isActive: worker.isActive !== undefined ? worker.isActive : true
      });
    } else {
      resetWorkerForm();
    }
    setWorkerDrawerVisible(true);
  };

  const recordSalaryPayment = async () => {
    if (!selectedWorkerForPayment) return;
    const amount = parseNumberFromInput(salaryPaymentAmount);
    if (isNaN(amount) || amount <= 0) {
      alert('Please enter a valid amount');
      return;
    }
    if (!salaryPaymentAuthorizedBy) {
      alert('Please enter Authorized By');
      return;
    }
    setProcessingSalaryPayment(true);
    try {
      // 1. Create salary payment record
      const paymentData = {
        employeeId: selectedWorkerForPayment.id,
        employeeName: selectedWorkerForPayment.name,
        amount: amount,
        paymentDate: serverTimestamp(),
        paymentMethod: salaryPaymentMethod,
        authorizedBy: salaryPaymentAuthorizedBy,
        notes: salaryPaymentNotes || '',
        createdAt: serverTimestamp()
      };
      await addDoc(collection(db, 'salary_payments'), paymentData);

      // 2. Create an expense entry with category "Salaries & Wages"
      const expenseData = {
        description: `Salary payment - ${selectedWorkerForPayment.name} (${selectedWorkerForPayment.position})`,
        amount: amount,
        category: 'Salaries & Wages',
        paymentMethod: salaryPaymentMethod,
        expenseTimestamp: Timestamp.fromDate(new Date()),
        authorizedBy: salaryPaymentAuthorizedBy,
        notes: salaryPaymentNotes || `Salary for ${selectedWorkerForPayment.name}`,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      await addDoc(collection(db, 'expenses'), expenseData);

      // Refresh data
      await fetchSalaryPayments();
      await fetchExpenses();
      
      setSalaryPaymentDrawer(false);
      setSelectedWorkerForPayment(null);
      setSalaryPaymentAmount('');
      setSalaryPaymentMethod('Cash');
      setSalaryPaymentNotes('');
      setSalaryPaymentAuthorizedBy('');
      alert('Salary payment recorded successfully');
    } catch (error) {
      console.error('Error recording salary payment:', error);
      alert('Failed to record salary payment');
    } finally {
      setProcessingSalaryPayment(false);
    }
  };

  const filteredWorkers = workers.filter(w =>
    w.name?.toLowerCase().includes(workerSearch.toLowerCase()) ||
    w.position?.toLowerCase().includes(workerSearch.toLowerCase())
  );

  const filteredSalaryPayments = salaryPayments.filter(p =>
    salaryFilterWorker === 'all' ? true : p.employeeId === salaryFilterWorker
  );
  const salaryPaymentsTotalPages = Math.ceil(filteredSalaryPayments.length / salaryPaymentsPerPage);
  const paginatedSalaryPayments = filteredSalaryPayments.slice((salaryPaymentsCurrentPage - 1) * salaryPaymentsPerPage, salaryPaymentsCurrentPage * salaryPaymentsPerPage);

  const exportSalaryPaymentsToExcel = () => {
    if (filteredSalaryPayments.length === 0) {
      alert('No salary payment data to export');
      return;
    }
    const exportData = filteredSalaryPayments.map(p => ({
      'Employee': p.employeeName,
      'Amount (KES)': p.amount,
      'Payment Date': p.paymentDate.toLocaleDateString(),
      'Payment Method': p.paymentMethod,
      'Authorized By': p.authorizedBy,
      'Notes': p.notes || ''
    }));
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Salary Payments');
    XLSX.writeFile(wb, `salary_payments_${new Date().toISOString().slice(0,10)}.xlsx`);
  };

  // Helper functions
  const formatDateTime = (timestamp) => {
    if (!timestamp) return '-';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleString();
  };
  const formatDateOnly = (timestamp) => {
    if (!timestamp) return '-';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString();
  };
  const formatTimeOnly = (timestamp) => {
    if (!timestamp) return '-';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };
  const formatCurrency = (value) => `KES ${value?.toLocaleString() || 0}`;

  // Loading state for expenses only
  if (loading && activeTab === 'expenses') {
    return (
      <div className="relative min-h-screen bg-white">
        <div className="fixed inset-y-0 left-0 z-20">
          <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} mobileMenuOpen={mobileMenuOpen} setMobileMenuOpen={setMobileMenuOpen} />
        </div>
        <div className={`flex items-center justify-center min-h-screen p-4 transition-all duration-300 ${collapsed ? 'lg:ml-20' : 'lg:ml-64'} ml-0`}>
          <LoaderIcon className="animate-spin h-10 w-10 text-blue-500" />
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-white">
      {/* Fixed Sidebar */}
      <div className="fixed inset-y-0 left-0 z-20">
        <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} mobileMenuOpen={mobileMenuOpen} setMobileMenuOpen={setMobileMenuOpen} />
      </div>

      {/* Scrollable Main Content */}
      <div className={`transition-all duration-300 ${collapsed ? 'lg:ml-20' : 'lg:ml-64'} ml-0`}>
        <div className="p-4 md:p-6 lg:p-8 overflow-y-auto">
          {/* Tabs */}
          <div className="flex flex-wrap border-b border-gray-200 mb-6 gap-1">
            <button
              onClick={() => setActiveTab('expenses')}
              className={`px-6 py-3 text-sm font-medium transition-colors ${
                activeTab === 'expenses'
                  ? 'border-b-2 border-blue-500 text-blue-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <DollarSign size={16} className="inline mr-2" /> Expenses
            </button>
            <button
              onClick={() => setActiveTab('suppliers')}
              className={`px-6 py-3 text-sm font-medium transition-colors ${
                activeTab === 'suppliers'
                  ? 'border-b-2 border-blue-500 text-blue-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Truck size={16} className="inline mr-2" /> Supplier Purchases
            </button>
            <button
              onClick={() => setActiveTab('debts')}
              className={`px-6 py-3 text-sm font-medium transition-colors ${
                activeTab === 'debts'
                  ? 'border-b-2 border-blue-500 text-blue-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Landmark size={16} className="inline mr-2" /> Debts / Loans
            </button>
            <button
              onClick={() => setActiveTab('salaries')}
              className={`px-6 py-3 text-sm font-medium transition-colors ${
                activeTab === 'salaries'
                  ? 'border-b-2 border-blue-500 text-blue-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Users size={16} className="inline mr-2" /> Salaries
            </button>
          </div>

          {/* ==================== EXPENSES TAB ==================== */}
          {activeTab === 'expenses' && (
            <>
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                <div>
                  <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Expense Tracker</h1>
                  <p className="text-gray-500 text-sm">Manage all paid expenses</p>
                </div>
                <button onClick={() => openExpenseDrawer()} className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-cyan-500 text-white rounded-lg hover:from-blue-700 hover:to-cyan-600 transition">
                  <PlusIcon size={18} /> Add Expense
                </button>
              </div>

              <div className="mb-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-4 border border-gray-200">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-blue-100 rounded-full"><DollarSign className="text-blue-600" size={24} /></div>
                  <div><p className="text-gray-500 text-sm">Total Expenses (filtered)</p><p className="text-2xl font-bold text-gray-900">KES {totalExpenses.toLocaleString()}</p></div>
                </div>
              </div>

              <div className="mb-6 flex flex-wrap gap-4 items-center justify-between">
                <div className="flex flex-wrap gap-3 items-center">
                  <div className="relative">
                    <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                    <input type="text" placeholder="Search expenses..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-72 pl-10 pr-4 py-2 bg-white border border-gray-300 rounded-lg text-gray-900" />
                  </div>
                  <div className="flex items-center gap-2 bg-white border border-gray-300 rounded-lg px-3 py-2">
                    <FilterIcon size={16} className="text-gray-500" />
                    <select value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} className="bg-transparent text-gray-700 text-sm">
                      <option value="all">All Time</option>
                      <option value="today">Today</option>
                      <option value="week">This Week</option>
                      <option value="month">This Month</option>
                    </select>
                  </div>
                </div>
                <button onClick={exportExpensesToExcel} className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">
                  <DownloadIcon size={18} /> Export Excel
                </button>
              </div>

              <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="py-3 px-4 text-left text-sm font-medium text-gray-500">Description</th>
                        <th className="py-3 px-4 text-left text-sm font-medium text-gray-500">Category</th>
                        <th className="py-3 px-4 text-left text-sm font-medium text-gray-500">Amount (KES)</th>
                        <th className="py-3 px-4 text-left text-sm font-medium text-gray-500">Payment Method</th>
                        <th className="py-3 px-4 text-left text-sm font-medium text-gray-500">Date</th>
                        <th className="py-3 px-4 text-left text-sm font-medium text-gray-500">Time</th>
                        <th className="py-3 px-4 text-left text-sm font-medium text-gray-500">Authorized By</th>
                        <th className="py-3 px-4 text-left text-sm font-medium text-gray-500">Notes</th>
                        <th className="py-3 px-4 text-left text-sm font-medium text-gray-500">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {filteredExpenses.length > 0 ? (
                        filteredExpenses.map(exp => (
                          <tr key={exp.id} className="hover:bg-gray-50">
                            <td className="py-3 px-4 text-gray-900 max-w-xs truncate">{exp.description}</td>
                            <td className="py-3 px-4"><span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs">{exp.category}</span></td>
                            <td className="py-3 px-4 text-green-600 font-medium">KES {exp.amount?.toLocaleString()}</td>
                            <td className="py-3 px-4 text-gray-600">{exp.paymentMethod}</td>
                            <td className="py-3 px-4 text-gray-600">{formatDateOnly(exp.expenseTimestamp)}</td>
                            <td className="py-3 px-4 text-gray-600">{formatTimeOnly(exp.expenseTimestamp)}</td>
                            <td className="py-3 px-4 text-gray-600">{exp.authorizedBy || '-'}</td>
                            <td className="py-3 px-4 text-gray-500 max-w-xs truncate">{exp.notes || '-'}</td>
                            <td className="py-3 px-4 flex gap-2">
                              <button onClick={() => openExpenseDrawer(exp)} className="p-1.5 bg-blue-50 text-blue-600 rounded hover:bg-blue-100"><EditIcon size={16} /></button>
                              <button onClick={() => setDeleteConfirm(exp)} className="p-1.5 bg-red-50 text-red-600 rounded hover:bg-red-100"><TrashIcon size={16} /></button>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr><td colSpan="9" className="py-12 text-center text-gray-400"><AlertIcon className="mx-auto h-12 w-12 mb-4" />No expenses found</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* ==================== SUPPLIER PURCHASES TAB ==================== */}
          {activeTab === 'suppliers' && (
            <>
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                <div>
                  <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Supplier Purchases</h1>
                  <p className="text-gray-500 text-sm">Track stock from suppliers – record partial payments and outstanding balances</p>
                </div>
                <button onClick={() => openSupplierDrawer()} className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-500 text-white rounded-lg hover:from-purple-700 hover:to-indigo-600 transition">
                  <PlusIcon size={18} /> Add Supplier Purchase
                </button>
              </div>

              <div className="mb-6 bg-gradient-to-r from-yellow-50 to-orange-50 rounded-xl p-4 border border-gray-200">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-yellow-100 rounded-full"><Wallet className="text-yellow-600" size={24} /></div>
                  <div><p className="text-gray-500 text-sm">Total Outstanding Credit</p><p className="text-2xl font-bold text-gray-900">KES {totalOutstandingCredit.toLocaleString()}</p></div>
                </div>
              </div>

              <div className="mb-6 flex flex-wrap gap-4 items-center justify-between">
                <div className="relative w-72">
                  <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                  <input type="text" placeholder="Search supplier or product..." value={supplierSearch} onChange={(e) => setSupplierSearch(e.target.value)} className="w-full pl-10 pr-4 py-2 bg-white border border-gray-300 rounded-lg text-gray-900" />
                </div>
                <button onClick={exportSuppliersToExcel} className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">
                  <DownloadIcon size={18} /> Export Excel
                </button>
              </div>

              {loadingSuppliers ? (
                <div className="flex justify-center py-12"><LoaderIcon className="animate-spin h-8 w-8 text-purple-500" /></div>
              ) : (
                <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50 border-b border-gray-200">
                        <tr>
                          <th className="py-3 px-4 text-left text-sm font-medium text-gray-500">Supplier</th>
                          <th className="py-3 px-4 text-left text-sm font-medium text-gray-500">Product</th>
                          <th className="py-3 px-4 text-right text-sm font-medium text-gray-500">Qty</th>
                          <th className="py-3 px-4 text-right text-sm font-medium text-gray-500">Unit Cost (KES)</th>
                          <th className="py-3 px-4 text-right text-sm font-medium text-gray-500">Total (KES)</th>
                          <th className="py-3 px-4 text-right text-sm font-medium text-gray-500">Paid (KES)</th>
                          <th className="py-3 px-4 text-right text-sm font-medium text-gray-500">Balance (KES)</th>
                          <th className="py-3 px-4 text-left text-sm font-medium text-gray-500">Status</th>
                          <th className="py-3 px-4 text-left text-sm font-medium text-gray-500">Due Date</th>
                          <th className="py-3 px-4 text-left text-sm font-medium text-gray-500">Authorized By</th>
                          <th className="py-3 px-4 text-left text-sm font-medium text-gray-500">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {filteredSupplierPurchases.length > 0 ? (
                          filteredSupplierPurchases.map(p => {
                            const balance = (p.totalCost || 0) - (p.amountPaid || 0);
                            const status = balance === 0 ? 'paid' : (p.amountPaid > 0 ? 'partial' : 'credit');
                            return (
                              <tr key={p.id} className="hover:bg-gray-50">
                                <td className="py-3 px-4 text-gray-900">{p.supplierName}</td>
                                <td className="py-3 px-4 text-gray-700">{p.productTitle}</td>
                                <td className="py-3 px-4 text-right text-gray-700">{p.quantity}</td>
                                <td className="py-3 px-4 text-right text-gray-700">{p.unitCost?.toLocaleString()}</td>
                                <td className="py-3 px-4 text-right font-medium text-purple-600">{p.totalCost?.toLocaleString()}</td>
                                <td className="py-3 px-4 text-right text-green-600">{p.amountPaid?.toLocaleString()}</td>
                                <td className="py-3 px-4 text-right font-medium text-red-600">{balance.toLocaleString()}</td>
                                <td className="py-3 px-4">
                                  <span className={`px-2 py-1 rounded-full text-xs ${
                                    status === 'paid' ? 'bg-green-100 text-green-700' : 
                                    status === 'partial' ? 'bg-blue-100 text-blue-700' : 
                                    'bg-yellow-100 text-yellow-700'
                                  }`}>
                                    {status === 'paid' ? 'Paid' : status === 'partial' ? 'Partial' : 'Credit'}
                                  </span>
                                </td>
                                <td className="py-3 px-4 text-gray-600">{p.dueDate ? p.dueDate.toLocaleDateString() : '-'}</td>
                                <td className="py-3 px-4 text-gray-600">{p.authorizedBy}</td>
                                <td className="py-3 px-4 flex gap-2">
                                  {balance > 0 && (
                                    <button onClick={() => setPaymentModal({ purchase: p })} className="p-1.5 bg-green-50 text-green-600 rounded hover:bg-green-100" title="Make Payment">
                                      <Wallet size={16} />
                                    </button>
                                  )}
                                  <button onClick={() => openSupplierDrawer(p)} className="p-1.5 bg-blue-50 text-blue-600 rounded hover:bg-blue-100"><EditIcon size={16} /></button>
                                  <button onClick={() => setDeleteSupplierConfirm(p)} className="p-1.5 bg-red-50 text-red-600 rounded hover:bg-red-100"><TrashIcon size={16} /></button>
                                </td>
                              </tr>
                            );
                          })
                        ) : (
                          <tr><td colSpan="11" className="py-12 text-center text-gray-400"><AlertIcon className="mx-auto h-12 w-12 mb-4" />No supplier purchases found</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}

          {/* ==================== DEBTS / LOANS TAB ==================== */}
          {activeTab === 'debts' && (
            <>
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                <div>
                  <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Debts & Loans</h1>
                  <p className="text-gray-500 text-sm">Track debts from banks, SACCOS, or loans. Each payment creates an expense entry.</p>
                </div>
                <button onClick={() => openDebtDrawer()} className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-cyan-500 text-white rounded-lg hover:from-blue-700 hover:to-cyan-600 transition">
                  <PlusIcon size={18} /> Add Debt/Loan
                </button>
              </div>

              {/* Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-4 border border-gray-200">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-blue-100 rounded-full"><Banknote className="text-blue-600" size={24} /></div>
                    <div><p className="text-gray-500 text-sm">Total Principal</p><p className="text-2xl font-bold text-gray-900">{formatCurrency(totalDebtPrincipal)}</p></div>
                  </div>
                </div>
                <div className="bg-gradient-to-r from-yellow-50 to-orange-50 rounded-xl p-4 border border-gray-200">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-yellow-100 rounded-full"><Wallet className="text-yellow-600" size={24} /></div>
                    <div><p className="text-gray-500 text-sm">Outstanding Balance</p><p className="text-2xl font-bold text-red-600">{formatCurrency(totalDebtOutstanding)}</p></div>
                  </div>
                </div>
                <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl p-4 border border-gray-200">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-green-100 rounded-full"><CheckCircle className="text-green-600" size={24} /></div>
                    <div><p className="text-gray-500 text-sm">Total Paid</p><p className="text-2xl font-bold text-green-600">{formatCurrency(totalDebtPrincipal - totalDebtOutstanding)}</p></div>
                  </div>
                </div>
              </div>

              {/* Filters */}
              <div className="mb-6 flex flex-wrap gap-4 items-center justify-between">
                <div className="relative w-72">
                  <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                  <input type="text" placeholder="Search by creditor, type..." value={debtSearch} onChange={(e) => setDebtSearch(e.target.value)} className="w-full pl-10 pr-4 py-2 bg-white border border-gray-300 rounded-lg text-gray-900" />
                </div>
                <button onClick={exportDebtsToExcel} className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">
                  <DownloadIcon size={18} /> Export Excel
                </button>
              </div>

              {loadingDebts ? (
                <div className="flex justify-center py-12"><LoaderIcon className="animate-spin h-8 w-8 text-blue-500" /></div>
              ) : paginatedDebts.length === 0 ? (
                <div className="bg-white border border-gray-200 rounded-xl p-12 text-center text-gray-400">
                  <AlertIcon className="mx-auto h-12 w-12 mb-4" />
                  No debts or loans found. Click "Add Debt/Loan" to get started.
                </div>
              ) : (
                <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50 border-b border-gray-200">
                        <tr>
                          <th className="py-3 px-4 text-left text-sm font-medium text-gray-500">Creditor</th>
                          <th className="py-3 px-4 text-left text-sm font-medium text-gray-500">Type</th>
                          <th className="py-3 px-4 text-right text-sm font-medium text-gray-500">Principal (KES)</th>
                          <th className="py-3 px-4 text-right text-sm font-medium text-gray-500">Interest (%)</th>
                          <th className="py-3 px-4 text-right text-sm font-medium text-gray-500">Total (KES)</th>
                          <th className="py-3 px-4 text-right text-sm font-medium text-gray-500">Paid (KES)</th>
                          <th className="py-3 px-4 text-right text-sm font-medium text-gray-500">Balance (KES)</th>
                          <th className="py-3 px-4 text-left text-sm font-medium text-gray-500">Status</th>
                          <th className="py-3 px-4 text-left text-sm font-medium text-gray-500">Due Date</th>
                          <th className="py-3 px-4 text-left text-sm font-medium text-gray-500">Authorized By</th>
                          <th className="py-3 px-4 text-left text-sm font-medium text-gray-500">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {paginatedDebts.map(debt => {
                          const balance = debt.remainingBalance;
                          return (
                            <tr key={debt.id} className="hover:bg-gray-50">
                              <td className="py-3 px-4 text-gray-900 font-medium">{debt.creditor}</td>
                              <td className="py-3 px-4">
                                <span className={`px-2 py-1 rounded-full text-xs ${
                                  debt.type === 'bank' ? 'bg-blue-100 text-blue-700' :
                                  debt.type === 'saccos' ? 'bg-purple-100 text-purple-700' :
                                  'bg-green-100 text-green-700'
                                }`}>
                                  {debt.type === 'bank' ? 'Bank' : debt.type === 'saccos' ? 'SACCO' : 'Loan'}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right text-gray-700">{formatCurrency(debt.principal)}</td>
                              <td className="py-3 px-4 text-right text-gray-700">{debt.interestRate}%</td>
                              <td className="py-3 px-4 text-right font-medium text-purple-600">{formatCurrency(debt.totalAmount)}</td>
                              <td className="py-3 px-4 text-right text-green-600">{formatCurrency(debt.amountPaid)}</td>
                              <td className="py-3 px-4 text-right font-medium text-red-600">{formatCurrency(balance)}</td>
                              <td className="py-3 px-4">
                                <span className={`px-2 py-1 rounded-full text-xs ${
                                  debt.status === 'paid' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                                }`}>
                                  {debt.status === 'paid' ? 'Paid' : 'Active'}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-gray-600">{debt.dueDate ? debt.dueDate.toLocaleDateString() : '-'}</td>
                              <td className="py-3 px-4 text-gray-600">{debt.authorizedBy}</td>
                              <td className="py-3 px-4 flex gap-2">
                                {balance > 0 && (
                                  <button onClick={() => setDebtPaymentModal({ debt })} className="p-1.5 bg-green-50 text-green-600 rounded hover:bg-green-100" title="Make Payment">
                                    <Wallet size={16} />
                                  </button>
                                )}
                                <button onClick={() => openDebtDrawer(debt)} className="p-1.5 bg-blue-50 text-blue-600 rounded hover:bg-blue-100"><EditIcon size={16} /></button>
                                <button onClick={() => setDeleteDebtConfirm(debt)} className="p-1.5 bg-red-50 text-red-600 rounded hover:bg-red-100"><TrashIcon size={16} /></button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  {debtTotalPages > 1 && (
                    <div className="flex justify-center gap-2 py-4 border-t border-gray-200">
                      <button onClick={() => setDebtCurrentPage(p => Math.max(1, p-1))} disabled={debtCurrentPage === 1} className="px-3 py-1 bg-gray-100 rounded disabled:opacity-50">Prev</button>
                      <span className="px-3 py-1">Page {debtCurrentPage} of {debtTotalPages}</span>
                      <button onClick={() => setDebtCurrentPage(p => Math.min(debtTotalPages, p+1))} disabled={debtCurrentPage === debtTotalPages} className="px-3 py-1 bg-gray-100 rounded disabled:opacity-50">Next</button>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* ==================== SALARIES TAB ==================== */}
          {activeTab === 'salaries' && (
            <div className="space-y-6">
              {/* Workers Management Section */}
              <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center flex-wrap gap-2">
                  <div>
                    <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2"><Users size={20} /> Workers / Employees</h2>
                    <p className="text-gray-500 text-sm">Manage your workforce – add, edit, or remove workers</p>
                  </div>
                  <button onClick={() => openWorkerDrawer()} className="flex items-center gap-2 px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm">
                    <UserPlus size={16} /> Add Worker
                  </button>
                </div>
                <div className="p-4">
                  <div className="relative w-72 mb-4">
                    <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                    <input type="text" placeholder="Search workers by name or position..." value={workerSearch} onChange={(e) => setWorkerSearch(e.target.value)} className="w-full pl-10 pr-4 py-2 bg-white border border-gray-300 rounded-lg text-gray-900" />
                  </div>
                  {loadingWorkers ? (
                    <div className="flex justify-center py-8"><LoaderIcon className="animate-spin h-8 w-8 text-blue-500" /></div>
                  ) : filteredWorkers.length === 0 ? (
                    <div className="text-center py-8 text-gray-400"><AlertIcon className="mx-auto h-12 w-12 mb-2" />No workers found. Click "Add Worker" to get started.</div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="py-2 px-3 text-left text-gray-600">Name</th>
                            <th className="py-2 px-3 text-left text-gray-600">Position</th>
                            <th className="py-2 px-3 text-right text-gray-600">Base Salary (KES)</th>
                            <th className="py-2 px-3 text-left text-gray-600">Phone</th>
                            <th className="py-2 px-3 text-left text-gray-600">Hired Date</th>
                            <th className="py-2 px-3 text-center text-gray-600">Status</th>
                            <th className="py-2 px-3 text-center text-gray-600">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {filteredWorkers.map(worker => (
                            <tr key={worker.id} className="hover:bg-gray-50">
                              <td className="py-2 px-3 font-medium text-gray-900">{worker.name}</td>
                              <td className="py-2 px-3 text-gray-600">{worker.position}</td>
                              <td className="py-2 px-3 text-right text-gray-700">{formatCurrency(worker.baseSalary)}</td>
                              <td className="py-2 px-3 text-gray-500">{worker.phone || '-'}</td>
                              <td className="py-2 px-3 text-gray-500">{worker.hiredDate ? worker.hiredDate.toLocaleDateString() : '-'}</td>
                              <td className="py-2 px-3 text-center">
                                <span className={`px-2 py-0.5 rounded-full text-xs ${worker.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                  {worker.isActive ? 'Active' : 'Inactive'}
                                </span>
                              </td>
                              <td className="py-2 px-3 text-center flex gap-2 justify-center">
                                <button onClick={() => { setSelectedWorkerForPayment(worker); setSalaryPaymentDrawer(true); }} className="p-1 bg-green-100 text-green-600 rounded hover:bg-green-200" title="Pay Salary"><Wallet size={16} /></button>
                                <button onClick={() => openWorkerDrawer(worker)} className="p-1 bg-blue-100 text-blue-600 rounded hover:bg-blue-200"><EditIcon size={16} /></button>
                                <button onClick={() => setDeleteWorkerConfirm(worker)} className="p-1 bg-red-100 text-red-600 rounded hover:bg-red-200"><TrashIcon size={16} /></button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>

              {/* Salary Payments History Section */}
              <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center flex-wrap gap-2">
                  <div>
                    <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2"><ReceiptText size={20} /> Salary Payment History</h2>
                    <p className="text-gray-500 text-sm">All salary payments – each payment is also recorded as an expense</p>
                  </div>
                  <div className="flex gap-2">
                    <select value={salaryFilterWorker} onChange={(e) => setSalaryFilterWorker(e.target.value)} className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm">
                      <option value="all">All Workers</option>
                      {workers.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                    </select>
                    <button onClick={exportSalaryPaymentsToExcel} className="flex items-center gap-2 px-3 py-1.5 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm">
                      <DownloadIcon size={16} /> Export
                    </button>
                  </div>
                </div>
                <div className="p-4">
                  {loadingPayments ? (
                    <div className="flex justify-center py-8"><LoaderIcon className="animate-spin h-8 w-8 text-blue-500" /></div>
                  ) : paginatedSalaryPayments.length === 0 ? (
                    <div className="text-center py-8 text-gray-400"><AlertIcon className="mx-auto h-12 w-12 mb-2" />No salary payments recorded yet.</div>
                  ) : (
                    <>
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead className="bg-gray-50">
                            <tr>
                              <th className="py-2 px-3 text-left text-gray-600">Employee</th>
                              <th className="py-2 px-3 text-right text-gray-600">Amount (KES)</th>
                              <th className="py-2 px-3 text-left text-gray-600">Payment Date</th>
                              <th className="py-2 px-3 text-left text-gray-600">Method</th>
                              <th className="py-2 px-3 text-left text-gray-600">Authorized By</th>
                              <th className="py-2 px-3 text-left text-gray-600">Notes</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            {paginatedSalaryPayments.map(payment => (
                              <tr key={payment.id} className="hover:bg-gray-50">
                                <td className="py-2 px-3 font-medium text-gray-900">{payment.employeeName}</td>
                                <td className="py-2 px-3 text-right text-green-600 font-medium">{formatCurrency(payment.amount)}</td>
                                <td className="py-2 px-3 text-gray-600">{payment.paymentDate.toLocaleDateString()}</td>
                                <td className="py-2 px-3 text-gray-600">{payment.paymentMethod}</td>
                                <td className="py-2 px-3 text-gray-600">{payment.authorizedBy}</td>
                                <td className="py-2 px-3 text-gray-500 max-w-xs truncate">{payment.notes || '-'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      {salaryPaymentsTotalPages > 1 && (
                        <div className="flex justify-center gap-2 mt-4">
                          <button onClick={() => setSalaryPaymentsCurrentPage(p => Math.max(1, p-1))} disabled={salaryPaymentsCurrentPage === 1} className="px-3 py-1 bg-gray-100 rounded disabled:opacity-50">Prev</button>
                          <span className="px-3 py-1">Page {salaryPaymentsCurrentPage} of {salaryPaymentsTotalPages}</span>
                          <button onClick={() => setSalaryPaymentsCurrentPage(p => Math.min(salaryPaymentsTotalPages, p+1))} disabled={salaryPaymentsCurrentPage === salaryPaymentsTotalPages} className="px-3 py-1 bg-gray-100 rounded disabled:opacity-50">Next</button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ==================== MODALS ==================== */}

          {/* Expense Form Drawer */}
          {drawerVisible && (
            <>
              <div className="fixed inset-0 bg-black/30 z-40" onClick={() => setDrawerVisible(false)} />
              <div className="fixed right-0 top-0 h-full w-full max-w-md bg-white shadow-2xl z-50 overflow-y-auto">
                <div className="sticky top-0 bg-white border-b border-gray-200 p-4 flex justify-between items-center">
                  <h2 className="text-xl font-bold text-gray-900">{editingExpense ? 'Edit Expense' : 'Add New Expense'}</h2>
                  <button onClick={() => setDrawerVisible(false)} className="p-2 hover:bg-gray-100 rounded-lg"><CloseIcon size={20} className="text-gray-500" /></button>
                </div>
                <div className="p-6">
                  <form onSubmit={handleExpenseSubmit} className="space-y-5">
                    <div><label className="block text-sm font-medium text-gray-700 mb-2">Description *</label><input type="text" value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg" required /></div>
                    <div><label className="block text-sm font-medium text-gray-700 mb-2">Amount (KES) *</label><input type="number" step="0.01" value={formData.amount} onChange={(e) => setFormData({...formData, amount: e.target.value})} className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg" required /></div>
                    <div><label className="block text-sm font-medium text-gray-700 mb-2">Category *</label><select value={formData.category} onChange={(e) => setFormData({...formData, category: e.target.value})} className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg" required><option value="">Select</option>{categories.map(c => <option key={c}>{c}</option>)}</select></div>
                    <div><label className="block text-sm font-medium text-gray-700 mb-2">Payment Method *</label><select value={formData.paymentMethod} onChange={(e) => setFormData({...formData, paymentMethod: e.target.value})} className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg" required>{paymentMethods.map(m => <option key={m}>{m}</option>)}</select></div>
                    <div><label className="block text-sm font-medium text-gray-700 mb-2">Date & Time *</label><input type="datetime-local" value={formData.expenseDateTime} onChange={(e) => setFormData({...formData, expenseDateTime: e.target.value})} className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg" required /></div>
                    <div><label className="block text-sm font-medium text-gray-700 mb-2">Authorized By *</label><input type="text" value={formData.authorizedBy} onChange={(e) => setFormData({...formData, authorizedBy: e.target.value})} className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg" required /></div>
                    <div><label className="block text-sm font-medium text-gray-700 mb-2">Notes</label><textarea rows={3} value={formData.notes} onChange={(e) => setFormData({...formData, notes: e.target.value})} className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg" /></div>
                    <div className="flex justify-end gap-3 pt-4">
                      <button type="button" onClick={() => setDrawerVisible(false)} className="px-4 py-2 bg-gray-200 rounded-lg">Cancel</button>
                      <button type="submit" disabled={submitting} className="px-4 py-2 bg-blue-600 text-white rounded-lg flex items-center gap-2">{submitting && <LoaderIcon className="animate-spin h-5 w-5" />}{editingExpense ? 'Update' : 'Add'} Expense</button>
                    </div>
                  </form>
                </div>
              </div>
            </>
          )}

          {/* Supplier Purchase Form Drawer */}
          {supplierDrawerVisible && (
            <>
              <div className="fixed inset-0 bg-black/30 z-40" onClick={() => setSupplierDrawerVisible(false)} />
              <div className="fixed right-0 top-0 h-full w-full max-w-md bg-white shadow-2xl z-50 overflow-y-auto">
                <div className="sticky top-0 bg-white border-b border-gray-200 p-4 flex justify-between items-center">
                  <h2 className="text-xl font-bold text-gray-900">{editingSupplier ? 'Edit Supplier Purchase' : 'Add Supplier Purchase'}</h2>
                  <button onClick={() => setSupplierDrawerVisible(false)} className="p-2 hover:bg-gray-100 rounded-lg"><CloseIcon size={20} className="text-gray-500" /></button>
                </div>
                <div className="p-6">
                  <form onSubmit={handleSupplierSubmit} className="space-y-5">
                    <div><label className="block text-sm font-medium text-gray-700 mb-2">Supplier Name *</label><input type="text" value={supplierFormData.supplierName} onChange={(e) => setSupplierFormData({...supplierFormData, supplierName: e.target.value})} className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg" required /></div>
                    <div><label className="block text-sm font-medium text-gray-700 mb-2">Product Title *</label>
                      <input type="text" list="productList" value={supplierFormData.productTitle} onChange={(e) => setSupplierFormData({...supplierFormData, productTitle: e.target.value})} className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg" required />
                      <datalist id="productList">{products.map(p => <option key={p.id} value={p.title} />)}</datalist>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Quantity *</label>
                        <input type="text" inputMode="decimal" placeholder="e.g., 100 or 1,500" value={supplierFormData.quantity} onChange={(e) => setSupplierFormData({...supplierFormData, quantity: e.target.value})} className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg" required />
                        <p className="text-xs text-gray-500 mt-1">You can use commas (e.g., 1,500)</p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Unit Cost (KES) *</label>
                        <input type="text" inputMode="decimal" placeholder="e.g., 250.50" value={supplierFormData.unitCost} onChange={(e) => setSupplierFormData({...supplierFormData, unitCost: e.target.value})} className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg" required />
                        <p className="text-xs text-gray-500 mt-1">Supports decimals and commas</p>
                      </div>
                    </div>
                    <div><label className="block text-sm font-medium text-gray-700 mb-2">Total Cost (KES)</label><input type="text" value={supplierFormData.totalCost} disabled className="w-full px-4 py-2 bg-gray-100 border border-gray-300 rounded-lg" /></div>
                    <div><label className="block text-sm font-medium text-gray-700 mb-2">Amount Paid Now (KES)</label><input type="number" step="0.01" min="0" value={supplierFormData.amountPaid} onChange={(e) => setSupplierFormData({...supplierFormData, amountPaid: e.target.value})} className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg" placeholder="0" /></div>
                    <div><label className="block text-sm font-medium text-gray-700 mb-2">Due Date (if credit remains)</label><input type="date" value={supplierFormData.dueDate} onChange={(e) => setSupplierFormData({...supplierFormData, dueDate: e.target.value})} className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg" /></div>
                    <div><label className="block text-sm font-medium text-gray-700 mb-2">Authorized By *</label><input type="text" value={supplierFormData.authorizedBy} onChange={(e) => setSupplierFormData({...supplierFormData, authorizedBy: e.target.value})} className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg" required /></div>
                    <div><label className="block text-sm font-medium text-gray-700 mb-2">Notes</label><textarea rows={3} value={supplierFormData.notes} onChange={(e) => setSupplierFormData({...supplierFormData, notes: e.target.value})} className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg" /></div>
                    <div className="flex justify-end gap-3 pt-4">
                      <button type="button" onClick={() => setSupplierDrawerVisible(false)} className="px-4 py-2 bg-gray-200 rounded-lg">Cancel</button>
                      <button type="submit" disabled={supplierSubmitting} className="px-4 py-2 bg-purple-600 text-white rounded-lg flex items-center gap-2">{supplierSubmitting && <LoaderIcon className="animate-spin h-5 w-5" />}{editingSupplier ? 'Update' : 'Add'} Purchase</button>
                    </div>
                  </form>
                </div>
              </div>
            </>
          )}

          {/* Debt/Loan Form Drawer */}
          {debtDrawerVisible && (
            <>
              <div className="fixed inset-0 bg-black/30 z-40" onClick={() => setDebtDrawerVisible(false)} />
              <div className="fixed right-0 top-0 h-full w-full max-w-md bg-white shadow-2xl z-50 overflow-y-auto">
                <div className="sticky top-0 bg-white border-b border-gray-200 p-4 flex justify-between items-center">
                  <h2 className="text-xl font-bold text-gray-900">{editingDebt ? 'Edit Debt/Loan' : 'Add Debt/Loan'}</h2>
                  <button onClick={() => setDebtDrawerVisible(false)} className="p-2 hover:bg-gray-100 rounded-lg"><CloseIcon size={20} className="text-gray-500" /></button>
                </div>
                <div className="p-6">
                  <form onSubmit={handleDebtSubmit} className="space-y-5">
                    <div><label className="block text-sm font-medium text-gray-700 mb-2">Creditor * (Bank/SACCO/Lender)</label><input type="text" value={debtFormData.creditor} onChange={(e) => setDebtFormData({...debtFormData, creditor: e.target.value})} className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg" required /></div>
                    <div><label className="block text-sm font-medium text-gray-700 mb-2">Type *</label><select value={debtFormData.type} onChange={(e) => setDebtFormData({...debtFormData, type: e.target.value})} className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg" required><option value="bank">Bank</option><option value="saccos">SACCO</option><option value="loan">Loan</option></select></div>
                    <div className="grid grid-cols-2 gap-4">
                      <div><label className="block text-sm font-medium text-gray-700 mb-2">Principal (KES) *</label><input type="text" inputMode="decimal" value={debtFormData.principal} onChange={(e) => setDebtFormData({...debtFormData, principal: e.target.value})} className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg" required /></div>
                      <div><label className="block text-sm font-medium text-gray-700 mb-2">Interest Rate (%)</label><input type="text" inputMode="decimal" value={debtFormData.interestRate} onChange={(e) => setDebtFormData({...debtFormData, interestRate: e.target.value})} className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg" placeholder="0" /></div>
                    </div>
                    <div><label className="block text-sm font-medium text-gray-700 mb-2">Total Amount (KES) (Auto-calculated)</label><input type="text" value={debtFormData.totalAmount} disabled className="w-full px-4 py-2 bg-gray-100 border border-gray-300 rounded-lg" /></div>
                    <div><label className="block text-sm font-medium text-gray-700 mb-2">Amount Paid Now (KES)</label><input type="number" step="0.01" min="0" value={debtFormData.amountPaid} onChange={(e) => setDebtFormData({...debtFormData, amountPaid: e.target.value})} className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg" placeholder="0" /></div>
                    <div><label className="block text-sm font-medium text-gray-700 mb-2">Due Date</label><input type="date" value={debtFormData.dueDate} onChange={(e) => setDebtFormData({...debtFormData, dueDate: e.target.value})} className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg" /></div>
                    <div><label className="block text-sm font-medium text-gray-700 mb-2">Authorized By *</label><input type="text" value={debtFormData.authorizedBy} onChange={(e) => setDebtFormData({...debtFormData, authorizedBy: e.target.value})} className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg" required /></div>
                    <div><label className="block text-sm font-medium text-gray-700 mb-2">Notes</label><textarea rows={3} value={debtFormData.notes} onChange={(e) => setDebtFormData({...debtFormData, notes: e.target.value})} className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg" /></div>
                    <div className="flex justify-end gap-3 pt-4">
                      <button type="button" onClick={() => setDebtDrawerVisible(false)} className="px-4 py-2 bg-gray-200 rounded-lg">Cancel</button>
                      <button type="submit" disabled={debtSubmitting} className="px-4 py-2 bg-blue-600 text-white rounded-lg flex items-center gap-2">{debtSubmitting && <LoaderIcon className="animate-spin h-5 w-5" />}{editingDebt ? 'Update' : 'Add'} Debt</button>
                    </div>
                  </form>
                </div>
              </div>
            </>
          )}

          {/* Supplier Payment Modal */}
          {paymentModal && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-xl max-w-md w-full p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xl font-bold text-gray-900">Record Supplier Payment</h3>
                  <button onClick={() => setPaymentModal(null)} className="p-2 hover:bg-gray-100 rounded-lg"><CloseIcon size={20} className="text-gray-500" /></button>
                </div>
                <div className="mb-4">
                  <p className="text-gray-700">Supplier: <strong>{paymentModal.purchase.supplierName}</strong></p>
                  <p className="text-gray-700">Product: {paymentModal.purchase.productTitle}</p>
                  <p className="text-gray-700">Total Cost: <strong>KES {paymentModal.purchase.totalCost?.toLocaleString()}</strong></p>
                  <p className="text-gray-700">Amount Paid Already: <strong>KES {paymentModal.purchase.amountPaid?.toLocaleString()}</strong></p>
                  <p className="text-red-600 font-bold">Remaining Balance: KES {((paymentModal.purchase.totalCost || 0) - (paymentModal.purchase.amountPaid || 0)).toLocaleString()}</p>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Payment Amount (KES) *</label>
                    <input type="text" inputMode="decimal" value={paymentAmount} onChange={(e) => setPaymentAmount(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg" required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Payment Method *</label>
                    <select value={paymentMethodForSupplier} onChange={(e) => setPaymentMethodForSupplier(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg">
                      {paymentMethods.map(m => <option key={m}>{m}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Notes (optional)</label>
                    <textarea rows={2} value={paymentNotes} onChange={(e) => setPaymentNotes(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg" placeholder="Payment reference, cheque number, etc." />
                  </div>
                </div>
                <div className="flex justify-end gap-3 mt-6">
                  <button onClick={() => setPaymentModal(null)} className="px-4 py-2 bg-gray-200 rounded-lg">Cancel</button>
                  <button onClick={recordSupplierPayment} disabled={processingPayment} className="px-4 py-2 bg-green-600 text-white rounded-lg flex items-center gap-2">
                    {processingPayment && <LoaderIcon className="animate-spin h-5 w-5" />}
                    Record Payment
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Debt Payment Modal */}
          {debtPaymentModal && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-xl max-w-md w-full p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xl font-bold text-gray-900">Record Debt Payment</h3>
                  <button onClick={() => setDebtPaymentModal(null)} className="p-2 hover:bg-gray-100 rounded-lg"><CloseIcon size={20} className="text-gray-500" /></button>
                </div>
                <div className="mb-4">
                  <p className="text-gray-700">Creditor: <strong>{debtPaymentModal.debt.creditor}</strong></p>
                  <p className="text-gray-700">Type: {debtPaymentModal.debt.type}</p>
                  <p className="text-gray-700">Total Amount: <strong>KES {debtPaymentModal.debt.totalAmount?.toLocaleString()}</strong></p>
                  <p className="text-gray-700">Amount Paid Already: <strong>KES {debtPaymentModal.debt.amountPaid?.toLocaleString()}</strong></p>
                  <p className="text-red-600 font-bold">Remaining Balance: KES {debtPaymentModal.debt.remainingBalance.toLocaleString()}</p>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Payment Amount (KES) *</label>
                    <input type="text" inputMode="decimal" value={debtPaymentAmount} onChange={(e) => setDebtPaymentAmount(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg" required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Payment Method *</label>
                    <select value={debtPaymentMethod} onChange={(e) => setDebtPaymentMethod(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg">
                      {paymentMethods.map(m => <option key={m}>{m}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Notes (optional)</label>
                    <textarea rows={2} value={debtPaymentNotes} onChange={(e) => setDebtPaymentNotes(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg" placeholder="Payment reference, receipt number, etc." />
                  </div>
                </div>
                <div className="flex justify-end gap-3 mt-6">
                  <button onClick={() => setDebtPaymentModal(null)} className="px-4 py-2 bg-gray-200 rounded-lg">Cancel</button>
                  <button onClick={recordDebtPayment} disabled={processingDebtPayment} className="px-4 py-2 bg-green-600 text-white rounded-lg flex items-center gap-2">
                    {processingDebtPayment && <LoaderIcon className="animate-spin h-5 w-5" />}
                    Record Payment
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Worker Form Drawer */}
          {workerDrawerVisible && (
            <>
              <div className="fixed inset-0 bg-black/30 z-40" onClick={() => setWorkerDrawerVisible(false)} />
              <div className="fixed right-0 top-0 h-full w-full max-w-md bg-white shadow-2xl z-50 overflow-y-auto">
                <div className="sticky top-0 bg-white border-b border-gray-200 p-4 flex justify-between items-center">
                  <h2 className="text-xl font-bold text-gray-900">{editingWorker ? 'Edit Worker' : 'Add New Worker'}</h2>
                  <button onClick={() => setWorkerDrawerVisible(false)} className="p-2 hover:bg-gray-100 rounded-lg"><CloseIcon size={20} className="text-gray-500" /></button>
                </div>
                <div className="p-6">
                  <form onSubmit={handleWorkerSubmit} className="space-y-5">
                    <div><label className="block text-sm font-medium text-gray-700 mb-2">Full Name *</label><input type="text" value={workerFormData.name} onChange={(e) => setWorkerFormData({...workerFormData, name: e.target.value})} className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg" required /></div>
                    <div><label className="block text-sm font-medium text-gray-700 mb-2">Position *</label><input type="text" value={workerFormData.position} onChange={(e) => setWorkerFormData({...workerFormData, position: e.target.value})} className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg" required /></div>
                    <div><label className="block text-sm font-medium text-gray-700 mb-2">Base Salary (KES) *</label><input type="number" step="0.01" value={workerFormData.baseSalary} onChange={(e) => setWorkerFormData({...workerFormData, baseSalary: e.target.value})} className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg" required /></div>
                    <div><label className="block text-sm font-medium text-gray-700 mb-2">Phone Number</label><input type="tel" value={workerFormData.phone} onChange={(e) => setWorkerFormData({...workerFormData, phone: e.target.value})} className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg" /></div>
                    <div><label className="block text-sm font-medium text-gray-700 mb-2">Email</label><input type="email" value={workerFormData.email} onChange={(e) => setWorkerFormData({...workerFormData, email: e.target.value})} className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg" /></div>
                    <div><label className="block text-sm font-medium text-gray-700 mb-2">Hired Date</label><input type="date" value={workerFormData.hiredDate} onChange={(e) => setWorkerFormData({...workerFormData, hiredDate: e.target.value})} className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg" /></div>
                    <div className="flex items-center gap-2"><input type="checkbox" checked={workerFormData.isActive} onChange={(e) => setWorkerFormData({...workerFormData, isActive: e.target.checked})} className="w-4 h-4" /><label className="text-sm text-gray-700">Active (eligible for salary)</label></div>
                    <div className="flex justify-end gap-3 pt-4">
                      <button type="button" onClick={() => setWorkerDrawerVisible(false)} className="px-4 py-2 bg-gray-200 rounded-lg">Cancel</button>
                      <button type="submit" disabled={workerSubmitting} className="px-4 py-2 bg-blue-600 text-white rounded-lg flex items-center gap-2">{workerSubmitting && <LoaderIcon className="animate-spin h-5 w-5" />}{editingWorker ? 'Update' : 'Add'} Worker</button>
                    </div>
                  </form>
                </div>
              </div>
            </>
          )}

          {/* Salary Payment Drawer */}
          {salaryPaymentDrawer && selectedWorkerForPayment && (
            <>
              <div className="fixed inset-0 bg-black/30 z-40" onClick={() => setSalaryPaymentDrawer(false)} />
              <div className="fixed right-0 top-0 h-full w-full max-w-md bg-white shadow-2xl z-50 overflow-y-auto">
                <div className="sticky top-0 bg-white border-b border-gray-200 p-4 flex justify-between items-center">
                  <h2 className="text-xl font-bold text-gray-900">Pay Salary</h2>
                  <button onClick={() => { setSalaryPaymentDrawer(false); setSelectedWorkerForPayment(null); }} className="p-2 hover:bg-gray-100 rounded-lg"><CloseIcon size={20} className="text-gray-500" /></button>
                </div>
                <div className="p-6">
                  <div className="mb-4 p-3 bg-blue-50 rounded-lg">
                    <p className="text-gray-700">Worker: <strong>{selectedWorkerForPayment.name}</strong></p>
                    <p className="text-gray-700">Position: {selectedWorkerForPayment.position}</p>
                    <p className="text-gray-700">Base Salary: <strong>{formatCurrency(selectedWorkerForPayment.baseSalary)}</strong></p>
                  </div>
                  <div className="space-y-5">
                    <div><label className="block text-sm font-medium text-gray-700 mb-2">Amount Paid (KES) *</label><input type="number" step="0.01" value={salaryPaymentAmount} onChange={(e) => setSalaryPaymentAmount(e.target.value)} placeholder={`e.g., ${selectedWorkerForPayment.baseSalary}`} className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg" required /></div>
                    <div><label className="block text-sm font-medium text-gray-700 mb-2">Payment Method *</label><select value={salaryPaymentMethod} onChange={(e) => setSalaryPaymentMethod(e.target.value)} className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg" required>{paymentMethods.map(m => <option key={m}>{m}</option>)}</select></div>
                    <div><label className="block text-sm font-medium text-gray-700 mb-2">Authorized By *</label><input type="text" value={salaryPaymentAuthorizedBy} onChange={(e) => setSalaryPaymentAuthorizedBy(e.target.value)} className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg" required /></div>
                    <div><label className="block text-sm font-medium text-gray-700 mb-2">Notes (optional)</label><textarea rows={3} value={salaryPaymentNotes} onChange={(e) => setSalaryPaymentNotes(e.target.value)} className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg" placeholder="Salary month, bonus, deductions, etc." /></div>
                    <div className="flex justify-end gap-3 pt-4">
                      <button onClick={() => setSalaryPaymentDrawer(false)} className="px-4 py-2 bg-gray-200 rounded-lg">Cancel</button>
                      <button onClick={recordSalaryPayment} disabled={processingSalaryPayment} className="px-4 py-2 bg-green-600 text-white rounded-lg flex items-center gap-2">
                        {processingSalaryPayment && <LoaderIcon className="animate-spin h-5 w-5" />}
                        Record Payment
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Delete Expense Confirmation */}
          {deleteConfirm && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-xl max-w-md w-full p-6">
                <h3 className="text-xl font-bold text-gray-900 mb-4">Delete Expense</h3>
                <p className="text-gray-600 mb-6">Delete "{deleteConfirm.description}"? This action cannot be undone.</p>
                <div className="flex justify-end gap-3">
                  <button onClick={() => setDeleteConfirm(null)} className="px-4 py-2 bg-gray-200 rounded-lg">Cancel</button>
                  <button onClick={() => handleExpenseDelete(deleteConfirm)} className="px-4 py-2 bg-red-600 text-white rounded-lg">Delete</button>
                </div>
              </div>
            </div>
          )}

          {/* Delete Supplier Confirmation */}
          {deleteSupplierConfirm && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-xl max-w-md w-full p-6">
                <h3 className="text-xl font-bold text-gray-900 mb-4">Delete Supplier Purchase</h3>
                <p className="text-gray-600 mb-6">Delete purchase from "{deleteSupplierConfirm.supplierName}"? This action cannot be undone.</p>
                <div className="flex justify-end gap-3">
                  <button onClick={() => setDeleteSupplierConfirm(null)} className="px-4 py-2 bg-gray-200 rounded-lg">Cancel</button>
                  <button onClick={() => { deleteSupplierPurchase(deleteSupplierConfirm); setDeleteSupplierConfirm(null); }} className="px-4 py-2 bg-red-600 text-white rounded-lg">Delete</button>
                </div>
              </div>
            </div>
          )}

          {/* Delete Debt Confirmation */}
          {deleteDebtConfirm && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-xl max-w-md w-full p-6">
                <h3 className="text-xl font-bold text-gray-900 mb-4">Delete Debt/Loan</h3>
                <p className="text-gray-600 mb-6">Delete debt record for "{deleteDebtConfirm.creditor}"? This will NOT delete expense entries already created.</p>
                <div className="flex justify-end gap-3">
                  <button onClick={() => setDeleteDebtConfirm(null)} className="px-4 py-2 bg-gray-200 rounded-lg">Cancel</button>
                  <button onClick={() => { deleteDebt(deleteDebtConfirm); setDeleteDebtConfirm(null); }} className="px-4 py-2 bg-red-600 text-white rounded-lg">Delete</button>
                </div>
              </div>
            </div>
          )}

          {/* Delete Worker Confirmation */}
          {deleteWorkerConfirm && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-xl max-w-md w-full p-6">
                <h3 className="text-xl font-bold text-gray-900 mb-4">Delete Worker</h3>
                <p className="text-gray-600 mb-6">Delete worker "{deleteWorkerConfirm.name}"? This will not delete salary payment history.</p>
                <div className="flex justify-end gap-3">
                  <button onClick={() => setDeleteWorkerConfirm(null)} className="px-4 py-2 bg-gray-200 rounded-lg">Cancel</button>
                  <button onClick={() => deleteWorker(deleteWorkerConfirm)} className="px-4 py-2 bg-red-600 text-white rounded-lg">Delete</button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminExpenses;