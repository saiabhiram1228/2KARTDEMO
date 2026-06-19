import React, { useState } from 'react';
import { ShoppingBag, Key, Phone, Mail, ShieldAlert, UserCheck, X, Lock, ArrowRight, Sparkles } from 'lucide-react';
import { auth, db } from '../lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { signInWithPopup, GoogleAuthProvider, createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: { name: string; email: string; phone?: string; isAdmin: boolean }) => void;
}

export default function AuthModal({ isOpen, onClose, onLoginSuccess }: AuthModalProps) {
  const [isSignUp, setIsSignUp] = useState(false);
  
  // State for user login / signup fields
  const [userPhone, setUserPhone] = useState('');
  const [userPassword, setUserPassword] = useState('');
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [infoMessage, setInfoMessage] = useState('');

  if (!isOpen) return null;

  // Handler for customer login + auto-signup check
  const handleUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    
    // Normalise phone input by removing whitespace
    const phoneTrimmed = userPhone.trim();
    const pwdTrimmed = userPassword.trim();

    if (!phoneTrimmed || !pwdTrimmed) {
      setError('Please provide both your Phone Number and Password.');
      return;
    }

    // 1. Check if they entered the requested Admin Credentials in Customer Login
    if (phoneTrimmed === '7013402003' && pwdTrimmed === 'ASDFGHJKL@1289') {
      onLoginSuccess({
        name: 'Store Admin',
        email: 'admin@2kart.com',
        phone: phoneTrimmed,
        isAdmin: true
      });
      onClose();
      return;
    }

    setLoading(true);

    try {
      if (isSignUp) {
        // Sign up flow
        if (!userName.trim() || !userEmail.trim()) {
          setError('Please provide your name and email to proceed with signup.');
          setLoading(false);
          return;
        }

        if (pwdTrimmed.length < 6) {
          setError('Password must be at least 6 characters long to register.');
          setLoading(false);
          return;
        }

        // 1. Register with Firebase Authentication
        try {
          await createUserWithEmailAndPassword(auth, userEmail.trim(), pwdTrimmed);
        } catch (authErr: any) {
          console.warn('Firebase Auth registration warning/error:', authErr);
          if (authErr.code === 'auth/email-already-in-use') {
            setError('This email address is already in use by another account.');
            setLoading(false);
            return;
          } else if (authErr.code === 'auth/invalid-email') {
            setError('Invalid email address format.');
            setLoading(false);
            return;
          } else if (authErr.code === 'auth/weak-password') {
            setError('The password is too weak. Please use at least 6 characters.');
            setLoading(false);
            return;
          }
        }

        // 2. Save complete profile in Firestore 'users' collection
        const userRef = doc(db, 'users', phoneTrimmed);
        await setDoc(userRef, {
          name: userName.trim(),
          email: userEmail.trim(),
          phone: phoneTrimmed,
          password: pwdTrimmed,
          createdAt: new Date().toISOString(),
          authProvider: 'phone_password'
        });

        onLoginSuccess({
          name: userName.trim(),
          email: userEmail.trim(),
          phone: phoneTrimmed,
          isAdmin: false
        });
        onClose();
      } else {
        // Login flow: check if account exists in Firestore
        const userRef = doc(db, 'users', phoneTrimmed);
        const userSnap = await getDoc(userRef);

        if (userSnap.exists()) {
          const userData = userSnap.data();
          if (userData.password === pwdTrimmed) {
            
            // Sync with Firebase Auth for rules security
            if (userData.email) {
              try {
                await signInWithEmailAndPassword(auth, userData.email, pwdTrimmed);
              } catch (authErr: any) {
                console.warn('Firebase Auth sign-in warning:', authErr);
                // If account exists in Firestore but not in Firebase Auth, create it dynamically
                if (authErr.code === 'auth/user-not-found' || authErr.code === 'auth/invalid-credential') {
                  try {
                    await createUserWithEmailAndPassword(auth, userData.email, pwdTrimmed);
                  } catch (recreateErr) {
                    console.error('Failed to auto-recreate user in Firebase Auth backend:', recreateErr);
                  }
                }
              }
            }

            onLoginSuccess({
              name: userData.name || 'Customer',
              email: userData.email || '',
              phone: phoneTrimmed,
              isAdmin: false
            });
            onClose();
          } else {
            setError('Incorrect password for this phone number. Please check your spelling and try again.');
          }
        } else {
          // USER DOES NOT EXIST in Firestore
          // We trigger the signup transition dynamically!
          setIsSignUp(true);
          setInfoMessage('No account matches this phone number. Complete the form below to register and keep shopping instantly!');
        }
      }
    } catch (err: any) {
      console.error('Customer Auth Error:', err);
      setError(err.message || 'Authentication server error. Try again shortly.');
    } finally {
      setLoading(false);
    }
  };

  // Google Authentication handler
  const handleGoogleSignIn = async () => {
    setError('');
    setInfoMessage('');
    setLoading(true);

    try {
      const provider = new GoogleAuthProvider();
      // Enforce signInWithPopup as mandated by the firebase-integration skill
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      const userRef = doc(db, 'users', user.uid);
      const userSnap = await getDoc(userRef);

      const resolvedName = user.displayName || 'Google Customer';
      const resolvedEmail = user.email || '';

      if (!userSnap.exists()) {
        await setDoc(userRef, {
          name: resolvedName,
          email: resolvedEmail,
          phone: user.phoneNumber || '',
          createdAt: new Date().toISOString(),
          authProvider: 'google'
        });
      }

      onLoginSuccess({
        name: resolvedName,
        email: resolvedEmail,
        phone: user.phoneNumber || undefined,
        isAdmin: false
      });
      onClose();
    } catch (err: any) {
      console.error('Google Sign-In Error:', err);
      setError(err.message || 'Google authentication process aborted.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="relative w-full max-w-md overflow-hidden bg-white rounded shadow-2xl border border-slate-200 flex flex-col">
        {/* Header decoration */}
        <div className="h-1.5 bg-amber-400"></div>
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-slate-600 focus:outline-none"
        >
          <X className="w-6 h-6" />
        </button>

        <div className="p-6">
          <div className="flex justify-center mb-4">
            <div className="flex items-center space-x-2 bg-slate-900 p-3 rounded-full border border-slate-800 shadow-sm">
              <ShoppingBag className="w-8 h-8 text-amber-400 stroke-[2.5]" />
              <span className="text-xl font-bold tracking-tighter italic text-amber-400">
                2KART<span className="text-white">STORE</span>
              </span>
            </div>
          </div>

          <h2 className="text-md font-black text-center text-slate-900 mb-6 uppercase tracking-tight">
            Sign In / Sign Up to India's Smart Store
          </h2>

          <div className="bg-slate-50 border border-slate-200 rounded p-3 mb-4 text-[11px] leading-relaxed text-slate-600 font-mono">
            <strong>Store Login Hint:</strong> Register with any phone & password. <br />
            To demo Admin Console, enter:<br />
            Phone: <code className="font-semibold text-amber-700 bg-slate-200 px-1 rounded">7013402003</code> | Password: <code className="font-semibold text-amber-700 bg-slate-200 px-1 rounded">ASDFGHJKL@1289</code>
          </div>

          {error && (
            <div className="flex items-center space-x-2 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded mb-4 font-semibold">
              <ShieldAlert className="w-4 h-4 shrink-0 shadow-xs" />
              <span>{error}</span>
            </div>
          )}

          {infoMessage && (
            <div className="flex items-center space-x-2 p-3 bg-amber-50 border border-amber-200 text-slate-800 text-xs rounded mb-4 font-bold">
              <Sparkles className="w-4 h-4 text-amber-500 shrink-0 animate-bounce" />
              <span>{infoMessage}</span>
            </div>
          )}

          {/* Single Customers login form */}
          <form onSubmit={handleUserSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1 font-mono">
                Phone Number
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <Phone className="w-4 h-4" />
                </span>
                <input
                  type="tel"
                  required
                  placeholder="Enter phone number (e.g. 7013402003)"
                  value={userPhone}
                  onChange={(e) => setUserPhone(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-amber-500 outline-none transition-all font-medium"
                />
              </div>
            </div>

            {isSignUp && (
              <>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1 font-mono">
                    Full Name
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                      <UserCheck className="w-4 h-4" />
                    </span>
                    <input
                      type="text"
                      required
                      placeholder="Enter your full name"
                      value={userName}
                      onChange={(e) => setUserName(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-amber-500 outline-none transition-all font-medium"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1 font-mono">
                    Email Address
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                      <Mail className="w-4 h-4" />
                    </span>
                    <input
                      type="email"
                      required
                      placeholder="Enter your email address"
                      value={userEmail}
                      onChange={(e) => setUserEmail(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-amber-500 outline-none transition-all font-medium"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1 font-mono">
                Password
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <Lock className="w-4 h-4" />
                </span>
                <input
                  type="password"
                  required
                  placeholder="Enter password"
                  value={userPassword}
                  onChange={(e) => setUserPassword(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-amber-500 outline-none transition-all font-medium"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-amber-400 hover:bg-amber-500 disabled:bg-amber-200 text-slate-900 font-black rounded text-xs uppercase tracking-wider shadow-sm transition-colors flex items-center justify-center space-x-1"
            >
              {loading ? (
                <span>Authenticating secure records...</span>
              ) : (
                <>
                  <span>{isSignUp ? 'Create Account & Log In' : 'Sign In / Register Customer'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <div className="flex items-center justify-between mt-3 text-xs">
              <button
                type="button"
                onClick={() => {
                  setIsSignUp(!isSignUp);
                  setError('');
                  setInfoMessage('');
                }}
                className="text-amber-600 font-extrabold hover:underline text-left"
              >
                {isSignUp ? 'Already registered? Log In instead' : 'No account yet? Register dynamically using credentials'}
              </button>
            </div>

            {/* Standardized social login trigger */}
            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200"></div>
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white px-2 text-slate-400 font-bold tracking-wider font-mono">Or Continue With</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="w-full py-2 px-4 border border-slate-300 rounded shadow-xs text-xs font-bold uppercase tracking-wider text-slate-700 bg-white hover:bg-slate-50 transition-colors flex items-center justify-center space-x-2"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v3.9h6.6c-.28 1.49-1.12 2.76-2.39 3.61v3h3.84c2.25-2.07 3.54-5.11 3.54-8.74a12.27 12.27 0 0 0-1.85-.7z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.9l-3.84-3c-1.08.72-2.47 1.15-4.09 1.15-3.15 0-5.83-2.12-6.78-4.98H1.36v3.1A12 12 0 0 0 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.22 14.27a7.22 7.22 0 0 1 0-4.54V6.63H1.36a12 12 0 0 0 0 10.74l3.86-3.1z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.36 6.63l3.86 3.1c.95-2.86 3.63-4.98 6.78-4.98z"
                />
              </svg>
              <span>Google Auth Setup</span>
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-[10px] text-gray-400">
              By continuing, you agree to 2KART's terms of use and secure purchase declarations.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
