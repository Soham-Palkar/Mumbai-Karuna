import { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, where } from 'firebase/firestore';
import { db } from '../firebase/config';
import { handleFirestoreError, OperationType } from '../firebase/errorBuilder';

export function useVolunteers(status: 'pending' | 'approved' | 'rejected' | 'all' = 'approved', enabled: boolean = true) {
  const [volunteers, setVolunteers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    
    let q = query(
      collection(db, 'users'), 
      where('role', '==', 'volunteer'),
      orderBy('createdAt', 'desc')
    );
    
    if (status !== 'all') {
      q = query(q, where('status', '==', status));
    }
    
    const unsubscribe = onSnapshot(q, 
      (snap) => {
        setVolunteers(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        setLoading(false);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'users');
      }
    );

    return unsubscribe;
  }, [status, enabled]);

  return { volunteers, loading };
}
