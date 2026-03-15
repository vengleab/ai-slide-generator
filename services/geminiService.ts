import { GoogleGenAI, Type } from "@google/genai";
import { SlideContent, TemplateLayout } from '../types';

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
                description: "The main title of the slide."
            },
            points: {
                type: Type.ARRAY,
                items: {
                    type: Type.STRING
                },
                description: "Bullet points for the slide content. Fit them based on the layout's placeholder count."
            },
            layoutId: {
                type: Type.STRING,
                description: "The ID of the chosen layout."
            }
        },
        required: ["title", "points", "layoutId"]
    }
};

export const generateSlidesContent = async (topic: string, layouts: TemplateLayout[] = []): Promise<SlideContent[]> => {
    try {
        const layoutPrompt = layouts.length > 0 
            ? `Available layouts in the template:
${layouts.map(l => `- Name: ${l.name}, ID: ${l.layoutId}, Boxes: ${l.placeholderCount}`).join('\n')}

Please choose the most appropriate layout ID for each slide based on the content complexity. If a slide hash 4 points, choose a layout with at least 4 placeholders if available.`
            : "Use standard slide structures.";

        const prompt = `Create a professional presentation about "${topic}". 
The presentation should include a title slide and approximately 10-12 informative slides following a storytelling structure (Problem, Solution, Lessons Learned, Vision, Call to Action).

${layoutPrompt}

For each slide, provide:
1. A concise title.
2. A list of bullet points (points).
3. The chosen 'layoutId' from the list provided above.

Ensure the response is valid JSON matching the schema.`;


        const response = await ai.models.generateContent({
            model: "gemini-3-pro-preview",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: slideSchema,
            },
        });
        
        const jsonText = response.text.trim();
        const slides: SlideContent[] = JSON.parse(jsonText);
        
        return slides;
    } catch (error) {
        console.error("Error generating slides:", error);
        throw new Error("Failed to generate slide content.");
    }
};
