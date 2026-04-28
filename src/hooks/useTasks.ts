import { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, where } from 'firebase/firestore';
import { db } from '../firebase/config';
import { handleFirestoreError, OperationType } from '../firebase/errorBuilder';

export function useTasks(filters: any = {}) {
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let q = query(collection(db, 'tasks'), orderBy('createdAt', 'desc'));
    
    if (filters.area && filters.area !== 'All Areas') {
      q = query(q, where('area', '==', filters.area));
    }
    if (filters.status && filters.status !== 'All') {
      q = query(q, where('status', '==', filters.status));
    }

    const unsubscribe = onSnapshot(q, 
      (snap) => {
        setTasks(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        setLoading(false);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'tasks');
      }
    );

    return unsubscribe;
  }, [filters.area, filters.status]);

  return { tasks, loading };
}
