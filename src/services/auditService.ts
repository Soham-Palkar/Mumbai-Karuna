import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/config';

export interface AuditLog {
  collection: string;
  docId: string;
  action: 'created' | 'updated' | 'status_changed' | 'deleted' | 'verified';
  before: any;
  after: any;
  changedBy: string;
  changedByName: string;
  changedByRole: string;
  summary: string;
}

export async function logAudit(log: Omit<AuditLog, 'timestamp'>) {
  try {
    await addDoc(collection(db, 'audit'), {
      ...log,
      timestamp: serverTimestamp()
    });
  } catch (error) {
    console.error('Failed to log audit:', error);
  }
}
