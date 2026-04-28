const { onDocumentUpdated, onDocumentCreated } = require('firebase-functions/v2/firestore');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { getMessaging } = require('firebase-admin/messaging');
const admin = require('firebase-admin');

admin.initializeApp();
const db = getFirestore();

// --- Feature 2: Push Notifications ---

// Notify volunteer when task is assigned to them
exports.onTaskAssigned = onDocumentUpdated('tasks/{taskId}', async (event) => {
  const before = event.data.before.data();
  const after = event.data.after.data();

  // Only fire when a volunteer is newly assigned
  if (before.claimedBy === after.claimedBy || !after.claimedBy) return;

  // Get volunteer's FCM token
  const volunteerSnap = await db.collection('users').doc(after.claimedBy).get();
  const fcmToken = volunteerSnap.data()?.fcmToken;
  if (!fcmToken) return;

  await getMessaging().send({
    token: fcmToken,
    notification: {
      title: `New mission assigned: ${after.title}`,
      body: `${after.area} · ${after.priority} priority. Tap to view details.`,
    },
    data: {
      taskId: event.params.taskId,
      url: `/checkin/${event.params.taskId}`,
    },
    webpush: {
      fcmOptions: { link: `https://mumbai-karuna.web.app/checkin/${event.params.taskId}` },
    },
  });
});

// Notify coordinator when volunteer marks task complete
exports.onTaskCompleted = onDocumentUpdated('tasks/{taskId}', async (event) => {
  const before = event.data.before.data();
  const after = event.data.after.data();
  if (before.status === after.status || after.status !== 'completed') return;

  // Find all coordinators and admins
  const coordsSnap = await db.collection('users')
    .where('role', 'in', ['coordinator', 'admin'])
    .get();

  const tokens = coordsSnap.docs
    .map(d => d.data().fcmToken)
    .filter(Boolean);

  if (tokens.length === 0) return;

  await getMessaging().sendEachForMulticast({
    tokens,
    notification: {
      title: `Mission completed: ${after.title}`,
      body: `${after.claimedByName} completed the task in ${after.area}. Tap to verify.`,
    },
    data: { taskId: event.params.taskId },
  });
});

// Notify admin when new volunteer registers
exports.onVolunteerPending = onDocumentCreated('users/{uid}', async (event) => {
  const newUser = event.data.data();
  if (newUser.role !== 'volunteer' || newUser.status !== 'pending') return;

  const adminsSnap = await db.collection('users')
    .where('role', '==', 'admin')
    .get();

  const tokens = adminsSnap.docs.map(d => d.data().fcmToken).filter(Boolean);
  if (tokens.length === 0) return;

  await getMessaging().sendEachForMulticast({
    tokens,
    notification: {
      title: 'New volunteer application',
      body: `${newUser.name} has applied to volunteer. Review their application.`,
    },
  });
});

// --- Feature 4: Audit Logs ---

// Audit all task changes
exports.auditTaskChanges = onDocumentUpdated('tasks/{taskId}', async (event) => {
  const before = event.data.before.data();
  const after = event.data.after.data();

  let action = 'updated';
  let summary = `Task "${after.title}" was updated`;

  if (before.status !== after.status) {
    action = 'status_changed';
    summary = `Task "${after.title}" moved from '${before.status}' to '${after.status}'`;
  }
  if (!before.claimedBy && after.claimedBy) {
    summary = `Task "${after.title}" claimed by ${after.claimedByName}`;
  }

  await db.collection('audit').add({
    collection: 'tasks',
    docId: event.params.taskId,
    action,
    before,
    after,
    changedBy: after.lastModifiedBy || 'system',
    changedByName: after.lastModifiedByName || 'System',
    changedByRole: after.lastModifiedByRole || 'system',
    timestamp: FieldValue.serverTimestamp(),
    summary,
  });
});

// Audit volunteer approvals
exports.auditUserChanges = onDocumentUpdated('users/{uid}', async (event) => {
  const before = event.data.before.data();
  const after = event.data.after.data();

  if (before.status === after.status && before.role === after.role) return;

  let summary = '';
  if (before.status !== after.status) {
    summary = `Volunteer ${after.name} status changed from '${before.status}' to '${after.status}'`;
  }
  if (before.role !== after.role) {
    summary = `${after.name} role changed from '${before.role}' to '${after.role}'`;
  }

  await db.collection('audit').add({
    collection: 'users',
    docId: event.params.uid,
    action: 'updated',
    before: { status: before.status, role: before.role },
    after: { status: after.status, role: after.role },
    changedBy: after.lastModifiedBy || 'system',
    changedByName: after.lastModifiedByName || 'System',
    changedByRole: 'admin',
    timestamp: FieldValue.serverTimestamp(),
    summary,
  });
});

// Audit need creation
exports.auditNeedCreated = onDocumentCreated('needs/{needId}', async (event) => {
  const data = event.data.data();
  await db.collection('audit').add({
    collection: 'needs',
    docId: event.params.needId,
    action: 'created',
    before: null,
    after: data,
    changedBy: data.reportedBy,
    changedByName: data.reportedByName || 'Unknown',
    changedByRole: 'coordinator',
    timestamp: FieldValue.serverTimestamp(),
    summary: `New need reported: "${data.title}" in ${data.area} (${data.priority} priority)`,
  });
});
