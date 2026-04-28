import { initializeApp } from 'firebase/app';
import { initializeAuth, browserLocalPersistence, browserPopupRedirectResolver } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer, enableIndexedDbPersistence } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';

export const app = initializeApp(firebaseConfig);

// Initialize Auth with explicit persistence for better stability in iframes
export const auth = initializeAuth(app, {
  persistence: browserLocalPersistence,
  popupRedirectResolver: browserPopupRedirectResolver,
});

// Initializing Firestore without persistent cache for better reliability in shared preview environments
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

export const storage = getStorage(app);

async function testConnection() {
  try {
    console.log("Validating Firestore link...");
    await getDocFromServer(doc(db, 'test', 'connection'));
    console.log("Firestore link active.");
  } catch (error: any) {
    console.error("Firestore initialization error:", error);
    // This message will be caught by the platform if it fails during the boot sequence
    if (error?.code === 'permission-denied') {
      console.error("CRITICAL: Rules blocking diagnostic path.");
    } else if (error?.code === 'unavailable' || error?.message?.includes('offline')) {
      console.error("CRITICAL: Connection failed. This may be a network block in your environment.");
    }
  }
}
testConnection();
