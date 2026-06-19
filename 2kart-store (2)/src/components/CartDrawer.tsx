import React from 'react';
import { CartItem, Product } from '../types';
import { ShoppingCart, Plus, Minus, Trash2, ShieldCheck, ArrowRight, X } from 'lucide-react';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  onUpdateQty: (prodId: string, delta: number) => void;
  onRemoveItem: (prodId: string) => void;
  onProceedToCheckout: () => void;
}

export default function CartDrawer({
  isOpen,
  onClose,
  cartItems,
  onUpdateQty,
  onRemoveItem,
  onProceedToCheckout
}: CartDrawerProps) {
  if (!isOpen) return null;

  const totalItemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const itemsSubtotal = cartItems.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
  
  // Simulated Amazon-style free shipping limit
  const shippingCharge = itemsSubtotal >= 499 ? 0 : 60;
  const grandTotal = itemsSubtotal + shippingCharge;
  
  const freeShippingNeeded = 499 - itemsSubtotal;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs font-sans">
      <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col justify-between overflow-hidden">
        
         {/* Header */}
        <div className="p-4 border-b border-gray-150 flex items-center justify-between bg-slate-900 text-white">
          <div className="flex items-center space-x-2">
            <ShoppingCart className="w-5 h-5 text-amber-400" />
            <span className="font-extrabold text-sm uppercase tracking-wider">Your Shopping Bag ({totalItemCount})</span>
          </div>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-slate-800 text-gray-300 hover:text-white">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Dynamic Items list */}
        <div className="flex-1 p-4 overflow-y-auto divide-y divide-slate-100">
          
          {/* Shipping progress bar incentive */}
          {itemsSubtotal > 0 && (
            <div className="p-3 bg-slate-50 border border-slate-200 rounded mb-4 text-xs">
              <div className="flex justify-between items-center mb-1.5">
                <span className="font-bold text-slate-700">
                  {itemsSubtotal >= 499 ? (
                    <span className="text-green-700 font-extrabold flex items-center gap-1">🎉 You qualify for FREE Delivery!</span>
                  ) : (
                    <span>Add <strong className="text-amber-600 font-extrabold font-mono">₹{freeShippingNeeded}</strong> more for <strong className="uppercase">FREE Delivery</strong></span>
                  )}
                </span>
                <span className="text-[10px] text-slate-400 font-mono font-bold">{Math.min(100, Math.round((itemsSubtotal / 499) * 100))}%</span>
              </div>
              <div className="w-full bg-slate-200 h-2 rounded overflow-hidden">
                <div 
                  className={`h-full transition-all duration-300 ${itemsSubtotal >= 499 ? 'bg-green-600' : 'bg-amber-400'}`}
                  style={{ width: `${Math.min(100, (itemsSubtotal / 499) * 100)}%` }}
                ></div>
              </div>
              {itemsSubtotal < 499 && (
                <p className="text-[10px] text-slate-400 mt-1.5 font-semibold">Orders below ₹499 carry a flat ₹60 shipping fee.</p>
              )}
            </div>
          )}

          {cartItems.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-center text-gray-400 space-y-4">
              <ShoppingCart className="w-16 h-16 opacity-25 text-gray-400" />
              <div>
                <p className="text-base font-bold text-gray-700">Your Cart is Empty</p>
                <p className="text-xs">Browse our massive 2KART stores to load amazing products.</p>
              </div>
              <button 
                onClick={onClose}
                className="px-6 py-2.5 bg-amber-400 hover:bg-amber-500 text-slate-900 font-extrabold text-xs uppercase tracking-wider rounded transition-colors"
              >
                Start Shopping
              </button>
            </div>
          ) : (
            cartItems.map((item) => (
              <div key={item.product.id} className="py-4 flex space-x-3 text-sm">
                
                {/* Product Thumbnail */}
                <img 
                  src={item.product.imageUrl} 
                  alt={item.product.name} 
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 object-contain rounded border border-slate-200 bg-slate-50 flex-shrink-0"
                />

                {/* Info and adjustment details */}
                <div className="flex-1 min-w-0">
                  <h4 className="font-extrabold text-xs text-slate-800 truncate uppercase tracking-tight">{item.product.name}</h4>
                  <p className="text-xs text-green-700 font-extrabold font-mono mt-0.5">₹{item.product.price} each</p>
                  
                  {/* Quantity Actions */}
                  <div className="mt-3 flex items-center justify-between">
                    <div className="flex items-center space-x-1.5 border border-slate-300 rounded p-0.5 bg-slate-50">
                      <button 
                        onClick={() => onUpdateQty(item.product.id, -1)}
                        className="p-1 hover:bg-white text-slate-500 rounded transition-colors active:scale-90"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-xs font-black w-6 text-center font-mono">{item.quantity}</span>
                      <button 
                        onClick={() => onUpdateQty(item.product.id, 1)}
                        className="p-1 hover:bg-white text-slate-500 rounded transition-colors active:scale-90"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button 
                      onClick={() => onRemoveItem(item.product.id)}
                      className="p-1.5 text-slate-400 hover:text-red-650 hover:bg-red-50 rounded"
                      title="Remove product"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Sub Total price */}
                <div className="text-right flex-shrink-0">
                  <p className="font-black text-slate-900 font-mono">₹{item.product.price * item.quantity}</p>
                </div>

              </div>
            ))
          )}
        </div>

        {/* Pricing Summary Footer */}
        {cartItems.length > 0 && (
          <div className="p-4 border-t border-slate-200 bg-slate-50 space-y-4">
            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Basket Subtotal ({totalItemCount} items)</span>
                <span className="font-semibold font-mono">₹{itemsSubtotal}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Shipping & Delivery Fee</span>
                <span className="font-semibold font-mono">
                  {shippingCharge === 0 ? <span className="text-green-600 font-bold">FREE</span> : `₹${shippingCharge}`}
                </span>
              </div>
              <div className="border-t border-slate-200 pt-2.5 flex justify-between text-sm font-black text-slate-900">
                <span>TOTAL AMOUNT TO PAY:</span>
                <span className="text-slate-900 font-mono">₹{grandTotal}</span>
              </div>
            </div>

            {/* Checkout action */}
            <div className="space-y-2.5">
              <button
                onClick={onProceedToCheckout}
                className="w-full py-3 bg-amber-400 hover:bg-amber-500 active:bg-amber-600 text-slate-900 font-black text-xs uppercase tracking-widest rounded transition-all flex items-center justify-center space-x-2 shadow-xs active:scale-98"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-4 h-4 text-slate-900" />
              </button>
              
              <div className="flex items-center justify-center space-x-1.5 text-[10px] text-slate-400 font-medium">
                <ShieldCheck className="w-4 h-4 text-green-600" />
                <span>Secure Payments powered by Razorpay Standard APIs</span>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
