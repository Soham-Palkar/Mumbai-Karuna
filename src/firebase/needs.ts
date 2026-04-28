import { 
  collection, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  serverTimestamp,
  getDoc
} from 'firebase/firestore';
import { db } from './config';
import { handleFirestoreError, OperationType } from './errorBuilder';
import { logAudit } from '../services/auditService';

export async function addNeed(data: any, user: any, profile: any) {
  try {
    const docRef = await addDoc(collection(db, 'needs'), {
      ...data,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });

    await logAudit({
      collection: 'needs',
      docId: docRef.id,
      action: 'created',
      before: null,
      after: data,
      changedBy: user.uid,
      changedByName: profile.name,
      changedByRole: profile.role,
      summary: `New community need reported: "${data.title}"`
    });

    return docRef;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'needs');
  }
}

export async function updateNeed(id: string, data: any, user: any, profile: any) {
  try {
    const ref = doc(db, 'needs', id);
    const snap = await getDoc(ref);
    const before = snap.data();

    await updateDoc(ref, {
      ...data,
      updatedAt: serverTimestamp()
    });

    await logAudit({
      collection: 'needs',
      docId: id,
      action: data.status === 'verified' ? 'verified' : 'updated',
      before,
      after: { ...before, ...data },
      changedBy: user.uid,
      changedByName: profile.name,
      changedByRole: profile.role,
      summary: data.status === 'verified' 
        ? `Need "${before?.title}" was verified by ${profile.name}`
        : `Need "${before?.title}" was updated`
    });

    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `needs/${id}`);
  }
}

export async function deleteNeed(id: string, user: any, profile: any) {
  try {
    const ref = doc(db, 'needs', id);
    const snap = await getDoc(ref);
    const before = snap.data();

    await deleteDoc(ref);

    await logAudit({
      collection: 'needs',
      docId: id,
      action: 'deleted',
      before,
      after: null,
      changedBy: user.uid,
      changedByName: profile.name,
      changedByRole: profile.role,
      summary: `Community need "${before?.title}" was deleted`
    });

    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `needs/${id}`);
  }
}
