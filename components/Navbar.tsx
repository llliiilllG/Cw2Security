import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User } from '../types';

interface NavbarProps {
  cartCount: number;
  onOpenCart: () => void;
  user: User | null;
  onOpenAuth: () => void;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ cartCount, onOpenCart, user, onOpenAuth, onLogout }) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <nav className="sticky top-0 z-40 bg-stone-50/80 backdrop-blur-md border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          {/* Logo */}
          <div className="flex-shrink-0 flex items-center">
            <Link to="/" className="text-2xl font-serif font-bold tracking-tighter text-stone-900">
              Aura<span className="text-gold-600">&</span>Stone
            </Link>
          </div>

          {/* Desktop Links */}
          <div className="hidden md:flex space-x-8 items-center">
            <Link to="/" className="text-stone-600 hover:text-stone-900 transition-colors text-sm font-medium uppercase tracking-wide">Home</Link>
            <Link to="/shop" className="text-stone-600 hover:text-stone-900 transition-colors text-sm font-medium uppercase tracking-wide">Shop</Link>
            <Link to="/about" className="text-stone-600 hover:text-stone-900 transition-colors text-sm font-medium uppercase tracking-wide">About</Link>
            {user?.role === 'admin' && (
              <Link to="/admin" className="text-red-600 hover:text-red-800 transition-colors text-sm font-medium uppercase tracking-wide">Admin</Link>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center space-x-4">
            
            {/* User Account */}
            <div className="relative">
              {user ? (
                <div className="relative">
                    <button 
                        onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                        className="flex items-center space-x-2 text-stone-600 hover:text-stone-900 focus:outline-none"
                    >
                        <div className="w-8 h-8 rounded-full bg-stone-200 flex items-center justify-center text-sm font-bold text-stone-700 border border-stone-300">
                            {user.name.charAt(0).toUpperCase()}
                        </div>
                    </button>
                    {isProfileMenuOpen && (
                        <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg py-1 ring-1 ring-black ring-opacity-5 focus:outline-none z-50">
                            <div className="px-4 py-2 text-sm text-stone-700 border-b border-stone-100">
                                Signed in as <br/><span className="font-bold">{user.name}</span>
                                <div className="text-xs text-stone-400 uppercase mt-1">{user.role}</div>
                            </div>
                            <button
                                onClick={() => {
                                    setIsProfileMenuOpen(false);
                                    navigate('/profile');
                                }}
                                className="block w-full text-left px-4 py-2 text-sm text-stone-700 hover:bg-stone-100"
                            >
                                Your Profile
                            </button>
                             {user?.role === 'admin' && (
                                <button
                                    onClick={() => {
                                        setIsProfileMenuOpen(false);
                                        navigate('/admin');
                                    }}
                                    className="block w-full text-left px-4 py-2 text-sm text-stone-700 hover:bg-stone-100"
                                >
                                    Admin Dashboard
                                </button>
                            )}
                            <button
                                onClick={() => {
                                    setIsProfileMenuOpen(false);
                                    onLogout();
                                }}
                                className="block w-full text-left px-4 py-2 text-sm text-stone-700 hover:bg-stone-100"
                            >
                                Sign out
                            </button>
                        </div>
                    )}
                </div>
              ) : (
                <button 
                  onClick={onOpenAuth}
                  className="hidden md:block text-sm font-medium text-stone-600 hover:text-stone-900 transition-colors"
                >
                  Sign In
                </button>
              )}
            </div>

            {/* Cart */}
            <button 
              onClick={onOpenCart}
              className="relative p-2 text-stone-600 hover:text-stone-900 transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007z" />
              </svg>
              {cartCount > 0 && (
                <span className="absolute top-0 right-0 inline-flex items-center justify-center w-4 h-4 text-xs font-bold text-white bg-gold-600 rounded-full">
                  {cartCount}
                </span>
              )}
            </button>
            
            {/* Mobile Menu Button */}
            <div className="md:hidden">
              <button 
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="p-2 text-stone-600 hover:text-stone-900"
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden bg-stone-50 border-b border-stone-200">
          <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
            <Link to="/" className="block px-3 py-2 text-base font-medium text-stone-700 hover:bg-stone-100" onClick={() => setIsMobileMenuOpen(false)}>Home</Link>
            <Link to="/shop" className="block px-3 py-2 text-base font-medium text-stone-700 hover:bg-stone-100" onClick={() => setIsMobileMenuOpen(false)}>Shop</Link>
            <Link to="/about" className="block px-3 py-2 text-base font-medium text-stone-700 hover:bg-stone-100" onClick={() => setIsMobileMenuOpen(false)}>About</Link>
            {user?.role === 'admin' && (
               <Link to="/admin" className="block px-3 py-2 text-base font-medium text-red-600 hover:bg-stone-100" onClick={() => setIsMobileMenuOpen(false)}>Admin</Link>
            )}
            {!user ? (
               <button 
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  onOpenAuth();
                }}
                className="block w-full text-left px-3 py-2 text-base font-medium text-stone-700 hover:bg-stone-100"
               >
                 Sign In
               </button>
            ) : (
                <>
                   <Link to="/profile" className="block px-3 py-2 text-base font-medium text-stone-700 hover:bg-stone-100" onClick={() => setIsMobileMenuOpen(false)}>Profile</Link>
                   <button 
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      onLogout();
                    }}
                    className="block w-full text-left px-3 py-2 text-base font-medium text-red-600 hover:bg-stone-100"
                   >
                     Sign Out
                   </button>
                </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};
