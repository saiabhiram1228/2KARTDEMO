import React, { useState } from 'react';
import { ShippingDetails, CartItem } from '../types';
import { ShoppingBag, ArrowLeft, Mail, Phone, MapPin, Landmark, Heart, CheckCircle } from 'lucide-react';

interface CheckoutFormProps {
  cartItems: CartItem[];
  prefilledUser: { name: string; email: string } | null;
  onGoBack: () => void;
  onSubmitCheckout: (details: ShippingDetails) => void;
}

export default function CheckoutForm({
  cartItems,
  prefilledUser,
  onGoBack,
  onSubmitCheckout
}: CheckoutFormProps) {
  // Setup state fields based strictly on user specifications
  const [customerName, setCustomerName] = useState(prefilledUser?.name || '');
  const [email, setEmail] = useState(prefilledUser?.email || '');
  const [whatsapp, setWhatsapp] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [landmark, setLandmark] = useState('');
  const [country, setCountry] = useState('India');
  const [city, setCity] = useState('');
  const [postCode, setPostCode] = useState('');
  
  const [formError, setFormError] = useState('');

  const itemsSubtotal = cartItems.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
  const shippingCharge = itemsSubtotal >= 499 ? 0 : 60;
  const grandTotal = itemsSubtotal + shippingCharge;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) {
      setFormError('Customer Name is a required field.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setFormError('Please enter a valid Email Address.');
      return;
    }
    if (!whatsapp.trim() || whatsapp.length < 8) {
      setFormError('WhatsApp Number must be at least 8 digits to process checkout updates.');
      return;
    }
    if (!addressLine1.trim()) {
      setFormError('Address Line 1 [Flat/House No./Building] is a required field.');
      return;
    }
    if (!country.trim()) {
      setFormError('Country is a required field.');
      return;
    }
    if (!city.trim()) {
      setFormError('City is a required field.');
      return;
    }
    if (!postCode.trim() || postCode.length < 4) {
      setFormError('Enter a valid domestic Post Code / Pin Code.');
      return;
    }

    setFormError('');
    onSubmitCheckout({
      customerName,
      email,
      whatsapp,
      addressLine1,
      addressLine2,
      landmark,
      country,
      city,
      postCode
    });
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 font-sans">
      
      {/* Back to Shopping button */}
      <button
        onClick={onGoBack}
        className="mb-6 flex items-center space-x-1.5 text-xs text-gray-500 hover:text-gray-800 transition-colors bg-white px-3 py-1.5 rounded-lg border shadow-xs hover:shadow-sm"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Return to Store Front</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Side: Specifications shipping form */}
        <div className="lg:col-span-7 bg-white p-6 rounded-2xl shadow-xs border border-gray-150">
          <h2 className="text-lg font-black text-slate-900 border-b pb-3 mb-6 uppercase tracking-tight">
            Indian Standard Shipping Address
          </h2>

          {formError && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg mb-4 font-semibold">
              ⚠️ {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-sm text-gray-700">
            {/* Customer Name */}
            <div>
              <label className="block text-xs font-bold text-gray-600 uppercase mb-1">
                Customer Name*
              </label>
              <input
                type="text"
                required
                placeholder="Enter your name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full border border-gray-300 rounded-lg p-2.5 text-sm outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            {/* Email Address */}
            <div>
              <label className="block text-xs font-bold text-gray-600 uppercase mb-1">
                Email Address*
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-gray-400">
                  <Mail className="w-4 h-4" />
                </span>
                <input
                  type="email"
                  required
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 border border-gray-300 rounded-lg p-2.5 text-sm outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* WhatsApp Number */}
            <div>
              <label className="block text-xs font-bold text-gray-600 uppercase mb-1">
                WhatsApp Number*
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-gray-400">
                  <Phone className="w-4 h-4 text-emerald-500" />
                </span>
                <input
                  type="tel"
                  required
                  placeholder="Enter your whatsapp number"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  className="w-full pl-10 border border-gray-300 rounded-lg p-2.5 text-sm font-mono outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Address Line 1 */}
            <div>
              <label className="block text-xs font-bold text-gray-600 uppercase mb-1">
                Address [Flat/House No./Building]*
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-gray-400">
                  <MapPin className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  required
                  placeholder="Address Line 1"
                  value={addressLine1}
                  onChange={(e) => setAddressLine1(e.target.value)}
                  className="w-full pl-10 border border-gray-300 rounded-lg p-2.5 text-sm outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Address Line 2 */}
            <div>
              <label className="block text-xs font-bold text-gray-600 uppercase mb-1">
                Address [Street]
              </label>
              <input
                type="text"
                placeholder="Address Line 2"
                value={addressLine2}
                onChange={(e) => setAddressLine2(e.target.value)}
                className="w-full border border-gray-300 rounded-lg p-2.5 text-sm outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            {/* Address Landmark */}
            <div>
              <label className="block text-xs font-bold text-gray-600 uppercase mb-1">
                Address [Landmark]//
              </label>
              <input
                type="text"
                placeholder="Address Landmark"
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                className="w-full border border-gray-300 rounded-lg p-2.5 text-sm outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            {/* Country, City, Postcode */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-600 uppercase mb-1">
                  Country*
                </label>
                <input
                  type="text"
                  required
                  placeholder="India"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg p-2.5 text-sm outline-none focus:ring-1 focus:ring-blue-500 font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-600 uppercase mb-1">
                  City*
                </label>
                <input
                  type="text"
                  required
                  placeholder="City"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg p-2.5 text-sm outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-600 uppercase mb-1">
                  Post Code/PIN Code*
                </label>
                <input
                  type="text"
                  required
                  placeholder="Post Code"
                  value={postCode}
                  onChange={(e) => setPostCode(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg p-2.5 text-sm font-mono outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="pt-6">
              <button
                type="submit"
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-widest rounded shadow-lg transition-transform active:scale-95 flex items-center justify-center space-x-2"
              >
                <CheckCircle className="w-5 h-5 text-white" />
                <span>Verify and Checkout with Razorpay</span>
              </button>
            </div>
          </form>
        </div>

        {/* Right Side: Order Summary items validation block */}
        <div className="lg:col-span-5 bg-slate-900 text-white p-6 rounded-2xl shadow-lg flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-extrabold pb-3 mb-4 border-b border-gray-850 uppercase tracking-widest flex items-center space-x-2">
              <ShoppingBag className="w-5 h-5 text-blue-400" />
              <span>Checkout Summary</span>
            </h3>

            {/* List mini products */}
            <div className="space-y-4 max-h-72 overflow-y-auto pr-1">
              {cartItems.map((item) => (
                <div key={item.product.id} className="flex space-x-2.5 text-xs pb-3 border-b border-gray-850 last:border-0">
                  <img 
                    src={item.product.imageUrl} 
                    alt={item.product.name} 
                    className="w-10 h-10 object-cover rounded bg-white"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-bold uppercase truncate text-gray-200">{item.product.name}</p>
                    <p className="text-gray-400 mt-0.5">Quantity: <span className="font-bold text-white font-mono">{item.quantity}</span></p>
                  </div>
                  <div className="text-right font-mono font-bold text-gray-100 uppercase shrink-0">
                    ₹{item.product.price * item.quantity}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Pricing parameters exact details */}
          <div className="border-t border-gray-850 pt-4 mt-6 space-y-2.5 text-xs">
            <div className="flex justify-between text-gray-400">
              <span>Basket Subtotal</span>
              <span className="font-mono">₹{itemsSubtotal}</span>
            </div>
            <div className="flex justify-between text-gray-400">
              <span>Secure Shipping & delivery</span>
              <span>{shippingCharge === 0 ? <span className="text-emerald-400 font-bold">FREE</span> : `₹${shippingCharge}`}</span>
            </div>
            <div className="border-t border-gray-850 pt-3 flex justify-between text-base font-black text-white">
              <span>Total Bill (INR)</span>
              <span className="text-emerald-400 font-mono">₹{grandTotal}</span>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
