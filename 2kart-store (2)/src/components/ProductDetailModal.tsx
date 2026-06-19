import React, { useState, useEffect } from 'react';
import { Product, Review } from '../types';
import { 
  ShoppingCart, Heart, Star, ShieldAlert, BadgeCheck, 
  Truck, Scale, X, Share2, Send, Clock, User 
} from 'lucide-react';
import { collection, query, where, getDocs, addDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (p: Product) => void;
  onAddToWishlist: (p: Product) => void;
  isWishlisted: boolean;
  currentUser: { name: string; email: string; phone?: string; isAdmin: boolean } | null;
}

export default function ProductDetailModal({
  product,
  onClose,
  onAddToCart,
  onAddToWishlist,
  isWishlisted,
  currentUser
}: ProductDetailModalProps) {
  // Core Reviews State
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [activeImage, setActiveImage] = useState<string>('');

  useEffect(() => {
    if (product) {
      setActiveImage(product.imageUrl || '');
    }
  }, [product]);

  // Form State
  const [reviewName, setReviewName] = useState('');
  const [reviewEmail, setReviewEmail] = useState('');
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewSuccess, setReviewSuccess] = useState(false);
  const [reviewError, setReviewError] = useState('');

  // Prefill name and load reviews
  useEffect(() => {
    if (currentUser) {
      setReviewName(currentUser.name);
      setReviewEmail(currentUser.email);
    } else {
      setReviewName('');
      setReviewEmail('');
    }
    setReviewRating(5);
    setReviewComment('');
    setReviewSuccess(false);
    setReviewError('');

    if (product) {
      fetchApprovedReviews(product.id);
    }
  }, [product, currentUser]);

  if (!product) return null;

  // Consistent discount rendering
  const retailPrice = product.mrp || Math.floor(product.price * 1.4);
  const discountPct = Math.round(((retailPrice - product.price) / retailPrice) * 100);

  const fetchApprovedReviews = async (prodId: string) => {
    setLoadingReviews(true);
    try {
      const q = query(
        collection(db, 'reviews'),
        where('productId', '==', prodId),
        where('status', '==', 'approved')
      );
      const snap = await getDocs(q);
      const list: Review[] = [];
      snap.forEach(d => {
        list.push({ id: d.id, ...d.data() } as Review);
      });
      // Sort reviews descending
      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setReviews(list);
    } catch (err) {
      console.error("Error loaded product reviews: ", err);
    } finally {
      setLoadingReviews(false);
    }
  };

  const handleShareLink = () => {
    const deepLink = `${window.location.origin}${window.location.pathname}#product/${product.id}`;
    navigator.clipboard.writeText(deepLink);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewName.trim()) {
      setReviewError('Name is a required field.');
      return;
    }
    if (!reviewComment.trim()) {
      setReviewError('Please share your feedback text comment.');
      return;
    }

    setSubmittingReview(true);
    setReviewError('');
    try {
      const newReview = {
        productId: product.id,
        userName: reviewName.trim(),
        userEmail: reviewEmail.trim(),
        rating: reviewRating,
        comment: reviewComment.trim(),
        status: 'pending', // Starts as pending for manual admin moderation
        createdAt: new Date().toISOString()
      };

      await addDoc(collection(db, 'reviews'), newReview);
      setReviewSuccess(true);
      setReviewComment('');
    } catch (err) {
      console.error("Failed to post product review:", err);
      setReviewError('Fail to sync review to Firestore. Try checking connections.');
    } finally {
      setSubmittingReview(false);
    }
  };

  // Compute local averages blending seeded ratings counts + client verified reviews
  const reviewSum = reviews.reduce((s, r) => s + r.rating, 0);
  const reviewsCount = reviews.length;
  
  // Base seeded details
  const seededRatingStars = 4 + (Number(product.id) % 10) / 10;
  const seededRatingCount = 80 + (Number(product.id) * 3) % 900;

  // blended stats
  const blendedRatingCount = seededRatingCount + reviewsCount;
  const blendedRatingAverage = reviewsCount > 0 
    ? ((seededRatingStars * seededRatingCount) + reviewSum) / blendedRatingCount 
    : seededRatingStars;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white rounded shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Banner strip */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-amber-400 z-10"></div>
        
        {/* Navigation Action bar */}
        <div className="absolute top-3 right-3 flex items-center space-x-2 z-20">
          <button
            onClick={handleShareLink}
            className="p-1.5 bg-slate-100 rounded text-slate-600 hover:text-amber-650 hover:bg-slate-200 transition-colors flex items-center space-x-1 text-[10px] font-black uppercase tracking-wider"
            title="Copy Product Link"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>{copiedLink ? "Copied!" : "Share Link"}</span>
          </button>
          <button
            onClick={onClose}
            className="p-1.5 bg-slate-100 rounded text-slate-600 hover:text-slate-800 hover:bg-slate-200 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Container Body */}
        <div className="flex-1 overflow-y-auto mt-11 p-1">
          
          <div className="flex flex-col md:flex-row">
            {/* Left Side: Product Image Display */}
            <div className="md:w-1/2 p-6 flex flex-col items-center justify-center relative bg-slate-50 border-b md:border-b-0 md:border-r border-slate-100">
              <div className="w-full h-56 flex items-center justify-center mb-2">
                <img
                  src={activeImage || product.imageUrl}
                  alt={product.name}
                  referrerPolicy="no-referrer"
                  className="max-h-56 object-contain mix-blend-multiply drop-shadow"
                />
              </div>
              {!product.images && (
                <span className="mt-4 text-[9px] text-slate-400 font-mono text-center block">Image catalog reference: {product.image_file}</span>
              )}

              {product.images && product.images.length > 0 && (
                <div className="mt-4 w-full">
                  <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-2 text-center">
                    Side-by-Side 16-in-1 Images ({product.images.length})
                  </p>
                  <div className="grid grid-cols-3 gap-1.5 justify-center">
                    {product.images.map((imgUrl, idx) => (
                      <button
                        key={idx}
                        onClick={() => setActiveImage(imgUrl)}
                        className={`aspect-square bg-white rounded border overflow-hidden p-1 transition-all hover:scale-105 active:scale-95 flex items-center justify-center ${
                          activeImage === imgUrl 
                            ? 'border-amber-400 ring-2 ring-amber-400' 
                            : 'border-slate-200 opacity-85 hover:opacity-100'
                        }`}
                      >
                        <img 
                          src={imgUrl} 
                          alt="Detail view" 
                          referrerPolicy="no-referrer"
                          className="max-h-full max-w-full object-contain"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right Side: Information Panels */}
            <div className="md:w-1/2 p-6 flex flex-col justify-between">
              <div>
                {/* Category Node */}
                <span className="px-2 py-0.5 bg-slate-900 text-white text-[10px] font-black rounded uppercase tracking-wider font-mono">
                  {product.category}
                </span>

                {/* Product Title */}
                <h2 className="text-sm font-black text-slate-900 uppercase tracking-tight mt-3 mb-2 leading-tight">
                  {product.name}
                </h2>

                {/* Blended Star Ratings */}
                <div className="flex items-center space-x-1.5 mb-4">
                  <div className="flex text-amber-400">
                    <Star className="w-4 h-4 fill-amber-400 stroke-none" />
                  </div>
                  <span className="text-xs font-bold text-slate-700 font-mono">{blendedRatingAverage.toFixed(1)} / 5.0</span>
                  <span className="text-[11px] text-slate-400 font-medium">({blendedRatingCount} reviews)</span>
                </div>

                {/* Price section */}
                <div className="p-3 bg-slate-50 rounded border border-slate-200 mb-4">
                  <div className="flex items-baseline space-x-2">
                    <span className="text-2xl font-black text-slate-900 font-sans">₹{product.price}</span>
                    <span className="text-xs text-slate-400 line-through">₹{retailPrice}</span>
                    <span className="text-[10px] text-green-700 font-extrabold bg-green-50 px-1.5 py-0.5 rounded border border-green-100 uppercase">
                      ★ Save {discountPct}% OFF
                    </span>
                  </div>
                  <p className="text-[9px] text-slate-400 mt-1 font-semibold">Inclusive of all local GST tax & custom sourcing.</p>
                </div>

                {/* Description list */}
                <div className="space-y-3 mb-6">
                  <p className="text-xs text-slate-600 leading-relaxed font-medium whitespace-pre-line">
                    {product.description}
                  </p>

                  {/* Attributes block */}
                  <div className="grid grid-cols-2 gap-2 pt-2.5 border-t border-slate-100 text-[10px] text-slate-500 font-bold uppercase tracking-wider font-sans">
                    <div className="flex items-center space-x-1">
                      <BadgeCheck className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                      <span>100% Genuine pack</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <Truck className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span>Quick Delivery</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <Scale className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                      <span>Secure Sourcing</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <ShieldAlert className="w-3.5 h-3.5 text-green-600 shrink-0" />
                      <span>7 Days Replacement</span>
                    </div>
                  </div>

                  {/* Direct Manufacturer/Seller Card */}
                  <div className="mt-4 p-3 bg-gradient-to-r from-slate-950 to-slate-800 text-white rounded-lg border border-slate-800 shadow-sm flex flex-col font-sans">
                    <div className="flex items-center space-x-2 mb-1.5">
                      <div className="bg-amber-400 text-slate-900 px-1 py-0.5 rounded text-[8px] font-black uppercase tracking-wider">
                        Verified
                      </div>
                      <span className="text-[9px] font-black uppercase tracking-wider text-amber-300">
                        2kart Wholesale Direct Factory Sourcing
                      </span>
                    </div>
                    <p className="text-[9px] text-slate-300 leading-relaxed font-semibold">
                      <strong>2kart Store</strong> is the ultimate online destination for high-quality wholesale products at guaranteed lowest prices. By offering direct-from-factory pricing that beats bulk suppliers like DeoDap and other B2B websites, 2kart Store makes budget-friendly bulk shopping accessible to resellers, retail shop owners, and smart retail buyers alike.
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                {/* Out of Stock warning */}
                {product.stock <= 0 ? (
                  <div className="p-2 bg-red-50 text-red-700 text-xs text-center rounded font-bold border border-red-200">
                    Currently Out of Stock! Sourcing from warehouses...
                  </div>
                ) : product.stock <= 5 ? (
                  <div className="text-[11px] text-amber-700 text-center font-bold font-mono bg-amber-50 py-1.5 rounded border border-amber-100">
                    🚨 Hurry! Only {product.stock} units remaining on storage deck.
                  </div>
                ) : null}

                {/* Actions Grid */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => {
                      onAddToCart(product);
                      onClose();
                    }}
                    disabled={product.stock <= 0}
                    className="w-full py-2.5 bg-amber-400 hover:bg-amber-500 text-slate-900 font-extrabold text-xs uppercase tracking-wider rounded transition-all flex items-center justify-center space-x-2 disabled:bg-slate-100 disabled:text-slate-400"
                  >
                    <ShoppingCart className="w-4 h-4 text-slate-900" />
                    <span>Add to Cart</span>
                  </button>
                  
                  <button
                    onClick={() => onAddToWishlist(product)}
                    className={`w-full py-2.5 border text-xs font-bold uppercase tracking-wider rounded transition-all flex items-center justify-center space-x-2 ${
                      isWishlisted 
                      ? 'bg-red-50 border-red-200 text-red-650' 
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-red-500 text-red-500' : 'text-slate-400'}`} />
                    <span>{isWishlisted ? "Wishlisted" : "Wishlist"}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Reviews Section */}
          <div className="p-6 border-t border-slate-100 bg-slate-50/50">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 mb-5 pb-2 border-b border-slate-100 flex items-center justify-between">
              <span>Customer Ratings & Reviews ({reviews.length})</span>
              <span className="text-[10px] text-slate-400 lowercase font-medium font-mono">Real checkout feedback loop</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Review Submission Column */}
              <div className="bg-white p-4 rounded border border-slate-200/80 shadow-xs">
                <h4 className="text-[11px] font-black uppercase tracking-wider text-slate-800 mb-3 block">Write a product review</h4>
                
                {reviewSuccess ? (
                  <div className="p-4 bg-green-50 border border-green-200 text-green-800 text-xs rounded font-medium space-y-2">
                    <p className="font-bold">🎉 Review Submitted Successfully!</p>
                    <p className="text-[11px] text-green-700">Your rating is currently pending admin verification and will publish to the live catalogue once approved.</p>
                    <button
                      type="button"
                      onClick={() => setReviewSuccess(false)}
                      className="text-xs font-bold underline text-green-800 uppercase tracking-wider block pt-1.5"
                    >
                      Write Another Review
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmitReview} className="space-y-3.5 text-xs">
                    {reviewError && (
                      <div className="p-2.5 bg-red-50 text-red-700 border border-red-150 rounded font-semibold text-[11px]">
                        ★ {reviewError}
                      </div>
                    )}

                    <div>
                      <label className="block text-[10px] uppercase font-black text-slate-500 mb-1">Star Rating*</label>
                      <div className="flex items-center space-x-1.5">
                        {[1, 2, 3, 4, 5].map((starVal) => (
                          <button
                            key={starVal}
                            type="button"
                            onClick={() => setReviewRating(starVal)}
                            className="p-1 hover:scale-110 active:scale-95 transition-transform"
                          >
                            <Star 
                              className={`w-6 h-6 ${
                                starVal <= reviewRating 
                                ? 'text-amber-400 fill-amber-400' 
                                : 'text-slate-200'
                              }`} 
                            />
                          </button>
                        ))}
                        <span className="text-[11px] font-bold text-slate-500 font-mono ml-2">({reviewRating}/5 Stars)</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] uppercase font-black text-slate-500 mb-1">Your Name*</label>
                        <input
                          type="text"
                          required
                          value={reviewName}
                          onChange={(e) => setReviewName(e.target.value)}
                          placeholder="E.g. Rajesh K."
                          className="w-full p-2 border border-slate-300 rounded focus:ring-1 focus:ring-amber-500 outline-none font-medium text-xs bg-slate-50/50"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] uppercase font-black text-slate-500 mb-1">Your Email (Optional)</label>
                        <input
                          type="email"
                          value={reviewEmail}
                          onChange={(e) => setReviewEmail(e.target.value)}
                          placeholder="rajesh@gmail.com"
                          className="w-full p-2 border border-slate-300 rounded focus:ring-1 focus:ring-amber-500 outline-none font-medium text-xs bg-slate-50/50"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] uppercase font-black text-slate-500 mb-1">Comments Feedbacks*</label>
                      <textarea
                        required
                        rows={3}
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                        placeholder="Share your experience using this quick delivery home product..."
                        className="w-full p-2 border border-slate-300 rounded focus:ring-1 focus:ring-amber-500 outline-none font-medium text-xs bg-slate-50/50"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submittingReview}
                      className="w-full py-2 bg-slate-900 text-amber-400 hover:bg-slate-800 text-xs font-black uppercase tracking-wider rounded transition-all flex items-center justify-center space-x-1.5 disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{submittingReview ? "Saving review..." : "Submit Review for Review"}</span>
                    </button>
                  </form>
                )}
              </div>

              {/* Reviews Feed Column */}
              <div className="space-y-4">
                <h4 className="text-[11px] font-black uppercase tracking-wider text-slate-800 block">Verified Buyer Comments</h4>
                
                {loadingReviews ? (
                  <p className="text-xs text-slate-400 font-mono italic">Syncing product reviews register...</p>
                ) : reviews.length === 0 ? (
                  <div className="text-center py-8 px-4 bg-white border border-slate-200/60 rounded text-slate-400">
                    <Star className="w-8 h-8 text-slate-200 mx-auto mb-2" />
                    <p className="text-xs font-bold uppercase text-slate-600">No verified reviews yet</p>
                    <p className="text-[11px] text-slate-400 mt-1">Be the first client to share your feedback for this product above!</p>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                    {reviews.map((rev) => (
                      <div key={rev.id} className="p-3 bg-white hover:border-slate-300 border border-slate-200 rounded text-xs shadow-2xs space-y-2 transition-all">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            <span className="font-extrabold text-slate-800">{rev.userName}</span>
                            <span className="text-[9px] px-1 py-0.2 bg-emerald-50 text-emerald-700 font-black rounded border border-emerald-100 uppercase tracking-widest leading-none">Verified</span>
                          </div>
                          <span className="text-[9px] text-slate-400 font-mono font-bold flex items-center space-x-1">
                            <Clock className="w-2.5 h-2.5" />
                            <span>{new Date(rev.createdAt).toLocaleDateString('en-IN')}</span>
                          </span>
                        </div>
                        <div className="flex text-amber-400">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star 
                              key={i} 
                              className={`w-3.5 h-3.5 ${
                                i < rev.rating 
                                ? 'fill-amber-400 text-amber-400' 
                                : 'text-slate-100'
                              }`} 
                            />
                          ))}
                        </div>
                        <p className="text-[11px] text-slate-600 font-medium leading-relaxed italic">
                          "{rev.comment}"
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
