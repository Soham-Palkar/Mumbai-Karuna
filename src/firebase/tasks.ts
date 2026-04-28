import { 
  collection, 
  addDoc, 
  updateDoc, 
  doc, 
  serverTimestamp,
  writeBatch,
  getDoc,
  increment,
  getDocs,
  query,
  where
} from 'firebase/firestore';
import { db } from './config';
import { handleFirestoreError, OperationType } from './errorBuilder';
import { notifyVolunteer } from '../utils/notifications';
import { logAudit } from '../services/auditService';

async function updateTaskLeader(taskId: string, volunteers: any[], user: any, profile: any) {
  if (volunteers.length < 2) {
    // If only 1, they are effectively the leader but we only show "Leader" if > 2?
    // User said "more than 2", so if 3 or more.
    return { volunteers, leaderId: null };
  }

  try {
    const uids = volunteers.map(v => v.uid);
    const usersSnap = await getDocs(query(collection(db, 'users'), where('__name__', 'in', uids)));
    const pointsMap: Record<string, number> = {};
    usersSnap.forEach(doc => {
      pointsMap[doc.id] = doc.data().points || 0;
    });

    let topVolunteerUid = '';
    let maxPoints = -1;

    volunteers.forEach(v => {
      const p = pointsMap[v.uid] || 0;
      if (p > maxPoints) {
        maxPoints = p;
        topVolunteerUid = v.uid;
      }
    });

    const updatedVolunteers = volunteers.map(v => ({
      ...v,
      isLeader: v.uid === topVolunteerUid && volunteers.length > 2
    }));

    return { 
      volunteers: updatedVolunteers, 
      leaderId: volunteers.length > 2 ? topVolunteerUid : null 
    };
  } catch (error) {
    console.error("Error updating leader:", error);
    return { volunteers, leaderId: null };
  }
}

export async function addTask(data: any, user: any, profile: any) {
  try {
    const docRef = await addDoc(collection(db, 'tasks'), {
      ...data,
      volunteersRequired: data.volunteersRequired || 1,
      volunteers: [],
      status: 'new',
      coordinatorVerified: false,
      createdAt: serverTimestamp()
    });

    await logAudit({
      collection: 'tasks',
      docId: docRef.id,
      action: 'created',
      before: null,
      after: { ...data, status: 'new' },
      changedBy: user.uid,
      changedByName: profile.name,
      changedByRole: profile.role,
      summary: `New task created: "${data.title}" in ${data.area}`
    });

    return docRef;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'tasks');
  }
}

export async function claimTask(taskId: string, user: any, profile: any) {
  try {
    const taskRef = doc(db, 'tasks', taskId);
    const taskSnap = await getDoc(taskRef);
    
    if (!taskSnap.exists()) throw new Error("Task not found");
    const taskData = taskSnap.data();
    
    const volunteers = taskData.volunteers || [];
    const isAlreadyClaimed = volunteers.some((v: any) => v.uid === user.uid);
    if (isAlreadyClaimed) return;

    if (volunteers.length >= (taskData.volunteersRequired || 1)) {
      throw new Error("Task is already fully claimed.");
    }

    const newVolunteer = {
      uid: user.uid,
      name: profile.name,
      claimedAt: new Date().toISOString(),
      status: 'assigned',
      isLeader: false
    };

    let allVolunteers = [...volunteers, newVolunteer];
    const { volunteers: updatedVolunteers } = await updateTaskLeader(taskId, allVolunteers, user, profile);
    
    const isFullyClaimed = updatedVolunteers.length >= (taskData.volunteersRequired || 1);

    await updateDoc(taskRef, {
      volunteers: updatedVolunteers,
      status: isFullyClaimed ? 'claimed' : 'new',
      claimedBy: user.uid,
      claimedByName: profile.name,
      claimedAt: serverTimestamp(),
      lastModifiedBy: user.uid,
      lastModifiedByName: profile.name,
      lastModifiedByRole: profile.role,
    });

    await logAudit({
      collection: 'tasks',
      docId: taskId,
      action: 'updated',
      before: taskData,
      after: { ...taskData, volunteers: updatedVolunteers, status: isFullyClaimed ? 'claimed' : 'new' },
      changedBy: user.uid,
      changedByName: profile.name,
      changedByRole: profile.role,
      summary: `Volunteer ${profile.name} joined task "${taskData.title}"`
    });

    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tasks/${taskId}`);
  }
}

export async function startTask(taskId: string, user: any, profile: any) {
  try {
    const taskRef = doc(db, 'tasks', taskId);
    const taskSnap = await getDoc(taskRef);
    const before = taskSnap.data();

    await updateDoc(taskRef, {
      status: 'in_progress',
      startedAt: serverTimestamp(),
      lastModifiedBy: user.uid,
      lastModifiedByName: profile.name,
      lastModifiedByRole: profile.role,
    });

    await logAudit({
      collection: 'tasks',
      docId: taskId,
      action: 'status_changed',
      before,
      after: { ...before, status: 'in_progress' },
      changedBy: user.uid,
      changedByName: profile.name,
      changedByRole: profile.role,
      summary: `Task "${before?.title}" started by ${profile.name}`
    });

    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tasks/${taskId}`);
  }
}

export async function completeTask(taskId: string, note: string, volunteerUid: string, user: any, profile: any) {
  try {
    const taskRef = doc(db, 'tasks', taskId);
    const taskSnap = await getDoc(taskRef);
    if (!taskSnap.exists()) throw new Error("Task not found");
    const taskData = taskSnap.data();

    await updateDoc(taskRef, {
      status: 'completed',
      completedAt: serverTimestamp(),
      completionNote: note,
      coordinatorVerified: false,
      lastModifiedBy: user.uid,
      lastModifiedByName: profile.name,
      lastModifiedByRole: profile.role,
    });
    
    const pointsToAward = taskData.points || 10;
    
    // Award points and update completed count for ALL volunteers
    const volunteers = taskData.volunteers || [];
    const batch = writeBatch(db);
    
    // Award task points for completion
    volunteers.forEach((v: any) => {
      const userRef = doc(db, 'users', v.uid);
      batch.update(userRef, {
        tasksCompleted: increment(1),
        points: increment(pointsToAward)
      });
    });

    await batch.commit();

    await logAudit({
      collection: 'tasks',
      docId: taskId,
      action: 'status_changed',
      before: taskData,
      after: { ...taskData, status: 'completed' },
      changedBy: user.uid,
      changedByName: profile.name,
      changedByRole: profile.role,
      summary: `Task "${taskData.title}" marked completed by ${profile.name}. Team awarded ${pointsToAward} points each.`
    });

    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tasks/${taskId}`);
  }
}

export async function rejectTask(taskId: string, reason: string, user: any, profile: any) {
  try {
    const taskRef = doc(db, 'tasks', taskId);
    const taskSnap = await getDoc(taskRef);
    const before = taskSnap.data();

    await updateDoc(taskRef, {
      status: 'new', 
      volunteers: [], // Clear volunteers on rejection so it's open again
      claimedBy: null,
      claimedByName: null,
      rejectedAt: serverTimestamp(),
      rejectionReason: reason,
    });

    await logAudit({
      collection: 'tasks',
      docId: taskId,
      action: 'status_changed',
      before,
      after: { ...before, status: 'new', volunteers: [] },
      changedBy: user.uid,
      changedByName: profile.name,
      changedByRole: profile.role,
      summary: `Task "${before?.title}" was rejected and returned to pool. Reason: ${reason}`
    });

    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tasks/${taskId}`);
  }
}

export async function verifyTask(taskId: string, needId: string, user: any, profile: any) {
  try {
    await updateDoc(doc(db, 'tasks', taskId), {
      coordinatorVerified: true
    });
    if (needId) {
      await updateDoc(doc(db, 'needs', needId), {
        status: 'completed'
      });
    }

    await logAudit({
      collection: 'tasks',
      docId: taskId,
      action: 'verified',
      before: { coordinatorVerified: false },
      after: { coordinatorVerified: true },
      changedBy: user.uid,
      changedByName: profile.name,
      changedByRole: profile.role,
      summary: `Task completion verified by ${profile.role} ${profile.name}`
    });

    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tasks/${taskId}`);
  }
}

export async function assignTask(taskId: string, volunteer: any, user: any, profile: any) {
  try {
    const taskRef = doc(db, 'tasks', taskId);
    const taskSnap = await getDoc(taskRef);
    if (!taskSnap.exists()) throw new Error("Task not found");
    const taskData = taskSnap.data();

    const volunteers = taskData.volunteers || [];
    const isAlreadyClaimed = volunteers.some((v: any) => v.uid === (volunteer.uid || volunteer.id));
    if (isAlreadyClaimed) return;

    const newVolunteer = {
      uid: volunteer.uid || volunteer.id,
      name: volunteer.name,
      claimedAt: new Date().toISOString(),
      status: 'assigned',
      isLeader: false
    };

    let allVolunteers = [...volunteers, newVolunteer];
    const { volunteers: updatedVolunteers } = await updateTaskLeader(taskId, allVolunteers, user, profile);
    
    const isFullyClaimed = updatedVolunteers.length >= (taskData.volunteersRequired || 1);

    await updateDoc(taskRef, {
      volunteers: updatedVolunteers,
      status: isFullyClaimed ? 'claimed' : taskData.status,
      claimedBy: volunteer.uid || volunteer.id,
      claimedByName: volunteer.name,
      claimedAt: serverTimestamp(),
      lastModifiedBy: user.uid,
      lastModifiedByName: profile.name,
      lastModifiedByRole: profile.role,
    });
    
    await logAudit({
      collection: 'tasks',
      docId: taskId,
      action: 'updated',
      before: taskData,
      after: { ...taskData, volunteers: updatedVolunteers },
      changedBy: user.uid,
      changedByName: profile.name,
      changedByRole: profile.role,
      summary: `Coordinator ${profile.name} assigned ${volunteer.name} to task "${taskData.title}"`
    });

    notifyVolunteer(volunteer, { id: taskId, ...taskData, volunteers: updatedVolunteers });
    
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tasks/${taskId}`);
  }
}

export async function batchAssignTasks(assignments: { taskId: string, volunteer: any }[], user: any, profile: any) {
  try {
    const batch = writeBatch(db);
    
    // Group assignments by taskId
    const taskGroups: Record<string, any[]> = {};
    assignments.forEach(a => {
      if (!taskGroups[a.taskId]) taskGroups[a.taskId] = [];
      taskGroups[a.taskId].push(a.volunteer);
    });

    for (const taskId in taskGroups) {
      const taskVolunteers = taskGroups[taskId];
      const taskRef = doc(db, 'tasks', taskId);
      const taskSnap = await getDoc(taskRef);
      
      if (!taskSnap.exists()) continue;
      const taskData = taskSnap.data();
      
      const existingVolunteers = taskData.volunteers || [];
      const newVolunteers = taskVolunteers.map(v => ({
        uid: v.id || v.uid,
        name: v.name,
        claimedAt: new Date().toISOString(),
        status: 'assigned',
        isLeader: false
      }));

      // Filter out duplicates if any
      const uniqueNewVolunteers = newVolunteers.filter(nv => !existingVolunteers.some((ev: any) => ev.uid === nv.uid));
      if (uniqueNewVolunteers.length === 0) continue;

      const allVolunteers = [...existingVolunteers, ...uniqueNewVolunteers];
      const isFullyClaimed = allVolunteers.length >= (taskData.volunteersRequired || 1);

      batch.update(taskRef, {
        volunteers: allVolunteers,
        status: isFullyClaimed ? 'claimed' : 'new',
        claimedBy: uniqueNewVolunteers[0].uid, // Set last as "primary" claimer or keep existing
        claimedByName: uniqueNewVolunteers[0].name,
        claimedAt: serverTimestamp(),
        lastModifiedBy: user.uid,
        lastModifiedByName: profile.name,
        lastModifiedByRole: profile.role,
      });

      logAudit({
        collection: 'tasks',
        docId: taskId,
        action: 'updated',
        before: taskData,
        after: { ...taskData, volunteers: allVolunteers, status: isFullyClaimed ? 'claimed' : 'new' },
        changedBy: user.uid,
        changedByName: profile.name,
        changedByRole: profile.role,
        summary: `Auto-match assigned ${uniqueNewVolunteers.length} volunteers to task "${taskData.title}"`
      }).catch(err => console.error("Audit failed:", err));
    }
    
    await batch.commit();

    // Notify all
    assignments.forEach(({ taskId, volunteer }) => {
      notifyVolunteer(volunteer, { id: taskId, status: 'claimed', title: 'Task Assigned' });
    });
    
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'tasks');
  }
}
