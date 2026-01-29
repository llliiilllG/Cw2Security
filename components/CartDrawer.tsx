import React from 'react';
import { useNavigate } from 'react-router-dom';
import { CartItem } from '../types';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  onRemoveItem: (id: string) => void;
  onUpdateQuantity: (id: string, delta: number) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({ 
  isOpen, 
  onClose, 
  cartItems, 
  onRemoveItem,
  onUpdateQuantity
}) => {
  const navigate = useNavigate();
  const subtotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

  if (!isOpen) return null;

  const handleCheckout = () => {
    onClose();
    navigate('/checkout');
  };

  return (
    <div className="relative z-50" aria-labelledby="slide-over-title" role="dialog" aria-modal="true">
      <div className="fixed inset-0 bg-stone-900/40 backdrop-blur-sm transition-opacity" onClick={onClose}></div>

      <div className="fixed inset-0 overflow-hidden">
        <div className="absolute inset-0 overflow-hidden">
          <div className="pointer-events-none fixed inset-y-0 right-0 flex max-w-full pl-10">
            <div className="pointer-events-auto w-screen max-w-md">
              <div className="flex h-full flex-col overflow-y-scroll bg-white shadow-xl">
                <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
                  <div className="flex items-start justify-between">
                    <h2 className="text-lg font-serif font-medium text-stone-900" id="slide-over-title">Shopping Bag</h2>
                    <div className="ml-3 flex h-7 items-center">
                      <button 
                        type="button" 
                        className="-m-2 p-2 text-stone-400 hover:text-stone-500"
                        onClick={onClose}
                      >
                        <span className="sr-only">Close panel</span>
                        <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  </div>

                  <div className="mt-8">
                    <div className="flow-root">
                      <ul role="list" className="-my-6 divide-y divide-stone-200">
                        {cartItems.length === 0 ? (
                          <li className="py-6 text-center text-stone-500">
                            Your bag is empty.
                          </li>
                        ) : (
                          cartItems.map((product) => (
                            <li key={product.id} className="flex py-6">
                              <div className="h-24 w-24 flex-shrink-0 overflow-hidden rounded-md border border-stone-200">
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
                                    <p className="ml-4">${product.price * product.quantity}</p>
                                  </div>
                                  <p className="mt-1 text-sm text-stone-500">{product.category}</p>
                                </div>
                                <div className="flex flex-1 items-end justify-between text-sm">
                                  <div className="flex items-center space-x-2">
                                     <button 
                                      className="text-stone-500 hover:text-stone-800 px-2 border rounded"
                                      onClick={() => onUpdateQuantity(product.id, -1)}
                                      disabled={product.quantity <= 1}
                                     >-</button>
                                     <span className="text-stone-500">Qty {product.quantity}</span>
                                     <button 
                                      className="text-stone-500 hover:text-stone-800 px-2 border rounded"
                                      onClick={() => onUpdateQuantity(product.id, 1)}
                                     >+</button>
                                  </div>

                                  <div className="flex">
                                    <button 
                                      type="button" 
                                      className="font-medium text-red-500 hover:text-red-700"
                                      onClick={() => onRemoveItem(product.id)}
                                    >
                                      Remove
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </li>
                          ))
                        )}
                      </ul>
                    </div>
                  </div>
                </div>

                <div className="border-t border-stone-200 px-4 py-6 sm:px-6">
                  <div className="flex justify-between text-base font-medium text-stone-900">
                    <p>Subtotal</p>
                    <p>${subtotal.toFixed(2)}</p>
                  </div>
                  <p className="mt-0.5 text-sm text-stone-500">Shipping and taxes calculated at checkout.</p>
                  <div className="mt-6">
                    <button
                      onClick={handleCheckout}
                      disabled={cartItems.length === 0}
                      className="flex w-full items-center justify-center rounded-md border border-transparent bg-stone-900 px-6 py-3 text-base font-medium text-white shadow-sm hover:bg-stone-800 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Checkout
                    </button>
                  </div>
                  <div className="mt-6 flex justify-center text-center text-sm text-stone-500">
                    <p>
                      or{' '}
                      <button
                        type="button"
                        className="font-medium text-gold-600 hover:text-gold-500"
                        onClick={onClose}
                      >
                        Continue Shopping
                        <span aria-hidden="true"> &rarr;</span>
                      </button>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
