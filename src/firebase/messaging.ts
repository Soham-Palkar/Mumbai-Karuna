import { getMessaging, getToken, onMessage } from 'firebase/messaging';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db, app } from './config';

const messaging = getMessaging(app);

export async function requestNotificationPermission(uid: string) {
  try {
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') return null;

    const token = await getToken(messaging, {
      vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY,
    });

    if (token) {
      // Save token to Firestore so Cloud Functions can use it
      await updateDoc(doc(db, 'users', uid), {
        fcmToken: token,
        fcmUpdatedAt: serverTimestamp(),
      });
    }

    return token;
  } catch (err) {
    console.error('FCM permission error:', err);
    return null;
  }
}

// Handle foreground messages (app is open)
export function listenForMessages(onReceive: (notif: any) => void) {
  return onMessage(messaging, (payload) => {
    onReceive(payload.notification);
  });
}
