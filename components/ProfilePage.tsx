import React, { useState, useEffect } from 'react';
import { User } from '../types';
import { authService } from '../services/authService';

interface ProfilePageProps {
  user: User | null;
  onUpdateUser: (user: User) => void;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({ user, onUpdateUser }) => {
  const [activeTab, setActiveTab] = useState<'details' | 'security'>('details');
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [mfaSetup, setMfaSetup] = useState<{ secret: string; otpauthUrl: string } | null>(null);
  const [mfaCode, setMfaCode] = useState('');
  const [mfaError, setMfaError] = useState('');
  
  // Profile Form State
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [phone, setPhone] = useState(user?.phoneNumber || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwError, setPwError] = useState('');

  useEffect(() => {
    if (user) {
      setName(user.name);
      setEmail(user.email);
      setBio(user.bio || '');
      setPhone(user.phoneNumber || '');
    }
  }, [user]);

  if (!user) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-serif text-stone-900">Please sign in to view your profile.</h2>
      </div>
    );
  }

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage('');
    try {
      const updatedUser = await authService.updateProfile(user.id, { 
        name, 
        bio,
        phoneNumber: phone
      });
      onUpdateUser(updatedUser);
      setMessage('Profile updated successfully.');
    } catch (err) {
      setMessage('Failed to update profile.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError('');
    setMessage('');
    if (newPassword !== confirmPassword) {
      setPwError('New passwords do not match.');
      return;
    }
    const validation = authService.validatePassword(newPassword);
    if (!validation.isValid) {
      setPwError('Password too weak: ' + validation.errors.join(', '));
      return;
    }
    try {
      await authService.changePassword(user.email, currentPassword, newPassword);
      setMessage('Password changed successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setPwError(err.message || 'Failed to change password.');
    }
  };

  const startMfaSetup = async () => {
    setIsLoading(true);
    setMessage('');
    setMfaError('');
    try {
      const setup = await authService.beginTotpSetup(user.id);
      setMfaSetup(setup);
    } catch (err: any) {
      setMessage(err.message || 'Failed to start MFA setup.');
    } finally {
      setIsLoading(false);
    }
  };

  const confirmMfaSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setMfaError('');
    try {
      const updatedUser = await authService.confirmTotpSetup(user.id, mfaCode);
      onUpdateUser(updatedUser);
      setMfaSetup(null);
      setMfaCode('');
      setMessage('MFA enabled.');
    } catch (err: any) {
      setMfaError(err.message || 'Invalid verification code.');
    } finally {
      setIsLoading(false);
    }
  };

  const cancelMfaSetup = () => {
    setMfaSetup(null);
    setMfaCode('');
    setMfaError('');
  };

  const disableMfa = async () => {
    setIsLoading(true);
    setMessage('');
    try {
      const updatedUser = await authService.disableMfa(user.id);
      onUpdateUser(updatedUser);
      setMessage('MFA disabled.');
    } catch (err: any) {
      setMessage(err.message || 'Failed to update security settings.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="md:flex md:gap-x-8">
        {/* Sidebar */}
        <div className="md:w-64 flex-shrink-0 mb-8 md:mb-0">
          <div className="bg-white rounded-lg shadow-sm border border-stone-200 p-6">
            <div className="flex flex-col items-center mb-6">
               <div className="w-20 h-20 rounded-full bg-stone-200 flex items-center justify-center text-3xl font-bold text-stone-700 mb-4 border border-stone-300">
                  {user.name.charAt(0).toUpperCase()}
               </div>
               <h3 className="font-bold text-lg text-stone-900 text-center">{user.name}</h3>
               <p className="text-sm text-stone-500">{user.email}</p>
               <span className="mt-2 inline-flex items-center rounded-md bg-stone-100 px-2 py-1 text-xs font-medium text-stone-600 ring-1 ring-inset ring-stone-500/10 uppercase">
                  {user.role}
               </span>
            </div>
            
            <nav className="space-y-1">
              <button
                onClick={() => setActiveTab('details')}
                className={`w-full text-left px-3 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'details' ? 'bg-stone-100 text-stone-900' : 'text-stone-600 hover:bg-stone-50'}`}
              >
                Personal Details
              </button>
              <button
                onClick={() => setActiveTab('security')}
                className={`w-full text-left px-3 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'security' ? 'bg-stone-100 text-stone-900' : 'text-stone-600 hover:bg-stone-50'}`}
              >
                Security & Login
              </button>
            </nav>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1">
           {message && (
             <div className="mb-6 bg-green-50 text-green-700 px-4 py-3 rounded-md border border-green-200 text-sm">
               {message}
             </div>
           )}

           {activeTab === 'details' && (
             <div className="bg-white rounded-lg shadow-sm border border-stone-200 p-8">
               <h2 className="text-2xl font-serif font-bold text-stone-900 mb-6">Personal Details</h2>
               <form onSubmit={handleUpdateProfile} className="space-y-6 max-w-2xl">
                  <div>
                    <label className="block text-sm font-medium text-stone-700">Full Name</label>
                    <input type="text" value={name} onChange={e => setName(e.target.value)} className="mt-1 block w-full rounded-md border-stone-300 shadow-sm focus:border-stone-500 focus:ring-stone-500 border p-2" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-stone-700">Email (Read Only)</label>
                    <input type="email" value={email} disabled className="mt-1 block w-full rounded-md bg-stone-100 border-stone-300 shadow-sm text-stone-500 border p-2 cursor-not-allowed" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-stone-700">Phone Number</label>
                    <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+1 (555) 000-0000" className="mt-1 block w-full rounded-md border-stone-300 shadow-sm focus:border-stone-500 focus:ring-stone-500 border p-2" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-stone-700">Bio</label>
                    <textarea rows={4} value={bio} onChange={e => setBio(e.target.value)} placeholder="Tell us a bit about your style..." className="mt-1 block w-full rounded-md border-stone-300 shadow-sm focus:border-stone-500 focus:ring-stone-500 border p-2" />
                  </div>
                  <div className="pt-4">
                    <button type="submit" disabled={isLoading} className="bg-stone-900 text-white px-6 py-2 rounded-md hover:bg-stone-800 disabled:opacity-50">
                      {isLoading ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
               </form>
             </div>
           )}

           {activeTab === 'security' && (
             <div className="bg-white rounded-lg shadow-sm border border-stone-200 p-8">
               <h2 className="text-2xl font-serif font-bold text-stone-900 mb-6">Security Settings</h2>
               
               <div className="border-b border-stone-100 pb-8 mb-8">
                 <div className="flex items-center justify-between">
                   <div>
                     <h3 className="text-lg font-medium text-stone-900">Multi-Factor Authentication (MFA)</h3>
                     <p className="text-sm text-stone-500 mt-1">Use Google Authenticator for 6-digit codes.</p>
                   </div>
                   {user.mfaEnabled ? (
                     <button
                       onClick={disableMfa}
                       disabled={isLoading}
                       className="text-sm font-medium text-red-600 hover:text-red-700 disabled:opacity-50"
                     >
                       Disable
                     </button>
                   ) : (
                     <button
                       onClick={startMfaSetup}
                       disabled={isLoading}
                       className="text-sm font-medium text-stone-700 hover:text-stone-900 disabled:opacity-50"
                     >
                       Set up
                     </button>
                   )}
                 </div>
                 
                 {user.mfaEnabled && (
                   <div className="mt-6 bg-stone-50 p-4 rounded-md border border-stone-200">
                     <p className="text-sm text-stone-700 font-medium mb-2">MFA is Active</p>
                     <p className="text-xs text-stone-500">Open Google Authenticator to get your 6-digit code at sign in.</p>
                   </div>
                 )}

                 {!user.mfaEnabled && mfaSetup && (
                   <div className="mt-6 bg-stone-50 p-4 rounded-md border border-stone-200">
                     <p className="text-sm text-stone-700 font-medium mb-3">Set up Google Authenticator</p>
                     <div className="flex flex-col sm:flex-row gap-4 sm:items-center">
                       <img
                         src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(mfaSetup.otpauthUrl)}`}
                         alt="MFA QR Code"
                         className="w-40 h-40 border border-stone-200 bg-white"
                       />
                       <div className="text-xs text-stone-600 space-y-2">
                         <p>Scan the QR code, or enter this key manually:</p>
                         <p className="font-mono bg-white border border-stone-200 rounded px-2 py-1 inline-block">{mfaSetup.secret}</p>
                       </div>
                     </div>

                     <form onSubmit={confirmMfaSetup} className="mt-4 space-y-3">
                       <div>
                         <label className="block text-sm font-medium text-stone-700">Authenticator Code</label>
                         <input
                           type="text"
                           required
                           value={mfaCode}
                           onChange={(e) => setMfaCode(e.target.value)}
                           className="mt-1 block w-full rounded-md border-stone-300 shadow-sm focus:border-stone-500 focus:ring-stone-500 border p-2 text-center tracking-widest"
                           placeholder="123456"
                           maxLength={6}
                         />
                         {mfaError && (
                           <p className="text-xs text-red-600 mt-1">{mfaError}</p>
                         )}
                       </div>
                       <div className="flex flex-col sm:flex-row gap-2">
                         <button
                           type="submit"
                           disabled={isLoading}
                           className="flex-1 bg-stone-900 text-white px-4 py-2 rounded-md hover:bg-stone-800 disabled:opacity-50"
                         >
                           {isLoading ? 'Verifying...' : 'Verify & Enable'}
                         </button>
                         <button
                           type="button"
                           onClick={cancelMfaSetup}
                           className="flex-1 border border-stone-300 text-stone-700 px-4 py-2 rounded-md hover:bg-stone-100"
                         >
                           Cancel
                         </button>
                       </div>
                     </form>
                   </div>
                 )}
               </div>

               <div>
                 <h3 className="text-lg font-medium text-stone-900 mb-4">Password</h3>
                 <form className="space-y-4 max-w-md" onSubmit={handleChangePassword}>
                   {pwError && <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded">{pwError}</div>}
                   <div>
                     <label className="block text-sm font-medium text-stone-700">Current Password</label>
                     <input
                       type="password"
                       value={currentPassword}
                       onChange={(e) => setCurrentPassword(e.target.value)}
                       className="mt-1 block w-full rounded-md border-stone-300 shadow-sm focus:border-stone-500 focus:ring-stone-500 sm:text-sm border p-2"
                       required
                     />
                   </div>
                   <div>
                     <label className="block text-sm font-medium text-stone-700">New Password</label>
                     <input
                       type="password"
                       value={newPassword}
                       onChange={(e) => setNewPassword(e.target.value)}
                       className="mt-1 block w-full rounded-md border-stone-300 shadow-sm focus:border-stone-500 focus:ring-stone-500 sm:text-sm border p-2"
                       required
                     />
                   </div>
                   <div>
                     <label className="block text-sm font-medium text-stone-700">Confirm New Password</label>
                     <input
                       type="password"
                       value={confirmPassword}
                       onChange={(e) => setConfirmPassword(e.target.value)}
                       className="mt-1 block w-full rounded-md border-stone-300 shadow-sm focus:border-stone-500 focus:ring-stone-500 sm:text-sm border p-2"
                       required
                     />
                   </div>
                   <button
                     type="submit"
                     disabled={isLoading}
                     className="bg-stone-900 text-white px-6 py-2 rounded-md hover:bg-stone-800 disabled:opacity-50"
                   >
                     {isLoading ? 'Updating...' : 'Update Password'}
                   </button>
                 </form>
               </div>
             </div>
           )}
        </div>
      </div>
    </div>
  );
};
