import React, { useState, useEffect } from 'react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, query, where, getDocs, deleteDoc, doc } from 'firebase/firestore';
import { Order } from '../types';
import { X, ShoppingBag, Clock, Sparkles, CheckCircle, Truck, Package, AlertCircle, Trash2, Calendar } from 'lucide-react';

interface CustomerOrdersModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: { name: string; email: string } | null;
}

export default function CustomerOrdersModal({ isOpen, onClose, user }: CustomerOrdersModalProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !user) return;

    const fetchAndCleanupOrders = async () => {
      setLoading(true);
      setError(null);
      try {
        const ordersCol = collection(db, 'orders');
        // Let's filter by customer email to show only that particular customer's orders
        const q = query(ordersCol, where('email', '==', user.email));
        const querySnapshot = await getDocs(q);

        const loadedOrders: Order[] = [];
        const oldOrderDocIds: string[] = [];

        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        querySnapshot.forEach((docSnap) => {
          const data = docSnap.data();
          const orderId = docSnap.id;
          
          const orderObj = {
            id: orderId,
            ...data
          } as Order;

          // Check if order is older than 30 days (1 month)
          const orderDate = new Date(orderObj.createdAt || Date.now());
          if (orderDate < thirtyDaysAgo) {
            oldOrderDocIds.push(orderId);
          } else {
            loadedOrders.push(orderObj);
          }
        });

        // Auto delete expired orders from Firestore
        if (oldOrderDocIds.length > 0) {
          console.log(`Auto-deleting ${oldOrderDocIds.length} expired orders older than 1 month...`, oldOrderDocIds);
          for (const exId of oldOrderDocIds) {
            try {
              await deleteDoc(doc(db, 'orders', exId));
            } catch (err) {
              console.error(`Failed to auto-delete expired order ${exId}:`, err);
            }
          }
        }

        // Sort by newest orders first
        loadedOrders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setOrders(loadedOrders);

      } catch (err) {
        console.error("Error fetching order history:", err);
        setError("Could not retrieve your orders. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchAndCleanupOrders();
  }, [isOpen, user]);

  if (!isOpen) return null;

  const getStatusBadge = (status: Order['status']) => {
    switch (status) {
      case 'Delivered':
        return (
          <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-250 text-[10px] font-black uppercase tracking-wider rounded font-mono">
            <CheckCircle className="w-3.5 h-3.5" />
            <span>Delivered</span>
          </span>
        );
      case 'Out for Delivery':
        return (
          <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 bg-amber-50 text-amber-700 border border-amber-250 text-[10px] font-black uppercase tracking-wider rounded font-mono">
            <Truck className="w-3.5 h-3.5 animate-bounce" />
            <span>Out for Delivery</span>
          </span>
        );
      case 'Dispatched':
        return (
          <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 bg-blue-50 text-blue-700 border border-blue-250 text-[10px] font-black uppercase tracking-wider rounded font-mono">
            <Package className="w-3.5 h-3.5" />
            <span>Dispatched</span>
          </span>
        );
      case 'Cancelled':
        return (
          <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 bg-red-50 text-red-700 border border-red-200 text-[10px] font-black uppercase tracking-wider rounded font-mono">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>Cancelled</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 bg-slate-100 text-slate-700 border border-slate-200 text-[10px] font-black uppercase tracking-wider rounded font-mono">
            <Clock className="w-3.5 h-3.5 animate-pulse" />
            <span>Pending</span>
          </span>
        );
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-4 z-[999]" id="customer-orders-modal">
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl flex flex-col max-h-[85vh] border border-slate-150 overflow-hidden transform transition-all">
        {/* Header Section */}
        <div className="px-6 py-5 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center space-x-2.5">
            <div className="h-9 w-9 bg-amber-400 text-slate-900 rounded-lg flex items-center justify-center font-bold">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black uppercase tracking-wide">My Order History</h2>
              <p className="text-[10px] font-mono text-slate-400">
                ACTIVE ORDERS FROM THE LAST 30 DAYS (AUTO-CLEANS MONTHLY)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Section */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50">
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4" />
              <span>{error}</span>
            </div>
          )}

          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 space-y-3">
              <div className="h-8 w-8 border-4 border-amber-400 border-t-transparent rounded-full animate-spin"></div>
              <span className="text-xs font-bold text-slate-500 font-mono uppercase tracking-wider">
                Syncing order ledger...
              </span>
            </div>
          ) : orders.length === 0 ? (
            <div className="text-center py-16 px-4 bg-white rounded-2xl border border-slate-150 shadow-xs flex flex-col items-center justify-center">
              <div className="h-14 w-14 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mb-4">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <p className="text-sm font-black text-slate-800 uppercase tracking-tight">No Active Orders Found</p>
              <p className="text-xs text-slate-500 max-w-sm mt-1 mb-6">
                You haven't made any purchases in the trailing 30 days. Grab high-quality merchandise from our catalog!
              </p>
              <button
                onClick={onClose}
                className="px-6 py-2 bg-amber-400 hover:bg-amber-500 text-slate-900 font-extrabold text-[11px] tracking-wider uppercase rounded shadow-sm transition-all"
              >
                Explore Products Menu
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((ord) => (
                <div 
                  key={ord.id} 
                  className="bg-white rounded-xl border border-slate-150 p-5 shadow-xs hover:shadow-md transition-all space-y-4"
                >
                  {/* Order Top Meta */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="text-[11px] font-mono text-slate-400 uppercase">ORDER ID:</span>
                        <span className="text-xs font-mono font-bold text-amber-600 uppercase">
                          {ord.id.substring(0, 8)}...
                        </span>
                      </div>
                      <div className="flex items-center space-x-1 text-[11px] text-slate-500">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>{new Date(ord.createdAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}</span>
                      </div>
                    </div>
                    <div>
                      {getStatusBadge(ord.status)}
                    </div>
                  </div>

                  {/* List of Ordered Items */}
                  <div className="divide-y divide-slate-100">
                    {ord.items && ord.items.map((it, idx) => (
                      <div key={idx} className="flex items-center space-x-3 py-2.5 first:pt-0 last:pb-0">
                        <img 
                          src={it.imageUrl || "https://images.unsplash.com/photo-1472851294608-062f824d296e?w=80&auto=format&fit=crop&q=70"} 
                          alt={it.name} 
                          className="w-10 h-10 object-cover rounded bg-slate-100" 
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-slate-800 truncate">{it.name}</p>
                          <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                            ₹{it.price.toLocaleString('en-IN')} × {it.quantity}
                          </p>
                        </div>
                        <div className="text-xs font-mono font-bold text-slate-900 shrink-0">
                          ₹{(it.price * it.quantity).toLocaleString('en-IN')}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Order Footer summary details */}
                  <div className="flex items-center justify-between bg-slate-50 p-3 rounded-lg border border-slate-100 text-xs mt-2">
                    <div className="space-y-1">
                      <span className="text-[10px] uppercase font-mono text-slate-400">RAZORPAY ID:</span>
                      <p className="font-mono text-[10px] text-slate-700 select-all font-semibold" title={ord.paymentId}>
                        {ord.paymentId || 'Pending Validation'}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] uppercase font-mono text-slate-400 block">TOTAL PAID:</span>
                      <span className="text-sm font-black text-slate-900">
                        ₹{(ord.total || 0).toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Modal Info Footer */}
        <div className="px-6 py-4 bg-slate-100 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500 font-mono">
          <span className="flex items-center space-x-1">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Guaranteed 24-Hr Express Processing</span>
          </span>
          <span>Automatic 30-Day Storage Cleared</span>
        </div>
      </div>
    </div>
  );
}
