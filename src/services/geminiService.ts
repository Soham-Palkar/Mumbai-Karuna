import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function generateImpactInsights(data: {
  needs: any[];
  tasks: any[];
  volunteers: any[];
}) {
  try {
    // Aggregate data for the prompt
    const categories = data.needs.reduce((acc, n) => {
      acc[n.category] = (acc[n.category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const statusCount = data.tasks.reduce((acc, t) => {
      acc[t.status] = (acc[t.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const prompt = `
      You are an AI analyst for "Mumbai Karuna", a grassroots NGO coordination platform.
      Analyze the following data and provide 3-4 concise, professional, and actionable insights.
      
      Data Summary:
      - Total Needs Reported: ${data.needs.length}
      - Needs by category: ${JSON.stringify(categories)}
      - Total Tasks: ${data.tasks.length}
      - Task Status Breakdown: ${JSON.stringify(statusCount)}
      - Total Volunteers: ${data.volunteers.length}
      
      Requirements:
      1. One overview summary paragraph.
      2. 3-4 specific bullet points about trends, areas needing attention, or successes.
      3. Suggested next priority areas (geographic or category).
      
      Response Format (JSON only):
      {
        "summary": "...",
        "bullets": ["...", "...", "..."],
        "priorities": [{"area": "...", "reason": "...", "level": "High/Medium/Low"}]
      }
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json"
      }
    });

    const text = response.text;
    if (!text) throw new Error("Empty response from AI");
    
    return JSON.parse(text);
  } catch (error) {
    console.error("AI Insight Error:", error);
    return null;
  }
}
