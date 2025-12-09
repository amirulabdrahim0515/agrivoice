import { GoogleGenAI } from "@google/genai";
import { SearchResult } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Search Grounding Service
export const getAgriculturalAdvice = async (query: string): Promise<SearchResult> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: query,
      config: {
        tools: [{ googleSearch: {} }],
        systemInstruction: "You are an agricultural expert for smallholder farmers. Provide concise, practical advice. Focus on crop yields, pest control, and weather adaptation.",
      },
    });

    return {
      text: response.text || "No advice generated.",
      groundingChunks: response.candidates?.[0]?.groundingMetadata?.groundingChunks as any[]
    };
  } catch (error) {
    console.error("Search error:", error);
    throw error;
  }
};

// Image Analysis Service
export const analyzeCropImage = async (base64Image: string, prompt: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          {
            inlineData: {
              data: base64Image,
              mimeType: 'image/jpeg', // Assuming JPEG for camera captures
            },
          },
          {
            text: prompt || "Analyze this image for agricultural purposes. Identify the crop, potential diseases, pests, or nutrient deficiencies. Provide 3 actionable recommendations.",
          },
        ],
      },
    });

    return response.text || "No analysis generated.";

  } catch (error) {
    console.error("Image analysis error:", error);
    throw error;
  }
};