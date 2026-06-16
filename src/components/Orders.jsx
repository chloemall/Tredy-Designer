 import React, { useState, useEffect, useRef, useCallback } from 'react';
import Sidebar from './Sidebar';
import { db } from '../firebase';
import { collection, getDocs, doc, updateDoc, addDoc, serverTimestamp, writeBatch, query, orderBy, deleteDoc, Timestamp } from 'firebase/firestore';
import QRCode from 'qrcode';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  ShoppingCart,
  CreditCard,
  Smartphone,
  Building,
  X,
  Loader2,
  CheckCircle,
  History,
  TrendingUp,
  Package,
  BarChart3,
  Receipt,
  MapPin,
  Calendar,
  Filter,
  User,
  Phone,
  DollarSign,
  Usb,
  Bluetooth,
  WifiOff,
  Wifi,
  Printer,
  FileSpreadsheet,
  ChevronLeft,
  ChevronRight,
  Handshake,
  FileText,
  AlertTriangle,
  Percent,
  Archive
} from 'lucide-react';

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

const Sales = () => {
  const { collapsed, setCollapsed, mobileMenuOpen, setMobileMenuOpen } = useSidebar();

  const [activeTab, setActiveTab] = useState('pos');
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [customerInfo, setCustomerInfo] = useState({ name: '', phone: '', location: '' });
  const [saleComplete, setSaleComplete] = useState(false);
  const [lastSale, setLastSale] = useState(null);
  const [salesHistory, setSalesHistory] = useState([]);
  const [filteredHistory, setFilteredHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyFilter, setHistoryFilter] = useState('all');
  const [showReceipt, setShowReceipt] = useState(false);

  const [creditSales, setCreditSales] = useState([]);
  const [loadingCredit, setLoadingCredit] = useState(false);
  const [creditFilter, setCreditFilter] = useState('all');
  const [showPayModal, setShowPayModal] = useState(false);
  const [selectedCreditSale, setSelectedCreditSale] = useState(null);
  const [paymentMethodCredit, setPaymentMethodCredit] = useState('cash');
  const [payingCredit, setPayingCredit] = useState(false);
  const [dueDate, setDueDate] = useState('');
  const [creatingCredit, setCreatingCredit] = useState(false);

  // New state for deleted sales
  const [deletedSales, setDeletedSales] = useState([]);
  const [loadingDeleted, setLoadingDeleted] = useState(false);
  const [deletedCurrentPage, setDeletedCurrentPage] = useState(1);
  const deletedItemsPerPage = 10;

  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [isCartOpen, setIsCartOpen] = useState(false);

  const [historyCurrentPage, setHistoryCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const [creditCurrentPage, setCreditCurrentPage] = useState(1);
  const creditItemsPerPage = 10;

  const searchInputRef = useRef(null);

  const [scannerMode, setScannerMode] = useState('keyboard');
  const [serialPort, setSerialPort] = useState(null);
  const [serialReader, setSerialReader] = useState(null);
  const [connectedDevice, setConnectedDevice] = useState(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [scanningEnabled, setScanningEnabled] = useState(true);
  const keepReadingRef = useRef(true);
  
  const scannerBufferRef = useRef('');
  const scanningEnabledRef = useRef(scanningEnabled);

  const getDiscountedPrice = (product) => {
    const original = product.price || 0;
    const discountPercent = product.discount || 0;
    if (discountPercent > 0) {
      return original * (1 - discountPercent / 100);
    }
    return original;
  };

  const formatCurrency = (amount) => `KSh ${amount?.toLocaleString() || 0}`;

  const companyInfo = {
    name: "Jim's Store",
    address: 'Nairobi Pipeline, Kenya',
    phone: '+254 115 973 519',
    email: 'jim@gmail.com',
    logo: 'https://firebasestorage.googleapis.com/v0/b/mr-jim-bfcfa.firebasestorage.app/o/ChatGPT%20Image%20Apr%2011%2C%202026%2C%2012_46_40%20PM.png?alt=media&token=e4cce0ce-f60a-459f-a3e8-67b480d4e25c'
  };

  useEffect(() => {
    fetchProducts();
    fetchSalesHistory();
    fetchCreditSales();
    fetchDeletedSales(); // Load deleted sales
    if ('serial' in navigator) {
      navigator.serial.getPorts().catch(console.error);
    } else {
      setScannerMode('keyboard');
    }
  }, []);

  useEffect(() => {
    filterHistory();
  }, [historyFilter, salesHistory]);

  useEffect(() => {
    setHistoryCurrentPage(1);
  }, [historyFilter, salesHistory]);

  useEffect(() => {
    setCreditCurrentPage(1);
  }, [creditFilter, creditSales]);

  useEffect(() => {
    return () => {
      if (serialReader) {
        keepReadingRef.current = false;
        serialReader.cancel();
        serialReader.releaseLock();
      }
      if (serialPort && serialPort.writable) serialPort.close();
    };
  }, [serialReader, serialPort]);

  const fetchProducts = async () => {
    try {
      const snapshot = await getDocs(collection(db, 'products'));
      const allProducts = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        stock_quantity: doc.data().stock_quantity ?? 0,
        costPrice: doc.data().costPrice ?? 0,
        discount: doc.data().discount ?? 0
      }));
      const inStock = allProducts.filter(p => p.stock_quantity > 0);
      setProducts(inStock);
      setFilteredProducts(inStock);
    } catch (error) {
      console.error('Error fetching products:', error);
      alert('Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  const fetchSalesHistory = async () => {
    setLoadingHistory(true);
    try {
      const q = query(collection(db, 'sales'), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      const sales = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate?.() || new Date(doc.data().createdAt)
      }));
      setSalesHistory(sales);
    } catch (error) {
      console.error('Error fetching sales history:', error);
    } finally {
      setLoadingHistory(false);
    }
  };

  // Fetch deleted sales from Firestore
  const fetchDeletedSales = async () => {
    setLoadingDeleted(true);
    try {
      const q = query(collection(db, 'deleted_sales'), orderBy('deletionDate', 'desc'));
      const snapshot = await getDocs(q);
      const deleted = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        deletionDate: doc.data().deletionDate?.toDate?.() || new Date(doc.data().deletionDate),
        originalCreatedAt: doc.data().originalCreatedAt?.toDate?.() || new Date(doc.data().originalCreatedAt)
      }));
      setDeletedSales(deleted);
    } catch (error) {
      console.error('Error fetching deleted sales:', error);
    } finally {
      setLoadingDeleted(false);
    }
  };

  const fetchCreditSales = async () => {
    setLoadingCredit(true);
    try {
      const q = query(collection(db, 'credit_sales'), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      const credits = snapshot.docs.map(doc => {
        const data = doc.data();
        let dueDateObj = null;
        if (data.dueDate) {
          if (data.dueDate.toDate) dueDateObj = data.dueDate.toDate();
          else dueDateObj = new Date(data.dueDate);
        }
        return {
          id: doc.id,
          ...data,
          createdAt: data.createdAt?.toDate?.() || new Date(data.createdAt),
          dueDate: dueDateObj
        };
      });
      setCreditSales(credits);
    } catch (error) {
      console.error('Error fetching credit sales:', error);
    } finally {
      setLoadingCredit(false);
    }
  };

  const filterHistory = () => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - now.getDay());
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    let filtered = [...salesHistory];
    if (historyFilter === 'daily') filtered = salesHistory.filter(sale => sale.createdAt >= today);
    else if (historyFilter === 'weekly') filtered = salesHistory.filter(sale => sale.createdAt >= weekStart);
    else if (historyFilter === 'monthly') filtered = salesHistory.filter(sale => sale.createdAt >= monthStart);
    setFilteredHistory(filtered);
  };

  useEffect(() => {
    if (!search.trim()) setFilteredProducts(products);
    else {
      const term = search.toLowerCase();
      setFilteredProducts(products.filter(p =>
        p.title?.toLowerCase().includes(term) ||
        p.productNo?.toLowerCase().includes(term) ||
        p.id?.toLowerCase().includes(term)
      ));
    }
  }, [search, products]);

  const addToCart = (product) => {
    const discountedPrice = getDiscountedPrice(product);
    setCart(prevCart => {
      const existing = prevCart.find(item => item.id === product.id);
      if (existing) {
        if (existing.quantity + 1 > product.stock_quantity) {
          alert(`Cannot add more than available shop stock (${product.stock_quantity})`);
          return prevCart;
        }
        return prevCart.map(item =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      } else {
        if (product.stock_quantity < 1) {
          alert('Product out of shop stock');
          return prevCart;
        }
        return [...prevCart, {
          ...product,
          quantity: 1,
          priceAtSale: discountedPrice,
          originalPrice: product.price,
          discountPercent: product.discount || 0,
          costPriceAtSale: product.costPrice
        }];
      }
    });
  };

  const handleBarcodeScan = useCallback((barcode) => {
    if (!scanningEnabledRef.current) return;
    const product = products.find(p => p.productNo === barcode || p.id === barcode);
    if (product) addToCart(product);
    else alert(`Product with barcode "${barcode}" not found`);
  }, [products]);

  useEffect(() => {
    if (activeTab !== 'pos') return;
    if (scannerMode === 'keyboard') {
      const handleKeyPress = (e) => {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
        if (e.key === 'Enter') {
          if (scannerBufferRef.current) {
            handleBarcodeScan(scannerBufferRef.current);
            scannerBufferRef.current = '';
          }
        } else if (e.key.length === 1) {
          scannerBufferRef.current += e.key;
        }
      };
      window.addEventListener('keydown', handleKeyPress);
      return () => window.removeEventListener('keydown', handleKeyPress);
    }
  }, [activeTab, scannerMode, handleBarcodeScan]);

  const connectSerialScanner = async () => {
    if (!('serial' in navigator)) {
      alert('Web Serial API not supported. Use Chrome/Edge.');
      return;
    }
    setIsConnecting(true);
    try {
      const port = await navigator.serial.requestPort();
      await port.open({ baudRate: 9600 });
      setSerialPort(port);
      const decoder = new TextDecoder();
      let buffer = '';
      keepReadingRef.current = true;
      const reader = port.readable.getReader();
      setSerialReader(reader);
      (async () => {
        try {
          while (keepReadingRef.current) {
            const { value, done } = await reader.read();
            if (done) break;
            const chunk = decoder.decode(value);
            buffer += chunk;
            const lines = buffer.split(/\r?\n/);
            buffer = lines.pop();
            for (const line of lines) {
              if (line.trim()) handleBarcodeScan(line.trim());
              await new Promise(resolve => setTimeout(resolve, 0));
            }
          }
        } catch (error) {
          if (error.name !== 'AbortError') console.error(error);
        } finally {
          reader.releaseLock();
          setSerialReader(null);
        }
      })();
      setConnectedDevice({});
      alert('Scanner connected.');
    } catch (error) {
      console.error(error);
      alert('Connection failed.');
    } finally {
      setIsConnecting(false);
    }
  };

  const disconnectSerialScanner = async () => {
    if (serialReader) {
      keepReadingRef.current = false;
      await serialReader.cancel();
      serialReader.releaseLock();
      setSerialReader(null);
    }
    if (serialPort) await serialPort.close();
    setSerialPort(null);
    setConnectedDevice(null);
    alert('Scanner disconnected.');
  };

  const updateQuantity = useCallback((productId, delta) => {
    setCart(prevCart => {
      const item = prevCart.find(i => i.id === productId);
      if (!item) return prevCart;
      const newQty = item.quantity + delta;
      if (newQty < 1) return prevCart.filter(i => i.id !== productId);
      const productStock = products.find(p => p.id === productId)?.stock_quantity || 0;
      if (newQty > productStock) {
        alert(`Cannot exceed stock (${productStock})`);
        return prevCart;
      }
      return prevCart.map(i => i.id === productId ? { ...i, quantity: newQty } : i);
    });
  }, [products]);

  const removeFromCart = useCallback((productId) => {
    setCart(prev => prev.filter(i => i.id !== productId));
  }, []);

  const subtotal = cart.reduce((sum, item) => sum + (item.priceAtSale) * item.quantity, 0);
  const total = subtotal;
  const cartProfit = cart.reduce((sum, item) => {
    const sellPrice = item.priceAtSale;
    const costPrice = item.costPriceAtSale || 0;
    return sum + ((sellPrice - costPrice) * item.quantity);
  }, 0);
  const totalItems = cart.reduce((sum, i) => sum + i.quantity, 0);
  const vatAmount = subtotal * 0.16;

  const completeSale = async () => {
    if (cart.length === 0) return alert('Cart is empty');
    if (!paymentMethod) return alert('Select payment method');

    setProcessing(true);
    try {
      const batch = writeBatch(db);
      const updates = cart.map(item => {
        const productRef = doc(db, 'products', item.id);
        const newStock = (item.stock_quantity || 0) - item.quantity;
        batch.update(productRef, { stock_quantity: newStock });
        return { id: item.id, newStock };
      });
      await batch.commit();

      const saleItems = cart.map(item => ({
        id: item.id,
        title: item.title,
        price: item.priceAtSale,
        originalPrice: item.originalPrice,
        discountPercent: item.discountPercent,
        costPrice: item.costPriceAtSale,
        quantity: item.quantity,
        productNo: item.productNo,
        image: item.image,
        profit: (item.priceAtSale - item.costPriceAtSale) * item.quantity
      }));

      const totalProfit = saleItems.reduce((sum, i) => sum + i.profit, 0);
      const saleId = `SALE_${Date.now()}`;

      const saleData = {
        items: saleItems,
        subtotal,
        total,
        vat: vatAmount,
        paymentMethod,
        customerName: customerInfo.name || 'Walk-in Customer',
        customerPhone: customerInfo.phone || '',
        customerLocation: customerInfo.location || '',
        status: 'completed',
        createdAt: serverTimestamp(),
        saleId,
        totalProfit
      };
      await addDoc(collection(db, 'sales'), saleData);

      setProducts(prev => prev.map(p => {
        const update = updates.find(u => u.id === p.id);
        return update ? { ...p, stock_quantity: update.newStock } : p;
      }));
      setFilteredProducts(prev => prev.map(p => {
        const update = updates.find(u => u.id === p.id);
        return update ? { ...p, stock_quantity: update.newStock } : p;
      }));
      setCart([]);
      setCustomerInfo({ name: '', phone: '', location: '' });
      setPaymentMethod('cash');
      setSaleComplete(true);
      const saleForReceipt = { ...saleData, createdAt: new Date(), items: saleItems, subtotal, total, vat: vatAmount };
      setLastSale(saleForReceipt);
      setShowReceipt(true);
      setIsCartOpen(false);
      setTimeout(() => setSaleComplete(false), 3000);
      fetchSalesHistory();
    } catch (error) {
      console.error('Sale error:', error);
      alert('Failed to complete sale.');
    } finally {
      setProcessing(false);
    }
  };

  const createCreditSale = async () => {
    if (cart.length === 0) return alert('Cart is empty');
    if (!customerInfo.name) return alert('Please enter customer name');
    if (!dueDate) return alert('Please select a due date');

    setCreatingCredit(true);
    try {
      const batch = writeBatch(db);
      const updates = cart.map(item => {
        const productRef = doc(db, 'products', item.id);
        const newStock = (item.stock_quantity || 0) - item.quantity;
        batch.update(productRef, { stock_quantity: newStock });
        return { id: item.id, newStock };
      });
      await batch.commit();

      const saleItems = cart.map(item => ({
        id: item.id,
        title: item.title,
        price: item.priceAtSale,
        originalPrice: item.originalPrice,
        discountPercent: item.discountPercent,
        costPrice: item.costPriceAtSale,
        quantity: item.quantity,
        productNo: item.productNo,
        image: item.image,
        profit: (item.priceAtSale - item.costPriceAtSale) * item.quantity
      }));

      const totalProfit = saleItems.reduce((sum, i) => sum + i.profit, 0);
      const invoiceNo = `INV_${Date.now()}`;
      const dueDateTimestamp = new Date(dueDate);

      const creditData = {
        items: saleItems,
        subtotal,
        total,
        vat: vatAmount,
        customerName: customerInfo.name,
        customerPhone: customerInfo.phone || '',
        customerLocation: customerInfo.location || '',
        dueDate: dueDateTimestamp,
        status: 'pending',
        createdAt: serverTimestamp(),
        invoiceNo,
        totalProfit
      };
      await addDoc(collection(db, 'credit_sales'), creditData);

      setProducts(prev => prev.map(p => {
        const update = updates.find(u => u.id === p.id);
        return update ? { ...p, stock_quantity: update.newStock } : p;
      }));
      setFilteredProducts(prev => prev.map(p => {
        const update = updates.find(u => u.id === p.id);
        return update ? { ...p, stock_quantity: update.newStock } : p;
      }));
      setCart([]);
      setCustomerInfo({ name: '', phone: '', location: '' });
      setDueDate('');
      setIsCartOpen(false);
      fetchCreditSales();
      alert('Credit invoice created. Stock updated.');
    } catch (error) {
      console.error('Credit sale error:', error);
      alert('Failed to create credit sale');
    } finally {
      setCreatingCredit(false);
    }
  };

  const payCreditSale = async () => {
    if (!selectedCreditSale) return;
    setPayingCredit(true);
    try {
      const saleData = {
        items: selectedCreditSale.items,
        subtotal: selectedCreditSale.subtotal,
        total: selectedCreditSale.total,
        vat: selectedCreditSale.vat,
        paymentMethod: paymentMethodCredit,
        customerName: selectedCreditSale.customerName,
        customerPhone: selectedCreditSale.customerPhone || '',
        customerLocation: selectedCreditSale.customerLocation || '',
        status: 'completed',
        createdAt: serverTimestamp(),
        saleId: `SALE_${Date.now()}`,
        totalProfit: selectedCreditSale.totalProfit,
        originalCreditInvoice: selectedCreditSale.invoiceNo
      };
      await addDoc(collection(db, 'sales'), saleData);

      const creditRef = doc(db, 'credit_sales', selectedCreditSale.id);
      await updateDoc(creditRef, {
        status: 'paid',
        paidAt: serverTimestamp(),
        paymentMethod: paymentMethodCredit
      });

      setShowPayModal(false);
      setSelectedCreditSale(null);
      fetchCreditSales();
      fetchSalesHistory();
      alert('Payment recorded. Sale added to history.');
    } catch (error) {
      console.error('Payment error:', error);
      alert('Failed to record payment');
    } finally {
      setPayingCredit(false);
    }
  };

  // Updated deleteSale function - now stores deleted sale in 'deleted_sales' collection
  const deleteSale = async (sale) => {
    if (!window.confirm(`Delete sale ${sale.saleId}? Stock will be restored and this sale will be moved to deleted sales archive.`)) return;
    try {
      const batch = writeBatch(db);
      for (const item of sale.items) {
        const productRef = doc(db, 'products', item.id);
        const currentProduct = products.find(p => p.id === item.id);
        if (currentProduct) {
          const newStock = (currentProduct.stock_quantity || 0) + item.quantity;
          batch.update(productRef, { stock_quantity: newStock });
        }
      }
      await batch.commit();

      // Prepare deleted sale record
      const deletedRecord = {
        originalSaleId: sale.id,
        originalSaleData: {
          items: sale.items,
          subtotal: sale.subtotal,
          total: sale.total,
          vat: sale.vat,
          paymentMethod: sale.paymentMethod,
          customerName: sale.customerName,
          customerPhone: sale.customerPhone,
          customerLocation: sale.customerLocation,
          saleId: sale.saleId,
          totalProfit: sale.totalProfit,
          // store original createdAt as Timestamp from Date
          originalCreatedAt: sale.createdAt ? Timestamp.fromDate(new Date(sale.createdAt)) : serverTimestamp()
        },
        originalCreatedAt: sale.createdAt ? Timestamp.fromDate(new Date(sale.createdAt)) : serverTimestamp(),
        deletionDate: serverTimestamp(),
        deletedBy: null // could be replaced with user email if auth exists
      };

      // Add to deleted_sales collection
      await addDoc(collection(db, 'deleted_sales'), deletedRecord);
      
      // Delete original sale
      await deleteDoc(doc(db, 'sales', sale.id));
      
      await fetchSalesHistory();
      await fetchProducts();
      await fetchDeletedSales(); // Refresh deleted sales list
      alert('Sale deleted and archived. Stock restored.');
    } catch (error) {
      console.error('Delete sale error:', error);
      alert('Failed to delete sale.');
    }
  };

  const deleteCreditSale = async (credit) => {
    if (!window.confirm(`Delete credit invoice ${credit.invoiceNo}? ${credit.status === 'pending' ? 'Stock will be restored.' : 'This will only remove the record (already paid).'}`)) return;
    try {
      if (credit.status === 'pending') {
        const batch = writeBatch(db);
        for (const item of credit.items) {
          const productRef = doc(db, 'products', item.id);
          const currentProduct = products.find(p => p.id === item.id);
          if (currentProduct) {
            const newStock = (currentProduct.stock_quantity || 0) + item.quantity;
            batch.update(productRef, { stock_quantity: newStock });
          }
        }
        await batch.commit();
      }
      await deleteDoc(doc(db, 'credit_sales', credit.id));
      await fetchCreditSales();
      await fetchProducts();
      alert('Credit record deleted.');
    } catch (error) {
      console.error('Delete credit error:', error);
      alert('Failed to delete credit record.');
    }
  };

  const generateQRDataURL = async (text) => {
    try {
      return await QRCode.toDataURL(text, {
        width: 150,
        margin: 2,
        color: { dark: '#000000', light: '#ffffff' }
      });
    } catch (err) {
      console.error('QR generation failed', err);
      return null;
    }
  };

  const printCreditInvoice = async (sale) => {
    const qrDataUrl = await generateQRDataURL(sale.invoiceNo);
    const formattedDate = new Date(sale.createdAt).toLocaleString('en-KE');
    const formattedDueDate = sale.dueDate ? new Date(sale.dueDate).toLocaleDateString() : 'N/A';

    const qrImageHtml = qrDataUrl
      ? `<img src="${qrDataUrl}" style="width:120px; height:120px; border:1px solid #ccc; padding:4px; background:#fff;" alt="QR Code" />`
      : `<div style="font-size:10px;">QR Code: ${sale.invoiceNo}</div>`;

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Invoice - ${sale.invoiceNo}</title>
        <style>
          body { font-family: 'Courier New', monospace; margin: 0; padding: 20px; background: #fff; }
          .invoice { max-width: 80mm; margin: 0 auto; padding: 10px; border: 1px solid #ccc; background: white; }
          .header { text-align: center; margin-bottom: 10px; }
          .header img { max-height: 60px; }
          .header h1 { margin: 5px 0; font-size: 16px; }
          .header p { margin: 2px 0; font-size: 12px; }
          hr { border: none; border-top: 1px dashed #000; margin: 8px 0; }
          .details p { margin: 4px 0; font-size: 12px; }
          table { width: 100%; border-collapse: collapse; font-size: 12px; }
          th, td { text-align: left; padding: 4px 0; }
          .totals { text-align: right; margin-top: 8px; }
          .footer { text-align: center; margin-top: 10px; font-size: 10px; }
          .qr { text-align: center; margin: 12px 0; padding: 8px; background: #fff; border: 1px solid #eee; }
          .status { font-weight: bold; text-align: center; margin: 5px 0; }
          @media print { body { margin: 0; padding: 0; } .no-print { display: none; } }
        </style>
      </head>
      <body>
        <div class="invoice">
          <div class="header">
            <img src="${companyInfo.logo}" alt="Logo" />
            <h1>${companyInfo.name}</h1>
            <p>${companyInfo.address}</p>
            <p>Tel: ${companyInfo.phone} | Email: ${companyInfo.email}</p>
          </div>
          <hr />
          <div class="details">
            <p><strong>CREDIT INVOICE</strong></p>
            <p>Invoice No: ${sale.invoiceNo}</p>
            <p>Date: ${formattedDate}</p>
            <p>Due Date: ${formattedDueDate}</p>
            <p>Customer: ${sale.customerName}</p>
            <p>Phone: ${sale.customerPhone}</p>
            <p>Location: ${sale.customerLocation}</p>
          </div>
          <hr />
          <table>
            <thead><tr><th>Item</th><th>Qty</th><th>Price (After Disc)</th><th>Discount</th><th>Total</th></tr></thead>
            <tbody>
              ${sale.items.map(item => `
                <tr>
                  <td>${item.title}</td>
                  <td>${item.quantity}</td>
                  <td>KSh ${item.price}</td>
                  <td>${item.discountPercent > 0 ? item.discountPercent + '%' : '-'}</td>
                  <td>KSh ${(item.price * item.quantity).toFixed(2)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          <hr />
          <div class="totals">
            <p>Subtotal: KSh ${sale.subtotal.toFixed(2)}</p>
            <p>VAT (16%): KSh ${sale.vat.toFixed(2)}</p>
            <p><strong>Total Due: KSh ${sale.total.toFixed(2)}</strong></p>
          </div>
          <div class="status">
            <p>Status: ${sale.status === 'pending' ? 'PENDING' : 'PAID'}</p>
          </div>
          <div class="qr">
            <p>Scan QR for reference</p>
            ${qrImageHtml}
          </div>
          <div class="footer">
            <p>Thank you for your business!</p>
            <p>${companyInfo.phone}</p>
          </div>
          <div class="no-print" style="text-align:center; margin-top:10px;">
            <button onclick="window.print()">Print Invoice</button>
          </div>
        </div>
      </body>
      </html>
    `;
    const win = window.open('', '_blank');
    if (!win) return alert('Please allow pop-ups.');
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 500);
  };

  const printPOSReceipt = async (sale) => {
    const qrDataUrl = await generateQRDataURL(sale.saleId);
    const formattedDate = new Date(sale.createdAt).toLocaleString('en-KE');
    const qrImageHtml = qrDataUrl
      ? `<img src="${qrDataUrl}" style="width:100px; height:100px; border:1px solid #ccc; padding:4px; background:#fff;" alt="QR Code" />`
      : `<div style="font-size:10px;">QR Ref: ${sale.saleId}</div>`;

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Receipt - ${sale.saleId}</title>
        <style>
          body { font-family: 'Courier New', monospace; margin: 0; padding: 20px; background: #fff; }
          .receipt { max-width: 80mm; margin: 0 auto; padding: 10px; border: 1px solid #ccc; background: white; }
          .header { text-align: center; margin-bottom: 10px; }
          .header img { max-height: 60px; }
          .header h1 { margin: 5px 0; font-size: 16px; }
          .header p { margin: 2px 0; font-size: 12px; }
          hr { border: none; border-top: 1px dashed #000; margin: 8px 0; }
          .details p { margin: 4px 0; font-size: 12px; }
          table { width: 100%; border-collapse: collapse; font-size: 12px; }
          th, td { text-align: left; padding: 4px 0; }
          .totals { text-align: right; margin-top: 8px; }
          .footer { text-align: center; margin-top: 10px; font-size: 10px; }
          .qr { text-align: center; margin: 12px 0; padding: 8px; background: #fff; border: 1px solid #eee; }
          @media print { body { margin: 0; padding: 0; } .no-print { display: none; } }
        </style>
      </head>
      <body>
        <div class="receipt">
          <div class="header">
            <img src="${companyInfo.logo}" alt="Logo" />
            <h1>${companyInfo.name}</h1>
            <p>${companyInfo.address}</p>
            <p>Tel: ${companyInfo.phone} | Email: ${companyInfo.email}</p>
          </div>
          <hr />
          <div class="details">
            <p><strong>RECEIPT</strong></p>
            <p>Receipt No: ${sale.saleId}</p>
            <p>Date: ${formattedDate}</p>
            <p>Customer: ${sale.customerName}</p>
            <p>Phone: ${sale.customerPhone}</p>
            <p>Location: ${sale.customerLocation}</p>
            <p>Payment: ${sale.paymentMethod}</p>
          </div>
          <hr />
          <table>
            <thead><tr><th>Item</th><th>Qty</th><th>Price (After Disc)</th><th>Discount</th><th>Total</th></tr></thead>
            <tbody>
              ${sale.items.map(item => `
                <tr>
                  <td>${item.title}</td>
                  <td>${item.quantity}</td>
                  <td>KSh ${item.price}</td>
                  <td>${item.discountPercent > 0 ? item.discountPercent + '%' : '-'}</td>
                  <td>KSh ${(item.price * item.quantity).toFixed(2)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          <hr />
          <div class="totals">
            <p>Subtotal: KSh ${sale.subtotal.toFixed(2)}</p>
            <p>VAT (16%): KSh ${sale.vat.toFixed(2)}</p>
            <p><strong>Total: KSh ${sale.total.toFixed(2)}</strong></p>
          </div>
          <div class="qr">
            <p>Scan QR for receipt reference</p>
            ${qrImageHtml}
          </div>
          <div class="footer">
            <p>Thank you for shopping with us!</p>
            <p>${companyInfo.phone}</p>
          </div>
          <div class="no-print" style="text-align:center; margin-top:10px;">
            <button onclick="window.print()">Print Receipt</button>
          </div>
        </div>
      </body>
      </html>
    `;
    const win = window.open('', '_blank');
    if (!win) return alert('Please allow pop-ups.');
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 500);
  };

  const printA4Receipt = async (sale) => {
    const qrDataUrl = await generateQRDataURL(sale.saleId);
    const formattedDate = new Date(sale.createdAt).toLocaleString('en-KE');
    const qrImageHtml = qrDataUrl
      ? `<img src="${qrDataUrl}" style="width:120px; height:120px; border:1px solid #ccc; padding:5px; background:#fff;" alt="QR Code" />`
      : `<div>QR Ref: ${sale.saleId}</div>`;

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>A4 Receipt - ${sale.saleId}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 0; padding: 20mm; background: #fff; }
          .receipt { max-width: 210mm; margin: 0 auto; background: white; }
          .header { text-align: center; margin-bottom: 20px; }
          .header img { max-height: 80px; }
          .header h1 { margin: 5px 0; }
          .details { margin: 20px 0; }
          table { width: 100%; border-collapse: collapse; margin: 20px 0; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          th { background: #f2f2f2; }
          .totals { text-align: right; margin-top: 20px; }
          .footer { text-align: center; margin-top: 30px; font-size: 12px; }
          .qr { text-align: center; margin: 20px 0; padding: 10px; background: #fff; border: 1px solid #ddd; display: inline-block; width: auto; }
          @media print { body { margin: 0; padding: 10mm; } .no-print { display: none; } }
        </style>
      </head>
      <body>
        <div class="receipt">
          <div class="header">
            <img src="${companyInfo.logo}" alt="Logo" />
            <h1>${companyInfo.name}</h1>
            <p>${companyInfo.address} | Tel: ${companyInfo.phone} | Email: ${companyInfo.email}</p>
          </div>
          <hr />
          <div class="details">
            <p><strong>Receipt No:</strong> ${sale.saleId}</p>
            <p><strong>Date:</strong> ${formattedDate}</p>
            <p><strong>Customer:</strong> ${sale.customerName} (${sale.customerPhone})</p>
            <p><strong>Location:</strong> ${sale.customerLocation}</p>
            <p><strong>Payment Method:</strong> ${sale.paymentMethod}</p>
          </div>
          <table>
            <thead><tr><th>Item</th><th>Qty</th><th>Orig. Price</th><th>Disc%</th><th>Unit Price</th><th>Total</th></tr></thead>
            <tbody>
              ${sale.items.map(item => `
                <tr>
                  <td>${item.title}</td>
                  <td>${item.quantity}</td>
                  <td>${item.originalPrice ? 'KSh ' + item.originalPrice : '-'}</td>
                  <td>${item.discountPercent > 0 ? item.discountPercent + '%' : '0%'}</td>
                  <td>KSh ${item.price}</td>
                  <td>KSh ${(item.price * item.quantity).toFixed(2)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          <div class="totals">
            <p><strong>Subtotal:</strong> KSh ${sale.subtotal.toFixed(2)}</p>
            <p><strong>VAT (16%):</strong> KSh ${sale.vat.toFixed(2)}</p>
            <p><strong>Total:</strong> KSh ${sale.total.toFixed(2)}</p>
          </div>
          <div class="qr" style="text-align:center;">
            <p>Scan QR for receipt reference</p>
            ${qrImageHtml}
          </div>
          <div class="footer">
            <p>Thank you for your purchase!</p>
            <p>${companyInfo.phone} | ${companyInfo.email}</p>
          </div>
          <div class="no-print" style="text-align:center; margin-top:20px;">
            <button onclick="window.print()">Print Receipt</button>
          </div>
        </div>
      </body>
      </html>
    `;
    const win = window.open('', '_blank');
    if (!win) return alert('Please allow pop-ups.');
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 500);
  };

  const exportToExcel = () => {
    if (filteredHistory.length === 0) {
      alert('No sales data to export.');
      return;
    }
    const headers = [
      'Date', 'Receipt No', 'Customer Name', 'Phone', 'Location',
      'Payment Method', 'Products Purchased', 'Items Count',
      'Subtotal (KSh)', 'VAT (KSh)', 'Total (KSh)', 'Profit (KSh)'
    ];
    const rows = filteredHistory.map(sale => {
      const itemsCount = sale.items?.reduce((sum, i) => sum + i.quantity, 0) || 0;
      const productsList = sale.items?.map(i => `${i.title} (x${i.quantity})`).join('; ') || '';
      return [
        new Date(sale.createdAt).toLocaleDateString('en-KE'),
        sale.saleId || '',
        sale.customerName || '',
        sale.customerPhone || '',
        sale.customerLocation || '',
        sale.paymentMethod || '',
        productsList,
        itemsCount,
        (sale.subtotal || 0).toFixed(2),
        (sale.vat || 0).toFixed(2),
        (sale.total || 0).toFixed(2),
        (sale.totalProfit || 0).toFixed(2)
      ];
    });
    const csvContent = [headers, ...rows].map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.href = url;
    link.setAttribute('download', `sales_export_${new Date().toISOString().slice(0, 19)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const totalPages = Math.ceil(filteredHistory.length / itemsPerPage);
  const paginatedHistory = filteredHistory.slice((historyCurrentPage - 1) * itemsPerPage, historyCurrentPage * itemsPerPage);

  const filteredCreditSales = creditSales.filter(cs =>
    creditFilter === 'all' ? true : cs.status === creditFilter
  );
  const creditTotalPages = Math.ceil(filteredCreditSales.length / creditItemsPerPage);
  const paginatedCreditSales = filteredCreditSales.slice((creditCurrentPage - 1) * creditItemsPerPage, creditCurrentPage * creditItemsPerPage);

  // Deleted sales pagination
  const deletedTotalPages = Math.ceil(deletedSales.length / deletedItemsPerPage);
  const paginatedDeletedSales = deletedSales.slice((deletedCurrentPage - 1) * deletedItemsPerPage, deletedCurrentPage * deletedItemsPerPage);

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
          <div className="flex flex-wrap gap-1 mb-8 border-b border-gray-200 pb-0">
            <button onClick={() => setActiveTab('pos')} className={`flex items-center gap-2 px-6 py-3 rounded-t-xl font-semibold transition-all ${activeTab === 'pos' ? 'bg-white text-emerald-600 shadow-sm border-t border-x border-gray-200' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'}`}>
              <ShoppingCart size={18} /> Point of Sale
            </button>
            <button onClick={() => setActiveTab('credit')} className={`flex items-center gap-2 px-6 py-3 rounded-t-xl font-semibold transition-all ${activeTab === 'credit' ? 'bg-white text-purple-600 shadow-sm border-t border-x border-gray-200' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'}`}>
              <Handshake size={18} /> Credit Sales
            </button>
            <button onClick={() => setActiveTab('creditHistory')} className={`flex items-center gap-2 px-6 py-3 rounded-t-xl font-semibold transition-all ${activeTab === 'creditHistory' ? 'bg-white text-purple-600 shadow-sm border-t border-x border-gray-200' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'}`}>
              <FileText size={18} /> Credit History
            </button>
            <button onClick={() => setActiveTab('history')} className={`flex items-center gap-2 px-6 py-3 rounded-t-xl font-semibold transition-all ${activeTab === 'history' ? 'bg-white text-emerald-600 shadow-sm border-t border-x border-gray-200' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'}`}>
              <History size={18} /> Sales History
            </button>
            {/* New Deleted Sales Tab */}
            <button onClick={() => setActiveTab('deleted')} className={`flex items-center gap-2 px-6 py-3 rounded-t-xl font-semibold transition-all ${activeTab === 'deleted' ? 'bg-white text-red-600 shadow-sm border-t border-x border-gray-200' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'}`}>
              <Archive size={18} /> Deleted Sales
            </button>
          </div>

          {activeTab === 'pos' && (
            <>
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-gray-800">Product Catalog</h2>
                  <p className="text-gray-500 text-sm mt-1">Click or scan barcode to add</p>
                </div>
                <button onClick={() => setIsCartOpen(true)} className="relative bg-emerald-600 hover:bg-emerald-700 text-white p-3 rounded-full shadow-md transition-all duration-200">
                  <ShoppingCart size={24} />
                  {totalItems > 0 && <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold rounded-full h-6 w-6 flex items-center justify-center">{totalItems}</span>}
                </button>
              </div>

              <div className="bg-white rounded-2xl border border-gray-200 p-5 mb-6 shadow-sm">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
                  <div className="relative w-full sm:w-96">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                    <input ref={searchInputRef} type="text" placeholder="Search name, code or barcode..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-300 rounded-xl text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/50" />
                  </div>
                  <div className="flex items-center gap-3">
                    <Usb className="text-emerald-600" size={20} />
                    <select value={scannerMode} onChange={(e) => { setScannerMode(e.target.value); if (e.target.value === 'keyboard' && serialPort) disconnectSerialScanner(); }} className="bg-gray-50 border border-gray-300 rounded-lg px-3 py-1.5 text-gray-700 text-sm">
                      <option value="keyboard">Keyboard Wedge</option>
                      <option value="serial">Serial (USB/BT)</option>
                    </select>
                    {scannerMode === 'serial' && (
                      !serialPort ? <button onClick={connectSerialScanner} disabled={isConnecting} className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-lg text-sm">{isConnecting ? <Loader2 size={16} className="animate-spin" /> : <Bluetooth size={16} />}{isConnecting ? 'Connecting...' : 'Connect'}</button>
                        : <div className="flex items-center gap-2"><div className="flex items-center gap-1 bg-green-100 text-green-700 px-2 py-1 rounded-lg text-xs"><Wifi size={12} /> Connected</div><button onClick={disconnectSerialScanner} className="flex items-center gap-1 bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded-lg text-sm"><WifiOff size={14} /> Disconnect</button></div>
                    )}
                  </div>
                </div>
                <p className="text-xs text-gray-500">{scannerMode === 'keyboard' ? '✓ Focus this window and scan any barcode. No extra setup needed.' : (serialPort ? '✓ Scanner active. Scan product barcode to add to cart.' : 'Click "Connect" and select your device (9600 baud).')}</p>
              </div>

              {loading ? (
                <div className="flex justify-center py-20"><Loader2 className="animate-spin h-10 w-10 text-emerald-500" /></div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                  {filteredProducts.length > 0 ? filteredProducts.map(product => {
                    const discounted = getDiscountedPrice(product);
                    const hasDiscount = product.discount > 0;
                    return (
                      <div key={product.id} onClick={() => addToCart(product)} className="group bg-white rounded-xl border border-gray-200 p-3 cursor-pointer hover:border-emerald-400 hover:shadow-md transition-all">
                        <div className="relative w-full h-28 mb-2 overflow-hidden rounded-lg bg-gray-100">
                          <img src={product.image || 'https://via.placeholder.com/120'} alt={product.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                          {hasDiscount && (
                            <span className="absolute top-1 right-1 bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                              -{product.discount}%
                            </span>
                          )}
                        </div>
                        <h3 className="text-gray-800 font-semibold text-sm truncate">{product.title}</h3>
                        <div className="flex justify-between items-center mt-1">
                          <div>
                            {hasDiscount ? (
                              <div className="flex flex-col">
                                <span className="text-emerald-600 font-bold text-sm">{formatCurrency(discounted)}</span>
                                <span className="text-gray-400 text-xs line-through">{formatCurrency(product.price)}</span>
                              </div>
                            ) : (
                              <span className="text-emerald-600 font-bold text-sm">{formatCurrency(product.price)}</span>
                            )}
                          </div>
                          <span className="text-xs text-gray-500">Stock: {product.stock_quantity}</span>
                        </div>
                      </div>
                    );
                  }) : (
                    <div className="col-span-full text-center py-16 text-gray-500"><Package className="mx-auto h-12 w-12 mb-3 opacity-50" /><p>No products in stock</p></div>
                  )}
                </div>
              )}

              {isCartOpen && (
                <>
                  <div className="fixed inset-0 bg-black/30 z-40" onClick={() => setIsCartOpen(false)} />
                  <div className="fixed right-0 top-0 h-full w-full sm:w-96 bg-white shadow-2xl z-50 flex flex-col">
                    <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gray-50">
                      <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2"><ShoppingCart size={20} /> Cart ({totalItems} items)</h2>
                      <button onClick={() => setIsCartOpen(false)} className="text-gray-500 hover:text-gray-700"><X size={24} /></button>
                    </div>
                    <div className="flex-1 overflow-y-auto p-4 space-y-4">
                      {cart.length === 0 ? (
                        <div className="text-center text-gray-500 py-12"><ShoppingCart size={48} className="mx-auto mb-3 opacity-30" /><p>Cart is empty</p><p className="text-xs">Add products to continue</p></div>
                      ) : (
                        cart.map(item => {
                          const sellPrice = item.priceAtSale;
                          const profitPerItem = sellPrice - (item.costPriceAtSale || 0);
                          return (
                            <div key={item.id} className="bg-gray-50 rounded-xl p-3 border border-gray-200">
                              <div className="flex gap-3">
                                <img src={item.image || 'https://via.placeholder.com/50'} alt={item.title} className="w-12 h-12 object-cover rounded-lg" />
                                <div className="flex-1">
                                  <p className="text-gray-800 font-medium text-sm">{item.title}</p>
                                  {item.discountPercent > 0 ? (
                                    <div>
                                      <p className="text-xs text-gray-500 line-through">{formatCurrency(item.originalPrice)}</p>
                                      <p className="text-emerald-600 font-semibold text-sm">{formatCurrency(sellPrice)}</p>
                                      <p className="text-xs text-red-500">-{item.discountPercent}%</p>
                                    </div>
                                  ) : (
                                    <p className="text-gray-600 text-xs">{formatCurrency(sellPrice)}</p>
                                  )}
                                  <p className="text-xs text-emerald-600">Profit: {formatCurrency(profitPerItem)}</p>
                                </div>
                                <div className="flex items-center gap-2">
                                  <button onClick={() => updateQuantity(item.id, -1)} className="p-1 bg-gray-200 rounded-lg hover:bg-gray-300"><Minus size={14} /></button>
                                  <span className="text-gray-800 w-8 text-center text-sm">{item.quantity}</span>
                                  <button onClick={() => updateQuantity(item.id, 1)} className="p-1 bg-gray-200 rounded-lg hover:bg-gray-300"><Plus size={14} /></button>
                                  <button onClick={() => removeFromCart(item.id)} className="p-1 text-red-500 hover:text-red-700"><Trash2 size={14} /></button>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                      {cart.length > 0 && (
                        <div className="border-t border-gray-200 pt-4 space-y-3">
                          <div><label className="text-xs text-gray-600 block mb-1"><User size={12} /> Customer Name</label><input type="text" placeholder="Enter name" value={customerInfo.name} onChange={(e) => setCustomerInfo({ ...customerInfo, name: e.target.value })} className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-gray-800 text-sm" /></div>
                          <div><label className="text-xs text-gray-600 block mb-1"><Phone size={12} /> Phone Number</label><input type="tel" placeholder="Phone number" value={customerInfo.phone} onChange={(e) => setCustomerInfo({ ...customerInfo, phone: e.target.value })} className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-gray-800 text-sm" /></div>
                          <div><label className="text-xs text-gray-600 block mb-1"><MapPin size={12} /> Location</label><input type="text" placeholder="e.g., Main Branch" value={customerInfo.location} onChange={(e) => setCustomerInfo({ ...customerInfo, location: e.target.value })} className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-gray-800 text-sm" /></div>
                          <div><label className="text-xs text-gray-600 block mb-1"><DollarSign size={12} /> Payment Method</label><div className="flex gap-2">{['cash', 'mpesa', 'bank'].map(m => (<button key={m} onClick={() => setPaymentMethod(m)} className={`flex-1 py-2 rounded-lg flex items-center justify-center gap-1 text-sm font-medium capitalize ${paymentMethod === m ? 'bg-emerald-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}>{m === 'cash' ? <CreditCard size={14} /> : m === 'mpesa' ? <Smartphone size={14} /> : <Building size={14} />}{m}</button>))}</div></div>
                          <div className="bg-gray-50 rounded-xl p-3 space-y-1 border border-gray-200">
                            <div className="flex justify-between text-sm"><span className="text-gray-600">Subtotal</span><span className="text-gray-800">{formatCurrency(subtotal)}</span></div>
                            <div className="flex justify-between text-sm"><span className="text-gray-600">VAT (16%)</span><span className="text-gray-800">{formatCurrency(vatAmount)}</span></div>
                            <div className="flex justify-between text-lg font-bold"><span className="text-gray-800">Total</span><span className="text-emerald-600">{formatCurrency(total)}</span></div>
                            <div className="flex justify-between text-sm"><span className="text-emerald-600">Profit</span><span className="text-emerald-600">{formatCurrency(cartProfit)}</span></div>
                          </div>
                          <button onClick={completeSale} disabled={processing} className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:shadow-lg text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition">{processing ? <Loader2 className="animate-spin" size={20} /> : <CheckCircle size={20} />}{processing ? 'Processing...' : 'Complete Sale'}</button>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </>
          )}

          {activeTab === 'credit' && (
            <>
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-gray-800">Create Credit Sale</h2>
                  <p className="text-gray-500 text-sm mt-1">Sell on credit and generate an invoice (discounts applied)</p>
                </div>
                <button onClick={() => setIsCartOpen(true)} className="relative bg-purple-600 hover:bg-purple-700 text-white p-3 rounded-full shadow-md transition-all duration-200">
                  <ShoppingCart size={24} />
                  {totalItems > 0 && <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold rounded-full h-6 w-6 flex items-center justify-center">{totalItems}</span>}
                </button>
              </div>

              {loading ? (
                <div className="flex justify-center py-20"><Loader2 className="animate-spin h-10 w-10 text-purple-500" /></div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 mb-8">
                  {filteredProducts.map(product => {
                    const discounted = getDiscountedPrice(product);
                    const hasDiscount = product.discount > 0;
                    return (
                      <div key={product.id} onClick={() => addToCart(product)} className="group bg-white rounded-xl border border-gray-200 p-3 cursor-pointer hover:border-purple-400 hover:shadow-md transition-all">
                        <div className="relative w-full h-28 mb-2 overflow-hidden rounded-lg bg-gray-100">
                          <img src={product.image || 'https://via.placeholder.com/120'} alt={product.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                          {hasDiscount && (
                            <span className="absolute top-1 right-1 bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                              -{product.discount}%
                            </span>
                          )}
                        </div>
                        <h3 className="text-gray-800 font-semibold text-sm truncate">{product.title}</h3>
                        <div className="flex justify-between items-center mt-1">
                          <div>
                            {hasDiscount ? (
                              <div className="flex flex-col">
                                <span className="text-purple-600 font-bold text-sm">{formatCurrency(discounted)}</span>
                                <span className="text-gray-400 text-xs line-through">{formatCurrency(product.price)}</span>
                              </div>
                            ) : (
                              <span className="text-purple-600 font-bold text-sm">{formatCurrency(product.price)}</span>
                            )}
                          </div>
                          <span className="text-xs text-gray-500">Stock: {product.stock_quantity}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {isCartOpen && (
                <>
                  <div className="fixed inset-0 bg-black/30 z-40" onClick={() => setIsCartOpen(false)} />
                  <div className="fixed right-0 top-0 h-full w-full sm:w-96 bg-white shadow-2xl z-50 flex flex-col">
                    <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gray-50">
                      <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2"><ShoppingCart size={20} /> Credit Cart ({totalItems} items)</h2>
                      <button onClick={() => setIsCartOpen(false)} className="text-gray-500 hover:text-gray-700"><X size={24} /></button>
                    </div>
                    <div className="flex-1 overflow-y-auto p-4 space-y-4">
                      {cart.length === 0 ? (
                        <div className="text-center text-gray-500 py-12"><ShoppingCart size={48} className="mx-auto mb-3 opacity-30" /><p>Cart is empty</p></div>
                      ) : (
                        cart.map(item => {
                          const sellPrice = item.priceAtSale;
                          const profitPerItem = sellPrice - (item.costPriceAtSale || 0);
                          return (
                            <div key={item.id} className="bg-gray-50 rounded-xl p-3 border border-gray-200">
                              <div className="flex gap-3">
                                <img src={item.image || 'https://via.placeholder.com/50'} alt={item.title} className="w-12 h-12 object-cover rounded-lg" />
                                <div className="flex-1">
                                  <p className="text-gray-800 font-medium text-sm">{item.title}</p>
                                  {item.discountPercent > 0 ? (
                                    <div>
                                      <p className="text-xs text-gray-500 line-through">{formatCurrency(item.originalPrice)}</p>
                                      <p className="text-purple-600 font-semibold text-sm">{formatCurrency(sellPrice)}</p>
                                      <p className="text-xs text-red-500">-{item.discountPercent}%</p>
                                    </div>
                                  ) : (
                                    <p className="text-gray-600 text-xs">{formatCurrency(sellPrice)}</p>
                                  )}
                                  <p className="text-xs text-purple-600">Profit: {formatCurrency(profitPerItem)}</p>
                                </div>
                                <div className="flex items-center gap-2">
                                  <button onClick={() => updateQuantity(item.id, -1)} className="p-1 bg-gray-200 rounded-lg hover:bg-gray-300"><Minus size={14} /></button>
                                  <span className="text-gray-800 w-8 text-center text-sm">{item.quantity}</span>
                                  <button onClick={() => updateQuantity(item.id, 1)} className="p-1 bg-gray-200 rounded-lg hover:bg-gray-300"><Plus size={14} /></button>
                                  <button onClick={() => removeFromCart(item.id)} className="p-1 text-red-500 hover:text-red-700"><Trash2 size={14} /></button>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                      {cart.length > 0 && (
                        <div className="border-t border-gray-200 pt-4 space-y-3">
                          <div><label className="text-xs text-gray-600 block mb-1"><User size={12} /> Customer Name *</label><input type="text" placeholder="Enter name" value={customerInfo.name} onChange={(e) => setCustomerInfo({ ...customerInfo, name: e.target.value })} className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-gray-800 text-sm" /></div>
                          <div><label className="text-xs text-gray-600 block mb-1"><Phone size={12} /> Phone Number</label><input type="tel" placeholder="Phone number" value={customerInfo.phone} onChange={(e) => setCustomerInfo({ ...customerInfo, phone: e.target.value })} className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-gray-800 text-sm" /></div>
                          <div><label className="text-xs text-gray-600 block mb-1"><MapPin size={12} /> Location</label><input type="text" placeholder="Location" value={customerInfo.location} onChange={(e) => setCustomerInfo({ ...customerInfo, location: e.target.value })} className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-gray-800 text-sm" /></div>
                          <div><label className="text-xs text-gray-600 block mb-1"><Calendar size={12} /> Due Date *</label><input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-gray-800 text-sm" /></div>
                          <div className="bg-gray-50 rounded-xl p-3 space-y-1 border border-gray-200">
                            <div className="flex justify-between text-sm"><span className="text-gray-600">Subtotal</span><span className="text-gray-800">{formatCurrency(subtotal)}</span></div>
                            <div className="flex justify-between text-sm"><span className="text-gray-600">VAT (16%)</span><span className="text-gray-800">{formatCurrency(vatAmount)}</span></div>
                            <div className="flex justify-between text-lg font-bold"><span className="text-gray-800">Total Due</span><span className="text-purple-600">{formatCurrency(total)}</span></div>
                            <div className="flex justify-between text-sm"><span className="text-purple-600">Profit</span><span className="text-purple-600">{formatCurrency(cartProfit)}</span></div>
                          </div>
                          <button onClick={createCreditSale} disabled={creatingCredit} className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:shadow-lg text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition">
                            {creatingCredit ? <Loader2 className="animate-spin" size={20} /> : <Handshake size={20} />}
                            {creatingCredit ? 'Creating...' : 'Create Credit Invoice'}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </>
          )}

          {activeTab === 'creditHistory' && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
              <div className="flex justify-between items-center mb-4 flex-wrap gap-2">
                <h3 className="text-lg font-semibold text-gray-800">Credit Transactions</h3>
                <div className="flex gap-2">
                  {['all', 'pending', 'paid'].map(f => (
                    <button key={f} onClick={() => setCreditFilter(f)} className={`px-3 py-1 rounded-lg text-sm font-medium capitalize ${creditFilter === f ? 'bg-purple-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
                      {f}
                    </button>
                  ))}
                </div>
              </div>
              {loadingCredit ? (
                <div className="flex justify-center py-8"><Loader2 className="animate-spin h-8 w-8 text-purple-500" /></div>
              ) : paginatedCreditSales.length === 0 ? (
                <div className="text-center py-8 text-gray-400">No credit transactions found</div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50 border-b border-gray-200">
                        <tr>
                          <th className="text-left py-2 px-3">Invoice</th>
                          <th className="text-left py-2 px-3">Customer</th>
                          <th className="text-right py-2 px-3">Total</th>
                          <th className="text-left py-2 px-3">Due Date</th>
                          <th className="text-left py-2 px-3">Status</th>
                          <th className="text-left py-2 px-3">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paginatedCreditSales.map(sale => (
                          <tr key={sale.id} className="border-b border-gray-100 hover:bg-gray-50">
                            <td className="py-2 px-3 font-mono text-xs">{sale.invoiceNo}</td>
                            <td className="py-2 px-3">{sale.customerName}</td>
                            <td className="py-2 px-3 text-right font-semibold">{formatCurrency(sale.total)}</td>
                            <td className="py-2 px-3">{sale.dueDate ? sale.dueDate.toLocaleDateString() : '-'}</td>
                            <td className="py-2 px-3">
                              <span className={`px-2 py-1 rounded-full text-xs ${sale.status === 'paid' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                                {sale.status}
                              </span>
                            </td>
                            <td className="py-2 px-3 flex gap-2">
                              <button onClick={() => printCreditInvoice(sale)} className="p-1 text-blue-600 hover:bg-blue-50 rounded" title="Print Invoice"><Printer size={16} /></button>
                              {sale.status === 'pending' && (
                                <button onClick={() => { setSelectedCreditSale(sale); setShowPayModal(true); }} className="p-1 text-green-600 hover:bg-green-50 rounded" title="Record Payment"><CreditCard size={16} /></button>
                              )}
                              <button onClick={() => deleteCreditSale(sale)} className="p-1 text-red-600 hover:bg-red-50 rounded" title="Delete"><Trash2 size={16} /></button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {creditTotalPages > 1 && (
                    <div className="flex justify-center gap-2 mt-4">
                      <button onClick={() => setCreditCurrentPage(p => Math.max(1, p - 1))} disabled={creditCurrentPage === 1} className="px-3 py-1 bg-gray-100 rounded disabled:opacity-50">Prev</button>
                      <span className="px-3 py-1">Page {creditCurrentPage} of {creditTotalPages}</span>
                      <button onClick={() => setCreditCurrentPage(p => Math.min(creditTotalPages, p + 1))} disabled={creditCurrentPage === creditTotalPages} className="px-3 py-1 bg-gray-100 rounded disabled:opacity-50">Next</button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {activeTab === 'history' && (
            <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
              <div className="flex flex-wrap justify-between items-center gap-4 mb-5">
                <div className="flex items-center gap-2"><BarChart3 className="text-emerald-600" size={24} /><h2 className="text-xl font-bold text-gray-800">Sales History (Paid Sales Only)</h2></div>
                <div className="flex flex-wrap gap-2">
                  <button onClick={exportToExcel} className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded-lg text-sm transition"><FileSpreadsheet size={16} /> Export Excel</button>
                  <div className="flex gap-2">
                    {['all', 'daily', 'weekly', 'monthly'].map(f => (<button key={f} onClick={() => setHistoryFilter(f)} className={`px-3 py-1.5 rounded-lg text-sm font-medium capitalize flex items-center gap-1 ${historyFilter === f ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>{f === 'all' ? <Filter size={14} /> : <Calendar size={14} />}{f === 'all' ? 'All' : f}</button>))}
                  </div>
                </div>
              </div>
              {loadingHistory ? <div className="flex justify-center py-16"><Loader2 className="animate-spin h-10 w-10 text-emerald-500" /></div> : filteredHistory.length === 0 ? <div className="text-center py-16 text-gray-500"><Receipt className="mx-auto h-12 w-12 mb-3 opacity-50" /><p>No sales records for selected period</p></div> : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50 text-gray-600 border-b border-gray-200">
                        <tr>
                          <th className="text-left py-3 px-3 font-semibold">Date</th>
                          <th className="text-left py-3 px-3 font-semibold">Receipt No</th>
                          <th className="text-left py-3 px-3 font-semibold">Customer</th>
                          <th className="text-left py-3 px-3 font-semibold">Phone</th>
                          <th className="text-left py-3 px-3 font-semibold">Location</th>
                          <th className="text-left py-3 px-3 font-semibold">Products</th>
                          <th className="text-right py-3 px-3 font-semibold">Items</th>
                          <th className="text-right py-3 px-3 font-semibold">Total</th>
                          <th className="text-right py-3 px-3 font-semibold">Profit</th>
                          <th className="text-left py-3 px-3 font-semibold">Payment</th>
                          <th className="text-left py-3 px-3 font-semibold">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paginatedHistory.map(sale => {
                          const productsList = sale.items?.map(i => `${i.title} (x${i.quantity})`).join(', ') || '-';
                          return (
                            <tr key={sale.id} className="border-b border-gray-100 hover:bg-gray-50">
                              <td className="py-2 px-3 text-gray-600 whitespace-nowrap">{new Date(sale.createdAt).toLocaleDateString()}</td>
                              <td className="py-2 px-3 text-gray-500 font-mono text-xs">{sale.saleId}</td>
                              <td className="py-2 px-3 text-gray-800 font-medium">{sale.customerName}</td>
                              <td className="py-2 px-3 text-gray-600">{sale.customerPhone || '-'}</td>
                              <td className="py-2 px-3 text-gray-500">{sale.customerLocation || '-'}</td>
                              <td className="py-2 px-3 text-gray-600 max-w-xs truncate" title={productsList}>{productsList}</td>
                              <td className="py-2 px-3 text-right text-gray-600">{sale.items?.reduce((s, i) => s + i.quantity, 0)}</td>
                              <td className="py-2 px-3 text-right text-gray-800 font-semibold">{formatCurrency(sale.total)}</td>
                              <td className="py-2 px-3 text-right text-emerald-600 font-semibold">{formatCurrency(sale.totalProfit)}</td>
                              <td className="py-2 px-3"><span className={`text-xs px-2 py-0.5 rounded-full font-medium ${sale.paymentMethod === 'cash' ? 'bg-emerald-100 text-emerald-700' : sale.paymentMethod === 'mpesa' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>{sale.paymentMethod?.toUpperCase()}</span></td>
                              <td className="py-2 px-3">
                                <button onClick={() => deleteSale(sale)} className="p-1 text-red-600 hover:bg-red-50 rounded" title="Delete Sale"><Trash2 size={16} /></button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                      <tfoot className="bg-gray-50 border-t border-gray-200">
                        <tr className="font-bold">
                          <td colSpan="7" className="py-3 px-3 text-right text-gray-600">Totals:</td>
                          <td className="py-3 px-3 text-right text-gray-800">{formatCurrency(paginatedHistory.reduce((s, sum) => s + (sum.total || 0), 0))}</td>
                          <td className="py-3 px-3 text-right text-emerald-600">{formatCurrency(paginatedHistory.reduce((s, sum) => s + (sum.totalProfit || 0), 0))}</td>
                          <td colSpan="2" className="py-3 px-3"></td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                  {totalPages > 1 && (
                    <div className="flex justify-center items-center gap-3 mt-6">
                      <button onClick={() => setHistoryCurrentPage(p => Math.max(1, p - 1))} disabled={historyCurrentPage === 1} className="p-2 rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200 disabled:opacity-50"><ChevronLeft size={18} /></button>
                      <span className="text-gray-600 text-sm">Page {historyCurrentPage} of {totalPages}</span>
                      <button onClick={() => setHistoryCurrentPage(p => Math.min(totalPages, p + 1))} disabled={historyCurrentPage === totalPages} className="p-2 rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200 disabled:opacity-50"><ChevronRight size={18} /></button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* New Deleted Sales Tab */}
          {activeTab === 'deleted' && (
            <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
              <div className="flex flex-wrap justify-between items-center gap-4 mb-5">
                <div className="flex items-center gap-2"><Archive className="text-red-600" size={24} /><h2 className="text-xl font-bold text-gray-800">Deleted Sales Archive</h2></div>
                <div className="text-sm text-gray-500">Records of sales that have been deleted</div>
              </div>
              {loadingDeleted ? (
                <div className="flex justify-center py-16"><Loader2 className="animate-spin h-10 w-10 text-red-500" /></div>
              ) : paginatedDeletedSales.length === 0 ? (
                <div className="text-center py-16 text-gray-500"><Archive className="mx-auto h-12 w-12 mb-3 opacity-50" /><p>No deleted sales records found</p></div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50 text-gray-600 border-b border-gray-200">
                        <tr>
                          <th className="text-left py-3 px-3 font-semibold">Original Sale Date</th>
                          <th className="text-left py-3 px-3 font-semibold">Deletion Date</th>
                          <th className="text-left py-3 px-3 font-semibold">Receipt No</th>
                          <th className="text-left py-3 px-3 font-semibold">Customer</th>
                          <th className="text-left py-3 px-3 font-semibold">Phone</th>
                          <th className="text-right py-3 px-3 font-semibold">Total</th>
                          <th className="text-left py-3 px-3 font-semibold">Payment</th>
                          <th className="text-left py-3 px-3 font-semibold">Items</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paginatedDeletedSales.map(deleted => (
                          <tr key={deleted.id} className="border-b border-gray-100 hover:bg-gray-50">
                            <td className="py-2 px-3 text-gray-600 whitespace-nowrap">
                              {deleted.originalCreatedAt ? new Date(deleted.originalCreatedAt).toLocaleDateString() : '-'}
                            </td>
                            <td className="py-2 px-3 text-gray-600 whitespace-nowrap">
                              {deleted.deletionDate ? new Date(deleted.deletionDate).toLocaleString() : '-'}
                            </td>
                            <td className="py-2 px-3 text-gray-500 font-mono text-xs">
                              {deleted.originalSaleData?.saleId || deleted.originalSaleId}
                            </td>
                            <td className="py-2 px-3 text-gray-800 font-medium">
                              {deleted.originalSaleData?.customerName || '-'}
                            </td>
                            <td className="py-2 px-3 text-gray-600">
                              {deleted.originalSaleData?.customerPhone || '-'}
                            </td>
                            <td className="py-2 px-3 text-right text-gray-800 font-semibold">
                              {formatCurrency(deleted.originalSaleData?.total || 0)}
                            </td>
                            <td className="py-2 px-3">
                              <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-gray-100 text-gray-700">
                                {deleted.originalSaleData?.paymentMethod?.toUpperCase() || '-'}
                              </span>
                            </td>
                            <td className="py-2 px-3 text-gray-500">
                              {deleted.originalSaleData?.items?.reduce((s, i) => s + i.quantity, 0) || 0}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {deletedTotalPages > 1 && (
                    <div className="flex justify-center items-center gap-3 mt-6">
                      <button onClick={() => setDeletedCurrentPage(p => Math.max(1, p - 1))} disabled={deletedCurrentPage === 1} className="p-2 rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200 disabled:opacity-50"><ChevronLeft size={18} /></button>
                      <span className="text-gray-600 text-sm">Page {deletedCurrentPage} of {deletedTotalPages}</span>
                      <button onClick={() => setDeletedCurrentPage(p => Math.min(deletedTotalPages, p + 1))} disabled={deletedCurrentPage === deletedTotalPages} className="p-2 rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200 disabled:opacity-50"><ChevronRight size={18} /></button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {showPayModal && selectedCreditSale && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-xl max-w-md w-full p-6">
                <h3 className="text-xl font-bold text-gray-800 mb-4">Record Payment</h3>
                <div className="mb-4">
                  <p className="text-gray-600">Customer: <span className="font-semibold">{selectedCreditSale.customerName}</span></p>
                  <p className="text-gray-600">Invoice: <span className="font-mono">{selectedCreditSale.invoiceNo}</span></p>
                  <p className="text-gray-600">Amount Due: <span className="font-bold text-purple-600">{formatCurrency(selectedCreditSale.total)}</span></p>
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Payment Method</label>
                  <div className="flex gap-2">
                    {['cash', 'mpesa', 'bank'].map(m => (
                      <button key={m} onClick={() => setPaymentMethodCredit(m)} className={`flex-1 py-2 rounded-lg flex items-center justify-center gap-1 text-sm font-medium capitalize ${paymentMethodCredit === m ? 'bg-purple-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}>
                        {m === 'cash' ? <CreditCard size={14} /> : m === 'mpesa' ? <Smartphone size={14} /> : <Building size={14} />}{m}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex justify-end gap-3">
                  <button onClick={() => setShowPayModal(false)} className="px-4 py-2 bg-gray-200 rounded-lg">Cancel</button>
                  <button onClick={payCreditSale} disabled={payingCredit} className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2">
                    {payingCredit ? <Loader2 className="animate-spin" size={18} /> : <CheckCircle size={18} />}
                    Confirm Payment
                  </button>
                </div>
              </div>
            </div>
          )}

          {showReceipt && lastSale && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-xl w-full max-w-md p-4 md:p-6">
                <div className="flex justify-between items-center mb-4"><h2 className="text-lg font-bold flex items-center gap-2 text-gray-800"><Receipt size={20} /> Sale Receipt</h2><button onClick={() => setShowReceipt(false)} className="text-gray-500 hover:text-gray-700"><X size={20} /></button></div>
                <div className="text-center py-8"><Receipt size={48} className="mx-auto text-gray-400 mb-4" /><p className="text-gray-600">Choose print format:</p></div>
                <div className="flex flex-col sm:flex-row gap-3 mt-6">
                  <button onClick={() => { printPOSReceipt(lastSale); setShowReceipt(false); }} className="flex-1 bg-orange-500 text-white py-2 rounded-lg hover:bg-orange-600 text-sm flex items-center justify-center gap-2"><Printer size={16} /> POS Receipt</button>
                  <button onClick={() => { printA4Receipt(lastSale); setShowReceipt(false); }} className="flex-1 bg-blue-500 text-white py-2 rounded-lg hover:bg-blue-600 text-sm flex items-center justify-center gap-2"><Printer size={16} /> A4 Receipt</button>
                  <button onClick={() => setShowReceipt(false)} className="flex-1 bg-gray-200 text-gray-700 py-2 rounded-lg hover:bg-gray-300 text-sm">Close</button>
                </div>
              </div>
            </div>
          )}

          {saleComplete && lastSale && <div className="fixed bottom-6 right-6 bg-gradient-to-r from-emerald-600 to-teal-600 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-2 animate-bounce z-50"><CheckCircle size={18} /> Sale completed! Profit: {formatCurrency(lastSale.totalProfit)}</div>}
        </div>
      </div>
    </div>
  );
};

export default Sales;