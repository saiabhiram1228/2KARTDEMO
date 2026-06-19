import React, { useState, useEffect } from 'react';
import { 
  collection, 
  getDocs, 
  doc, 
  updateDoc, 
  deleteDoc, 
  addDoc,
  query,
  orderBy,
  setDoc
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { Product, Order } from '../types';
import { 
  BarChart, ListFilter, IndianRupee, Package, ShoppingCart, 
  Trash2, Edit, Save, PlusCircle, Check, X, RefreshCw, Eye, EyeOff,
  Star
} from 'lucide-react';
import { CATEGORIES } from '../data/productsData';

interface AdminPanelProps {
  adminUser: { name: string; email: string };
  onLogoutAdmin: () => void;
  onRefreshProducts: () => Promise<void>;
}

export default function AdminPanel({ adminUser, onLogoutAdmin, onRefreshProducts }: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<'orders' | 'products' | 'new-product' | 'reviews'>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [reviewsList, setReviewsList] = useState<any[]>([]);
  
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Editing state for products
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editPrice, setEditPrice] = useState<string>('');
  const [editStock, setEditStock] = useState<string>('');
  const [editName, setEditName] = useState<string>('');

  // Form state for creating product
  const [newProdName, setNewProdName] = useState('');
  const [newProdPrice, setNewProdPrice] = useState('');
  const [newProdCategory, setNewProdCategory] = useState(CATEGORIES[1]); // Default to first actual category
  const [newProdImageFile, setNewProdImageFile] = useState('product_001.jpg');
  const [newProdImageUrl, setNewProdImageUrl] = useState('https://i.postimg.cc/qh4xM8J5/product-001.jpg');
  const [newProdDesc, setNewProdDesc] = useState('');
  const [newProdStock, setNewProdStock] = useState('50');

  // Load orders and products on mount
  useEffect(() => {
    fetchOrdersAndStats();
    fetchProducts();
    fetchReviews();
  }, []);

  const fetchReviews = async () => {
    setLoadingReviews(true);
    try {
      const q = collection(db, 'reviews');
      const snapshot = await getDocs(q);
      const list: any[] = [];
      snapshot.forEach(d => {
        list.push({ id: d.id, ...d.data() });
      });
      // Sort reviews descending by date
      list.sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setReviewsList(list);
    } catch (err) {
      console.error("Failed to load reviews for admin:", err);
      setError('Cannot load reviews log.');
    } finally {
      setLoadingReviews(false);
    }
  };

  const handleApproveReview = async (reviewId: string) => {
    try {
      const reviewRef = doc(db, 'reviews', reviewId);
      await updateDoc(reviewRef, { status: 'approved' });
      setReviewsList(prev => prev.map(r => r.id === reviewId ? { ...r, status: 'approved' } : r));
      showToast('Review approved successfully!');
    } catch (err) {
      setError('Failed to approve review.');
    }
  };

  const handleRejectReview = async (reviewId: string) => {
    if (!window.confirm('Are you sure you want to reject and remove this review permanently?')) return;
    try {
      const reviewRef = doc(db, 'reviews', reviewId);
      await deleteDoc(reviewRef);
      setReviewsList(prev => prev.filter(r => r.id !== reviewId));
      showToast('Review has been rejected and permanently deleted.');
    } catch (err) {
      setError('Failed to reject review.');
    }
  };

  const fetchOrdersAndStats = async () => {
    setLoadingOrders(true);
    try {
      const ordersCol = collection(db, 'orders');
      // Query order updates ordered by timestamp descending
      const q = query(ordersCol);
      const snapshot = await getDocs(q);
      const list: Order[] = [];
      snapshot.forEach(d => {
        list.push({ id: d.id, ...d.data() } as any);
      });
      // Sort client-side by date
      list.sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setOrders(list);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'orders');
      setError('Unable to load client orders from Firestore.');
    } finally {
      setLoadingOrders(false);
    }
  };

  const fetchProducts = async () => {
    setLoadingProducts(true);
    try {
      const productsCol = collection(db, 'products');
      const snapshot = await getDocs(productsCol);
      const list: Product[] = [];
      snapshot.forEach(d => {
        list.push({ id: d.id, ...d.data() } as Product);
      });
      // Sort by ID ascending
      list.sort((a,b) => Number(a.id) - Number(b.id));
      setProducts(list);
    } catch (err) {
      setError('Failed to fetch the product register list.');
    } finally {
      setLoadingProducts(false);
    }
  };

  // Manage Order statuses
  const handleUpdateOrderStatus = async (orderId: string, newStatus: string) => {
    try {
      const orderRef = doc(db, 'orders', orderId);
      await updateDoc(orderRef, { status: newStatus });
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus } as any : o));
      showToast('Order status updated successfully value: ' + newStatus);
    } catch (err) {
      setError('Failed to update order status.');
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    if (!window.confirm('Delete this order permanently?')) return;
    try {
      const orderRef = doc(db, 'orders', orderId);
      await deleteDoc(orderRef);
      setOrders(prev => prev.filter(o => o.id !== orderId));
      showToast('Order record removed from Firestore.');
    } catch (err) {
      setError('Unable to delete order right now.');
    }
  };

  // Manage products
  const handleStartEditProduct = (prod: Product) => {
    setEditingId(prod.id);
    setEditName(prod.name);
    setEditPrice(prod.price.toString());
    setEditStock(prod.stock.toString());
  };

  const handleSaveProduct = async (prodId: string) => {
    const updatedPrice = parseFloat(editPrice);
    const updatedStock = parseInt(editStock);
    if (!editName || isNaN(updatedPrice) || isNaN(updatedStock)) {
      setError('Invalid entry inside edit boxes.');
      return;
    }

    try {
      const prodRef = doc(db, 'products', prodId);
      await updateDoc(prodRef, {
        name: editName,
        price: updatedPrice,
        stock: updatedStock
      });
      
      setProducts(prev => prev.map(p => p.id === prodId ? { ...p, name: editName, price: updatedPrice, stock: updatedStock } : p));
      setEditingId(null);
      showToast('Product specifications updated successfully!');
      onRefreshProducts(); // Triggers parent store reload
    } catch (err) {
      setError('Could not update product details.');
    }
  };

  const handleDeleteProduct = async (prodId: string) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return;
    try {
      const prodRef = doc(db, 'products', prodId);
      await deleteDoc(prodRef);
      setProducts(prev => prev.filter(p => p.id !== prodId));
      showToast('Product permanently deleted from store.');
      onRefreshProducts();
    } catch (err) {
      setError('Failure during product deletion.');
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const priceVal = parseFloat(newProdPrice);
    const stockVal = parseInt(newProdStock);
    
    if (!newProdName || isNaN(priceVal) || isNaN(stockVal)) {
      setError('Check input details.');
      return;
    }

    try {
      // Find maximum numeric ID to generate next sequential id
      const nextIdNum = Math.max(...products.map(p => Number(p.id)), 165) + 1;
      const nextId = nextIdNum.toString();

      const newProduct: Product = {
        id: nextId,
        name: newProdName,
        price: priceVal,
        image_file: newProdImageFile,
        imageUrl: newProdImageUrl,
        category: newProdCategory,
        description: newProdDesc || 'An exquisite and premium addition to your 2KART shopping cart.',
        stock: stockVal
      };

      const docRef = doc(db, 'products', nextId);
      await setDoc(docRef, newProduct);
      
      setProducts(prev => [...prev, newProduct]);
      showToast(`Successfully added product: ${newProdName} with ID: ${nextId}`);
      onRefreshProducts();

      // Reset form controls
      setNewProdName('');
      setNewProdPrice('');
      setNewProdDesc('');
      setNewProdStock('50');
      setActiveTab('products');
    } catch (err) {
      setError('Failed to establish new product on Firestore.');
    }
  };

  const showToast = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  // Helper calculation details
  const totalRevenue = orders
    .filter(o => o.status !== 'Cancelled')
    .reduce((sum, o) => sum + o.total, 0);

  const pendingCount = orders.filter(o => o.status === 'Pending').length;

  return (
    <div className="min-h-screen bg-gray-50 pb-16 font-sans">
      {/* Top Banner Header */}
      <div className="bg-gray-900 border-b border-gray-800 text-white">
        <div className="max-w-7xl mx-auto px-4 py-6 flex flex-col md:flex-row md:items-center md:justify-between">
          <div className="flex items-center space-x-3">
            <div className="bg-orange-500 text-gray-900 p-2.5 rounded-lg shadow-inner">
              <Package className="w-8 h-8 stroke-[2.5]" />
            </div>
            <div>
              <span className="text-xl font-extrabold text-blue-400">2KART STORE</span>
              <h1 className="text-2xl font-black text-white leading-tight uppercase font-mono">Admin Management Console</h1>
            </div>
          </div>
          <div className="mt-4 md:mt-0 flex items-center space-x-4">
            <div className="text-right">
              <p className="text-xs text-gray-400">User: <span className="text-orange-400 font-mono font-bold">{adminUser.name}</span></p>
              <p className="text-[10px] text-gray-500 font-mono">Connected • cloud_firebase_on</p>
            </div>
            <button
              onClick={onLogoutAdmin}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold uppercase tracking-wider rounded transition-colors"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-4 mt-8">
        
        {/* Toast Messaging */}
        {successMsg && (
          <div className="p-4 bg-emerald-100 border border-emerald-300 text-emerald-800 text-sm font-semibold rounded-lg shadow-md mb-6 flex items-center space-x-3 transition-all">
            <Check className="w-5 h-5 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
        )}
        {error && (
          <div className="p-4 bg-red-100 border border-red-300 text-red-800 text-sm font-semibold rounded-lg shadow-md mb-6 flex items-center space-x-3">
            <X className="w-5 h-5 text-red-600" />
            <span>{error}</span>
            <button onClick={() => setError('')} className="ml-auto text-xs underline">Dismiss</button>
          </div>
        )}

        {/* Dynamic Metric Widgets */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-white p-5 rounded-xl shadow-xs border border-gray-100 flex items-center justify-between">
            <div>
              <span className="text-gray-400 text-xs uppercase font-bold tracking-wider">Total Revenue</span>
              <h3 className="text-2xl font-black text-gray-800 mt-1">₹{totalRevenue.toLocaleString('en-IN')}</h3>
              <p className="text-[10px] text-emerald-600 mt-1">Active paid orders included</p>
            </div>
            <div className="p-3 bg-emerald-50 rounded-lg text-emerald-600">
              <IndianRupee className="w-6 h-6 stroke-[3]" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl shadow-xs border border-gray-100 flex items-center justify-between">
            <div>
              <span className="text-gray-400 text-xs uppercase font-bold tracking-wider">Total Checkouts</span>
              <h3 className="text-2xl font-black text-gray-800 mt-1">{orders.length}</h3>
              <p className="text-[10px] text-gray-400 mt-1">Orders recorded globally</p>
            </div>
            <div className="p-3 bg-blue-50 rounded-lg text-blue-600">
              <ShoppingCart className="w-6 h-6 stroke-[2.5]" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl shadow-xs border border-gray-100 flex items-center justify-between">
            <div>
              <span className="text-gray-400 text-xs uppercase font-bold tracking-wider">Pending Delivery</span>
              <h3 className="text-2xl font-black text-gray-800 mt-1">{pendingCount}</h3>
              <p className="text-[10px] text-orange-600 mt-1">Requires packaging shipment</p>
            </div>
            <div className="p-3 bg-orange-50 rounded-lg text-orange-600">
              <ListFilter className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl shadow-xs border border-gray-100 flex items-center justify-between">
            <div>
              <span className="text-gray-400 text-xs uppercase font-bold tracking-wider">Active Catalog</span>
              <h3 className="text-2xl font-black text-gray-800 mt-1">{products.length}</h3>
              <p className="text-[10px] text-gray-400 mt-1">Dynamic items available</p>
            </div>
            <div className="p-3 bg-purple-50 rounded-lg text-purple-600">
              <BarChart className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* Dashboard Tabs */}
        <div className="flex border-b border-gray-200 mb-6">
          <button
            onClick={() => setActiveTab('orders')}
            className={`py-3 px-6 text-sm font-semibold border-b-2 tracking-wide transform transition-all ${
              activeTab === 'orders' 
              ? 'border-blue-600 text-blue-600' 
              : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Order Details ({orders.length})
          </button>
          
          <button
            onClick={() => setActiveTab('products')}
            className={`py-3 px-6 text-sm font-semibold border-b-2 tracking-wide transform transition-all ${
              activeTab === 'products' 
              ? 'border-blue-600 text-blue-600' 
              : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Manage Products & Prices ({products.length})
          </button>

          <button
            onClick={() => setActiveTab('new-product')}
            className={`py-3 px-6 text-sm font-semibold border-b-2 tracking-wide transform transition-all flex items-center space-x-1.5 ${
              activeTab === 'new-product' 
              ? 'border-blue-600 text-blue-600' 
              : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <PlusCircle className="w-4 h-4" />
            <span>Create New Product</span>
          </button>

          <button
            onClick={() => setActiveTab('reviews')}
            className={`py-3 px-6 text-sm font-semibold border-b-2 tracking-wide transform transition-all flex items-center space-x-1.5 ${
              activeTab === 'reviews' 
              ? 'border-blue-600 text-blue-600' 
              : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <Star className="w-4 h-4 text-amber-500 fill-amber-500 stroke-none" />
            <span>Moderate Reviews ({reviewsList.length})</span>
          </button>
        </div>

        {/* Tab Contents: Orders Details List */}
        {activeTab === 'orders' && (
          <div className="bg-white rounded-xl shadow-xs border border-gray-100 overflow-hidden">
            <div className="p-6 bg-gray-50 border-b border-gray-100 flex justify-between items-center">
              <h2 className="text-lg font-extrabold text-gray-800 uppercase tracking-tight">
                Customer Checkouts List
              </h2>
              <button 
                onClick={fetchOrdersAndStats} 
                disabled={loadingOrders}
                className="p-2 text-gray-500 hover:text-blue-600 disabled:opacity-40 transition-colors"
                title="Refresh Orders"
              >
                <RefreshCw className={`w-4 h-4 ${loadingOrders ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {loadingOrders ? (
              <div className="p-16 flex flex-col items-center justify-center space-y-3">
                <RefreshCw className="w-8 h-8 text-blue-500 animate-spin" />
                <span className="text-sm font-mono text-gray-400">Loading order summaries...</span>
              </div>
            ) : orders.length === 0 ? (
              <div className="p-16 text-center text-gray-400">
                <ShoppingCart className="w-12 h-12 mx-auto mb-3 opacity-20" />
                <p className="text-base font-bold">No orders processed yet</p>
                <p className="text-xs">Submit a successful checkout with Razorpay to populate this desk.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm whitespace-nowrap">
                  <thead>
                    <tr className="bg-gray-100/60 text-gray-600 text-xs font-bold uppercase tracking-wider border-b border-gray-200">
                      <th className="px-6 py-4">Customer/Contact</th>
                      <th className="px-6 py-4">Razorpay/Date</th>
                      <th className="px-6 py-4">Indian Shipping Address</th>
                      <th className="px-6 py-4">Ordered Items</th>
                      <th className="px-6 py-4">Amt Total</th>
                      <th className="px-6 py-4">Status & Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {orders.map((ord) => (
                      <tr key={ord.id} className="hover:bg-gray-50/50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="font-extrabold text-gray-900">{ord.customerName}</div>
                          <div className="text-xs text-blue-600 tracking-wide font-mono mt-0.5">{ord.email}</div>
                          <div className="text-xs text-amber-600 font-semibold font-mono mt-0.5">WhatsApp: {ord.whatsapp}</div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-xs text-gray-400 font-mono font-bold">PIN: {ord.id}</div>
                          <div className="text-xs text-emerald-500 font-mono mt-1 font-bold">PayID: {ord.paymentId}</div>
                          <div className="text-[10px] text-gray-400 font-mono mt-1">Submitted: {new Date(ord.createdAt).toLocaleString('en-IN')}</div>
                        </td>
                        <td className="px-6 py-4 text-xs leading-relaxed max-w-xs truncate">
                          <div className="font-bold text-gray-700">{ord.addressLine1}</div>
                          {ord.addressLine2 && <div className="text-gray-500">{ord.addressLine2}</div>}
                          {ord.landmark && <div className="text-[10px] text-orange-500/80 font-medium">Landmark: {ord.landmark}</div>}
                          <div className="text-gray-600 font-semibold">{ord.city}, {ord.country} - <span className="font-mono">{ord.postCode}</span></div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="space-y-1 max-h-24 overflow-y-auto max-w-sm">
                            {ord.items.map((it, idx) => (
                              <div key={idx} className="flex items-center space-x-2 text-xs border-b border-gray-100 last:border-0 pb-1">
                                <img src={it.imageUrl} alt={it.name} className="w-6 h-6 object-cover rounded" />
                                <span className="font-bold text-gray-800 shrink-0">{it.quantity}x</span>
                                <span className="text-gray-600 truncate max-w-[120px]">{it.name}</span>
                                <span className="text-gray-400 ml-auto select-none">₹{it.price}</span>
                              </div>
                            ))}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-base font-black text-gray-800">₹{ord.total.toLocaleString('en-IN')}</span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center space-x-3">
                            <select
                              value={ord.status}
                              onChange={(e) => handleUpdateOrderStatus(ord.id, e.target.value)}
                              className={`text-xs px-2.5 py-1.5 rounded-lg border font-semibold outline-none transition-colors ${
                                ord.status === 'Delivered' ? 'bg-emerald-50 border-emerald-300 text-emerald-700' :
                                ord.status === 'Cancelled' ? 'bg-red-50 border-red-300 text-red-700' :
                                ord.status === 'Pending' ? 'bg-amber-50 border-amber-300 text-amber-700' :
                                'bg-blue-50 border-blue-300 text-blue-700'
                              }`}
                            >
                              <option value="Pending">Pending</option>
                              <option value="Dispatched">Dispatched</option>
                              <option value="Out for Delivery">Out for Delivery</option>
                              <option value="Delivered">Delivered</option>
                              <option value="Cancelled">Cancelled</option>
                            </select>
                            
                            <button
                              onClick={() => handleDeleteOrder(ord.id)}
                              className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                              title="Delete Order Record"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Tab Contents: Product Database and Price Controller */}
        {activeTab === 'products' && (
          <div className="bg-white rounded-xl shadow-xs border border-gray-100 overflow-hidden">
            <div className="p-6 bg-gray-50 border-b border-gray-100 flex justify-between items-center">
              <h2 className="text-lg font-extrabold text-gray-800 uppercase tracking-tight">Products Register</h2>
              <button 
                onClick={fetchProducts} 
                className="p-2 text-gray-500 hover:text-blue-600 transition-colors"
                title="Refresh Products"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            {loadingProducts ? (
              <div className="p-16 flex flex-col items-center justify-center space-y-3">
                <RefreshCw className="w-8 h-8 text-blue-500 animate-spin" />
                <span className="text-sm font-mono text-gray-400">Retrieving catalog registers...</span>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm whitespace-nowrap">
                  <thead>
                    <tr className="bg-gray-100/60 text-gray-600 text-xs font-bold uppercase tracking-wider border-b border-gray-200">
                      <th className="px-6 py-4">ID / Image</th>
                      <th className="px-6 py-4">Product Name</th>
                      <th className="px-6 py-4">Category</th>
                      <th className="px-6 py-4 text-right">Selling Price (₹)</th>
                      <th className="px-6 py-4 text-center">Remaining Stock</th>
                      <th className="px-6 py-4 text-center">Settings</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {products.map((prod) => (
                      <tr key={prod.id} className="hover:bg-gray-50/50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center space-x-3">
                            <span className="text-xs font-mono font-bold text-gray-400">#{prod.id}</span>
                            <img src={prod.imageUrl} alt="" className="w-10 h-10 object-cover rounded-lg border border-gray-200 shadow-tiny" />
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          {editingId === prod.id ? (
                            <input
                              type="text"
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              className="px-2 py-1.5 border border-gray-300 rounded font-bold text-sm text-gray-800 bg-white"
                            />
                          ) : (
                            <div className="font-bold text-gray-800 max-w-sm truncate uppercase">{prod.name}</div>
                          )}
                          <div className="text-[10px] text-gray-400 font-mono mt-0.5">{prod.image_file}</div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-xs px-2.5 py-1 bg-gray-100 text-gray-600 rounded-full font-semibold border">{prod.category}</span>
                        </td>
                        <td className="px-6 py-4 text-right font-mono font-black text-base text-gray-900">
                          {editingId === prod.id ? (
                            <div className="inline-flex items-center">
                              <span className="text-xs text-gray-400 mr-1">₹</span>
                              <input
                                type="text"
                                value={editPrice}
                                onChange={(e) => setEditPrice(e.target.value)}
                                className="w-20 px-2 py-1 border border-gray-300 rounded text-right"
                              />
                            </div>
                          ) : (
                            <span>₹{prod.price}</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-center font-mono">
                          {editingId === prod.id ? (
                            <input
                              type="number"
                              value={editStock}
                              onChange={(e) => setEditStock(e.target.value)}
                              className="w-16 px-2 py-1 border border-gray-300 rounded text-center"
                            />
                          ) : (
                            <span className={`px-2 py-1 rounded text-xs font-bold ${
                              prod.stock <= 5 
                              ? 'bg-red-50 text-red-700 border border-red-200' 
                              : 'bg-emerald-50 text-emerald-700'
                            }`}>
                              {prod.stock} units
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-center">
                          {editingId === prod.id ? (
                            <div className="flex items-center justify-center space-x-2">
                              <button
                                onClick={() => handleSaveProduct(prod.id)}
                                className="p-1 px-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded flex items-center space-x-1"
                              >
                                <Save className="w-3.5 h-3.5" />
                                <span>Save</span>
                              </button>
                              <button
                                onClick={() => setEditingId(null)}
                                className="p-1 px-2 bg-gray-200 hover:bg-gray-300 text-gray-600 text-xs font-bold rounded"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-center space-x-2">
                              <button
                                onClick={() => handleStartEditProduct(prod)}
                                className="p-1 px-2 border border-gray-300 hover:bg-gray-50 text-gray-600 rounded flex items-center space-x-1 text-xs"
                              >
                                <Edit className="w-3.5 h-3.5" />
                                <span>Modify</span>
                              </button>
                              <button
                                onClick={() => handleDeleteProduct(prod.id)}
                                className="p-1 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded"
                                title="Delete Product"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Tab Contents: Add New Product */}
        {activeTab === 'new-product' && (
          <div className="bg-white rounded-xl shadow-xs border border-gray-100 p-8 max-w-2xl mx-auto">
            <h2 className="text-xl font-extrabold text-gray-900 border-b pb-4 mb-6 uppercase flex items-center space-x-2">
              <PlusCircle className="text-orange-500 w-6 h-6 shrink-0" />
              <span>Publish New Catalog Product</span>
            </h2>

            <form onSubmit={handleCreateProduct} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Product Title*</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. HEAVY AUTOMATIC DISH CLAW"
                    value={newProdName}
                    onChange={(e) => setNewProdName(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg p-2.5 text-sm uppercase focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Category*</label>
                  <select
                    value={newProdCategory}
                    onChange={(e) => setNewProdCategory(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg p-2.5 text-sm focus:ring-1 focus:ring-blue-500 outline-none bg-white"
                  >
                    {CATEGORIES.filter(c => c !== "All").map((cat, idx) => (
                      <option key={idx} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Selling Price (INR ₹)*</label>
                  <input
                    type="number"
                    required
                    placeholder="e.g. 198"
                    value={newProdPrice}
                    onChange={(e) => setNewProdPrice(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg p-2.5 text-sm font-mono focus:ring-1 focus:ring-blue-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Stock Level Quantity*</label>
                  <input
                    type="number"
                    required
                    placeholder="e.g. 50"
                    value={newProdStock}
                    onChange={(e) => setNewProdStock(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg p-2.5 text-sm font-mono focus:ring-1 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Image Alias Name*</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. product_166.jpg"
                    value={newProdImageFile}
                    onChange={(e) => setNewProdImageFile(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg p-2.5 text-sm font-mono focus:ring-1 focus:ring-blue-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Image Secure URL*</label>
                  <input
                    type="text"
                    required
                    placeholder="https://i.postimg.cc/..."
                    value={newProdImageUrl}
                    onChange={(e) => setNewProdImageUrl(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg p-2.5 text-sm font-mono focus:ring-1 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Product Description</label>
                <textarea
                  placeholder="Describe your item details..."
                  rows={3}
                  value={newProdDesc}
                  onChange={(e) => setNewProdDesc(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg p-2.5 text-sm focus:ring-1 focus:ring-blue-500 outline-none resize-none"
                />
              </div>

              <div className="pt-4 flex space-x-3 uppercase text-xs font-bold">
                <button
                  type="submit"
                  className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-md transition-colors text-center"
                >
                  Publish to Firestore Live
                </button>
                <button
                  type="button"
                  onClick={() => { setActiveTab('products'); }}
                  className="px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-lg transition-colors text-center"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Tab Contents: Moderate Product Reviews */}
        {activeTab === 'reviews' && (
          <div className="bg-white rounded-xl shadow-xs border border-gray-100 overflow-hidden text-xs">
            <div className="p-6 bg-gray-50 border-b border-gray-100 flex justify-between items-center">
              <div>
                <h2 className="text-lg font-extrabold text-gray-800 uppercase tracking-tight">
                  Customer Reviews Moderation
                </h2>
                <p className="text-xs text-gray-400 mt-0.5">Approve, reject, or delete user ratings & reviews in real-time</p>
              </div>
              <button 
                onClick={fetchReviews} 
                className="p-2 text-gray-500 hover:text-blue-600 transition-colors"
                title="Refresh Reviews"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            {loadingReviews ? (
              <div className="p-16 flex flex-col justify-center items-center space-y-3">
                <RefreshCw className="animate-spin text-amber-500 w-8 h-8" />
                <span className="text-xs font-mono text-gray-400">Loading catalog reviews...</span>
              </div>
            ) : reviewsList.length === 0 ? (
              <div className="p-16 text-center text-gray-400 font-bold uppercase tracking-wide">
                No ratings submitted yet in this applet instance.
              </div>
            ) : (
              <div className="overflow-x-auto text-xs">
                <table className="w-full text-left font-sans">
                  <thead className="bg-slate-900 text-white uppercase tracking-wider text-[10px] font-bold">
                    <tr>
                      <th className="p-4 bg-slate-950">Author Info</th>
                      <th className="p-4 bg-slate-950">Product Name</th>
                      <th className="p-4 bg-slate-950 text-center">Score</th>
                      <th className="p-4 bg-slate-950 w-1/3">Comments</th>
                      <th className="p-4 bg-slate-950 text-center">Status</th>
                      <th className="p-4 bg-slate-950 text-right">Moderations</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-150">
                    {reviewsList.map((rev) => {
                      const matchedProd = products.find(p => p.id === rev.productId);
                      return (
                        <tr key={rev.id} className="hover:bg-slate-50 transition-colors">
                          <td className="p-4 font-bold text-slate-800">
                            <div>{rev.userName}</div>
                            <div className="text-[10px] text-gray-400 font-mono font-medium">{rev.userEmail || "no email"}</div>
                            <div className="text-[9px] text-gray-300 font-mono mt-0.5">{new Date(rev.createdAt).toLocaleString('en-IN')}</div>
                          </td>
                          <td className="p-4 font-mono font-bold text-slate-700">
                            {matchedProd ? (
                              <div className="max-w-[150px] truncate uppercase text-[10px]" title={matchedProd.name}>
                                {matchedProd.name}
                              </div>
                            ) : (
                              <span>ID: {rev.productId}</span>
                            )}
                          </td>
                          <td className="p-4 text-center text-amber-500 font-black font-mono">
                            <div className="flex justify-center text-amber-400">
                              {rev.rating} ★
                            </div>
                          </td>
                          <td className="p-4 text-gray-655 italic leading-relaxed">
                            "{rev.comment}"
                          </td>
                          <td className="p-4 text-center">
                            <span className={`px-2.5 py-1 text-[9px] font-black uppercase rounded ${
                              rev.status === 'approved' 
                                ? 'bg-green-100 text-green-800 border border-green-200' 
                                : rev.status === 'rejected' 
                                ? 'bg-red-100 text-red-800 border border-red-200' 
                                : 'bg-amber-100 text-amber-800 border border-amber-200 animate-pulse'
                            }`}>
                              {rev.status}
                            </span>
                          </td>
                          <td className="p-4 text-right space-x-2 whitespace-nowrap">
                            {rev.status !== 'approved' && (
                              <button
                                onClick={() => handleApproveReview(rev.id)}
                                className="bg-green-600 hover:bg-green-700 text-white font-extrabold px-2.5 py-1.5 rounded transition-all text-[9px] uppercase tracking-wider inline-flex items-center space-x-1 shadow-sm"
                              >
                                <Check className="w-3 h-3" />
                                <span>Approve</span>
                              </button>
                            )}
                            <button
                              onClick={() => handleRejectReview(rev.id)}
                              className="bg-red-650 hover:bg-red-700 text-white font-bold px-2.5 py-1.5 rounded transition-all text-[9px] uppercase tracking-wider inline-flex items-center space-x-1 shadow-sm"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Reject / Delete</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
