import React, { useState } from 'react';
import { authService } from '../services/authService';
import { User } from '../types';
import { PasswordStrengthMeter } from './PasswordStrengthMeter';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: User) => void;
}

type AuthStep = 'login' | 'register' | 'mfa' | 'mfa-setup';

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onLoginSuccess }) => {
  const [step, setStep] = useState<AuthStep>('login');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Form State
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [mfaQr, setMfaQr] = useState<{ otpauthUrl?: string; secret?: string } | null>(null);
  const [pendingUser, setPendingUser] = useState<User | null>(null);

  if (!isOpen) return null;

  const handleInitialSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      if (step === 'login') {
        const response = await authService.login(email, password);
        if (response.mfaRequired) {
          if (response.mfaPendingSetup && response.otpauthUrl) {
            setMfaQr({ otpauthUrl: response.otpauthUrl, secret: response.tempSecret });
            setPendingUser(response.user || null);
            setStep('mfa-setup');
          } else {
            setPendingUser(response.user || null);
            setStep('mfa');
          }
          setIsLoading(false);
          return;
        }
        if (response.user) {
          onLoginSuccess(response.user);
          handleClose();
        }
      } else if (step === 'register') {
        if (!name) throw new Error("Name is required");
        if (password !== confirmPassword) throw new Error("Passwords do not match");
        const response = await authService.register(name, email, password);
        if (response.mfaRequired) {
          if (response.mfaPendingSetup && response.otpauthUrl) {
            setMfaQr({ otpauthUrl: response.otpauthUrl, secret: response.tempSecret });
            setPendingUser(response.user || null);
            setStep('mfa-setup');
          } else {
            setPendingUser(response.user || null);
            setStep('mfa');
          }
          setIsLoading(false);
          return;
        }
        if (response.user) {
          onLoginSuccess(response.user);
          handleClose();
        }
      }
    } catch (err: any) {
      setError(err.message || "An error occurred");
    } finally {
      if (step !== 'mfa' && step !== 'mfa-setup') setIsLoading(false);
    }
  };

  const handleMfaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      const user = await authService.verifyMfa(email, mfaCode);
      onLoginSuccess(user);
      handleClose();
    } catch (err: any) {
      setError(err.message || "Invalid code");
    } finally {
      setIsLoading(false);
    }
  };

  const handleMfaSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      if (!pendingUser) throw new Error('No pending user');
      const user = await authService.confirmTotpSetup(pendingUser.id, mfaCode);
      onLoginSuccess(user);
      handleClose();
    } catch (err: any) {
      setError(err.message || 'Invalid code');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    onClose();
    // Reset form after transition
    setTimeout(() => {
        setEmail('');
        setPassword('');
        setConfirmPassword('');
        setName('');
        setMfaCode('');
        setMfaQr(null);
        setPendingUser(null);
        setStep('login');
        setError('');
    }, 200);
  };

  return (
    <div className="relative z-50" aria-labelledby="modal-title" role="dialog" aria-modal="true">
      <div className="fixed inset-0 bg-stone-900/40 backdrop-blur-sm transition-opacity" onClick={handleClose}></div>

      <div className="fixed inset-0 z-10 overflow-y-auto">
        <div className="flex min-h-full items-center justify-center p-4 text-center sm:p-0">
          <div className="relative transform overflow-hidden rounded-lg bg-white text-left shadow-xl transition-all sm:my-8 sm:w-full sm:max-w-md border border-stone-100">
            
            <div className="bg-white px-4 pb-4 pt-5 sm:p-6 sm:pb-4">
               <div className="text-center mb-6">
                 <h3 className="text-2xl font-serif font-semibold leading-6 text-stone-900">
                   {step === 'mfa' ? 'Two-Factor Authentication'
                    : step === 'mfa-setup' ? 'Set Up MFA'
                    : (step === 'login' ? 'Welcome Back' : 'Create Account')}
                 </h3>
                 <p className="mt-2 text-sm text-stone-500">
                   {step === 'mfa'
                     ? 'Enter the 6-digit code from Google Authenticator.'
                     : step === 'mfa-setup'
                       ? 'Scan the QR with Google Authenticator, then enter the code to finish setup.'
                       : (step === 'login' ? 'Sign in to access your profile.' : 'Join Aura & Stone for exclusive access.')}
                 </p>
               </div>

               {error && (
                 <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-md break-words">
                   {error}
                 </div>
               )}

               {step === 'mfa' ? (
                 <form onSubmit={handleMfaSubmit} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-stone-700">Verification Code</label>
                      <input
                        type="text"
                        required
                        value={mfaCode}
                        onChange={(e) => setMfaCode(e.target.value)}
                        className="mt-1 block w-full rounded-md border-stone-300 shadow-sm focus:border-stone-500 focus:ring-stone-500 sm:text-lg text-center tracking-widest border p-2"
                        placeholder="123456"
                        maxLength={6}
                      />
                      <p className="text-xs text-stone-400 mt-2 text-center">Open Google Authenticator to view your code.</p>
                    </div>
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full mt-4 flex justify-center rounded-md bg-stone-900 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-stone-800 disabled:opacity-70"
                    >
                      {isLoading ? 'Verifying...' : 'Verify'}
                    </button>
                 </form>
               ) : step === 'mfa-setup' ? (
                 <form onSubmit={handleMfaSetupSubmit} className="space-y-4">
                    {mfaQr && (
                      <div className="flex flex-col items-center space-y-3">
                        <img
                          src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(mfaQr.otpauthUrl || '')}`}
                          alt="MFA QR"
                          className="w-44 h-44 border border-stone-200 bg-white"
                        />
                        {mfaQr.secret && (
                          <p className="text-xs text-stone-500 text-center">Manual key: <span className="font-mono bg-stone-100 px-1 rounded">{mfaQr.secret}</span></p>
                        )}
                      </div>
                    )}
                    <div>
                      <label className="block text-sm font-medium text-stone-700">Verification Code</label>
                      <input
                        type="text"
                        required
                        value={mfaCode}
                        onChange={(e) => setMfaCode(e.target.value)}
                        className="mt-1 block w-full rounded-md border-stone-300 shadow-sm focus:border-stone-500 focus:ring-stone-500 sm:text-lg text-center tracking-widest border p-2"
                        placeholder="123456"
                        maxLength={6}
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full mt-4 flex justify-center rounded-md bg-stone-900 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-stone-800 disabled:opacity-70"
                    >
                      {isLoading ? 'Activating...' : 'Activate MFA'}
                    </button>
                 </form>
               ) : (
                 <form onSubmit={handleInitialSubmit} className="space-y-4">
                   {step === 'register' && (
                     <div>
                       <label className="block text-sm font-medium text-stone-700">Full Name</label>
                       <input
                         type="text"
                         required
                         value={name}
                         onChange={(e) => setName(e.target.value)}
                         className="mt-1 block w-full rounded-md border-stone-300 shadow-sm focus:border-stone-500 focus:ring-stone-500 sm:text-sm border p-2"
                         placeholder="Jane Doe"
                       />
                     </div>
                   )}
                   
                   <div>
                     <label className="block text-sm font-medium text-stone-700">Email Address</label>
                     <input
                       type="email"
                       required
                       value={email}
                       onChange={(e) => setEmail(e.target.value)}
                       className="mt-1 block w-full rounded-md border-stone-300 shadow-sm focus:border-stone-500 focus:ring-stone-500 sm:text-sm border p-2"
                       placeholder="you@example.com"
                     />
                   </div>

                   <div>
                     <label className="block text-sm font-medium text-stone-700">Password</label>
                     <input
                       type="password"
                       required
                       value={password}
                       onChange={(e) => setPassword(e.target.value)}
                       className="mt-1 block w-full rounded-md border-stone-300 shadow-sm focus:border-stone-500 focus:ring-stone-500 sm:text-sm border p-2"
                       placeholder="••••••••"
                     />
                     {step === 'register' && <PasswordStrengthMeter password={password} />}
                   </div>
                   {step === 'register' && (
                     <div>
                       <label className="block text-sm font-medium text-stone-700">Confirm Password</label>
                       <input
                         type="password"
                         required
                         value={confirmPassword}
                         onChange={(e) => setConfirmPassword(e.target.value)}
                         className="mt-1 block w-full rounded-md border-stone-300 shadow-sm focus:border-stone-500 focus:ring-stone-500 sm:text-sm border p-2"
                         placeholder="••••••••"
                       />
                     </div>
                   )}

                   <button
                     type="submit"
                     disabled={isLoading}
                     className="w-full mt-4 flex justify-center rounded-md bg-stone-900 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-stone-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-900 disabled:opacity-70 disabled:cursor-not-allowed"
                   >
                     {isLoading ? (
                       <div className="flex items-center">
                         <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                           <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                           <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                         </svg>
                         Processing...
                       </div>
                     ) : (
                       step === 'login' ? 'Sign In' : 'Sign Up'
                     )}
                   </button>
                 </form>
               )}

               {step !== 'mfa' && step !== 'mfa-setup' && (
                 <div className="mt-6 flex justify-center text-sm">
                   <span className="text-stone-500">
                     {step === 'login' ? "Don't have an account? " : "Already have an account? "}
                   </span>
                   <button 
                     onClick={() => {
                         setStep(step === 'login' ? 'register' : 'login');
                         setError('');
                     }}
                     className="ml-1 font-medium text-gold-600 hover:text-gold-500"
                   >
                     {step === 'login' ? 'Sign up now' : 'Sign in'}
                   </button>
                 </div>
               )}
            </div>
            
            <button 
                onClick={handleClose}
                className="absolute top-4 right-4 text-stone-400 hover:text-stone-600"
            >
                <span className="sr-only">Close</span>
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
