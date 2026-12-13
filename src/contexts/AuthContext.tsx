import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import { clampStr, FIELD_LIMITS, type UserProfile } from '../types/church';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  signingIn: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  updateChurchSettings: (churchName: string, currencySymbol: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser) {
        setProfile(null);
        setAuthReady(true);
        return;
      }

      const userPath = `users/${firebaseUser.uid}`;
      try {
        const snap = await getDoc(doc(db, 'users', firebaseUser.uid));
        if (snap.exists()) {
          const data = snap.data() as UserProfile;
          if (
            !data.churchName ||
            data.churchName === 'Iglesia Local' ||
            data.churchName === 'Concilio Milagro en Mi Vida'
          ) {
            setProfile({ ...data, churchName: 'Concilio Milagro en Mi vida' });
          } else {
            setProfile(data);
          }
        } else {
          const initialProfile = {
            uid: firebaseUser.uid,
            displayName: clampStr(
              firebaseUser.displayName || 'Líder Pastoral',
              FIELD_LIMITS.displayName,
            ),
            churchName: 'Concilio Milagro en Mi vida',
            currencySymbol: '$',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(doc(db, 'users', firebaseUser.uid), initialProfile);
          setProfile({
            uid: initialProfile.uid,
            displayName: initialProfile.displayName,
            churchName: initialProfile.churchName,
            currencySymbol: initialProfile.currencySymbol,
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, userPath);
      } finally {
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  const signInWithGoogle = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'No se pudo iniciar sesión con Google.';
      setAuthError(message);
    } finally {
      setSigningIn(false);
    }
  };

  const signOutUser = async () => {
    await signOut(auth);
  };

  const updateChurchSettings = async (churchName: string, currencySymbol: string) => {
    if (!user) return;
    const path = `users/${user.uid}`;
    const safeChurch = clampStr(churchName || 'Concilio Milagro en Mi vida', FIELD_LIMITS.churchName);
    const safeCurrency = clampStr(currencySymbol || '$', FIELD_LIMITS.currencySymbol) || '$';
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        churchName: safeChurch,
        currencySymbol: safeCurrency,
        updatedAt: serverTimestamp(),
      });
      setProfile((prev) =>
        prev
          ? { ...prev, churchName: safeChurch, currencySymbol: safeCurrency }
          : null,
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        signingIn,
        authError,
        signInWithGoogle,
        signOutUser,
        updateChurchSettings,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}
