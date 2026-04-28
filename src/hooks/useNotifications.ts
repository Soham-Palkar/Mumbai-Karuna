import { useState, useEffect } from 'react';
import { collection, query, where, orderBy, limit, onSnapshot, doc, updateDoc, writeBatch } from 'firebase/firestore';
import { db } from '../firebase/config';

export function useNotifications(uid: string | undefined) {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!uid) return;

    const q = query(
      collection(db, 'users', uid, 'notifications'),
      orderBy('createdAt', 'desc'),
      limit(10)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      setNotifications(data);
      setUnreadCount(data.filter((n: any) => !n.read).length);
    });

    return () => unsubscribe();
  }, [uid]);

  const markAllRead = async () => {
    if (!uid) return;
    const batch = writeBatch(db);
    notifications.forEach(n => {
      if (!n.read) {
        batch.update(doc(db, 'users', uid, 'notifications', n.id), { read: true });
      }
    });
    await batch.commit();
  };

  const markRead = async (notificationId: string) => {
    if (!uid) return;
    await updateDoc(doc(db, 'users', uid, 'notifications', notificationId), { read: true });
  };

  return { notifications, unreadCount, markAllRead, markRead };
}
