import React, { useState } from 'react';
import { X, User, Phone, Lock, MapPin, ArrowRight, UserCheck, Eye, EyeOff, Gift } from 'lucide-react';
import { apiService } from '../services/api';

const DEFAULT_CUSTOMER_ACCOUNTS = [
  {
    id: 101,
    name: 'Anand Kumar',
    mobile: '7200622221',
    phone: '7200622221',
    email: 'anand.kumar@gmail.com',
    password: 'password123',
    address: 'Plot No. 12, Anna Nagar, Chennai, TN - 600040',
    role: 'customer'
  },
  {
    id: 102,
    name: 'Kavitha R.',
    mobile: '9876543210',
    phone: '9876543210',
    email: 'kavitha.r@gmail.com',
    password: 'password123',
    address: '45, West Car Street, Tirunelveli, TN - 627001',
    role: 'customer'
  }
];

const getRegisteredUsers = () => {
  try {
    const saved = localStorage.getItem('yg_registered_users');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Automatically purge old auto-generated fallback accounts
        const validUsers = parsed.filter(u => u && u.name && !u.name.startsWith('Customer ('));
        if (validUsers.length !== parsed.length) {
          localStorage.setItem('yg_registered_users', JSON.stringify(validUsers));
        }
        const existingMobiles = new Set(validUsers.map(u => u.mobile || u.phone));
        const missing = DEFAULT_CUSTOMER_ACCOUNTS.filter(u => !existingMobiles.has(u.mobile));
        return [...validUsers, ...missing];
      }
    }
  } catch (e) {}
  return DEFAULT_CUSTOMER_ACCOUNTS;
};

export default function AuthModal({ isOpen, onClose, onLogin, initialTab = 'login', promptReason = '', referralCode = '' }) {
  const [activeTab, setActiveTab] = useState(initialTab); // 'login' | 'signup'
  
  // Login Form State
  const [loginMobile, setLoginMobile] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  // Sign Up Form State
  const [signUpName, setSignUpName] = useState('');
  const [signUpMobile, setSignUpMobile] = useState('');
  const [signUpAddress, setSignUpAddress] = useState('');
  const [signUpPassword, setSignUpPassword] = useState('');
  const [showSignUpPassword, setShowSignUpPassword] = useState(false);
  const [signUpError, setSignUpError] = useState('');
  const [signingUp, setSigningUp] = useState(false);
  // Pre-filled from a ?ref= link if that's how the visitor arrived, but also
  // freely editable — someone who just heard a code verbally (not via a
  // link) previously had no way to enter it at all.
  const [signUpReferralCode, setSignUpReferralCode] = useState(referralCode || '');

  if (!isOpen) return null;

  // Offline-only fallback so the storefront stays browsable (and the two demo
  // accounts still work) when the PHP backend can't be reached at all.
  const loginOffline = (cleanMobile, password) => {
    const registeredUsers = getRegisteredUsers();
    const existingUser = registeredUsers.find(u => (u.mobile && u.mobile === cleanMobile) || (u.phone && u.phone === cleanMobile));

    if (!existingUser || (existingUser.name && existingUser.name.startsWith('Customer ('))) {
      setLoginError(`❌ No account registered with +91 ${cleanMobile}. Please click "New Sign Up" below to create an account.`);
      return;
    }
    if (existingUser.password && existingUser.password !== password) {
      setLoginError('❌ Incorrect password for this mobile number. Please check and try again.');
      return;
    }

    const userObj = { ...existingUser, role: 'customer' };
    localStorage.setItem('yg_customer_session', JSON.stringify(userObj));
    onLogin(userObj);
    onClose();
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');
    const cleanMobile = loginMobile.trim();
    if (!cleanMobile || cleanMobile.length < 10) {
      setLoginError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!loginPassword || loginPassword.length < 4) {
      setLoginError('Please enter your password (minimum 4 characters).');
      return;
    }

    setLoggingIn(true);
    const connected = await apiService.isBackendConnected();
    if (!connected) {
      setLoggingIn(false);
      loginOffline(cleanMobile, loginPassword);
      return;
    }

    const res = await apiService.loginCustomer({ phone: cleanMobile, password: loginPassword });
    setLoggingIn(false);

    if (!res.success) {
      setLoginError(`❌ ${res.message || 'Login failed. Please check your credentials.'}`);
      return;
    }

    const userObj = { ...res.data, mobile: res.data.phone, role: 'customer' };
    localStorage.setItem('yg_customer_session', JSON.stringify(userObj));
    onLogin(userObj);
    onClose();
  };

  // Offline-only fallback — mirrors the previous localStorage-only signup so
  // the storefront still works as a demo when the PHP backend is down.
  const signUpOffline = (cleanName, cleanMobile, cleanAddress) => {
    const registeredUsers = getRegisteredUsers();
    const newUserObj = {
      id: Date.now(),
      name: cleanName,
      mobile: cleanMobile,
      phone: cleanMobile,
      email: '',
      address: cleanAddress,
      password: signUpPassword,
      role: 'customer',
      total_orders: 0,
      total_spent: 0,
      status: 'active',
      created_at: new Date().toISOString().split('T')[0]
    };
    const updatedList = [newUserObj, ...registeredUsers];
    localStorage.setItem('yg_registered_users', JSON.stringify(updatedList));
    localStorage.setItem('yg_customer_session', JSON.stringify(newUserObj));
    window.dispatchEvent(new Event('yg_data_updated'));
    onLogin(newUserObj);
    onClose();
  };

  const handleSignUpSubmit = async (e) => {
    e.preventDefault();
    setSignUpError('');

    const cleanName = signUpName.trim();
    const cleanMobile = signUpMobile.trim();
    const cleanAddress = signUpAddress.trim();

    if (!cleanName) {
      setSignUpError('Full Name is required.');
      return;
    }
    if (!cleanMobile || cleanMobile.length < 10) {
      setSignUpError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!cleanAddress) {
      setSignUpError('Delivery Address is required for orders.');
      return;
    }
    if (!signUpPassword || signUpPassword.length < 4) {
      setSignUpError('Password must be at least 4 characters.');
      return;
    }

    setSigningUp(true);
    const connected = await apiService.isBackendConnected();
    if (!connected) {
      setSigningUp(false);
      signUpOffline(cleanName, cleanMobile, cleanAddress);
      return;
    }

    const res = await apiService.registerCustomer({
      name: cleanName,
      phone: cleanMobile,
      email: '',
      password: signUpPassword,
      address: cleanAddress,
      referral_code: signUpReferralCode.trim() || undefined
    });
    setSigningUp(false);

    if (!res.success) {
      setSignUpError(`⚠️ ${res.message || 'Could not create your account. Please try again.'}`);
      return;
    }

    const newUserObj = { ...res.data, mobile: res.data.phone, role: 'customer' };
    // Keep a local cache too, so this account is still usable if the backend
    // becomes unreachable later in the same browser (offline login fallback).
    const registeredUsers = getRegisteredUsers();
    localStorage.setItem('yg_registered_users', JSON.stringify([{ ...newUserObj, password: signUpPassword }, ...registeredUsers]));
    localStorage.setItem('yg_customer_session', JSON.stringify(newUserObj));
    window.dispatchEvent(new Event('yg_data_updated'));

    onLogin(newUserObj);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-xs p-4 overflow-y-auto animate-fade-in">
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-amber-200 overflow-hidden my-8">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-2 rounded-full bg-slate-100 hover:bg-amber-100 text-slate-600 hover:text-amber-900 transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Top Header Banner */}
        <div className="bg-gradient-to-r from-amber-50 via-amber-100 to-amber-50 p-6 text-slate-900 text-center space-y-1 border-b border-amber-200">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-800/90 border border-amber-700 flex items-center justify-center mb-2">
            <UserCheck className="w-6 h-6 text-amber-200" />
          </div>
          <h2 className="text-xl font-extrabold font-serif-heading">
            {activeTab === 'login' ? 'Customer Login' : 'Create New Account'}
          </h2>
          <p className="text-xs text-amber-800/80">
            {promptReason || 'Access verified customer reviews, orders & instant checkout'}
          </p>
        </div>

        {/* Tab Switcher (2 Clean Tabs: Login & Sign Up) */}
        <div className="flex border-b border-slate-100 text-xs font-bold bg-amber-50/40">
          <button
            onClick={() => setActiveTab('login')}
            className={`flex-1 py-3 transition text-center border-b-2 ${
              activeTab === 'login' ? 'border-amber-600 text-amber-900 bg-white font-extrabold' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Login
          </button>
          <button
            onClick={() => setActiveTab('signup')}
            className={`flex-1 py-3 transition text-center border-b-2 ${
              activeTab === 'signup' ? 'border-amber-600 text-amber-900 bg-white font-extrabold' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            New Sign Up
          </button>
        </div>

        {/* Tab 1: Login Form */}
        {activeTab === 'login' && (
          <form onSubmit={handleLoginSubmit} className="p-6 space-y-4">
            {loginError && (
              <div className="bg-rose-50 text-rose-700 p-3 rounded-xl text-xs font-bold border border-rose-200">
                {loginError}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">Mobile Number *</label>
              <div className="relative">
                <input
                  type="tel"
                  maxLength={10}
                  required
                  value={loginMobile}
                  onChange={(e) => setLoginMobile(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 10-digit mobile number"
                  className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
                <Phone className="w-4 h-4 text-amber-700 absolute left-3 top-3" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">Password *</label>
              <div className="relative">
                <input
                  type={showLoginPassword ? 'text' : 'password'}
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full pl-9 pr-10 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
                <Lock className="w-4 h-4 text-amber-700 absolute left-3 top-3" />
                <button
                  type="button"
                  onClick={() => setShowLoginPassword(prev => !prev)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700 transition-colors"
                  aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                  tabIndex={-1}
                >
                  {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white font-extrabold text-xs py-3 rounded-xl shadow-lg transition flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <span>{loggingIn ? 'Logging in...' : 'LOGIN NOW'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <p className="text-[11px] text-center text-slate-500">
              Don't have an account?{' '}
              <button type="button" onClick={() => setActiveTab('signup')} className="text-amber-700 font-bold hover:underline">
                Sign Up Here
              </button>
            </p>
          </form>
        )}

        {/* Tab 2: New User Sign Up Form */}
        {activeTab === 'signup' && (
          <form onSubmit={handleSignUpSubmit} className="p-6 space-y-3.5">
            {signUpError && (
              <div className="bg-rose-50 text-rose-700 p-3 rounded-xl text-xs font-bold border border-rose-200">
                {signUpError}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">Full Name *</label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={signUpName}
                  onChange={(e) => setSignUpName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
                <User className="w-4 h-4 text-amber-700 absolute left-3 top-2.5" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">Mobile Number *</label>
              <div className="relative">
                <input
                  type="tel"
                  maxLength={10}
                  required
                  value={signUpMobile}
                  onChange={(e) => setSignUpMobile(e.target.value.replace(/\D/g, ''))}
                  placeholder="10-digit mobile number"
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
                <Phone className="w-4 h-4 text-amber-700 absolute left-3 top-2.5" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">Delivery Address *</label>
              <div className="relative">
                <textarea
                  required
                  rows={2}
                  value={signUpAddress}
                  onChange={(e) => setSignUpAddress(e.target.value)}
                  placeholder="House No, Street, City, Pincode"
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
                <MapPin className="w-4 h-4 text-amber-700 absolute left-3 top-3" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">Referral Code (Optional)</label>
              <div className="relative">
                <input
                  type="text"
                  value={signUpReferralCode}
                  onChange={(e) => setSignUpReferralCode(e.target.value.toUpperCase())}
                  placeholder="Got a code from a friend? Enter it here"
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold uppercase tracking-wider focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
                <Gift className="w-4 h-4 text-amber-700 absolute left-3 top-2.5" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">Create Password *</label>
              <div className="relative">
                <input
                  type={showSignUpPassword ? 'text' : 'password'}
                  required
                  value={signUpPassword}
                  onChange={(e) => setSignUpPassword(e.target.value)}
                  placeholder="Choose password"
                  className="w-full pl-9 pr-10 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
                <Lock className="w-4 h-4 text-amber-700 absolute left-3 top-2.5" />
                <button
                  type="button"
                  onClick={() => setShowSignUpPassword(prev => !prev)}
                  className="absolute right-3 top-2 text-slate-400 hover:text-slate-700 transition-colors"
                  aria-label={showSignUpPassword ? 'Hide password' : 'Show password'}
                  tabIndex={-1}
                >
                  {showSignUpPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={signingUp}
              className="w-full bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white font-extrabold text-xs py-3 rounded-xl shadow-lg transition flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <span>{signingUp ? 'Creating Account...' : 'CREATE ACCOUNT'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

      </div>
    </div>
  );
}
