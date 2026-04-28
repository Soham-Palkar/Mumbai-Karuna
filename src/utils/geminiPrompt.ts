export function buildCoordinatorBriefing(data: any, reportType: string = 'overview') {
  const dateStr = new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  const prompts: Record<string, string> = {
    overview: `
You are the AI coordination analyst for Mumbai Karuna, a grassroots NGO platform 
operating across Mumbai's most underserved wards.

TODAY'S DATE: ${dateStr}

LIVE OPERATIONAL DATA:
━━━━━━━━━━━━━━━━━━━━
Community Needs:
- Total active needs: ${data.totalNeeds}
- Critical priority: ${data.criticalNeeds}
- High priority: ${data.highNeeds}
- Unmatched (no volunteer): ${data.unmatchedNeeds}
- Stale critical needs (48h+ unassigned): ${data.staleCriticalCount}

Top Affected Areas: ${data.topAreas.join(' | ')}

Category Breakdown: ${Object.entries(data.categoryBreakdown)
  .map(([k, v]) => `${k}: ${v}`).join(', ')}

Volunteer Force:
- Total registered: ${data.totalVolunteers}
- Currently available: ${data.availableVols}
- Pending approval: ${data.pendingApprovals}

Performance This Week:
- Tasks completed: ${data.weeklyCompleted}
- Overall fulfillment rate: ${data.fulfillmentRate}%

━━━━━━━━━━━━━━━━━━━━
Generate a coordinator briefing in exactly this format:

SITUATION SUMMARY
[2-3 sentences describing the current state of operations. Be specific — use actual numbers 
and ward names from the data above. Avoid generic NGO language.]

THREE ACTIONS FOR TODAY
1. [Specific action with a named area and task type]
2. [Specific action addressing the biggest gap in the data]
3. [Specific action related to volunteer capacity or approvals]

RISK FLAG
[One sentence identifying the single most urgent risk — focus on stale critical needs 
or availability gaps. Start with "⚠️ Risk:"]

MOMENTUM NOTE  
[One sentence of genuine encouragement based on actual positive data points.]
`,

    trends: `
You are analyzing weekly trend data for Mumbai Karuna NGO.

DATA: ${JSON.stringify(data, null, 2)}

Identify:
1. Which ward has the fastest-growing need count this week
2. Which volunteer skill is most undersupplied vs demand
3. Whether the fulfillment rate is improving or declining
4. One emerging category of need that coordinators should prepare for

Format as 4 bullet points. Each bullet starts with the ward/skill/metric name in bold, 
followed by one specific insight. No generic language.
`,

    priorities: `
You are the strategic advisor for Mumbai Karuna NGO in Mumbai, India.

CURRENT DATA: ${JSON.stringify(data, null, 2)}

Based on this data, generate 3 strategic priorities for the next 7 days.
For each priority:
- Name the specific ward or category
- State the gap in numbers  
- Recommend one concrete action
- Estimate the volunteer hours needed

Format as a numbered list. Be specific to Mumbai's geography and NGO context.
`,
  };

  return prompts[reportType] || prompts.overview;
}
