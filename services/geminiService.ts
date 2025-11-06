import { GoogleGenAI } from "@google/genai";

// FIX: Per Gemini API guidelines, assume API_KEY is set in the environment and accessible.
// Removed manual checks for API_KEY presence.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });

const fileToGenerativePart = (base64: string, mimeType: string) => {
  return {
    inlineData: {
      data: base64,
      mimeType
    },
  };
};

export const inspectPartWithGemini = async (imageDataB64: string): Promise<string> => {
  try {
    const imagePart = fileToGenerativePart(imageDataB64, "image/jpeg");

    const prompt = `You are an expert in industrial quality control for manufacturing. Analyze the provided image of a mechanical or electronic part.
    1.  **Identify the part**: What is it? (e.g., gear, circuit board, screw, etc.)
    2.  **Assess Quality**: Look for any visible defects. This includes, but is not limited to: cracks, scratches, warping, discoloration, rust, missing components, or incorrect assembly.
    3.  **Provide a Verdict**: Based on your analysis, classify the part as 'PASS' or 'FAIL'.
    4.  **Summary**: Give a brief, one-sentence summary of your findings.
    
    Format your response clearly.`;
    
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: [imagePart, { text: prompt }] },
    });

    return response.text;
  } catch (error) {
    console.error("Error inspecting part with Gemini:", error);
    if (error instanceof Error) {
        return `An error occurred during Gemini analysis: ${error.message}`;
    }
    return "An unknown error occurred during Gemini analysis.";
  }
};
