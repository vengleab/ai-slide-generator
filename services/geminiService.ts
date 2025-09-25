
import { GoogleGenAI, Type } from "@google/genai";
import { SlideContent } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable is not set.");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const slideSchema = {
    type: Type.ARRAY,
    items: {
        type: Type.OBJECT,
        properties: {
            title: {
                type: Type.STRING,
                description: "The main title of the slide. Should be concise and engaging."
            },
            points: {
                type: Type.ARRAY,
                items: {
                    type: Type.STRING
                },
                description: "An array of bullet points for the slide content. Each point should be a short, informative sentence."
            }
        },
        required: ["title", "points"]
    }
};

export const generateSlidesContent = async (topic: string): Promise<SlideContent[]> => {
    try {
//         const prompt = `Create a presentation about "${topic}". The presentation should include a title slide and at least 5 informative content slides.
// For the title slide, create a catchy title and use the 'points' array for a single subtitle or presenter credit.
// For content slides, provide a clear title and 3-5 concise bullet points.
// Ensure the entire response is a JSON object matching the provided schema, with no additional text or markdown formatting.`;
        const prompt = `Create a presentation about "${topic}". The presentation should include a title slide and at least 10 to 15 informative content slides. The presentation should be like a story telling with structure of problem, solution, and lesson learned, vision and a call to action.
For the title slide, create a catchy title and use the 'points' array for a single subtitle or presenter credit.
For content slides, provide a clear title and 3-5 concise bullet points.
Ensure the entire response is a JSON object matching the provided schema, with no additional text or markdown formatting.`;

        const response = await ai.models.generateContent({
            model: "gemini-2.5-pro",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: slideSchema,
            },
        });
        
        const jsonText = response.text.trim();
        const slides: SlideContent[] = JSON.parse(jsonText);
        
        if (!Array.isArray(slides) || slides.length === 0) {
            throw new Error("Invalid response format from API.");
        }

        return slides;
    } catch (error) {
        console.error("Error generating slides:", error);
        throw new Error("Failed to generate slide content from the AI model.");
    }
};
