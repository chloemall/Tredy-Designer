 import React, { useState, useEffect, useRef, useMemo } from 'react';
import Sidebar from './Sidebar';
import { db, storage } from '../firebase';
import { collection, getDocs, doc, deleteDoc, writeBatch, addDoc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { ref, deleteObject } from 'firebase/storage';
import * as XLSX from 'xlsx';
import {
  Search as SearchIcon,
  Plus as PlusIcon,
  Edit as EditIcon,
  Trash2 as TrashIcon,
  X as CloseIcon,
  Loader2 as LoaderIcon,
  AlertCircle as AlertIcon,
  CheckSquare,
  Square,
  Download as DownloadIcon,
  Upload as UploadIcon,
  CheckCircle as CheckCircleIcon,
  XCircle as XCircleIcon,
  Image as ImageIcon,
  Eraser as EraserIcon,
  Usb as UsbIcon,
  Scan as ScanIcon,
  Wifi as WifiIcon,
  ArrowRightLeft,
  Warehouse,
  Store
} from 'lucide-react';
import ProductForm from './ProductForm';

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

// Helper to generate a unique 8-digit product number
const generateUniqueId = async () => {
  let uniqueId;
  let isUnique = false;
  const productsRef = collection(db, 'products');
  while (!isUnique) {
    uniqueId = Math.floor(10000000 + Math.random() * 90000000).toString();
    isUnique = true;
  }
  return uniqueId;
};

// Helper to convert a Firebase Storage download URL to a storage reference
const getStorageRefFromUrl = (url) => {
  if (!url) return null;
  try {
    const baseUrl = 'https://firebasestorage.googleapis.com/v0/b/';
    const bucketStart = url.indexOf(baseUrl) + baseUrl.length;
    const bucketEnd = url.indexOf('/', bucketStart);
    const pathStart = url.indexOf('/o/', bucketEnd) + 3;
    const pathEnd = url.indexOf('?', pathStart);
    const encodedPath = url.substring(pathStart, pathEnd !== -1 ? pathEnd : undefined);
    const decodedPath = decodeURIComponent(encodedPath);
    return ref(storage, decodedPath);
  } catch (error) {
    console.error('Error parsing storage URL:', url, error);
    return null;
  }
};

const Products = () => {
  const { collapsed, setCollapsed, mobileMenuOpen, setMobileMenuOpen } = useSidebar();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [categories, setCategories] = useState([]);

  // Stock filters
  const [lowWarehouseThreshold, setLowWarehouseThreshold] = useState(5);
  const [lowShopThreshold, setLowShopThreshold] = useState(5);
  const [filterLowWarehouse, setFilterLowWarehouse] = useState(false);
  const [filterLowShop, setFilterLowShop] = useState(false);

  const [drawerVisible, setDrawerVisible] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [bulkDeleteConfirm, setBulkDeleteConfirm] = useState(false);
  const [selectedProducts, setSelectedProducts] = useState(new Set());

  // Stock transfer modal
  const [transferModal, setTransferModal] = useState(null);
  const [transferDirection, setTransferDirection] = useState('toShop');
  const [transferQuantity, setTransferQuantity] = useState(1);
  const [transferring, setTransferring] = useState(false);

  // Clear images from selected products (secondary only)
  const [clearImagesConfirm, setClearImagesConfirm] = useState(false);
  const [clearingImages, setClearingImages] = useState(false);

  // Image Manager states
  const [imageManagerVisible, setImageManagerVisible] = useState(false);
  const [imageManagerProduct, setImageManagerProduct] = useState(null);
  const [selectedImages, setSelectedImages] = useState(new Set());
  const [deletingImages, setDeletingImages] = useState(false);

  // Import state
  const [importModal, setImportModal] = useState(false);
  const [importFile, setImportFile] = useState(null);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const fileInputRef = useRef(null);

  // Barcode Reader for Search
  const [isSerialSupported, setIsSerialSupported] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [selectedPort, setSelectedPort] = useState(null);
  const [reader, setReader] = useState(null);
  const [lastScannedBarcode, setLastScannedBarcode] = useState('');
  const searchInputRef = useRef(null);

  useEffect(() => {
    fetchProducts();
    setIsSerialSupported('serial' in navigator);
  }, []);

  const fetchProducts = async () => {
    try {
      const snapshot = await getDocs(collection(db, 'products'));
      const productsData = snapshot.docs.map(doc => {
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
          warehouseQuantity: warehouseQty,
          stock_quantity: stockQty,
        };
      });
      setProducts(productsData);
      const uniqueCategories = [...new Set(productsData.map(p => p.category).filter(Boolean))];
      setCategories(uniqueCategories.sort());
    } catch (error) {
      console.error('Error fetching products:', error);
    } finally {
      setLoading(false);
    }
  };

  // Barcode scanner connection (unchanged)
  const connectScanner = async () => {
    if (!isSerialSupported) {
      alert('Web Serial API is not supported in this browser. Please use Chrome or Edge, or search manually.');
      return;
    }
    try {
      const port = await navigator.serial.requestPort();
      await port.open({ baudRate: 9600 });
      setSelectedPort(port);
      setIsConnected(true);
      
      const textDecoder = new TextDecoderStream();
      const readableStreamClosed = port.readable.pipeTo(textDecoder.writable);
      const readerStream = textDecoder.readable.getReader();
      setReader(readerStream);
      
      let buffer = '';
      setIsScanning(true);
      (async () => {
        try {
          while (true) {
            const { value, done } = await readerStream.read();
            if (done) break;
            buffer += value;
            if (value.includes('\n') || value.includes('\r')) {
              const barcode = buffer.trim();
              if (barcode) {
                setLastScannedBarcode(barcode);
                setSearch(barcode);
                if (searchInputRef.current) searchInputRef.current.focus();
              }
              buffer = '';
            }
          }
        } catch (error) {
          console.error('Error reading from scanner:', error);
        } finally {
          setIsScanning(false);
        }
      })();
    } catch (error) {
      console.error('Error connecting to barcode reader:', error);
      alert('Failed to connect to barcode reader. Please try again.');
    }
  };

  const disconnectScanner = async () => {
    if (reader) {
      await reader.cancel();
      setReader(null);
    }
    if (selectedPort) {
      await selectedPort.close();
      setSelectedPort(null);
    }
    setIsConnected(false);
    setIsScanning(false);
    setLastScannedBarcode('');
  };

  const productsWithImages = useMemo(() => {
    return products.filter(p => p.image || (p.images && p.images.length > 0)).length;
  }, [products]);

  // Delete single product
  const handleDelete = async (productId, imageUrls = []) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return;
    try {
      for (const url of imageUrls) {
        if (url) {
          const imageRef = getStorageRefFromUrl(url);
          if (imageRef) await deleteObject(imageRef).catch(err => console.warn('Image delete failed', err));
        }
      }
      await deleteDoc(doc(db, 'products', productId));
      setProducts(prev => prev.filter(p => p.id !== productId));
      setDeleteConfirm(null);
    } catch (error) {
      console.error('Error deleting product:', error);
      alert('Failed to delete product');
    }
  };

  // Bulk delete
  const handleBulkDelete = async () => {
    if (selectedProducts.size === 0) return;
    setBulkDeleteConfirm(false);
    try {
      const batch = writeBatch(db);
      const deletePromises = [];
      for (const productId of selectedProducts) {
        const product = products.find(p => p.id === productId);
        if (product) {
          const allImageUrls = [product.image, ...(product.images || [])].filter(Boolean);
          for (const url of allImageUrls) {
            const imageRef = getStorageRefFromUrl(url);
            if (imageRef) deletePromises.push(deleteObject(imageRef).catch(err => console.warn('Image delete failed', err)));
          }
          batch.delete(doc(db, 'products', productId));
        }
      }
      await Promise.all(deletePromises);
      await batch.commit();
      setProducts(prev => prev.filter(p => !selectedProducts.has(p.id)));
      setSelectedProducts(new Set());
    } catch (error) {
      console.error('Error during bulk delete:', error);
      alert('Failed to delete some products. Check console for details.');
    }
  };

  // Clear secondary images
  const handleClearImages = async () => {
    if (selectedProducts.size === 0) return;
    setClearImagesConfirm(false);
    setClearingImages(true);
    try {
      const productsToUpdate = products.filter(p => selectedProducts.has(p.id));
      const allImageUrls = productsToUpdate.flatMap(p => p.images || []);
      await Promise.all(
        allImageUrls.map(async (url) => {
          const imageRef = getStorageRefFromUrl(url);
          if (imageRef) {
            try { await deleteObject(imageRef); } catch (e) { console.warn('Failed to delete image:', url, e); }
          }
        })
      );
      const batch = writeBatch(db);
      for (const product of productsToUpdate) {
        const productRef = doc(db, 'products', product.id);
        batch.update(productRef, { images: [] });
      }
      await batch.commit();
      setProducts(prev => prev.map(p =>
        selectedProducts.has(p.id) ? { ...p, images: [] } : p
      ));
      setSelectedProducts(new Set());
    } catch (error) {
      console.error('Error clearing images:', error);
      alert('Failed to clear images from some products.');
    } finally {
      setClearingImages(false);
    }
  };

  // Stock transfer function
  const handleTransferStock = async () => {
    if (!transferModal) return;
    const product = transferModal;
    const qty = parseInt(transferQuantity);
    if (isNaN(qty) || qty <= 0) {
      alert('Please enter a valid positive quantity.');
      return;
    }
    setTransferring(true);
    try {
      let newWarehouse = product.warehouseQuantity;
      let newShop = product.stock_quantity;
      if (transferDirection === 'toShop') {
        if (qty > product.warehouseQuantity) {
          alert(`Not enough stock in warehouse. Available: ${product.warehouseQuantity}`);
          return;
        }
        newWarehouse = product.warehouseQuantity - qty;
        newShop = (product.stock_quantity || 0) + qty;
      } else {
        if (qty > (product.stock_quantity || 0)) {
          alert(`Not enough stock in shop. Available: ${product.stock_quantity || 0}`);
          return;
        }
        newWarehouse = product.warehouseQuantity + qty;
        newShop = (product.stock_quantity || 0) - qty;
      }
      const productRef = doc(db, 'products', product.id);
      await updateDoc(productRef, {
        warehouseQuantity: newWarehouse,
        stock_quantity: newShop,
      });
      setProducts(prev => prev.map(p =>
        p.id === product.id ? { ...p, warehouseQuantity: newWarehouse, stock_quantity: newShop } : p
      ));
      setTransferModal(null);
      setTransferQuantity(1);
    } catch (error) {
      console.error('Transfer error:', error);
      alert('Failed to transfer stock.');
    } finally {
      setTransferring(false);
    }
  };

  // Export to Excel
  const exportToExcel = () => {
    const exportData = products.map(p => ({
      Title: p.title || '',
      'Product No': p.productNo || '',
      'Buying Price': p.costPrice || 0,
      'Selling Price': p.price || 0,
      Profit: ((p.price || 0) - (p.costPrice || 0)).toFixed(2),
      'Profit %': p.costPrice ? ((((p.price || 0) - (p.costPrice || 0)) / p.costPrice) * 100).toFixed(2) : 0,
      Discount: p.discount || 0,
      Category: p.category || '',
      'Warehouse Stock': p.warehouseQuantity || 0,
      'Shop Stock': p.stock_quantity || 0,
      Size: p.size || '',
      Location: p.location || '',
      Description: p.description || '',
      'Image URL': p.image || '',
      'Video URL': p.video || '',
      'Secondary Images': Array.isArray(p.images) ? p.images.join(', ') : ''
    }));
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Products');
    XLSX.writeFile(wb, `products_export_${new Date().toISOString().slice(0,10)}.xlsx`);
  };

  // Import from Excel
  const handleImportFileChange = (e) => {
    const file = e.target.files[0];
    if (file) setImportFile(file);
  };

  const processImport = async () => {
    if (!importFile) return;
    setImporting(true);
    setImportResult(null);
    try {
      const data = await importFile.arrayBuffer();
      const workbook = XLSX.read(data, { type: 'array' });
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      const jsonData = XLSX.utils.sheet_to_json(sheet);
      const results = { success: [], errors: [] };
      const batch = writeBatch(db);
      let batchCount = 0;
      for (let i = 0; i < jsonData.length; i++) {
        const row = jsonData[i];
        const title = row['Title'] || row['title'];
        const sellingPrice = parseFloat(row['Selling Price'] || row['price'] || row['Price']) || 0;
        const buyingPrice = parseFloat(row['Buying Price'] || row['costPrice'] || row['Buying Price'] || 0);
        const category = row['Category'] || row['category'];
        const warehouseQty = parseInt(row['Warehouse Stock'] || row['warehouseStock'] || row['Warehouse Quantity'] || 0) || 0;
        const shopQty = parseInt(row['Shop Stock'] || row['shopStock'] || row['Stock Quantity'] || 0) || 0;
        if (!title || !sellingPrice || !category) {
          results.errors.push(`Row ${i+2}: Missing required fields (Title, Selling Price, Category)`);
          continue;
        }
        const productNo = row['Product No'] || row['productNo'] || await generateUniqueId();
        const productData = {
          productNo,
          title,
          price: sellingPrice,
          costPrice: buyingPrice,
          discount: parseFloat(row['Discount'] || row['discount']) || 0,
          category,
          warehouseQuantity: warehouseQty,
          stock_quantity: shopQty,
          size: row['Size'] || row['size'] || '',
          location: row['Location'] || row['location'] || '',
          description: row['Description'] || row['description'] || '',
          image: row['Image URL'] || row['image'] || null,
          video: row['Video URL'] || row['video'] || null,
          images: row['Secondary Images'] ? row['Secondary Images'].split(',').map(s => s.trim()) : [],
          timestamp: serverTimestamp(),
        };
        const docRef = doc(collection(db, 'products'));
        batch.set(docRef, productData);
        batchCount++;
        results.success.push(`Row ${i+2}: ${title}`);
      }
      if (batchCount > 0) await batch.commit();
      setImportResult(results);
      fetchProducts();
    } catch (error) {
      console.error('Import error:', error);
      setImportResult({ success: [], errors: [`Import failed: ${error.message}`] });
    } finally {
      setImporting(false);
    }
  };

  const closeImportModal = () => {
    setImportModal(false);
    setImportFile(null);
    setImportResult(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Toggle selection
  const toggleSelect = (productId) => {
    const newSelected = new Set(selectedProducts);
    if (newSelected.has(productId)) newSelected.delete(productId);
    else newSelected.add(productId);
    setSelectedProducts(newSelected);
  };

  const toggleSelectAll = () => {
    if (selectedProducts.size === filteredProducts.length) {
      setSelectedProducts(new Set());
    } else {
      setSelectedProducts(new Set(filteredProducts.map(p => p.id)));
    }
  };

  // Image Manager functions
  const openImageManager = (product) => {
    setImageManagerProduct(product);
    setSelectedImages(new Set());
    setImageManagerVisible(true);
  };

  const toggleImageSelection = (imageUrl) => {
    const newSelected = new Set(selectedImages);
    if (newSelected.has(imageUrl)) newSelected.delete(imageUrl);
    else newSelected.add(imageUrl);
    setSelectedImages(newSelected);
  };

  const toggleSelectAllImages = () => {
    if (!imageManagerProduct) return;
    const allImages = imageManagerProduct.images || [];
    if (selectedImages.size === allImages.length) {
      setSelectedImages(new Set());
    } else {
      setSelectedImages(new Set(allImages));
    }
  };

  const handleDeleteImages = async () => {
    if (!imageManagerProduct || selectedImages.size === 0) return;
    setDeletingImages(true);
    try {
      await Promise.all(
        Array.from(selectedImages).map(async (url) => {
          const imageRef = getStorageRefFromUrl(url);
          if (imageRef) {
            try { await deleteObject(imageRef); } catch (e) { console.warn('Failed to delete image:', url, e); }
          }
        })
      );
      const remainingImages = (imageManagerProduct.images || []).filter(url => !selectedImages.has(url));
      const productRef = doc(db, 'products', imageManagerProduct.id);
      await updateDoc(productRef, { images: remainingImages });
      setProducts(prev => prev.map(p =>
        p.id === imageManagerProduct.id ? { ...p, images: remainingImages } : p
      ));
      setImageManagerProduct(prev => ({ ...prev, images: remainingImages }));
      setSelectedImages(new Set());
    } catch (error) {
      console.error('Error deleting images:', error);
      alert('Failed to delete some images.');
    } finally {
      setDeletingImages(false);
    }
  };

  // Filter products
  const filteredProducts = products.filter(p => {
    const matchesSearch = !search || 
      p.title?.toLowerCase().includes(search.toLowerCase()) ||
      p.category?.toLowerCase().includes(search.toLowerCase()) ||
      p.productNo?.includes(search) ||
      p.id?.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || p.category === selectedCategory;
    const price = p.price || 0;
    const matchesMinPrice = !minPrice || price >= parseFloat(minPrice);
    const matchesMaxPrice = !maxPrice || price <= parseFloat(maxPrice);
    let matchesLowWarehouse = true;
    if (filterLowWarehouse) {
      matchesLowWarehouse = (p.warehouseQuantity || 0) < lowWarehouseThreshold;
    }
    let matchesLowShop = true;
    if (filterLowShop) {
      matchesLowShop = (p.stock_quantity || 0) < lowShopThreshold;
    }
    return matchesSearch && matchesCategory && matchesMinPrice && matchesMaxPrice && matchesLowWarehouse && matchesLowShop;
  });

  const selectedCount = selectedProducts.size;

  const formatProfit = (product) => {
    const cost = product.costPrice || 0;
    const selling = product.price || 0;
    const profit = selling - cost;
    const percent = cost > 0 ? (profit / cost) * 100 : 0;
    return { amount: profit, percent: percent };
  };

  if (loading) {
    return (
      <div className="relative min-h-screen bg-gray-50">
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
    <div className="relative min-h-screen bg-gray-50">
      <div className="fixed inset-y-0 left-0 z-20">
        <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} mobileMenuOpen={mobileMenuOpen} setMobileMenuOpen={setMobileMenuOpen} />
      </div>
      <div className={`transition-all duration-300 ${collapsed ? 'lg:ml-20' : 'lg:ml-64'} ml-0`}>
        <div className="p-4 md:p-6 lg:p-8 overflow-y-auto">
          {/* Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-gray-800">Products</h1>
              <p className="text-gray-500 text-sm">Manage your product catalog with warehouse & shop stock</p>
              <div className="mt-1 text-sm text-gray-500">
                Total: {products.length} product{products.length !== 1 ? 's' : ''} | 
                With Images: {productsWithImages}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={exportToExcel} className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">
                <DownloadIcon size={18} /> Export Excel
              </button>
              <button onClick={() => setImportModal(true)} className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700">
                <UploadIcon size={18} /> Import Excel
              </button>
              <button onClick={() => { setEditingProduct(null); setDrawerVisible(true); }} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                <PlusIcon size={18} /> Add Product
              </button>
            </div>
          </div>

          {/* Filters Row */}
          <div className="flex flex-col gap-4 mb-6">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                <input
                  ref={searchInputRef}
                  type="text"
                  placeholder="Search by title, category, product ID, or barcode..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-white border border-gray-300 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="flex items-center gap-2">
                {!isConnected ? (
                  <button
                    onClick={connectScanner}
                    disabled={!isSerialSupported}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                      isSerialSupported
                        ? 'bg-blue-600 text-white hover:bg-blue-700'
                        : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    }`}
                  >
                    <UsbIcon size={18} /> Connect Scanner
                  </button>
                ) : (
                  <div className="flex items-center gap-2 px-3 py-2 bg-green-100 text-green-700 rounded-lg">
                    <WifiIcon size={16} className="animate-pulse" />
                    <span className="text-sm">Scanner connected</span>
                    <button onClick={disconnectScanner} className="ml-2 text-red-600 hover:text-red-800">
                      <XCircleIcon size={16} />
                    </button>
                  </div>
                )}
                {isConnected && isScanning && (
                  <span className="text-xs text-gray-500 flex items-center gap-1">
                    <ScanIcon size={14} className="animate-pulse" /> Listening...
                  </span>
                )}
                {lastScannedBarcode && (
                  <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                    Last scan: {lastScannedBarcode}
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Categories</option>
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
              <input
                type="number"
                placeholder="Min Selling Price"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                min="0"
              />
              <input
                type="number"
                placeholder="Max Selling Price"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                min="0"
              />
            </div>

            <div className="flex flex-wrap gap-4 items-center p-3 bg-gray-100 rounded-lg">
              <div className="flex items-center gap-2">
                <Warehouse size={18} className="text-gray-600" />
                <span className="text-sm font-medium text-gray-700">Warehouse low stock:</span>
                <input
                  type="number"
                  min="0"
                  value={lowWarehouseThreshold}
                  onChange={(e) => setLowWarehouseThreshold(parseInt(e.target.value) || 0)}
                  className="w-20 px-2 py-1 border border-gray-300 rounded text-sm"
                />
                <label className="flex items-center gap-1 text-sm">
                  <input
                    type="checkbox"
                    checked={filterLowWarehouse}
                    onChange={(e) => setFilterLowWarehouse(e.target.checked)}
                  />
                  Filter low stock
                </label>
              </div>
              <div className="flex items-center gap-2">
                <Store size={18} className="text-gray-600" />
                <span className="text-sm font-medium text-gray-700">Shop low stock:</span>
                <input
                  type="number"
                  min="0"
                  value={lowShopThreshold}
                  onChange={(e) => setLowShopThreshold(parseInt(e.target.value) || 0)}
                  className="w-20 px-2 py-1 border border-gray-300 rounded text-sm"
                />
                <label className="flex items-center gap-1 text-sm">
                  <input
                    type="checkbox"
                    checked={filterLowShop}
                    onChange={(e) => setFilterLowShop(e.target.checked)}
                  />
                  Filter low stock
                </label>
              </div>
            </div>
          </div>

          {/* Bulk Actions */}
          {selectedCount > 0 && (
            <div className="flex items-center gap-3 flex-wrap mb-4">
              <span className="text-sm text-gray-600">{selectedCount} product{selectedCount !== 1 ? 's' : ''} selected</span>
              <button
                onClick={() => setClearImagesConfirm(true)}
                className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700"
              >
                <EraserIcon size={18} /> Clear Images
              </button>
              <button
                onClick={() => setBulkDeleteConfirm(true)}
                className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                <TrashIcon size={18} /> Delete Selected
              </button>
            </div>
          )}

          {/* Products Table */}
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="py-3 px-4 text-left text-sm font-medium text-gray-500 w-10">
                      <button onClick={toggleSelectAll} className="focus:outline-none">
                        {selectedProducts.size === filteredProducts.length && filteredProducts.length > 0 ? (
                          <CheckSquare size={18} className="text-blue-500" />
                        ) : (
                          <Square size={18} className="text-gray-400" />
                        )}
                      </button>
                    </th>
                    <th className="py-3 px-4 text-left text-sm font-medium text-gray-500">Image</th>
                    <th className="py-3 px-4 text-left text-sm font-medium text-gray-500">Title / ID</th>
                    <th className="py-3 px-4 text-left text-sm font-medium text-gray-500">Product No</th>
                    <th className="py-3 px-4 text-left text-sm font-medium text-gray-500">Buying Price</th>
                    <th className="py-3 px-4 text-left text-sm font-medium text-gray-500">Selling Price</th>
                    <th className="py-3 px-4 text-left text-sm font-medium text-gray-500">Profit</th>
                    <th className="py-3 px-4 text-left text-sm font-medium text-gray-500">Profit %</th>
                    <th className="py-3 px-4 text-left text-sm font-medium text-gray-500">Discount</th>
                    <th className="py-3 px-4 text-left text-sm font-medium text-gray-500">Category</th>
                    <th className="py-3 px-4 text-left text-sm font-medium text-gray-500">Warehouse</th>
                    <th className="py-3 px-4 text-left text-sm font-medium text-gray-500">Shop Stock</th>
                    <th className="py-3 px-4 text-left text-sm font-medium text-gray-500">Transfer</th>
                    <th className="py-3 px-4 text-left text-sm font-medium text-gray-500">Images</th>
                    <th className="py-3 px-4 text-left text-sm font-medium text-gray-500">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredProducts.length > 0 ? (
                    filteredProducts.map(product => {
                      const { amount: profitAmount, percent: profitPercent } = formatProfit(product);
                      const isWarehouseLow = (product.warehouseQuantity || 0) < lowWarehouseThreshold;
                      const isShopLow = (product.stock_quantity || 0) < lowShopThreshold;
                      return (
                        <tr key={product.id} className="hover:bg-gray-50 transition-colors">
                          <td className="py-3 px-4">
                            <button onClick={() => toggleSelect(product.id)} className="focus:outline-none">
                              {selectedProducts.has(product.id) ? (
                                <CheckSquare size={18} className="text-blue-500" />
                              ) : (
                                <Square size={18} className="text-gray-400" />
                              )}
                            </button>
                          </td>
                          <td className="py-3 px-4">
                            <img src={product.image || 'https://via.placeholder.com/50'} alt={product.title} className="w-12 h-12 object-cover rounded-lg" />
                          </td>
                          <td className="py-3 px-4">
                            <div className="text-gray-800 font-medium">{product.title}</div>
                            <div className="text-xs text-gray-400">ID: {product.id}</div>
                          </td>
                          <td className="py-3 px-4 text-gray-600">{product.productNo}</td>
                          <td className="py-3 px-4 text-gray-700">KSh {product.costPrice?.toLocaleString() || 0}</td>
                          <td className="py-3 px-4 text-gray-700">KSh {product.price?.toLocaleString()}</td>
                          <td className={`py-3 px-4 font-medium ${profitAmount >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                            KSh {profitAmount.toLocaleString()}
                          </td>
                          <td className={`py-3 px-4 font-medium ${profitPercent >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {profitPercent.toFixed(2)}%
                          </td>
                          <td className="py-3 px-4">
                            {product.discount ? <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs">{product.discount}%</span> : '-'}
                          </td>
                          <td className="py-3 px-4 text-gray-600">{product.category}</td>
                          <td className={`py-3 px-4 font-medium ${isWarehouseLow ? 'text-red-500 font-bold' : 'text-gray-700'}`}>
                            {product.warehouseQuantity || 0}
                          </td>
                          <td className={`py-3 px-4 font-medium ${isShopLow ? 'text-red-500 font-bold' : 'text-gray-700'}`}>
                            {product.stock_quantity || 0}
                          </td>
                          <td className="py-3 px-4">
                            <button
                              onClick={() => {
                                setTransferModal(product);
                                setTransferDirection('toShop');
                                setTransferQuantity(1);
                              }}
                              className="p-1.5 bg-blue-100 text-blue-600 rounded hover:bg-blue-200 mr-1"
                              title="Transfer to Shop"
                            >
                              <ArrowRightLeft size={16} />
                            </button>
                          </td>
                          <td className="py-3 px-4">
                            <button
                              onClick={() => openImageManager(product)}
                              className="flex items-center gap-1 text-blue-500 hover:text-blue-700"
                            >
                              <ImageIcon size={16} />
                              <span className="text-xs">{(product.images || []).length}</span>
                            </button>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              <button onClick={() => { setEditingProduct(product); setDrawerVisible(true); }} className="p-1.5 bg-blue-500 text-white rounded hover:bg-blue-600" title="Edit">
                                <EditIcon size={16} />
                              </button>
                              <button onClick={() => setDeleteConfirm(product)} className="p-1.5 bg-red-500 text-white rounded hover:bg-red-600" title="Delete">
                                <TrashIcon size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr><td colSpan="15" className="py-12 text-center text-gray-500"><AlertIcon className="mx-auto h-12 w-12 text-gray-300 mb-4" />No products found</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Modals (unchanged from original) */}
          {transferModal && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
              <div className="bg-white rounded-xl max-w-md w-full p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xl font-bold text-gray-800">Transfer Stock</h3>
                  <button onClick={() => setTransferModal(null)} className="p-2 hover:bg-gray-100 rounded-lg">
                    <CloseIcon size={20} className="text-gray-500" />
                  </button>
                </div>
                <div className="mb-4">
                  <p className="text-gray-700 font-medium">{transferModal.title}</p>
                  <div className="grid grid-cols-2 gap-4 mt-2 text-sm">
                    <div><span className="text-gray-500">Warehouse:</span> <strong>{transferModal.warehouseQuantity || 0}</strong></div>
                    <div><span className="text-gray-500">Shop:</span> <strong>{transferModal.stock_quantity || 0}</strong></div>
                  </div>
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Direction</label>
                  <div className="flex gap-3">
                    <button
                      onClick={() => setTransferDirection('toShop')}
                      className={`flex-1 py-2 rounded-lg flex items-center justify-center gap-2 ${
                        transferDirection === 'toShop'
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                      }`}
                    >
                      <Store size={16} /> Warehouse → Shop
                    </button>
                    <button
                      onClick={() => setTransferDirection('toWarehouse')}
                      className={`flex-1 py-2 rounded-lg flex items-center justify-center gap-2 ${
                        transferDirection === 'toWarehouse'
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                      }`}
                    >
                      <Warehouse size={16} /> Shop → Warehouse
                    </button>
                  </div>
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Quantity</label>
                  <input
                    type="number"
                    min="1"
                    value={transferQuantity}
                    onChange={(e) => setTransferQuantity(parseInt(e.target.value) || 1)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="flex justify-end gap-3">
                  <button onClick={() => setTransferModal(null)} className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300">
                    Cancel
                  </button>
                  <button
                    onClick={handleTransferStock}
                    disabled={transferring}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                  >
                    {transferring ? <LoaderIcon size={18} className="animate-spin" /> : <ArrowRightLeft size={18} />}
                    {transferring ? 'Transferring...' : 'Transfer'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {drawerVisible && (
            <>
              <div className="fixed inset-0 bg-black/50 z-40" onClick={() => setDrawerVisible(false)} />
              <div className="fixed right-0 top-0 h-full w-full max-w-2xl bg-white shadow-2xl z-50 overflow-y-auto">
                <div className="sticky top-0 bg-white border-b border-gray-200 p-4 flex justify-between items-center">
                  <h2 className="text-xl font-bold text-gray-800">{editingProduct ? 'Edit Product' : 'Create Product'}</h2>
                  <button onClick={() => setDrawerVisible(false)} className="p-2 hover:bg-gray-100 rounded-lg"><CloseIcon size={20} className="text-gray-500" /></button>
                </div>
                <div className="p-6">
                  <ProductForm initialData={editingProduct} onSuccess={() => { setDrawerVisible(false); fetchProducts(); }} onCancel={() => setDrawerVisible(false)} />
                </div>
              </div>
            </>
          )}

          {deleteConfirm && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
              <div className="bg-white rounded-xl max-w-md w-full p-6">
                <h3 className="text-xl font-bold text-gray-800 mb-4">Delete Product</h3>
                <p className="text-gray-600 mb-6">Are you sure you want to delete <span className="font-bold">{deleteConfirm.title}</span>? This action cannot be undone.</p>
                <div className="flex justify-end gap-3">
                  <button onClick={() => setDeleteConfirm(null)} className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300">Cancel</button>
                  <button
                    onClick={() => handleDelete(
                      deleteConfirm.id,
                      [deleteConfirm.image, ...(deleteConfirm.images || [])].filter(Boolean)
                    )}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          )}

          {bulkDeleteConfirm && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
              <div className="bg-white rounded-xl max-w-md w-full p-6">
                <h3 className="text-xl font-bold text-gray-800 mb-4">Delete {selectedCount} Products</h3>
                <p className="text-gray-600 mb-6">Are you sure you want to delete the {selectedCount} selected products? This will also remove their images.</p>
                <div className="flex justify-end gap-3">
                  <button onClick={() => setBulkDeleteConfirm(false)} className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300">Cancel</button>
                  <button onClick={handleBulkDelete} className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700">Delete All</button>
                </div>
              </div>
            </div>
          )}

          {clearImagesConfirm && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
              <div className="bg-white rounded-xl max-w-md w-full p-6">
                <h3 className="text-xl font-bold text-gray-800 mb-4">Clear Images from {selectedCount} Products</h3>
                <p className="text-gray-600 mb-6">Delete all secondary images from selected products? Main images will be preserved.</p>
                <div className="flex justify-end gap-3">
                  <button onClick={() => setClearImagesConfirm(false)} className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300">Cancel</button>
                  <button onClick={handleClearImages} disabled={clearingImages} className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:opacity-50">
                    {clearingImages ? <LoaderIcon size={18} className="animate-spin" /> : <EraserIcon size={18} />}
                    {clearingImages ? 'Clearing...' : 'Clear Images'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {imageManagerVisible && imageManagerProduct && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
              <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xl font-bold text-gray-800">Manage Images - {imageManagerProduct.title}</h3>
                  <button onClick={() => { setImageManagerVisible(false); setSelectedImages(new Set()); }} className="p-2 hover:bg-gray-100 rounded-lg">
                    <CloseIcon size={20} className="text-gray-500" />
                  </button>
                </div>
                <div className="flex items-center justify-between mb-4">
                  <button onClick={toggleSelectAllImages} className="flex items-center gap-2 px-3 py-1.5 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm">
                    {selectedImages.size === (imageManagerProduct.images || []).length && (imageManagerProduct.images || []).length > 0 ? <CheckSquare size={16} /> : <Square size={16} />}
                    Select All
                  </button>
                  {selectedImages.size > 0 && (
                    <button onClick={handleDeleteImages} disabled={deletingImages} className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50">
                      {deletingImages ? <LoaderIcon size={18} className="animate-spin" /> : <TrashIcon size={18} />}
                      Delete Selected ({selectedImages.size})
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {(imageManagerProduct.images || []).map((url, index) => (
                    <div key={url} className="relative group">
                      <img src={url} alt={`Product ${index + 1}`} className="w-full h-32 object-cover rounded-lg border border-gray-200" />
                      <button
                        onClick={() => toggleImageSelection(url)}
                        className={`absolute top-2 left-2 p-1 rounded-md transition-colors ${
                          selectedImages.has(url) ? 'bg-blue-600 text-white' : 'bg-white/80 text-gray-700 hover:bg-gray-100'
                        }`}
                      >
                        {selectedImages.has(url) ? <CheckSquare size={18} /> : <Square size={18} />}
                      </button>
                    </div>
                  ))}
                </div>
                {(imageManagerProduct.images || []).length === 0 && (
                  <div className="text-center py-12 text-gray-400">No secondary images for this product.</div>
                )}
              </div>
            </div>
          )}

          {importModal && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
              <div className="bg-white rounded-xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xl font-bold text-gray-800">Import Products from Excel</h3>
                  <button onClick={closeImportModal} className="p-2 hover:bg-gray-100 rounded-lg"><CloseIcon size={20} className="text-gray-500" /></button>
                </div>
                {!importResult ? (
                  <>
                    <p className="text-gray-600 mb-4">Upload an Excel file with the following columns (headers):<br />
                      <span className="text-xs text-gray-500">Title, Product No (optional), Buying Price, Selling Price, Discount (optional), Category, Warehouse Stock, Shop Stock, Size (optional), Location (optional), Description (optional), Image URL (optional), Video URL (optional), Secondary Images (optional, comma-separated)</span>
                    </p>
                    <input type="file" ref={fileInputRef} accept=".xlsx, .xls, .csv" onChange={handleImportFileChange} className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-700 mb-4" />
                    <div className="flex justify-end gap-3">
                      <button onClick={closeImportModal} className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300">Cancel</button>
                      <button onClick={processImport} disabled={!importFile || importing} className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50">
                        {importing ? <LoaderIcon className="animate-spin" size={18} /> : <UploadIcon size={18} />}
                        {importing ? 'Importing...' : 'Start Import'}
                      </button>
                    </div>
                  </>
                ) : (
                  <div>
                    <h4 className="text-lg font-semibold text-gray-800 mb-2">Import Results</h4>
                    {importResult.success.length > 0 && (
                      <div className="mb-4">
                        <p className="text-green-600 font-medium flex items-center gap-2"><CheckCircleIcon size={18} /> {importResult.success.length} products imported successfully.</p>
                        <ul className="list-disc list-inside text-xs text-gray-600 max-h-32 overflow-y-auto">{importResult.success.map((msg, idx) => <li key={idx}>{msg}</li>)}</ul>
                      </div>
                    )}
                    {importResult.errors.length > 0 && (
                      <div className="mb-4">
                        <p className="text-red-600 font-medium flex items-center gap-2"><XCircleIcon size={18} /> {importResult.errors.length} errors.</p>
                        <ul className="list-disc list-inside text-xs text-red-500 max-h-32 overflow-y-auto">{importResult.errors.map((msg, idx) => <li key={idx}>{msg}</li>)}</ul>
                      </div>
                    )}
                    <div className="flex justify-end gap-3 mt-4">
                      <button onClick={closeImportModal} className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300">Close</button>
                      <button onClick={() => { setImportResult(null); setImportFile(null); if (fileInputRef.current) fileInputRef.current.value = ''; }} className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700">Import Another</button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Products;