import { useState, useEffect } from 'react';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase/config';
import { handleFirestoreError, OperationType } from '../firebase/errorBuilder';

export function useNeeds(filters: any = {}) {
  const [needs, setNeeds] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let q = query(collection(db, 'needs'), orderBy('createdAt', 'desc'));
    
    if (filters.area && filters.area !== 'All Areas') {
      q = query(q, where('area', '==', filters.area));
    }
    if (filters.priority && filters.priority !== 'All') {
      q = query(q, where('priority', '==', filters.priority));
    }

    const unsubscribe = onSnapshot(q, 
      (snap) => {
        setNeeds(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        setLoading(false);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'needs');
      }
    );

    return unsubscribe;
  }, [filters.area, filters.priority]);

  return { needs, loading };
}
