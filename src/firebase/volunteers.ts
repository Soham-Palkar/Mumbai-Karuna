import { 
  updateDoc, 
  deleteDoc, 
  doc,
  collection,
  addDoc,
  serverTimestamp,
  getDoc
} from 'firebase/firestore';
import { db } from './config';
import { handleFirestoreError, OperationType } from './errorBuilder';
import { logAudit } from '../services/auditService';

export async function addVolunteer(data: any, user: any, profile: any) {
  try {
    const docRef = await addDoc(collection(db, 'users'), {
      ...data,
      role: 'volunteer',
      status: 'approved',
      createdAt: serverTimestamp(),
      points: 0
    });

    await logAudit({
      collection: 'users',
      docId: docRef.id,
      action: 'created',
      before: {},
      after: { ...data, role: 'volunteer', status: 'approved' },
      changedBy: user.uid,
      changedByName: profile?.name || 'System',
      changedByRole: profile?.role || 'admin',
      summary: `Onboarded new volunteer: ${data.name}`
    });

    return docRef;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'users');
  }
}

export async function updateVolunteer(id: string, data: any) {
  try {
    const ref = doc(db, 'users', id);
    return await updateDoc(ref, {
      ...data
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${id}`);
  }
}

export async function approveVolunteer(id: string, user: any, profile: any) {
  try {
    const ref = doc(db, 'users', id);
    const snap = await getDoc(ref);
    const before = snap.exists() ? snap.data() : {};

    await updateDoc(ref, {
      status: 'approved',
      updatedAt: serverTimestamp(),
      lastModifiedBy: user.uid,
      lastModifiedByName: profile.name,
      lastModifiedByRole: profile.role,
    });

    await logAudit({
      collection: 'users',
      docId: id,
      action: 'updated',
      before: { status: before.status },
      after: { status: 'approved' },
      changedBy: user.uid,
      changedByName: profile.name,
      changedByRole: profile.role,
      summary: `Approved volunteer application for ${before.name || id}`
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${id}`);
  }
}

export async function rejectVolunteer(id: string, user: any, profile: any) {
  try {
    const ref = doc(db, 'users', id);
    const snap = await getDoc(ref);
    const before = snap.exists() ? snap.data() : {};

    await updateDoc(ref, {
      status: 'rejected',
      updatedAt: serverTimestamp(),
      lastModifiedBy: user.uid,
      lastModifiedByName: profile.name,
      lastModifiedByRole: profile.role,
    });

    await logAudit({
      collection: 'users',
      docId: id,
      action: 'updated',
      before: { status: before.status },
      after: { status: 'rejected' },
      changedBy: user.uid,
      changedByName: profile.name,
      changedByRole: profile.role,
      summary: `Rejected volunteer application for ${before.name || id}`
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${id}`);
  }
}

export async function deleteVolunteer(id: string) {
  try {
    return await deleteDoc(doc(db, 'users', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${id}`);
  }
}
