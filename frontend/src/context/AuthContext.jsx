import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  supabase,
  signInWithEmail,
  signUpWithEmail,
  signInWithGoogle,
  signOutUser,
  fetchUserProfile,
} from '../services/supabase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // Modal Control
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authModalMode, setAuthModalMode] = useState('login'); // 'login' | 'signup'

  // Load and refresh clinical profile from `profiles` table
  const refreshProfile = useCallback(async (userId, fallbackUser = null) => {
    if (!userId) {
      setProfile(null);
      return;
    }
    try {
      const userProfile = await fetchUserProfile(userId);
      if (userProfile) {
        setProfile(userProfile);
      } else if (fallbackUser) {
        setProfile({
          id: fallbackUser.id,
          email: fallbackUser.email,
          full_name: fallbackUser.user_metadata?.full_name || fallbackUser.email?.split('@')[0] || 'Patient',
          role: 'patient',
          preferred_language: 'en'
        });
      }
    } catch (err) {
      console.warn('Profile refresh notice:', err);
    }
  }, []);

  // Listen to Supabase Auth state changes
  useEffect(() => {
    let mounted = true;

    async function initAuth() {
      try {
        const { data: { session: initialSession } } = await supabase.auth.getSession();
        if (mounted) {
          setSession(initialSession);
          setUser(initialSession?.user || null);
          if (initialSession?.user) {
            await refreshProfile(initialSession.user.id, initialSession.user);
          }
        }
      } catch (err) {
        console.warn('Auth init note:', err);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    initAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
      if (!mounted) return;
      setSession(newSession);
      setUser(newSession?.user || null);
      if (newSession?.user) {
        await refreshProfile(newSession.user.id, newSession.user);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription?.unsubscribe();
    };
  }, [refreshProfile]);

  const openLogin = useCallback(() => {
    setAuthModalMode('login');
    setShowAuthModal(true);
  }, []);

  const openSignUp = useCallback(() => {
    setAuthModalMode('signup');
    setShowAuthModal(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setShowAuthModal(false);
  }, []);

  const login = useCallback(async (email, password) => {
    const data = await signInWithEmail(email, password);
    setShowAuthModal(false);
    return data;
  }, []);

  const signup = useCallback(async (email, password, metadata) => {
    const data = await signUpWithEmail(email, password, metadata);
    setShowAuthModal(false);
    return data;
  }, []);

  const loginWithGoogle = useCallback(async () => {
    return await signInWithGoogle();
  }, []);

  const logout = useCallback(async () => {
    await signOutUser();
    setUser(null);
    setProfile(null);
    setSession(null);
  }, []);

  const value = {
    user,
    session,
    profile,
    loading,
    isLoggedIn: !!user,
    isDoctor: profile?.role === 'doctor',
    showAuthModal,
    authModalMode,
    setAuthModalMode,
    openLogin,
    openSignUp,
    closeAuthModal,
    login,
    signup,
    loginWithGoogle,
    logout,
    refreshProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

