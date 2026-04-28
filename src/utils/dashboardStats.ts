import { getCountFromServer, query, where, collection, Firestore } from 'firebase/firestore';

export async function fetchDashboardStats(db: Firestore) {
  const tryGetCount = async (q: any) => {
    try {
      const snap = await getCountFromServer(q);
      return snap.data().count;
    } catch (err) {
      console.warn('Dashboard Stat Fetch Error:', err);
      return 0;
    }
  };

  const [totalNeeds, criticalNeeds, activeVols, matchedTasks, completedTasks] = 
    await Promise.all([
      tryGetCount(collection(db, 'needs')),
      tryGetCount(query(collection(db, 'needs'), where('priority', '==', 'critical'))),
      tryGetCount(query(collection(db, 'users'), where('role', '==', 'volunteer'), where('availability', '==', 'available'), where('status', '==', 'approved'))),
      tryGetCount(query(collection(db, 'tasks'), where('status', 'in', ['claimed', 'in_progress']))),
      tryGetCount(query(collection(db, 'tasks'), where('status', '==', 'completed'))),
    ]);

  const total = totalNeeds;
  const completed = completedTasks;

  return {
    totalNeeds: total,
    criticalNeeds: criticalNeeds,
    activeVolunteers: activeVols,
    matchedTasks: matchedTasks,
    completedTasks: completed,
    fulfillmentRate: total > 0 ? Math.round((completed / total) * 100) : 0,
  };
}
