import React, { useState, useEffect } from 'react';
import { HashRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { ProductCard } from './components/ProductCard';
import { CartDrawer } from './components/CartDrawer';
import { AIStylist } from './components/AIStylist';
import { AuthModal } from './components/AuthModal';
import { CheckoutPage } from './components/CheckoutPage';
import { ProfilePage } from './components/ProfilePage';
import { AdminDashboard } from './components/AdminDashboard';
import { ProtectedRoute } from './components/ProtectedRoute';
import { authService } from './services/authService';
import { PRODUCTS, CATEGORIES } from './constants';
import { Product, CartItem, User } from './types';

// Page Components
const HeroSection = () => (
  <div className="relative bg-stone-900 overflow-hidden">
    <div className="absolute inset-0">
      <img
        src="https://images.unsplash.com/photo-1611591437281-460bfbe1220a?q=80&w=2070&auto=format&fit=crop"
        alt="Luxury Accessories Background"
        className="h-full w-full object-cover object-center opacity-60"
      />
    </div>
    <div className="relative max-w-7xl mx-auto py-24 px-4 sm:py-32 sm:px-6 lg:px-8 flex flex-col items-center text-center">
      <h1 className="text-4xl font-serif font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
        Refined Elegance
      </h1>
      <p className="mt-6 max-w-xl text-xl text-stone-200">
        Discover our curated collection of artisanal jewelry, leather goods, and timeless timepieces.
      </p>
      <div className="mt-10">
        <a
          href="#/shop"
          className="inline-block bg-white border border-transparent py-3 px-8 rounded-sm font-medium text-stone-900 hover:bg-stone-100 transition-colors"
        >
          Shop Collection
        </a>
      </div>
    </div>
  </div>
);

// Wrapper to handle scroll on route change
const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

const App: React.FC = () => {
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  
  // Auth State
  const [user, setUser] = useState<User | null>(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);

  // Initialize Session
  useEffect(() => {
    const initAuth = async () => {
      const currentUser = await authService.getCurrentUser();
      if (currentUser) {
        setUser(currentUser);
      }
    };
    initAuth();
  }, []);

  const handleLogout = async () => {
    await authService.logout();
    setUser(null);
  };

  const addToCart = (product: Product) => {
    setCartItems(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item => 
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
    setIsCartOpen(true);
  };

  const removeFromCart = (id: string) => {
    setCartItems(prev => prev.filter(item => item.id !== id));
  };

  const updateQuantity = (id: string, delta: number) => {
    setCartItems(prev => prev.map(item => {
      if (item.id === id) {
        return { ...item, quantity: Math.max(1, item.quantity + delta) };
      }
      return item;
    }));
  };

  const clearCart = () => {
    setCartItems([]);
  };

  const HomePage = () => (
    <>
      <HeroSection />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex justify-between items-end mb-8">
          <h2 className="text-2xl font-serif font-bold text-stone-900">New Arrivals</h2>
          <a href="#/shop" className="text-sm font-medium text-gold-600 hover:text-gold-500">View all &rarr;</a>
        </div>
        <div className="grid grid-cols-1 gap-y-10 gap-x-6 sm:grid-cols-2 lg:grid-cols-4 xl:gap-x-8">
          {PRODUCTS.filter(p => p.isNew).map((product) => (
            <ProductCard key={product.id} product={product} onAddToCart={addToCart} />
          ))}
        </div>
        
        <div className="mt-24 bg-stone-100 p-8 md:p-12 rounded-lg flex flex-col md:flex-row items-center justify-between">
            <div className="mb-6 md:mb-0 md:mr-8">
                <h3 className="text-2xl font-serif font-bold text-stone-900 mb-2">Not sure what to choose?</h3>
                <p className="text-stone-600">Try our AI Personal Stylist. Tell Aura what you're wearing, and she'll find the perfect match.</p>
            </div>
            {/* Visual indicator for the AI button */}
            <button className="bg-stone-900 text-white px-6 py-3 rounded-md font-medium hover:bg-stone-800 transition pointer-events-none opacity-50">
                Look for the ✨ Icon
            </button>
        </div>
      </div>
    </>
  );

  const ShopPage = () => {
    const [selectedCategory, setSelectedCategory] = useState('All');
    
    const filteredProducts = PRODUCTS.filter(p => 
      selectedCategory === 'All' || p.category === selectedCategory
    );

    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <h1 className="text-3xl font-serif font-bold text-stone-900 mb-8">Shop All</h1>
        
        {/* Filters */}
        <div className="flex flex-wrap gap-2 mb-8">
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                selectedCategory === cat 
                  ? 'bg-stone-900 text-white' 
                  : 'bg-stone-200 text-stone-700 hover:bg-stone-300'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-y-10 gap-x-6 sm:grid-cols-2 lg:grid-cols-4 xl:gap-x-8">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} onAddToCart={addToCart} />
          ))}
        </div>
        
        {filteredProducts.length === 0 && (
             <div className="py-20 text-center text-stone-500">
                 No products found in this category.
             </div>
        )}
      </div>
    );
  };

  const AboutPage = () => (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
          <h1 className="text-4xl font-serif font-bold text-stone-900 mb-6">Our Story</h1>
          <p className="max-w-2xl mx-auto text-lg text-stone-600 leading-relaxed">
              Founded in 2024, Aura & Stone was born from a desire to merge timeless craftsmanship with modern technology. 
              We believe that luxury should be accessible, and style should be personal. 
              Each piece in our collection is hand-selected for its quality, durability, and aesthetic appeal.
          </p>
          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="p-6 bg-stone-50 rounded-lg">
                  <div className="h-12 w-12 bg-stone-200 rounded-full mx-auto mb-4 flex items-center justify-center text-xl">🌿</div>
                  <h3 className="font-bold text-lg mb-2">Sustainable</h3>
                  <p className="text-sm text-stone-500">Ethically sourced materials and packaging.</p>
              </div>
              <div className="p-6 bg-stone-50 rounded-lg">
                  <div className="h-12 w-12 bg-stone-200 rounded-full mx-auto mb-4 flex items-center justify-center text-xl">💎</div>
                  <h3 className="font-bold text-lg mb-2">Quality</h3>
                  <p className="text-sm text-stone-500">Lifetime warranty on all jewelry pieces.</p>
              </div>
              <div className="p-6 bg-stone-50 rounded-lg">
                  <div className="h-12 w-12 bg-stone-200 rounded-full mx-auto mb-4 flex items-center justify-center text-xl">✨</div>
                  <h3 className="font-bold text-lg mb-2">Personal</h3>
                  <p className="text-sm text-stone-500">AI styling advice tailored just for you.</p>
              </div>
          </div>
      </div>
  );

  return (
    <Router>
      <ScrollToTop />
      <div className="min-h-screen bg-stone-50 flex flex-col">
        <Navbar 
          cartCount={cartItems.reduce((a, b) => a + b.quantity, 0)} 
          onOpenCart={() => setIsCartOpen(true)}
          user={user}
          onOpenAuth={() => setIsAuthOpen(true)}
          onLogout={handleLogout}
        />
        
        <main className="flex-grow">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/shop" element={<ShopPage />} />
            <Route path="/about" element={<AboutPage />} />
            
            <Route path="/profile" element={
              <ProtectedRoute user={user}>
                 <ProfilePage user={user} onUpdateUser={setUser} />
              </ProtectedRoute>
            } />
            
            <Route path="/checkout" element={
              <CheckoutPage 
                cartItems={cartItems} 
                user={user} 
                onPlaceOrder={clearCart} 
              />
            } />

            <Route path="/admin" element={
              <ProtectedRoute user={user} requiredRole="admin">
                  <AdminDashboard />
              </ProtectedRoute>
            } />
          </Routes>
        </main>

        <footer className="bg-stone-900 text-stone-400 py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
               <h3 className="text-white text-lg font-serif font-bold mb-4">Aura & Stone</h3>
               <p className="text-sm">Elevating your everyday style with curated accessories.</p>
            </div>
            <div>
               <h4 className="text-white text-sm font-bold uppercase tracking-wider mb-4">Support</h4>
               <ul className="space-y-2 text-sm">
                   <li><a href="#" className="hover:text-white">Shipping</a></li>
                   <li><a href="#" className="hover:text-white">Returns</a></li>
                   <li><a href="#" className="hover:text-white">FAQ</a></li>
               </ul>
            </div>
            <div>
               <h4 className="text-white text-sm font-bold uppercase tracking-wider mb-4">Connect</h4>
               <div className="flex space-x-4">
                   <a href="#" className="text-stone-400 hover:text-white">Instagram</a>
                   <a href="#" className="text-stone-400 hover:text-white">Twitter</a>
                   <a href="#" className="text-stone-400 hover:text-white">Pinterest</a>
               </div>
            </div>
          </div>
          <div className="mt-8 pt-8 border-t border-stone-800 text-center text-xs">
              &copy; 2024 Aura & Stone. All rights reserved.
          </div>
        </footer>

        <CartDrawer 
          isOpen={isCartOpen} 
          onClose={() => setIsCartOpen(false)} 
          cartItems={cartItems}
          onRemoveItem={removeFromCart}
          onUpdateQuantity={updateQuantity}
        />
        
        <AuthModal 
          isOpen={isAuthOpen}
          onClose={() => setIsAuthOpen(false)}
          onLoginSuccess={(u) => setUser(u)}
        />

        <AIStylist />
      </div>
    </Router>
  );
};

export default App;
