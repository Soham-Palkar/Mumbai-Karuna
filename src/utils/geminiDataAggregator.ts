import { collection, getDocs, query, where } from 'firebase/firestore';

export async function buildGeminiContext(db: any) {
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const twoDaysAgo = new Date(now.getTime() - 48 * 60 * 60 * 1000);

  // Run all queries in parallel
  const [
    allNeeds, allTasks, allVolunteers,
    weeklyCompleted, staleCritical
  ] = await Promise.all([
    getDocs(collection(db, 'needs')),
    getDocs(collection(db, 'tasks')),
    getDocs(query(collection(db, 'users'), where('role', '==', 'volunteer'))),
    getDocs(query(collection(db, 'tasks'),
      where('status', '==', 'completed'),
      where('completedAt', '>=', weekAgo))),
    getDocs(query(collection(db, 'needs'),
      where('priority', '==', 'critical'),
      where('status', '==', 'new'),
      where('createdAt', '<=', twoDaysAgo))),
  ]);

  const needs = allNeeds.docs.map(d => d.data());
  const tasks = allTasks.docs.map(d => d.data());
  const volunteers = allVolunteers.docs.map(d => d.data());

  // Area breakdown
  const areaNeeds: Record<string, number> = needs.reduce((acc: any, n: any) => {
    acc[n.area] = (acc[n.area] || 0) + 1;
    return acc;
  }, {});
  
  const topAreas = Object.entries(areaNeeds)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([area, count]) => `${area} (${count} needs)`);

  // Category breakdown
  const categoryBreakdown = needs.reduce((acc: any, n: any) => {
    acc[n.category] = (acc[n.category] || 0) + 1;
    return acc;
  }, {});

  return {
    totalNeeds: needs.length,
    criticalNeeds: needs.filter((n: any) => n.priority === 'critical').length,
    highNeeds: needs.filter((n: any) => n.priority === 'high').length,
    unmatchedNeeds: needs.filter((n: any) => n.status === 'new').length,
    topAreas,
    categoryBreakdown,
    totalVolunteers: volunteers.length,
    availableVols: volunteers.filter((v: any) => v.availability === 'available').length,
    pendingApprovals: volunteers.filter((v: any) => v.status === 'pending').length,
    weeklyCompleted: weeklyCompleted.size,
    staleCriticalCount: staleCritical.size,
    fulfillmentRate: tasks.length > 0
      ? Math.round((tasks.filter((t: any) => t.status === 'completed').length / tasks.length) * 100)
      : 0,
  };
}
