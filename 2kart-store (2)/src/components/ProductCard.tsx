import React, { useState } from 'react';
import { Product } from '../types';
import { Heart, ShoppingCart, Star, Eye, Share2, Check } from 'lucide-react';

interface ProductCardProps {
  key?: string | number;
  product: Product;
  onAddToCart: (p: Product) => void;
  onAddToWishlist: (p: Product) => void;
  isWishlisted: boolean;
  onSelectProduct: (p: Product) => void;
}

export default function ProductCard({
  product,
  onAddToCart,
  onAddToWishlist,
  isWishlisted,
  onSelectProduct
}: ProductCardProps) {
  const [copied, setCopied] = useState(false);

  // Generate consistent pseudo retail values to mimic Amazon/Flipkart discounts
  const retailPrice = product.mrp || Math.floor(product.price * 1.4);
  const discountPct = Math.round(((retailPrice - product.price) / retailPrice) * 100);
  
  // Consistent pseudo ratings derived from product ID
  const ratingStars = 4 + (Number(product.id) % 10) / 10;
  const ratingCount = 80 + (Number(product.id) * 3) % 900;

  const handleShareCard = (e: React.MouseEvent) => {
    e.stopPropagation();
    const deepLink = `${window.location.origin}${window.location.pathname}#product/${product.id}`;
    navigator.clipboard.writeText(deepLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="group bg-white p-4 rounded shadow-sm border border-slate-200 flex flex-col gap-3 relative transition-all duration-200 hover:shadow-md">
      
      {/* Action Overlays top right */}
      <div className="absolute top-6 right-6 z-10 flex flex-col gap-2">
        {/* Wishlist Heart Overlay */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onAddToWishlist(product);
          }}
          className="p-1.5 rounded-full bg-white/95 hover:bg-white shadow-xs focus:outline-none transition-transform active:scale-95 border border-slate-100"
          title={isWishlisted ? "Remove from Wishlist" : "Add to Wishlist"}
        >
          <Heart 
            className={`w-4 h-4 transition-colors ${
              isWishlisted 
              ? 'fill-red-500 text-red-500' 
              : 'text-gray-400 hover:text-red-500'
            }`} 
          />
        </button>

        {/* Share Deep Link Copy Overlay */}
        <button
          type="button"
          onClick={handleShareCard}
          className="p-1.5 rounded-full bg-white/95 hover:bg-white shadow-xs focus:outline-none transition-transform active:scale-95 border border-slate-100 flex items-center justify-center"
          title="Copy direct product link"
        >
          {copied ? (
            <Check className="w-4 h-4 text-emerald-600 animate-pulse" />
          ) : (
            <Share2 className="w-4 h-4 text-gray-450 hover:text-amber-500 transition-colors" />
          )}
        </button>
      </div>

      {/* Product Image Section */}
      <div 
        onClick={() => onSelectProduct(product)} 
        className="h-40 w-full overflow-hidden flex justify-center items-center bg-slate-50 relative rounded-sm cursor-pointer"
      >
        <img
          src={product.imageUrl}
          alt={product.name}
          referrerPolicy="no-referrer"
          className="max-h-full max-w-full object-contain mix-blend-multiply transform transition-transform duration-250 ease-out group-hover:scale-105"
        />
        
        {/* Hover quick action overlay */}
        <div className="absolute inset-0 bg-slate-900/10 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
          <span className="p-2 bg-slate-900/90 text-white rounded shadow-sm transform translate-y-3 group-hover:translate-y-0 transition-transform flex items-center space-x-1 text-[10px] font-black uppercase tracking-wider leading-none">
            <Eye className="w-3.5 h-3.5" />
            <span>Quick View</span>
          </span>
        </div>

        {/* Categories tag left */}
        <span className="absolute bottom-2 left-2 px-1.5 py-0.5 bg-slate-900/80 text-white text-[9px] font-extrabold rounded uppercase tracking-wider font-mono">
          {product.category}
        </span>
      </div>

      {/* Info Body */}
      <div className="flex-1 flex flex-col justify-between">
        <div onClick={() => onSelectProduct(product)} className="cursor-pointer">
          {/* Rating */}
          <div className="flex items-center space-x-1.5 mb-1">
            <span className="text-[11px] text-green-700 font-extrabold px-1.5 py-0.5 bg-green-50 rounded border border-green-100/60 font-mono">
              ★ {ratingStars.toFixed(1)}
            </span>
            <span className="text-[10px] text-slate-400">({ratingCount} Reviews)</span>
          </div>

          {/* Title */}
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-tight line-clamp-2 h-8 leading-tight">
            {product.name}
          </h3>
        </div>

        <div className="mt-2 text-xs">
          {/* Price Tag Details */}
          <div className="flex items-baseline space-x-1.5">
            <span className="text-base font-black text-slate-900">₹{product.price}</span>
            <span className="text-[11px] text-slate-400 line-through">₹{retailPrice}</span>
            <span className="text-[10px] text-green-600 font-extrabold uppercase bg-green-50 px-1 py-0.5 rounded">{discountPct}% OFF</span>
          </div>

          {/* Logistics Stock Badge */}
          <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2">
            {product.stock <= 0 ? (
              <span className="text-[10px] text-red-650 font-extrabold bg-red-50 px-1.5 py-0.5 rounded uppercase font-mono">Out of stock</span>
            ) : product.stock <= 5 ? (
              <span className="text-[10px] text-amber-700 font-extrabold bg-amber-50 px-1.5 py-0.5 rounded font-mono">Only {product.stock} Left</span>
            ) : (
              <span className="text-[10px] text-emerald-650 font-mono font-bold">In Stock</span>
            )}
            <span className="text-[9px] text-slate-400 font-mono">ID: #{product.id}</span>
          </div>

          {/* Quick Cart Trigger */}
          <button
            onClick={() => onAddToCart(product)}
            disabled={product.stock <= 0}
            className="mt-3 w-full py-2 bg-amber-400 hover:bg-amber-500 text-slate-900 font-black text-xs uppercase tracking-wider rounded transition-all flex items-center justify-center space-x-2 shadow-xs active:scale-98 disabled:opacity-45 disabled:pointer-events-none disabled:bg-slate-100"
          >
            <ShoppingCart className="w-3.5 h-3.5 text-slate-900" />
            <span>Add to Cart</span>
          </button>
        </div>

      </div>

    </div>
  );
}
