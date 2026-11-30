import axios from 'axios';
import { useEffect, useState } from 'react';
import type { TokenResponse } from '@react-oauth/google';
import { GoogleAuthProvider, signInWithCredential, signOut as firebaseSignOut } from 'firebase/auth';
import { auth } from './firebaseConfig';

export interface GoogleUser {
  id: string;
  email: string;
  name: string;
  picture: string;
}

type TokenInfo = Pick<TokenResponse, 'access_token'>;

const AUTH_EVENT = 'auth-changed';

/**
 * Exchanges a Google OAuth token for the user's profile, signs into Firebase
 * with the same token (so Firestore rules can see who is asking), and
 * persists the profile to localStorage under "user".
 */
export const getUserProfile = async (tokenInfo: TokenInfo): Promise<GoogleUser> => {
  const res = await axios.get<GoogleUser>('https://www.googleapis.com/oauth2/v1/userinfo', {
    headers: {
      Authorization: `Bearer ${tokenInfo.access_token}`,
      Accept: 'application/json',
    },
  });

  await signInWithCredential(auth, GoogleAuthProvider.credential(null, tokenInfo.access_token));

  localStorage.setItem('user', JSON.stringify(res.data));
  window.dispatchEvent(new Event(AUTH_EVENT));
  return res.data;
};

export function getStoredUser(): GoogleUser | null {
  const raw = localStorage.getItem('user');
  if (!raw) return null;
  try {
    return JSON.parse(raw) as GoogleUser;
  } catch {
    // A corrupted entry would otherwise crash every page on load; treat it as signed out.
    localStorage.removeItem('user');
    return null;
  }
}

export function signOut() {
  void firebaseSignOut(auth);
  localStorage.removeItem('user');
  window.dispatchEvent(new Event(AUTH_EVENT));
}

/**
 * Reactive view of the signed-in user. Re-renders on sign-in / sign-out
 * from anywhere in the app (and across tabs via the storage event).
 */
export function useAuthUser(): GoogleUser | null {
  const [user, setUser] = useState<GoogleUser | null>(() => getStoredUser());

  useEffect(() => {
    const sync = () => setUser(getStoredUser());
    window.addEventListener(AUTH_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(AUTH_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return user;
}
