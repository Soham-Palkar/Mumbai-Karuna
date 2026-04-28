export function scoreMatch(volunteer: any, task: any) {
  let score = 0;

  // Skill match — most important
  if (volunteer.skills && volunteer.skills.includes(task.skillRequired)) {
    score += 50;
  }

  // Area match
  if (volunteer.areas && volunteer.areas.includes(task.area)) {
    score += 30;
  }

  // Availability
  if (volunteer.availability === 'available') {
    score += 15;
  } else if (volunteer.availability === 'busy') {
    score += 5;
  }

  // Prefer volunteers with fewer completed tasks (distribute load)
  const taskPenalty = (volunteer.tasksCompleted || 0) * 2;
  score -= Math.min(taskPenalty, 10);

  return score;
}

export function findBestMatch(volunteers: any[], task: any) {
  return volunteers
    .map(v => ({ volunteer: v, score: scoreMatch(v, task) }))
    .filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score)[0]?.volunteer ?? null;
}

export function autoMatchAll(tasks: any[], volunteers: any[]) {
  const assignments: { taskId: string, match: any }[] = [];
  const availableVolunteers = [...volunteers];

  for (const task of tasks.filter(t => t.status === 'new')) {
    const required = task.volunteersRequired || 1;
    const current = (task.volunteers?.length || 0);
    const needed = required - current;

    if (needed <= 0) continue;

    // Find up to 'needed' best matches
    const potentialMatches = availableVolunteers
      .map(v => ({ volunteer: v, score: scoreMatch(v, task) }))
      .filter(x => x.score > 0)
      .sort((a, b) => b.score - a.score);

    const matchesFound = potentialMatches.slice(0, needed);
    
    matchesFound.forEach(m => {
      assignments.push({
        taskId: task.id,
        match: m.volunteer
      });
      // Remove from availableVolunteers so they aren't assigned multiple tasks in one batch
      const idx = availableVolunteers.findIndex(v => (v.id || v.uid) === (m.volunteer.id || m.volunteer.uid));
      if (idx > -1) availableVolunteers.splice(idx, 1);
    });
  }

  return assignments;
}
