import React, { useState } from 'react';
import { 
  ShoppingBag, Search, Heart, ShoppingCart, User, LogOut, 
  Menu, Info, HelpCircle, Shield, ArrowUpRight, X, ClipboardList
} from 'lucide-react';
import { Product } from '../types';

interface NavbarProps {
  user: { name: string; isAdmin: boolean } | null;
  onOpenAuth: () => void;
  onLogout: () => void;
  cartCount: number;
  wishlistCount: number;
  onSearchChange: (query: string) => void;
  searchQuery: string;
  onCategorySelect: (cat: string) => void;
  activeCategory: string;
  allCategories: string[];
  allProducts: Product[];
  onSelectProduct: (p: Product) => void;
  onOpenCart: () => void;
  onOpenWishlist: () => void;
  onOpenOrders: () => void;
}

// Category images mapping with beautiful Unsplash lifestyle / product photos
const CATEGORY_IMAGES: Record<string, string> = {
  "All": "https://images.unsplash.com/photo-1472851294608-062f824d296e?w=150&auto=format&fit=crop&q=70",
  "Baby Products": "https://images.unsplash.com/photo-1515488042361-404e92539b20?w=150&auto=format&fit=crop&q=80",
  "Bag": "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=150&auto=format&fit=crop&q=70",
  "Bathroom Accessories": "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=150&auto=format&fit=crop&q=80",
  "Beauty": "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=150&auto=format&fit=crop&q=70",
  "Car And Bike Accessories": "https://images.unsplash.com/photo-1563720223185-11003d516935?w=150&auto=format&fit=crop&q=70",
  "Clock": "https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=150&auto=format&fit=crop&q=80",
  "Computer Accessories": "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=150&auto=format&fit=crop&q=70",
  "Electronics": "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=150&auto=format&fit=crop&q=70",
  "Fashion": "https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?w=150&auto=format&fit=crop&q=70",
  "Garden & Outdoor": "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=150&auto=format&fit=crop&q=70",
  "Hardware Products": "https://images.unsplash.com/photo-1581147036324-c17ac41dfa6c?w=150&auto=format&fit=crop&q=70",
  "Health & Personal Care": "https://images.unsplash.com/photo-1584017911766-d451b3d0e843?w=150&auto=format&fit=crop&q=70",
  "Home & Kitchen": "https://images.unsplash.com/photo-1556911220-e15b29be8c8f?w=150&auto=format&fit=crop&q=70",
  "Home Decor": "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=150&auto=format&fit=crop&q=70",
  "Hot & Cold Therapy": "https://images.unsplash.com/photo-1515377905703-c4788e51af15?w=150&auto=format&fit=crop&q=70",
  "Humidifier": "https://images.unsplash.com/photo-1602928321679-560bb453f190?w=150&auto=format&fit=crop&q=70",
  "Massager": "https://images.unsplash.com/photo-1600880292203-757bb62b4baf?w=150&auto=format&fit=crop&q=80",
  "Mobile Accessories": "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=150&auto=format&fit=crop&q=80",
  "Monsoon Collection": "https://images.unsplash.com/photo-1534274988757-a28bf1a57c17?w=150&auto=format&fit=crop&q=70",
  "Packing Material": "https://images.unsplash.com/photo-1589939705384-5185137a7f0f?w=150&auto=format&fit=crop&q=70",
  "Safety Products": "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=150&auto=format&fit=crop&q=70"
};

export default function Navbar({
  user,
  onOpenAuth,
  onLogout,
  cartCount,
  wishlistCount,
  onSearchChange,
  searchQuery,
  onCategorySelect,
  activeCategory,
  allCategories,
  allProducts,
  onSelectProduct,
  onOpenCart,
  onOpenWishlist,
  onOpenOrders
}: NavbarProps) {
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Filter products for immediate search suggestions drop-down using smart scoring and memoization
  const suggestions = React.useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return [];

    const terms = query.split(/\s+/).filter(Boolean);
    
    const scoredList = allProducts
      .map(p => {
        const nameLower = p.name.toLowerCase();
        const catLower = p.category.toLowerCase();
        const descLower = (p.description || '').toLowerCase();
        
        // Multi-term matching: all terms must match name, category or description
        const matchesAllTerms = terms.every(term => {
          return nameLower.includes(term) || catLower.includes(term) || descLower.includes(term);
        });

        if (!matchesAllTerms) return null;

        // Scoring relevance
        let score = 0;
        if (nameLower === query) score += 1000;
        else if (nameLower.includes(query)) score += 500;

        terms.forEach(term => {
          if (nameLower.startsWith(term)) score += 150;
          const occurrences = nameLower.split(term).length - 1;
          score += occurrences * 100;
          if (catLower.includes(term)) score += 40;
          if (descLower.includes(term)) score += 10;
        });

        return { product: p, score };
      })
      .filter((item): item is { product: Product; score: number } => item !== null)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);

    return scoredList.map(item => item.product);
  }, [searchQuery, allProducts]);

  return (
    <header className="sticky top-0 z-40 w-full bg-slate-900 text-white shadow-md font-sans">
      {/* Top micro bar */}
      <div className="bg-slate-950 text-[11px] text-gray-300 py-1.5 px-4 font-mono">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div>
            <span>India's Premium Quick-Delivery eMarket • </span>
            <span className="text-amber-400 font-bold">2KART STORE</span>
          </div>
          <div className="flex space-x-4 items-center">
            {user?.isAdmin && (
              <span className="bg-amber-400/20 text-amber-400 px-2 py-0.5 rounded border border-amber-500/30 font-bold whitespace-nowrap">
                Live Admin Mode
              </span>
            )}
            <span>Free delivery on orders above ₹499!</span>
          </div>
        </div>
      </div>

      {/* Main navigation header (Flipkart/Amazon hybrid look) */}
      <div className="bg-slate-900 border-b border-slate-800 px-4 py-3.5">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:space-x-5 gap-3">
          
          {/* Logo */}
          <div className="flex items-center justify-between shrink-0">
            <div className="flex items-center space-x-2.5">
              {/* Mobile hamburger menu toggle */}
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(true)}
                className="p-1.5 -ml-1 rounded text-amber-400 hover:bg-slate-800 transition-colors md:hidden focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer"
                title="Open Navigation Menu"
              >
                <Menu className="w-6 h-6" />
              </button>

              <div className="flex items-center space-x-2 cursor-pointer" onClick={() => onCategorySelect("All")}>
                <div className="bg-slate-800 text-amber-400 p-2 rounded-lg border border-slate-700/80 shadow-sm">
                  <ShoppingBag className="w-5.5 h-5.5 stroke-[2.5]" />
                </div>
                <span className="text-2xl font-bold tracking-tighter italic text-amber-400">
                  2KART<span className="text-white">STORE</span>
                </span>
              </div>
            </div>
            
            {/* Quick buttons on mobile */}
            <div className="flex items-center space-x-2 md:hidden">
              {user && (
                <button onClick={onOpenOrders} className="p-2 relative hover:bg-slate-800 rounded-lg" title="My Orders">
                  <ClipboardList className="w-5.5 h-5.5 text-amber-450" />
                </button>
              )}
              <button onClick={onOpenWishlist} className="p-2 relative hover:bg-slate-800 rounded-lg">
                <Heart className="w-5 h-5 text-red-400 fill-red-400" />
                {wishlistCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-600 text-white text-[10px] font-black h-4 w-4 rounded-full flex items-center justify-center">
                    {wishlistCount}
                  </span>
                )}
              </button>
              <button onClick={onOpenCart} className="p-2 relative hover:bg-slate-800 rounded-lg">
                <ShoppingCart className="w-5 h-5 text-amber-400" />
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-amber-500 text-slate-950 text-[10px] font-black h-4 w-4 rounded-full flex items-center justify-center">
                    {cartCount}
                  </span>
                )}
              </button>
              <div className="h-5 w-[1px] bg-slate-800 self-center mx-0.5"></div>
              {user ? (
                <div className="flex items-center space-x-2">
                  <div className="h-7 w-7 rounded-full bg-amber-400 flex items-center justify-center font-black text-slate-900 text-xs shadow-sm" title={`Logged in as ${user.name}`}>
                    {user.name.substring(0, 1).toUpperCase()}
                  </div>
                  <button 
                    onClick={onLogout} 
                    className="p-1.5 text-slate-400 hover:text-red-400 rounded transition-colors" 
                    title="Logout"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="px-2.5 py-1.5 bg-amber-400 hover:bg-amber-500 text-slate-900 font-extrabold text-[10px] tracking-wider uppercase rounded shadow-xs transition-all flex items-center space-x-1"
                >
                  <User className="w-3.5 h-3.5 text-slate-900" />
                  <span>Login</span>
                </button>
              )}
            </div>
          </div>

          {/* Expanded Core Instant Search Bar */}
          <div className="flex-1 relative">
            <div className="relative">
              <input
                type="text"
                placeholder="Search over 160+ quality home accessories, pet tools, cosmetic kits..."
                value={searchQuery}
                onFocus={() => setShowSearchDropdown(true)}
                onBlur={() => setTimeout(() => setShowSearchDropdown(false), 250)}
                onChange={(e) => onSearchChange(e.target.value)}
                className="w-full bg-white text-gray-900 pl-4 pr-10 py-2.5 rounded text-sm border-0 focus:ring-2 focus:ring-amber-500 outline-none shadow-xs transition-shadow font-medium"
              />
              <span className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-gray-400">
                <Search className="w-5 h-5" />
              </span>
            </div>

            {/* Instant matching visual Dropdown */}
            {showSearchDropdown && suggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1.5 bg-white text-gray-800 rounded shadow-2xl border border-slate-200 overflow-hidden z-50">
                <div className="p-2.5 bg-slate-50 border-b text-[10px] uppercase font-black text-gray-400 tracking-wider">
                  Automated Search Matches
                </div>
                <div className="divide-y divide-gray-100">
                  {suggestions.map((p) => (
                    <div
                      key={p.id}
                      onClick={() => {
                        onSelectProduct(p);
                        setShowSearchDropdown(false);
                      }}
                      className="flex items-center justify-between p-3 hover:bg-slate-50 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center space-x-3">
                        <img src={p.imageUrl} alt="" className="w-9 h-9 object-cover rounded border" />
                        <div>
                          <div className="text-xs font-bold text-gray-900 uppercase tracking-tight">{p.name}</div>
                          <div className="text-[10px] text-gray-400">{p.category}</div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-xs font-black text-slate-800">₹{p.price}</div>
                        <span className="text-[9px] text-indigo-600 font-semibold flex items-center space-x-0.5">
                          <span>View Detail</span>
                          <ArrowUpRight className="w-2.5 h-2.5" />
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Dynamic Profile Actions (Flipkart style layouts) */}
          <div className="hidden md:flex items-center space-x-5 shrink-0 font-medium">
            {/* Wishlist */}
            <button 
              onClick={onOpenWishlist}
              className="flex items-center space-x-1.5 hover:text-amber-400 text-slate-100 border border-transparent hover:bg-slate-800 px-3 py-1.5 rounded transition-colors"
            >
              <div className="relative">
                <Heart className="w-5 h-5 text-red-500 fill-red-500 stroke-red-600" />
                {wishlistCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-red-600 text-white text-[9px] font-black h-4 w-4 rounded-full flex items-center justify-center">
                    {wishlistCount}
                  </span>
                )}
              </div>
              <span className="text-xs">Wishlist</span>
            </button>

            {/* Cart */}
            <button 
              onClick={onOpenCart}
              className="flex items-center space-x-1.5 hover:text-amber-400 text-slate-100 border border-transparent hover:bg-slate-800 px-3 py-1.5 rounded transition-colors"
            >
              <div className="relative">
                <ShoppingCart className="w-5 h-5 text-amber-400" />
                {cartCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-amber-500 text-slate-950 text-[9px] font-black h-4 w-4 rounded-full flex items-center justify-center">
                    {cartCount}
                  </span>
                )}
              </div>
              <span className="text-xs">Cart</span>
            </button>

            {/* My Orders */}
            {user && (
              <button 
                onClick={onOpenOrders}
                className="flex items-center space-x-1.5 hover:text-amber-400 text-slate-100 border border-transparent hover:bg-slate-800 px-3 py-1.5 rounded transition-colors"
                title="View My Order History"
              >
                <ClipboardList className="w-5 h-5 text-amber-400" />
                <span className="text-xs">My Orders</span>
              </button>
            )}

            <div className="h-4 w-[1px] bg-slate-800"></div>

            {/* Account gateway or details */}
            {user ? (
              <div className="flex items-center space-x-3 bg-slate-800/85 px-3.5 py-1.5 rounded border border-slate-700/60 text-xs">
                <div className="h-6 w-6 rounded-full bg-amber-400 flex items-center justify-center font-black text-slate-900 text-[10px]">
                  {user.name.substring(0, 1).toUpperCase()}
                </div>
                <div>
                  <p className="text-slate-400 text-[9px]">Welcome</p>
                  <p className="font-bold text-slate-100 max-w-[80px] truncate">{user.name}</p>
                </div>
                <button 
                  onClick={onLogout} 
                  className="p-1 text-slate-400 hover:text-red-400 transition-colors" 
                  title="Logout"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={onOpenAuth}
                className="px-4 py-2 bg-amber-400 hover:bg-amber-500 text-slate-900 font-extrabold text-xs tracking-wider uppercase rounded shadow-sm transition-all flex items-center space-x-1.5"
              >
                <User className="w-4 h-4 text-slate-900" />
                <span>Login</span>
              </button>
            )}
          </div>

        </div>
      </div>

      {/* Premium Categories Circular Navigation Bar */}
      <div className="bg-white border-b border-slate-200 overflow-x-auto no-scrollbar px-4 py-3 shadow-xs">
        <div className="max-w-7xl mx-auto flex items-center justify-start space-x-6 sm:space-x-8 py-1 scroll-smooth">
          {allCategories.map((cat, idx) => {
            const imgUrl = CATEGORY_IMAGES[cat] || "https://images.unsplash.com/photo-1472851294608-062f824d296e?w=150&auto=format&fit=crop&q=70";
            const isActive = activeCategory === cat;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => onCategorySelect(cat)}
                className="group flex flex-col items-center shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-lg pb-1 cursor-pointer transition-all duration-200"
                id={`category-item-${idx}`}
              >
                {/* Circle Container wrapping the category thumbnail */}
                <div className={`relative h-14 w-14 sm:h-16 sm:w-16 rounded-full overflow-hidden flex items-center justify-center border-2 transition-all duration-300 ${
                  isActive 
                  ? 'border-amber-400 ring-4 ring-amber-400/25 scale-105 shadow-md bg-amber-50' 
                  : 'border-slate-200 group-hover:border-amber-400 group-hover:shadow-sm scale-100 group-hover:scale-105 bg-slate-50'
                }`}
                style={{ contentVisibility: 'auto' }}
                >
                  <img
                    src={imgUrl}
                    alt={cat}
                    className={`h-full w-full object-cover transition-transform duration-500 ${
                      isActive ? 'scale-110' : 'group-hover:scale-110'
                    }`}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                  />
                  {isActive && (
                    <div className="absolute inset-0 bg-amber-500/10 mix-blend-multiply" />
                  )}
                </div>

                {/* Downside Easy Category Label */}
                <span className={`text-[10px] sm:text-[11px] font-bold leading-tight mt-2 text-center tracking-tight transition-colors duration-200 uppercase max-w-[80px] sm:max-w-[95px] select-none truncate ${
                  isActive 
                  ? 'text-amber-600 font-extrabold' 
                  : 'text-slate-600 group-hover:text-amber-500'
                }`}>
                  {cat}
                </span>

                {/* Indicator bullet */}
                <div className={`h-1 w-4 rounded-full mt-1 transition-all duration-300 ${
                  isActive ? 'bg-amber-400 scale-100 opacity-100' : 'bg-transparent scale-0 opacity-0'
                }`} />
              </button>
            );
          })}
        </div>
      </div>

      {/* Modern Slide-out Mobile Sidebar Drawer */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden" id="mobile-sidebar-drawer">
          {/* Backdrop blur overlay */}
          <div 
            className="fixed inset-0 bg-slate-900/80 backdrop-blur-xs transition-opacity duration-300"
            onClick={() => setIsMobileMenuOpen(false)}
          />

          {/* Drawer panel content */}
          <div className="relative flex w-full max-w-xs flex-col bg-slate-900 text-white shadow-2xl h-full border-r border-slate-800 transition-transform duration-300 transform translate-x-0 overflow-y-auto no-scrollbar">
            {/* Header section with brand and close X */}
            <div className="flex items-center justify-between p-4 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <div className="bg-slate-800 text-amber-400 p-1.5 rounded-lg border border-slate-700/80">
                  <ShoppingBag className="w-5 h-5 stroke-[2.5]" />
                </div>
                <span className="text-xl font-bold tracking-tighter italic text-amber-400">
                  2KART<span className="text-white">STORE</span>
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg focus:outline-none"
              >
                <X className="w-5.5 h-5.5" />
              </button>
            </div>

            {/* Profile greeting summary */}
            <div className="p-4 bg-slate-950 border-b border-slate-800">
              {user ? (
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="h-9 w-9 rounded-full bg-amber-400 flex items-center justify-center font-black text-slate-900 text-sm shadow-sm">
                      {user.name.substring(0, 1).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="text-slate-400 text-[10px] uppercase font-mono tracking-wider">MEMBER PROFILE</p>
                      <p className="font-extrabold text-sm text-slate-100 truncate max-w-[150px]">{user.name}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      onLogout();
                      setIsMobileMenuOpen(false);
                    }}
                    className="p-2 border border-slate-800 hover:border-red-500 hover:bg-red-500/10 text-slate-400 hover:text-red-400 rounded-lg transition-colors"
                    title="Logout"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="py-2">
                  <button
                    onClick={() => {
                      onOpenAuth();
                      setIsMobileMenuOpen(false);
                    }}
                    className="w-full py-2.5 bg-amber-400 hover:bg-amber-500 text-slate-900 font-extrabold text-xs tracking-wider uppercase rounded-lg shadow-md transition-all flex items-center justify-center space-x-2"
                  >
                    <User className="w-4 h-4 text-slate-900" />
                    <span>Access Account / Login</span>
                  </button>
                </div>
              )}
            </div>

            {/* Menu Actions navigation links list */}
            <div className="p-4 space-y-4">
              <div>
                <h3 className="text-[10px] font-black uppercase text-amber-500 tracking-wider mb-2 font-mono">My Shortcuts</h3>
                <div className="space-y-1.5">
                  <button
                    onClick={() => {
                      onCategorySelect("All");
                      setIsMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider text-left transition-colors ${
                      activeCategory === 'All' ? 'bg-amber-400 text-slate-950' : 'hover:bg-slate-800 text-slate-200'
                    }`}
                  >
                    <ShoppingBag className="w-4.5 h-4.5" />
                    <span>View Store Catalog</span>
                  </button>

                  <button
                    onClick={() => {
                      onOpenCart();
                      setIsMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-slate-800 text-xs font-bold uppercase tracking-wider text-left text-slate-200 transition-colors"
                  >
                    <span className="flex items-center space-x-3">
                      <ShoppingCart className="w-4.5 h-4.5 text-amber-450" />
                      <span>Shopping Cart</span>
                    </span>
                    {cartCount > 0 && (
                      <span className="bg-amber-505 text-slate-950 font-black text-[9px] px-2 py-0.5 rounded-full">
                        {cartCount} Items
                      </span>
                    )}
                  </button>

                  <button
                    onClick={() => {
                      onOpenWishlist();
                      setIsMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-slate-800 text-xs font-bold uppercase tracking-wider text-left text-slate-200 transition-colors"
                  >
                    <span className="flex items-center space-x-3">
                      <Heart className="w-4.5 h-4.5 text-red-500 fill-red-500" />
                      <span>My Wishlist</span>
                    </span>
                    {wishlistCount > 0 && (
                      <span className="bg-red-500 text-white font-black text-[9px] px-2 py-0.5 rounded-full">
                        {wishlistCount}
                      </span>
                    )}
                  </button>

                  {user && (
                    <button
                      onClick={() => {
                        onOpenOrders();
                        setIsMobileMenuOpen(false);
                      }}
                      className="w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg hover:bg-slate-800 text-xs font-bold uppercase tracking-wider text-left text-slate-200 transition-colors"
                    >
                      <ClipboardList className="w-4.5 h-4.5 text-indigo-400" />
                      <span>Purchased Orders</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Browse Categories Menu list inside drawer */}
              <div>
                <h3 className="text-[10px] font-black uppercase text-amber-500 tracking-wider mb-2 font-mono">Store Categories</h3>
                <div className="grid grid-cols-1 gap-1">
                  {allCategories.map((cat, idx) => {
                    const isSel = activeCategory === cat;
                    const imgUrl = CATEGORY_IMAGES[cat] || "https://images.unsplash.com/photo-1472851294608-062f824d296e?w=80&auto=format&fit=crop&q=70";
                    return (
                      <button
                        key={idx}
                        onClick={() => {
                          onCategorySelect(cat);
                          setIsMobileMenuOpen(false);
                        }}
                        className={`w-full flex items-center space-x-3 p-1.5 pr-3 rounded-lg text-left transition-colors ${
                          isSel ? 'bg-slate-800 text-amber-400 border border-amber-500/20' : 'hover:bg-slate-800/60 text-slate-300'
                        }`}
                      >
                        <img 
                          src={imgUrl} 
                          alt="" 
                          className="w-8 h-8 rounded-full object-cover border border-slate-800/80" 
                        />
                        <span className="text-xs font-bold truncate">{cat}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Information / Trust metrics footer inside mobile drawer */}
              <div className="pt-4 border-t border-slate-800 space-y-2.5 text-[10px] text-slate-400 font-mono">
                <div className="flex items-center space-x-2">
                  <Shield className="w-4 h-4 text-amber-400" />
                  <span>Razorpay Safe Checkouts</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Info className="w-4 h-4 text-blue-400" />
                  <span>Express Dispatch & Live Tracking</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
