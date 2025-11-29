import { GoogleGenAI } from "@google/genai";
import { getAllDataForAI } from "./storageService";

export const generateInsights = async (): Promise<string> => {
    if (!process.env.API_KEY) {
        return "<p class='text-red-400'>API Key is missing. System running in restricted mode.</p>";
    }

    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const data = getAllDataForAI();
        const prompt = `
            Act as an expert Academic Quality Assurance Auditor.
            Analyze this OBE (Outcome Based Education) data snapshot:
            ${JSON.stringify(data)}

            Generate a sophisticated, futuristic HTML report. 
            Rules:
            1. Use Tailwind classes for styling (e.g., text-neonBlue, bg-white/5, p-4, rounded-xl).
            2. Sections: "Executive Summary", "at-Risk Patterns", "CO Attainment Forecast".
            3. If data is empty, provide a "System Initialization" guide creatively.
            4. Do NOT use markdown code blocks (\`\`\`). Just return raw HTML string.
        `;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });

        return response.text;
    } catch (error) {
        console.error("AI Error:", error);
        return "<p class='text-red-400'>AI Analysis unavailable. Network connectivity issue.</p>";
    }
}