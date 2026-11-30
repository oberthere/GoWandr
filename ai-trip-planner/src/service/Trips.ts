import { collection, deleteDoc, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import { auth, db } from './firebaseConfig';
import { signOut } from './GoogleAuth';
import type { TripDoc } from '@/types/itinerary';

/**
 * Waits for Firebase to restore the session. If the user only has the old
 * localStorage profile (signed in before Firebase Auth existed), sign them
 * out so the UI asks them to sign in again.
 */
export async function requireAuth(): Promise<void> {
  await auth.authStateReady();
  if (!auth.currentUser) {
    signOut();
    throw new Error('Not signed in');
  }
}

/**
 * Fetches a single saved trip by its Firestore document id.
 * Returns null if no trip exists for that id.
 */
export async function getTripById(id: string): Promise<TripDoc | null> {
  await requireAuth();
  const snap = await getDoc(doc(db, 'AITrips', id));
  return snap.exists() ? (snap.data() as TripDoc) : null;
}

/**
 * Fetches all trips saved by a given user, newest first.
 */
export async function getUserTrips(email: string): Promise<TripDoc[]> {
  await requireAuth();
  const q = query(collection(db, 'AITrips'), where('userEmail', '==', email));
  const snap = await getDocs(q);
  const trips = snap.docs.map((d) => d.data() as TripDoc);
  // id is a timestamp string, so sorting desc gives newest first.
  return trips.sort((a, b) => Number(b.id) - Number(a.id));
}

/**
 * Deletes a trip by its Firestore document id.
 */
export async function deleteTrip(id: string): Promise<void> {
  await requireAuth();
  await deleteDoc(doc(db, 'AITrips', id));
}
