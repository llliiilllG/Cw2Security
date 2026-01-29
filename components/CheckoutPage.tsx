import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CartItem, User } from '../types';
import { paymentService } from '../services/paymentService';

interface CheckoutPageProps {
  cartItems: CartItem[];
  user: User | null;
  onPlaceOrder: () => void;
}

export const CheckoutPage: React.FC<CheckoutPageProps> = ({ cartItems, user, onPlaceOrder }) => {
  const navigate = useNavigate();
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  
  // Form State
  const [email, setEmail] = useState(user?.email || '');
  const [firstName, setFirstName] = useState(user?.name.split(' ')[0] || '');
  const [lastName, setLastName] = useState(user?.name.split(' ')[1] || '');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [zip, setZip] = useState('');
  const [country, setCountry] = useState('United States');

  // Card form (UI only; mock processor)
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvc, setCvc] = useState('');

  // Calculations
  const subtotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shipping = subtotal > 200 ? 0 : 15; // Free shipping over $200
  const tax = subtotal * 0.08; // Est 8% tax
  const total = subtotal + shipping + tax;

  useEffect(() => {
    if (cartItems.length === 0 && !success) {
      navigate('/shop');
    }
  }, [cartItems, navigate, success]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsProcessing(true);

    try {
      if (!cardNumber || cardNumber.length < 12) {
        throw new Error('Enter a valid card number.');
      }
      if (!expiry || !/^[0-1][0-9]\/[0-9]{2}$/.test(expiry)) {
        throw new Error('Enter expiry as MM/YY.');
      }
      if (!cvc || cvc.length < 3) {
        throw new Error('Enter a valid CVC.');
      }

      await paymentService.processPayment(total, user?.id);

      setSuccess(true);
      onPlaceOrder(); // Clears cart in parent
    } catch (err: any) {
      setError(err.message || 'Payment failed.');
    } finally {
      setIsProcessing(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white shadow-xl rounded-lg p-8 text-center border border-stone-200">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-2xl font-serif font-bold text-stone-900 mb-2">Order Confirmed!</h2>
          <p className="text-stone-600 mb-6">
            Thank you for your purchase, {firstName}. We've sent a confirmation email to {email}.
          </p>
          <button 
            onClick={() => navigate('/')}
            className="w-full bg-stone-900 text-white py-3 rounded-md font-medium hover:bg-stone-800 transition"
          >
            Return to Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50 grid grid-cols-1 lg:grid-cols-2">
      {/* Left Column - Forms */}
      <div className="order-2 lg:order-1 px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="max-w-lg mx-auto lg:mr-0 lg:ml-auto">
          <div className="mb-8">
            <Link to="/" className="text-2xl font-serif font-bold tracking-tighter text-stone-900">
              Aura<span className="text-gold-600">&</span>Stone
            </Link>
          </div>

          <form onSubmit={handleSubmit}>
            {/* Contact Information */}
            <div className="mb-10">
              <h2 className="text-lg font-medium text-stone-900 mb-4">Contact Information</h2>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="w-full px-4 py-3 border border-stone-300 rounded-md focus:ring-stone-500 focus:border-stone-500"
              />
            </div>

            {/* Shipping Address */}
            <div className="mb-10">
              <h2 className="text-lg font-medium text-stone-900 mb-4">Shipping Address</h2>
              <div className="grid grid-cols-2 gap-4">
                <input
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="First name"
                  className="w-full px-4 py-3 border border-stone-300 rounded-md focus:ring-stone-500 focus:border-stone-500"
                />
                <input
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Last name"
                  className="w-full px-4 py-3 border border-stone-300 rounded-md focus:ring-stone-500 focus:border-stone-500"
                />
                <div className="col-span-2">
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Address"
                    className="w-full px-4 py-3 border border-stone-300 rounded-md focus:ring-stone-500 focus:border-stone-500"
                  />
                </div>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City"
                  className="w-full px-4 py-3 border border-stone-300 rounded-md focus:ring-stone-500 focus:border-stone-500"
                />
                <input
                  type="text"
                  required
                  value={zip}
                  onChange={(e) => setZip(e.target.value)}
                  placeholder="ZIP / Postal code"
                  className="w-full px-4 py-3 border border-stone-300 rounded-md focus:ring-stone-500 focus:border-stone-500"
                />
                <div className="col-span-2">
                   <select 
                     value={country} 
                     onChange={(e) => setCountry(e.target.value)}
                     className="w-full px-4 py-3 border border-stone-300 rounded-md focus:ring-stone-500 focus:border-stone-500 bg-white"
                   >
                     <option>United States</option>
                     <option>Canada</option>
                     <option>United Kingdom</option>
                     <option>Australia</option>
                   </select>
                </div>
              </div>
            </div>

            {/* Card Fields (UI only) */}
            <div className="mb-10">
              <h2 className="text-lg font-medium text-stone-900 mb-4">Payment Method</h2>
              <p className="text-sm text-stone-500 mb-4">Card details are required to confirm your order.</p>
              <div className="bg-white border border-stone-300 rounded-md p-4 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-stone-500 uppercase tracking-wide mb-1">Card Number</label>
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value.replace(/\D/g, '').slice(0, 16))}
                    placeholder="0000 0000 0000 0000"
                    className="w-full px-4 py-3 border border-stone-200 rounded-md focus:ring-stone-500 focus:border-stone-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-stone-500 uppercase tracking-wide mb-1">Expiry (MM/YY)</label>
                    <input
                      type="text"
                      value={expiry}
                      onChange={(e) => setExpiry(e.target.value)}
                      placeholder="MM/YY"
                      className="w-full px-4 py-3 border border-stone-200 rounded-md focus:ring-stone-500 focus:border-stone-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-500 uppercase tracking-wide mb-1">CVC</label>
                    <input
                      type="text"
                      value={cvc}
                      onChange={(e) => setCvc(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder="123"
                      className="w-full px-4 py-3 border border-stone-200 rounded-md focus:ring-stone-500 focus:border-stone-500"
                    />
                  </div>
                </div>
              </div>
            </div>

            {error && (
              <div className="mb-6 p-4 bg-red-50 text-red-700 text-sm rounded-md border border-red-200">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isProcessing}
              className="w-full bg-stone-900 text-white py-4 rounded-md font-medium text-lg hover:bg-stone-800 transition shadow-lg disabled:opacity-70 disabled:cursor-not-allowed flex justify-center items-center"
            >
              {isProcessing ? (
                <>
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Processing...
                </>
              ) : (
                `Pay $${total.toFixed(2)}`
              )}
            </button>
            <div className="mt-4 text-center">
                <Link to="/shop" className="text-sm text-stone-500 hover:text-stone-900">
                    &larr; Return to shop
                </Link>
            </div>
          </form>
        </div>
      </div>

      {/* Right Column - Order Summary */}
      <div className="order-1 lg:order-2 bg-stone-100 px-4 py-12 sm:px-6 lg:px-8 lg:py-16 border-l border-stone-200">
        <div className="max-w-lg mx-auto lg:mr-auto lg:ml-0">
          <h2 className="text-lg font-medium text-stone-900 mb-6">Order Summary</h2>
          <div className="flow-root">
            <ul className="-my-6 divide-y divide-stone-200">
              {cartItems.map((product) => (
                <li key={product.id} className="flex py-6">
                  <div className="h-24 w-24 flex-shrink-0 overflow-hidden rounded-md border border-stone-200 bg-white">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="h-full w-full object-cover object-center"
                    />
                  </div>
                  <div className="ml-4 flex flex-1 flex-col">
                    <div>
                      <div className="flex justify-between text-base font-medium text-stone-900">
                        <h3>{product.name}</h3>
                        <p>${product.price * product.quantity}</p>
                      </div>
                      <p className="mt-1 text-sm text-stone-500">{product.category}</p>
                    </div>
                    <div className="flex flex-1 items-end justify-between text-sm">
                      <p className="text-stone-500">Qty {product.quantity}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="border-t border-stone-200 mt-10 pt-6">
            <div className="flex justify-between text-sm text-stone-600 mb-4">
              <p>Subtotal</p>
              <p>${subtotal.toFixed(2)}</p>
            </div>
            <div className="flex justify-between text-sm text-stone-600 mb-4">
              <p>Shipping</p>
              <p>{shipping === 0 ? 'Free' : `$${shipping.toFixed(2)}`}</p>
            </div>
            <div className="flex justify-between text-sm text-stone-600 mb-4">
              <p>Estimated Taxes</p>
              <p>${tax.toFixed(2)}</p>
            </div>
            <div className="flex justify-between text-base font-medium text-stone-900 border-t border-stone-200 pt-4">
              <p>Total</p>
              <p className="text-xl">${total.toFixed(2)}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
