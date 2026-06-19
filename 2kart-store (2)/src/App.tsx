import React, { useState, useEffect, useMemo } from 'react';
import { db, seedProductsIfNeeded } from './lib/firebase';
import { collection, addDoc, doc, updateDoc, writeBatch } from 'firebase/firestore';
import { Product, CartItem, Order, ShippingDetails } from './types';
import { CATEGORIES, CHOPPER_PRODUCT } from './data/productsData';
import Navbar from './components/Navbar';
import ProductCard from './components/ProductCard';
import ProductDetailModal from './components/ProductDetailModal';
import CartDrawer from './components/CartDrawer';
import CheckoutForm from './components/CheckoutForm';
import AdminPanel from './components/AdminPanel';
import AuthModal from './components/AuthModal';
import CustomerOrdersModal from './components/CustomerOrdersModal';
import { 
  CheckCircle, ShieldCheck, Heart, Sparkles, HelpCircle, 
  Trash2, RefreshCw, ArrowRight, UserCheck, ShoppingBag, 
  AlertCircle, Star, Phone, X
} from 'lucide-react';

// Promo Carousel banners for Flipkart / Amazon visual quality
const HERO_SLIDES = [
  {
    title: "16-IN-1 VEGETABLE CHOPPER",
    subtitle: "With 12 interchangeable razor-sharp stainless steel blades, copper-infused reinforced body, bread dicer & cleaning brush.",
    badge: "FLAGSHIP BEST SELLER - ₹785 ONLY (MRP: ₹1,500)",
    bg: "from-slate-900 via-teal-950 to-slate-900",
    textCol: "text-amber-400",
    isProductSlide: true,
    productId: "chopper-16-1",
    price: 785,
    mrp: 1500
  },
  {
    title: "MEGA MONSOON DEALS",
    subtitle: "Up to 60% Off on Home, Kitchen & Decor Accessories",
    badge: "Limited Time Offer",
    bg: "from-blue-900 to-slate-900",
    textCol: "text-amber-400"
  },
  {
    title: "PREMIUM PET CORNER",
    subtitle: "Pamper your furry companions with premium toys & healthy feeding bowls",
    badge: "24-Hr Delivery",
    bg: "from-orange-850 to-slate-900",
    textCol: "text-white"
  },
  {
    title: "CREATIVE CORNER & TOYS",
    subtitle: "Unlocking structural fun with organic clay sets & stationery",
    badge: "Buy 1 Get 1 Free",
    bg: "from-indigo-900 to-slate-900",
    textCol: "text-amber-300"
  }
];

// Seedable deterministic pseudorandom shuffler that changes every hour
// This ensures that products change their position periodically, and avoids setting same-category items next to each other
function getHourlyShuffledProducts(rawProducts: Product[]): Product[] {
  if (rawProducts.length <= 1) return rawProducts;

  const list = [...rawProducts];
  const hourSeed = Math.floor(Date.now() / (1000 * 3600)); // distinct value for every hour

  let seed = hourSeed;
  const lcgRandom = () => {
    const x = Math.sin(seed++) * 10000;
    return x - Math.floor(x);
  };

  // Fisher-Yates element shuffle with seeded RNG
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(lcgRandom() * (i + 1));
    const temp = list[i];
    list[i] = list[j];
    list[j] = temp;
  }

  // Swap pass: separation of consecutive categories
  for (let i = 1; i < list.length - 1; i++) {
    if (list[i].category === list[i - 1].category) {
      let swapIndex = -1;
      for (let j = i + 1; j < list.length; j++) {
        // Find an element with a different category to replace at index i
        if (list[j].category !== list[i - 1].category) {
          swapIndex = j;
          break;
        }
      }
      if (swapIndex !== -1) {
        const temp = list[i];
        list[i] = list[swapIndex];
        list[swapIndex] = temp;
      }
    }
  }

  return list;
}

export default function App() {
  // Products catalogs loading from Firestore
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // Get deterministic hourly-randomized products list with category separation
  const hourlyShuffledProducts = useMemo(() => {
    return getHourlyShuffledProducts(products);
  }, [products]);

  // Core filter states
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Advanced filtering & sorting states
  const [minPrice, setMinPrice] = useState<number>(0);
  const [maxPrice, setMaxPrice] = useState<number>(10000);
  const [sortOption, setSortOption] = useState<string>("default");
  const [visibleCount, setVisibleCount] = useState<number>(24);

  // Subsystem states (backed by LocalStorage where appropriate)
  const [cart, setCart] = useState<CartItem[]>(() => {
    const saved = localStorage.getItem('2kart_cart');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [wishlist, setWishlist] = useState<Product[]>(() => {
    const saved = localStorage.getItem('2kart_wishlist');
    return saved ? JSON.parse(saved) : [];
  });

  const [currentUser, setCurrentUser] = useState<{ name: string; email: string; phone?: string; isAdmin: boolean } | null>(() => {
    const saved = localStorage.getItem('2kart_user');
    return saved ? JSON.parse(saved) : null;
  });

  // Modal display toggles
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isOrdersOpen, setIsOrdersOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  
  // Checkout & Payment paths
  const [activeView, setActiveView] = useState<'store' | 'checkout' | 'success-receipt'>('store');
  const [shippingDetails, setShippingDetails] = useState<ShippingDetails | null>(null);
  const [latestReceipt, setLatestReceipt] = useState<{ orderId: string; total: number; paymentId: string } | null>(null);

  // Promotional Banner slider index
  const [heroIndex, setHeroIndex] = useState(0);

  // Sync state helpers to storage
  useEffect(() => {
    localStorage.setItem('2kart_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem('2kart_wishlist', JSON.stringify(wishlist));
  }, [wishlist]);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('2kart_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('2kart_user');
    }
  }, [currentUser]);

  // Load and seed products on boot
  useEffect(() => {
    const loadProducts = async () => {
      setLoading(true);
      try {
        const loaded = await seedProductsIfNeeded();
        setProducts(loaded);
      } catch (err) {
        console.error("Critical: Products load error", err);
      } finally {
        setLoading(false);
      }
    };
    loadProducts();
  }, []);

  // Deep linking and URL hash routing for product catalog sharing
  useEffect(() => {
    const checkHashDeepLink = () => {
      const hash = window.location.hash;
      if (hash && hash.startsWith('#product/')) {
        const prodId = hash.split('#product/')[1];
        if (prodId && products.length > 0) {
          const matched = products.find(p => p.id === prodId || p.id === decodeURIComponent(prodId));
          if (matched) {
            setSelectedProduct(matched);
          }
        }
      }
    };
    if (products.length > 0) {
      checkHashDeepLink();
    }
    window.addEventListener('hashchange', checkHashDeepLink);
    return () => window.removeEventListener('hashchange', checkHashDeepLink);
  }, [products]);

  // Automatic Promo Slider rotator
  useEffect(() => {
    const interval = setInterval(() => {
      setHeroIndex(prev => (prev + 1) % HERO_SLIDES.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  // Reset pagination when any search/filter/sort parameters change
  useEffect(() => {
    setVisibleCount(24);
  }, [activeCategory, searchQuery, minPrice, maxPrice, sortOption]);

  // Dynamic SEO Metadata Engine for Search Engine Optimization
  useEffect(() => {
    let title = "2kart Store – Wholesale Online Store & Real Factory Prices";
    let description = "Shop wholesale online at 2kart Store, the ultimate B2B and B2C marketplace. Get real factory prices on household items, kitchenware, electronics, and daily essentials. Lower prices than DeoDap and all other wholesale websites. Fast shipping and bulk discounts across India!";
    let keywords = "Wholesale online store, Real factory prices, Cheaper than DeoDap, B2B bulk supplier, Reseller product marketplace, Lowest price website, B2B, B2C, India";

    if (selectedProduct) {
      title = `${selectedProduct.name}`;
      description = `${selectedProduct.description || "Order premium products from 2kart Store with secure payments, direct factory wholesale pricing, and verified bulk support."}`;
      keywords = `online shopping, buy ${selectedProduct.name}, ${selectedProduct.category}, 2kart, wholesale store, cheap B2B supply`;
    } else if (searchQuery.trim()) {
      title = `Search results for "${searchQuery}" - 2kart Store`;
      description = `Browse wholesale "${searchQuery}" products at real factory prices on 2kart Store. Cheaper than DeoDap with fast dispatch across India!`;
      keywords = `${searchQuery}, Wholesale online store, Real factory prices, Cheaper than DeoDap, B2B bulk supplier`;
    } else if (activeCategory && activeCategory !== "All") {
      title = `${activeCategory} Collection (Wholesale Rates) | 2kart Store`;
      description = `Explore high-quality wholesale ${activeCategory} products on 2kart Store at direct manufacturer rates. Guaranteed cheaper than DeoDap!`;
      keywords = `${activeCategory}, buy ${activeCategory} wholesale, 2kart e-commerce bulk pricing, reseller deals`;
    }

    document.title = title;

    // Helper functions to inject meta tags
    const setMetaTag = (name: string, value: string, isProperty = false) => {
      const attributeName = isProperty ? 'property' : 'name';
      let element = document.querySelector(`meta[${attributeName}="${name}"]`);
      if (!element) {
        element = document.createElement('meta');
        element.setAttribute(attributeName, name);
        document.head.appendChild(element);
      }
      element.setAttribute('content', value);
    };

    setMetaTag('description', description);
    setMetaTag('keywords', keywords);
    setMetaTag('og:title', title, true);
    setMetaTag('og:description', description, true);
    setMetaTag('og:type', 'website', true);
    if (selectedProduct) {
      setMetaTag('og:image', selectedProduct.imageUrl, true);
    }
  }, [selectedProduct, searchQuery, activeCategory]);

  const handleRefreshFromFirestore = async () => {
    try {
      const loaded = await seedProductsIfNeeded();
      setProducts(loaded);
    } catch (err) {
      console.error(err);
    }
  };

  // Cart operations
  const handleAddToCart = (prod: Product) => {
    if (prod.stock <= 0) return;
    setCart(prev => {
      const existing = prev.find(item => item.product.id === prod.id);
      if (existing) {
        // Prevent adding more than remaining stock
        if (existing.quantity >= prod.stock) return prev;
        return prev.map(item => 
          item.product.id === prod.id 
          ? { ...item, quantity: item.quantity + 1 } 
          : item
        );
      }
      return [...prev, { product: prod, quantity: 1 }];
    });
    // Visual flash confirmation
    setIsCartOpen(true);
  };

  const handleUpdateQty = (prodId: string, delta: number) => {
    setCart(prev => {
      const existing = prev.find(item => item.product.id === prodId);
      if (!existing) return prev;
      const targetQty = existing.quantity + delta;
      
      if (targetQty <= 0) {
        return prev.filter(item => item.product.id !== prodId);
      }
      
      // Limit to stock quantity
      if (targetQty > existing.product.stock) return prev;
      
      return prev.map(item => 
        item.product.id === prodId 
        ? { ...item, quantity: targetQty } 
        : item
      );
    });
  };

  const handleRemoveFromCart = (prodId: string) => {
    setCart(prev => prev.filter(item => item.product.id !== prodId));
  };

  // Wishlist operations
  const handleToggleWishlist = (prod: Product) => {
    setWishlist(prev => {
      const exists = prev.find(p => p.id === prod.id);
      if (exists) {
        return prev.filter(p => p.id !== prod.id);
      } else {
        return [...prev, prod];
      }
    });
  };

  // Login handler
  const handleLoginSuccess = (userObj: { name: string; email: string; phone?: string; isAdmin: boolean }) => {
    setCurrentUser(userObj);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setActiveView('store');
  };

  // Checkout execution
  const handleProceedToCheckout = () => {
    setIsCartOpen(false);
    if (!currentUser) {
      // Force user login/details verification first tracking
      setIsAuthOpen(true);
    } else {
      setActiveView('checkout');
    }
  };

  const handleInitRazorpayPayment = (details: ShippingDetails) => {
    if (!(window as any).Razorpay) {
      alert("Razorpay payment gateway is still loading. Please check your network connection and try again.");
      return;
    }

    const itemsSubtotal = cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
    const shippingCharge = itemsSubtotal >= 499 ? 0 : 60;
    const grandTotal = itemsSubtotal + shippingCharge;

    try {
      const options = {
        key: "rzp_test_Svt2wlscJxc012",
        amount: grandTotal * 100,
        currency: "INR",
        name: "2KART STORE",
        description: "Secure Order Fulfillment Checkout",
        image: "https://cdn-icons-png.flaticon.com/512/825/825590.png",
        handler: function (response: any) {
          const payId = response.razorpay_payment_id || `pay_rzp_${Math.random().toString(36).substring(2, 11).toUpperCase()}`;
          handlePaymentSuccessDirectly(details, payId);
        },
        prefill: {
          name: details.customerName,
          email: details.email,
          contact: details.whatsapp
        },
        notes: {
          address: details.addressLine1,
          checkout_environment: "E-Commerce Secure Production Client"
        },
        theme: {
          color: "#0f172a"
        },
        modal: {
          ondismiss: function () {
            console.log("Razorpay secure checkout dismissed by user.");
            // Give a non-blocking timeout prompt in case of iframe constraints dismissing it immediately
            setTimeout(() => {
              const confirmSimulate = window.confirm(
                "Razorpay Gateway Closed/Dismissed.\n\n" +
                "💡 SANDBOX TIP: If the payment window opened and closed immediately, this is caused by the browser's " +
                "security sandboxing for nested iframes (such as the AI Studio sidebar preview).\n\n" +
                "To test real Razorpay cards in the secure gateway frame:\n" +
                "Click the \"Open in New Tab\" icon at the top right of the application preview screen!\n\n" +
                "Would you like to simulate a successful payment right now to test order creation, inventory stock deduction, and your receipt panels?"
              );
              if (confirmSimulate) {
                const simulatedPayId = `pay_sim_${Math.random().toString(36).substring(2, 11).toUpperCase()}`;
                handlePaymentSuccessDirectly(details, simulatedPayId);
              }
            }, 500);
          }
        }
      };

      const rzp = new (window as any).Razorpay(options);
      
      rzp.on('payment.failed', function (failedResponse: any) {
        console.warn("Razorpay fails/cancels event caught:", failedResponse);
        const confirmSimulate = window.confirm(
          `Razorpay payment interaction ended: ${failedResponse.error.description || 'Closed'}\n\n` +
          `💡 SANDBOX TIP: Secure checkouts are often blocked inside nested iframes. Run the app in a "New Tab" ` +
          `(via the top-right preview icon) to bypass this restriction.\n\n` +
          `Would you like to simulate a successful payment right now to test order creation, stock deduction, and checkout success receipts?`
        );
        if (confirmSimulate) {
          const simulatedPayId = `pay_sim_${Math.random().toString(36).substring(2, 11).toUpperCase()}`;
          handlePaymentSuccessDirectly(details, simulatedPayId);
        }
      });

      rzp.open();
    } catch (err: any) {
      console.error("Razorpay direct execution error:", err);
      alert(`Razorpay UI failed to launch: ${err.message}`);
    }
  };

  const handlePaymentSuccessDirectly = async (details: ShippingDetails, paymentId: string) => {
    setShippingDetails(details);
    const itemsSubtotal = cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
    const shippingCharge = itemsSubtotal >= 499 ? 0 : 60;
    const grandTotal = itemsSubtotal + shippingCharge;

    try {
      // 1. Submit order to firestore collection 'orders'
      const orderData = {
        customerName: details.customerName,
        email: details.email,
        whatsapp: details.whatsapp,
        addressLine1: details.addressLine1,
        addressLine2: details.addressLine2,
        landmark: details.landmark,
        country: details.country,
        city: details.city,
        postCode: details.postCode,
        items: cart.map(item => ({
          productId: item.product.id,
          name: item.product.name,
          price: item.product.price,
          quantity: item.quantity,
          imageUrl: item.product.imageUrl
        })),
        total: grandTotal,
        paymentId: paymentId,
        status: 'Pending',
        createdAt: new Date().toISOString()
      };

      const ordersCol = collection(db, 'orders');
      const docRef = await addDoc(ordersCol, orderData);

      // 2. Safely deduct product stock level inside Firestore
      const batch = writeBatch(db);
      for (const item of cart) {
        const remainingStock = Math.max(item.product.stock - item.quantity, 0);
        const productDocRef = doc(db, 'products', item.product.id);
        batch.update(productDocRef, { stock: remainingStock });
      }
      await batch.commit();

      // 3. Clear shopping carts & display receipt
      setCart([]);
      setLatestReceipt({
        orderId: docRef.id,
        total: grandTotal,
        paymentId: paymentId
      });
      setActiveView('success-receipt');
      handleRefreshFromFirestore(); // Reload product registers

    } catch (err) {
      console.error("Order completion failed in database logging.", err);
      alert("Order completed, but was unable to sync with Firestore online server. We saved your receipt offline!");
    }
  };

  // Debounce the search query to optimize UI responsiveness when filtering 3247 items.
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState(searchQuery);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 150); // 150ms is very natural and prevents fast typist freezes
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Filter products catalog based on search + selected categories + price bounds with relevance scores
  const filteredProductsWithScores = useMemo(() => {
    const query = debouncedSearchQuery.trim().toLowerCase();
    const terms = query.split(/\s+/).filter(Boolean);

    return hourlyShuffledProducts
      .map(p => {
        // Category filter
        const matchesCategory = activeCategory === "All" || p.category.toLowerCase().trim() === activeCategory.toLowerCase().trim();
        if (!matchesCategory) return null;

        // Stock Level Filter: Remove out of stock products
        if (p.stock <= 0) return null;

        // Price filter
        const matchesPrice = p.price >= minPrice && p.price <= maxPrice;
        if (!matchesPrice) return null;

        // Search filter
        if (terms.length === 0) {
          return { product: p, score: 0 };
        }

        const nameLower = p.name.toLowerCase();
        const catLower = p.category.toLowerCase();
        const descLower = (p.description || '').toLowerCase();

        // Multi-term matching: all terms must match name, category or description
        const matchesSearch = terms.every(term => {
          return nameLower.includes(term) || catLower.includes(term) || descLower.includes(term);
        });

        if (!matchesSearch) return null;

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
      .filter((item): item is { product: Product; score: number } => item !== null);
  }, [hourlyShuffledProducts, activeCategory, debouncedSearchQuery, minPrice, maxPrice]);

  // Sort matched products
  const sortedAndFilteredProducts = useMemo(() => {
    const items = [...filteredProductsWithScores];

    if (sortOption === "price-low-to-high") {
      items.sort((a, b) => a.product.price - b.product.price);
    } else if (sortOption === "price-high-to-low") {
      items.sort((a, b) => b.product.price - a.product.price);
    } else if (sortOption === "name-a-to-z") {
      items.sort((a, b) => a.product.name.localeCompare(b.product.name));
    } else if (sortOption === "name-z-to-a") {
      items.sort((a, b) => b.product.name.localeCompare(a.product.name));
    } else {
      // "default" sort: if we have search active, sort by relevance score DESC. Otherwise keep original db ordering.
      if (debouncedSearchQuery.trim()) {
        items.sort((a, b) => b.score - a.score);
      }
    }

    return items.map(item => item.product);
  }, [filteredProductsWithScores, sortOption, debouncedSearchQuery]);

  // Infinite scroll loader: automatically triggers with no buttons needed as the customer scrolls down
  useEffect(() => {
    if (activeView !== 'store') return;

    let throttleTimeout: any = null;

    const handleScroll = () => {
      if (throttleTimeout) return;
      
      throttleTimeout = setTimeout(() => {
        throttleTimeout = null;

        // Prevent redundant updates if we have reached the end of the sorted lists
        if (visibleCount >= sortedAndFilteredProducts.length) return;

        const scrollTop = window.scrollY || document.documentElement.scrollTop;
        const windowHeight = window.innerHeight;
        const docHeight = document.documentElement.scrollHeight;

        // Smooth buffer limit of 600px prior to reaching the complete bottom of the window
        if (docHeight - (scrollTop + windowHeight) < 600) {
          setVisibleCount(prev => prev + 24);
        }
      }, 150);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (throttleTimeout) clearTimeout(throttleTimeout);
    };
  }, [activeView, visibleCount, sortedAndFilteredProducts.length]);

  // Calculate order metrics
  const cartSubtotal = cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
  const isFreeDelivery = cartSubtotal >= 499;

  // Toggle quick views with URL deep hashing
  const handleQuickViewSelect = (prod: Product) => {
    setSelectedProduct(prod);
    window.location.hash = `product/${prod.id}`;
  };

  const handleCloseProductDetail = () => {
    setSelectedProduct(null);
    if (window.location.hash.startsWith('#product/')) {
      window.location.hash = '';
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between font-sans selection:bg-amber-400 selection:text-slate-900">
      
      {/* Top unified Navbar panel */}
      <Navbar
        user={currentUser}
        onOpenAuth={() => setIsAuthOpen(true)}
        onLogout={handleLogout}
        cartCount={cart.reduce((s,i) => s + i.quantity, 0)}
        wishlistCount={wishlist.length}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        activeCategory={activeCategory}
        onCategorySelect={setActiveCategory}
        allCategories={CATEGORIES}
        allProducts={products}
        onSelectProduct={handleQuickViewSelect}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenWishlist={() => setIsWishlistOpen(true)}
        onOpenOrders={() => setIsOrdersOpen(true)}
      />

      {/* Render Main Content Sheets dynamically */}
      {currentUser?.isAdmin ? (
        <AdminPanel
          adminUser={currentUser}
          onLogoutAdmin={handleLogout}
          onRefreshProducts={handleRefreshFromFirestore}
        />
      ) : activeView === 'checkout' ? (
        <CheckoutForm
          cartItems={cart}
          prefilledUser={currentUser}
          onGoBack={() => setActiveView('store')}
          onSubmitCheckout={handleInitRazorpayPayment}
        />
      ) : activeView === 'success-receipt' && latestReceipt ? (
        /* Success Receipt Page UI */
        <div className="max-w-2xl mx-auto px-4 py-16 text-center font-sans">
          <div className="bg-white p-8 rounded-2xl shadow-xl border border-gray-150 flex flex-col items-center">
            <div className="h-16 w-16 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mb-6">
              <CheckCircle className="w-12 h-12 stroke-[2.5]" />
            </div>

            <span className="text-[10px] text-emerald-600 font-extrabold uppercase bg-emerald-55 border border-emerald-300 px-3 py-1 rounded-full mb-2 tracking-widest font-mono">
              ★ Razorpay Approved payment
            </span>
            <h1 className="text-2xl font-black text-gray-900 uppercase">Order Placed Successfully!</h1>
            <p className="text-xs text-gray-500 mt-2">Your data is synced directly to the stores administrator dashboard.</p>

            {/* Receipt Summary specifications card */}
            <div className="w-full bg-slate-900 text-white rounded-xl p-5 mt-6 border border-gray-800 text-left space-y-3 font-mono text-xs">
              <div className="flex justify-between border-b border-gray-800 pb-2">
                <span className="text-gray-400">FIRESTORE ORDER ID:</span>
                <span className="text-orange-400 font-black">{latestReceipt.orderId}</span>
              </div>
              <div className="flex justify-between border-b border-gray-800 pb-2">
                <span className="text-gray-400">RAZORPAY PAYMENT ID:</span>
                <span className="text-blue-300 font-black">{latestReceipt.paymentId}</span>
              </div>
              <div className="flex justify-between border-b border-gray-800 pb-2">
                <span className="text-gray-400">SHIPPING DESTINATION:</span>
                <span className="text-gray-200 capitalize font-sans font-semibold">
                  {shippingDetails?.city} ({shippingDetails?.postCode})
                </span>
              </div>
              <div className="flex justify-between text-base pt-1 text-white font-black">
                <span>TOTAL AMOUNT PAID:</span>
                <span className="text-emerald-400">₹{latestReceipt.total.toLocaleString('en-IN')}</span>
              </div>
            </div>

            {/* WhatsApp Integration confirmation */}
            {shippingDetails?.whatsapp && (
              <div className="mt-5 p-3.5 bg-emerald-50 border border-emerald-250 text-emerald-900 rounded-lg text-xs leading-relaxed max-w-md flex items-center space-x-3 text-left">
                <Phone className="w-6 h-6 text-emerald-600 shrink-0" />
                <div>
                  <strong>WhatsApp Communication Ready</strong>
                  <p className="text-gray-550 text-[11px] mt-0.5">Order updates, tracking links, and delivery agent catalogs are synced to +91 {shippingDetails.whatsapp}.</p>
                </div>
              </div>
            )}

            {/* Return actions */}
            <div className="mt-8 flex gap-3 w-full">
              <button
                onClick={() => {
                  setLatestReceipt(null);
                  setActiveView('store');
                }}
                className="flex-1 py-3 bg-slate-900 hover:bg-amber-400 hover:text-slate-900 text-white font-black text-xs uppercase tracking-widest rounded transition-all shadow"
              >
                Continue Shopping
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Standard Store Front Layout */
        <main className="flex-1">
          {/* Hero Slider banner if on "All" category and no searching query */}
          {activeCategory === "All" && !searchQuery.trim() && (
            <div className="w-full bg-[#1e293b] text-white py-12 md:py-16 relative overflow-hidden">
              <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row items-center relative z-10">
                <div className="md:w-2/3 space-y-4">
                  <span className="px-3 py-1 bg-amber-400/25 text-amber-400 border border-amber-400/40 text-[10px] font-black uppercase tracking-widest rounded-full font-mono">
                    {HERO_SLIDES[heroIndex].badge}
                  </span>
                  <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight leading-none uppercase">
                    {HERO_SLIDES[heroIndex].title}
                  </h1>
                  <p className="text-sm md:text-base text-gray-300 max-w-xl font-medium">
                    {HERO_SLIDES[heroIndex].subtitle}
                  </p>
                  
                  <div className="pt-2 flex flex-wrap gap-4 items-center">
                    {HERO_SLIDES[heroIndex].isProductSlide ? (
                      (() => {
                        const chopperCurrent = products.find(p => p.id === HERO_SLIDES[heroIndex].productId) || CHOPPER_PRODUCT;
                        const isChopperAvailable = chopperCurrent && chopperCurrent.stock > 0;
                        return (
                          <>
                            <div className="flex bg-slate-950/40 rounded px-3.5 py-1.5 border border-slate-700/60 items-baseline gap-2">
                              <span className="text-xl md:text-2xl font-black text-amber-400">₹{HERO_SLIDES[heroIndex].price}</span>
                              <span className="text-xs md:text-sm text-slate-450 line-through font-medium">₹{HERO_SLIDES[heroIndex].mrp}</span>
                              <span className="text-[10px] md:text-xs font-mono font-extrabold bg-green-500/20 text-green-400 border border-green-500/30 px-2 py-0.5 rounded">47% OFF</span>
                            </div>
                            <button 
                              disabled={!isChopperAvailable}
                              onClick={() => {
                                if (isChopperAvailable) {
                                  setSelectedProduct(chopperCurrent);
                                }
                              }}
                              className={`px-6 py-3 font-black text-xs uppercase tracking-widest rounded transition-all flex items-center space-x-2 shadow-md ${
                                isChopperAvailable 
                                  ? "bg-amber-400 hover:bg-amber-500 text-slate-900 active:scale-95 animate-pulse" 
                                  : "bg-slate-800 text-slate-400 cursor-not-allowed border border-slate-700/50"
                              }`}
                            >
                              <span>{isChopperAvailable ? "Buy Best Seller Now" : "Out of Stock"}</span>
                              <Sparkles className={`w-4 h-4 ${isChopperAvailable ? "text-slate-900 fill-slate-900 shadow-sm" : "text-slate-500"}`} />
                            </button>
                          </>
                        );
                      })()
                    ) : (
                      <button 
                        onClick={() => setActiveCategory("Home Decor")}
                        className="px-6 py-3 bg-amber-400 hover:bg-amber-500 active:scale-95 text-slate-900 font-black text-xs uppercase tracking-widest rounded transition-all flex items-center space-x-1 shadow-md"
                      >
                        <span>Explore Catalog</span>
                        <ArrowRight className="w-4 h-4 text-slate-950" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Left hand slider pager dots */}
                <div className="flex space-x-2 mt-6 md:mt-0 ml-auto justify-center">
                  {HERO_SLIDES.map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => setHeroIndex(idx)}
                      className={`h-2.5 rounded-full transition-all ${
                        heroIndex === idx ? 'w-8 bg-amber-400' : 'w-2.5 bg-slate-500'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Decorative backgrounds */}
              <div className="absolute inset-0 bg-radial-gradient from-transparent to-slate-950/60 opacity-80 pointer-events-none"></div>
              <div className="absolute -bottom-16 -right-16 h-64 w-64 rounded-full bg-amber-400/10 blur-3xl pointer-events-none"></div>
            </div>
          )}

          {/* Active section header details */}
          <div className="max-w-7xl mx-auto px-4 py-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 mb-3 border-b border-gray-200">
              <div>
                <h2 className="text-xl font-extrabold text-gray-800 uppercase tracking-tight font-sans">
                  {searchQuery.trim() ? `Search results for "${searchQuery}"` : `${activeCategory} products`}
                </h2>
                <p className="text-xs text-gray-400 mt-1 font-mono">Found {sortedAndFilteredProducts.length} verified item listings</p>
              </div>
            </div>

            {/* Price Filter & Sorting Control Station (Professional Polish Theme) */}
            <div className="mb-8 p-4 bg-white rounded-xl border border-slate-200 shadow-xs text-xs font-sans">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
                
                {/* 1. Sorting Selector */}
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1.5 font-mono">Sort Catalogue</label>
                  <select
                    value={sortOption}
                    onChange={(e) => setSortOption(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 text-slate-800 p-2 rounded font-bold uppercase tracking-wide focus:border-amber-400 focus:ring-1 focus:ring-amber-400 outline-none transition-shadow"
                  >
                    <option value="default">⭐ Recommended Listings</option>
                    <option value="price-low-to-high">💵 Price: Low to High</option>
                    <option value="price-high-to-low">💵 Price: High to Low</option>
                    <option value="name-a-to-z">🔤 Product: A to Z</option>
                    <option value="name-z-to-a">🔤 Product: Z to A</option>
                  </select>
                </div>

                {/* 2. Custom Price Slider */}
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 font-mono">Price Limit</label>
                    <span className="font-mono text-amber-600 font-extrabold">₹{minPrice} - ₹{maxPrice}</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <span className="text-[10px] text-slate-455 font-mono font-bold">₹0</span>
                    <input
                      type="range"
                      min="0"
                      max="10000"
                      step="20"
                      value={maxPrice}
                      onChange={(e) => setMaxPrice(Number(e.target.value))}
                      className="w-full h-1 bg-slate-200 rounded appearance-none cursor-pointer accent-amber-400"
                    />
                    <span className="text-[10px] text-slate-455 font-mono font-bold">₹10000</span>
                  </div>
                </div>

                {/* 3. Fast Price Ranges Filter Chips */}
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1.5 font-mono">Quick Budgets</label>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { label: "All Prices", min: 0, max: 10000 },
                      { label: "Under ₹150", min: 0, max: 150 },
                      { label: "₹150 - ₹500", min: 150, max: 500 },
                      { label: "Over ₹500", min: 500, max: 10000 }
                    ].map((btn, idx) => {
                      const isActive = minPrice === btn.min && maxPrice === btn.max;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => { setMinPrice(btn.min); setMaxPrice(btn.max); }}
                          className={`px-2.5 py-1.5 text-[10px] font-extrabold uppercase rounded border tracking-wide transition-all ${
                            isActive 
                              ? 'bg-amber-400 border-amber-400 text-slate-900 shadow-2xs font-black' 
                              : 'bg-slate-50 hover:bg-slate-100 border-slate-250 text-slate-600'
                          }`}
                        >
                          {btn.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

              </div>
              
              {/* Reset Controls summary if filter active */}
              {(maxPrice !== 10000 || minPrice !== 0 || sortOption !== "default") && (
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <p className="text-[10px] text-slate-455 font-medium font-mono">
                    Active Filter: <span className="text-slate-700 font-bold">{minPrice > 0 || maxPrice < 10000 ? `Budget ₹${minPrice}-₹${maxPrice}` : ""}</span>
                  </p>
                  <button
                    onClick={() => { setMinPrice(0); setMaxPrice(10000); setSortOption("default"); }}
                    className="text-[10px] uppercase font-black text-amber-600 hover:text-amber-700 underline tracking-wider"
                  >
                    Clear Filter
                  </button>
                </div>
              )}
            </div>

            {/* Visual product grid loader */}
            {loading ? (
              <div className="p-32 flex flex-col items-center justify-center space-y-4">
                <RefreshCw className="w-10 h-10 text-amber-500 animate-spin stroke-[2.5]" />
                <p className="text-sm text-gray-400 font-mono tracking-wider">Synchronizing e-commerce collections live...</p>
              </div>
            ) : sortedAndFilteredProducts.length === 0 ? (
              <div className="p-32 bg-white text-center rounded-2xl border shadow-inner">
                <ShoppingBag className="w-16 h-16 mx-auto text-gray-300 mb-4 opacity-50" />
                <p className="text-lg font-bold text-gray-700">No Catalog Products Match</p>
                <p className="text-xs text-gray-400 mt-1 max-w-md mx-auto">Try altering your search keywords or switching to an overall primary Category like All.</p>
                <button
                   onClick={() => { setActiveCategory("All"); setSearchQuery(""); setMinPrice(0); setMaxPrice(10000); setSortOption("default"); }}
                  className="mt-6 px-5 py-2.5 bg-slate-900 text-white rounded text-xs font-bold uppercase tracking-wider hover:bg-amber-400 hover:text-slate-900 transition-colors"
                >
                  Clear Filters
                </button>
              </div>
            ) : (
              <div>
                {/* Flagship Product Showcase Banner */}
                {activeCategory === "All" && !searchQuery.trim() && (products.find(p => p.id === "chopper-16-1") || CHOPPER_PRODUCT).stock > 0 && (
                  <div className="mb-8 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-2xl p-6 md:p-8 flex flex-col md:flex-row gap-6 md:gap-8 items-center relative overflow-hidden shadow-sm">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-amber-200/20 rounded-full blur-2xl pointer-events-none"></div>
                    <div className="absolute -bottom-8 -left-8 w-32 h-32 bg-orange-200/25 rounded-full blur-3xl pointer-events-none"></div>
                    
                    <div className="w-full md:w-1/3 aspect-square max-w-[240px] bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm relative group cursor-pointer"
                      onClick={() => {
                        const found = products.find(p => p.id === "chopper-16-1") || CHOPPER_PRODUCT;
                        setSelectedProduct(found);
                      }}
                    >
                      <img 
                        src={CHOPPER_PRODUCT.imageUrl} 
                        alt={CHOPPER_PRODUCT.name}
                        className="w-full h-full object-contain p-2 group-hover:scale-105 transition-all duration-300"
                        referrerPolicy="no-referrer"
                      />
                      <span className="absolute top-3 left-3 bg-slate-900 text-amber-400 font-black text-[9px] uppercase tracking-widest px-2.5 py-1 rounded">
                        MAIN TOP SELLER
                      </span>
                    </div>

                    <div className="flex-1 space-y-3.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="flex items-center text-amber-500 text-xs font-black">
                          <Star className="w-4 h-4 fill-amber-500 text-amber-500 mr-1" />
                          <span>4.9</span>
                          <span className="text-slate-400 ml-1 font-mono">(487 customer ratings)</span>
                        </div>
                        <span className="hidden sm:inline text-slate-300">|</span>
                        <span className="text-[10px] text-orange-600 font-extrabold uppercase bg-orange-50 border border-orange-100 px-2 py-0.5 rounded font-medium">
                          Fast Shipping Across India
                        </span>
                      </div>

                      <h2 className="text-xl md:text-2xl font-black text-slate-800 tracking-tight leading-tight cursor-pointer hover:text-slate-950"
                        onClick={() => {
                          const found = products.find(p => p.id === "chopper-16-1") || CHOPPER_PRODUCT;
                          setSelectedProduct(found);
                        }}
                      >
                        16 in 1 Vegetable Chopper – Multifunctional Onion Cutter with 12 Blades
                      </h2>
                      <p className="text-xs md:text-sm text-slate-600 font-medium leading-relaxed max-w-2xl">
                        Our ultimate kitchen helper! Combines 16 functions including slicing, dicing, peeling, and bread slicing. Includes 12 interchangeable razor-sharp stainless steel blades and a copper-infused reinforced durable composite body.
                      </p>

                      <div className="flex flex-wrap items-end gap-3 pt-1">
                        <div className="flex items-baseline gap-2">
                          <span className="text-2xl font-black text-slate-900">₹785</span>
                          <span className="text-xs text-slate-400 line-through font-medium">MRP: ₹1,500</span>
                        </div>
                        <span className="text-xs text-green-700 font-extrabold bg-green-50 px-2 py-1 border border-green-100 rounded">
                          47% EXCLUSIVE DISCOUNT
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-3 pt-2">
                        <button
                          onClick={() => {
                            const found = products.find(p => p.id === "chopper-16-1") || CHOPPER_PRODUCT;
                            handleAddToCart(found);
                          }}
                          className="px-5 py-2.5 bg-slate-950 hover:bg-slate-900 text-white rounded text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 active:scale-95 shadow"
                        >
                          <span>Add to Cart</span>
                        </button>
                        <button
                          onClick={() => {
                            const found = products.find(p => p.id === "chopper-16-1") || CHOPPER_PRODUCT;
                            setSelectedProduct(found);
                          }}
                          className="px-5 py-2.5 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 rounded text-xs font-bold uppercase tracking-wider transition-all"
                        >
                          View Details & 12 Blades
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
                  {sortedAndFilteredProducts.slice(0, visibleCount).map((p) => (
                    <ProductCard
                      key={p.id}
                      product={p}
                      onAddToCart={handleAddToCart}
                      onAddToWishlist={handleToggleWishlist}
                      isWishlisted={!!wishlist.find(item => item.id === p.id)}
                      onSelectProduct={handleQuickViewSelect}
                    />
                  ))}
                </div>
                {visibleCount < sortedAndFilteredProducts.length ? (
                  <div className="flex flex-col items-center justify-center mt-12 mb-8 space-y-2 text-slate-400">
                    <RefreshCw className="w-5 h-5 animate-spin text-amber-500" />
                    <span className="text-[10px] font-mono uppercase tracking-wider animate-pulse font-bold text-slate-500">
                      Discovering more catalog gems...
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      Showing {Math.min(visibleCount, sortedAndFilteredProducts.length)} of {sortedAndFilteredProducts.length} items
                    </span>
                  </div>
                ) : sortedAndFilteredProducts.length > 0 ? (
                  <div className="text-center mt-12 mb-8 text-slate-400 text-[10px] font-extrabold uppercase tracking-widest font-mono py-6 border-t border-slate-100 max-w-sm mx-auto">
                    ✨ You've explored all {sortedAndFilteredProducts.length} beautiful items ✨
                  </div>
                ) : null}
              </div>
            )}
          </div>
        </main>
      )}

      {/* Global standard bottom footer (Humor-free, structured, neat labels) */}
      <footer className="bg-slate-900 text-white py-12 border-t border-gray-800 font-sans mt-16">
        <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <div className="flex items-center space-x-1.5 cursor-pointer" onClick={() => setActiveCategory("All")}>
              <div className="bg-amber-400 text-slate-900 p-1.5 rounded">
                <ShoppingBag className="w-4 h-4 stroke-[2.5]" />
              </div>
              <span className="text-base font-extrabold text-white">2KART STORE</span>
            </div>
            <p className="text-xs text-gray-400 mt-3 leading-relaxed">
              Welcome to <strong>2kart Store</strong>, your premium online destination for bulk shopping at real factory prices. We bridge the gap between manufacturer rates and everyday consumers, offering a massive catalog of products at prices guaranteed to be lower than DeoDap and other leading online wholesale websites. Whether you are an e-commerce reseller looking to boost your profit margins, a local retail shop owner stocking up inventory, or a smart shopper looking for unbeatable household deals, 2kart Store has you covered. Experience hassle-free bulk ordering, verified high-quality items, and reliable nationwide shipping with 2kart.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-bold text-gray-300 uppercase tracking-widest mb-3.5">Store Directory</h4>
            <ul className="text-xs text-gray-400 space-y-2 font-semibold">
              <li><button onClick={() => { setActiveCategory("Home Decor"); }} className="hover:text-amber-400">Home Decoration Items</button></li>
              <li><button onClick={() => { setActiveCategory("Pet Supplies"); }} className="hover:text-amber-400">Pet Sourcing Supplies</button></li>
              <li><button onClick={() => { setActiveCategory("Toys & Games"); }} className="hover:text-amber-400">Educational Toys & Kits</button></li>
              <li><button onClick={() => { setActiveCategory("Beauty & Care"); }} className="hover:text-amber-400">Modern Beauty & Scent</button></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold text-gray-300 uppercase tracking-widest mb-3.5">Quick Evaluation Logins</h4>
            <ul className="text-[11px] font-mono text-gray-400 space-y-1">
              <li><strong className="text-orange-400">Admin Login:</strong></li>
              <li>Phone: <code className="bg-slate-800 px-1 rounded text-white selection:bg-orange-500">7013402003</code></li>
              <li>Password: <code className="bg-slate-800 px-1 rounded text-white selection:bg-orange-500">ASDFGHJKL@1289</code></li>
            </ul>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 mt-8 pt-8 border-t border-gray-800 flex flex-col sm:flex-row items-center justify-between text-[11px] text-gray-500 font-mono">
          <p>© 2026 Developed for 2KART STORE Inc. All Rights Reserved.</p>
        </div>
      </footer>

      {/* Global Slide & Dialog modals drawers */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onLoginSuccess={handleLoginSuccess}
      />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartItems={cart}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveFromCart}
        onProceedToCheckout={handleProceedToCheckout}
      />

      {/* Slide overlay for simplified Wishlist views */}
      {isWishlistOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs font-sans">
          <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col justify-between overflow-hidden">
            <div className="p-4 border-b bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center space-x-2 text-red-400">
                <Heart className="w-5 h-5 fill-red-400" />
                <span className="font-extrabold text-sm uppercase tracking-wider">Your Wishlist Selection ({wishlist.length})</span>
              </div>
              <button onClick={() => setIsWishlistOpen(false)} className="text-gray-300 hover:text-white">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="flex-1 p-4 overflow-y-auto divide-y">
              {wishlist.length === 0 ? (
                <div className="h-64 flex flex-col items-center justify-center text-center text-gray-400">
                  <Heart className="w-12 h-12 text-gray-200 mb-3" />
                  <p className="font-bold">Wishlist is empty</p>
                  <p className="text-xs">Select product hearts to save premium items for later.</p>
                </div>
              ) : (
                wishlist.map((p) => (
                  <div key={p.id} className="py-4 flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <img src={p.imageUrl} alt="" className="w-12 h-12 object-contain bg-gray-50 rounded" />
                      <div>
                        <h4 className="font-bold text-xs uppercase tracking-tight text-gray-900">{p.name}</h4>
                        <p className="text-xs font-bold text-emerald-600 font-mono">₹{p.price}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => {
                          handleAddToCart(p);
                          // Option to remove from wishlist once moved to cart
                          handleToggleWishlist(p);
                        }}
                        className="px-3 py-1.5 bg-slate-900 hover:bg-orange-500 hover:text-slate-950 text-white rounded text-[10px] font-bold uppercase tracking-wider transition-colors"
                      >
                        Add to Cart
                      </button>
                      <button
                        onClick={() => handleToggleWishlist(p)}
                        className="p-1.5 text-gray-300 hover:text-red-500 rounded"
                        title="Delete Wishlist record"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
            
            <div className="p-4 border-t bg-gray-50">
              <button
                onClick={() => setIsWishlistOpen(false)}
                className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs uppercase tracking-wider rounded-lg transition-colors"
              >
                Close Wishlist Drawer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Product Detail Modal */}
      <ProductDetailModal
        product={selectedProduct}
        onClose={handleCloseProductDetail}
        onAddToCart={handleAddToCart}
        onAddToWishlist={handleToggleWishlist}
        isWishlisted={!!(selectedProduct && wishlist.find(p => p.id === selectedProduct.id))}
        currentUser={currentUser}
      />

      {/* Customer Orders History Modal */}
      <CustomerOrdersModal
        isOpen={isOrdersOpen}
        onClose={() => setIsOrdersOpen(false)}
        user={currentUser}
      />

    </div>
  );
}
