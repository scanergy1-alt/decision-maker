
import { GoogleGenAI, Type } from "@google/genai";
import { Decision, DecisionResult } from "./types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const getDecisionRecommendation = async (decision: Decision): Promise<DecisionResult> => {
  const model = 'gemini-3-flash-preview';
  
  const isQuick = decision.mode === 'Quick';
  const prosText = decision.pros.length > 0 
    ? "Advantages:\n" + decision.pros.map(p => `- ${p.text} (Weight: ${p.weight})`).join('\n')
    : "";
  const consText = decision.cons.length > 0 
    ? "Disadvantages:\n" + decision.cons.map(c => `- ${c.text} (Weight: ${c.weight})`).join('\n')
    : "";

  const prompt = `
Dilemma: ${decision.dilemma}
${isQuick ? "This is a quick decision request." : ""}
${prosText}
${consText}

Please weigh this dilemma and provide a human, friendly recommendation.
`;

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      recommendation: { type: Type.STRING, description: "A clear one-sentence recommendation." },
      explanation: { type: Type.STRING, description: "A short, easy-to-understand human explanation." },
      confidence: { type: Type.NUMBER, description: "A percentage (0-100) showing how confident you are." },
    },
    required: ["recommendation", "explanation", "confidence"]
  };

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction: "You are 'Decision Helper', a friendly, calming, and human-like personal assistant. You help people make daily choices by weighing pros and cons. Use gentle language. Avoid sounding robotic. Your goal is to give confidence to the user.",
        responseMimeType: "application/json",
        responseSchema,
        temperature: 0.8,
      },
    });

    return JSON.parse(response.text);
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw new Error("I had a little trouble thinking that through. Could you try again?");
  }
};
