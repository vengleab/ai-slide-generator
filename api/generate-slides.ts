import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GoogleGenAI, Type } from '@google/genai';

interface PlaceholderInfo {
  type: string;
  index: number;
}

interface TemplateLayout {
  layoutId: string;
  name: string;
  placeholderCount: number;
  placeholders: PlaceholderInfo[];
}

interface SlideContent {
  title: string;
  points: string[];
  layoutId: string;
}

const buildSlideSchema = (layouts: TemplateLayout[]) => {
  const layoutIdProperty =
    layouts.length > 0
      ? {
          type: Type.STRING,
          description:
            'The objectId of the chosen layout from the template. Must be one of the provided layout IDs.',
          enum: layouts.map((l) => l.layoutId),
        }
      : {
          type: Type.STRING,
          description: 'Leave as empty string when no template is used.',
        };

  return {
    type: Type.ARRAY,
    items: {
      type: Type.OBJECT,
      properties: {
        title: {
          type: Type.STRING,
          description: 'The main title of the slide.',
        },
        points: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description:
            'Bullet points for the slide. Match the number of BODY/content placeholders in the chosen layout. Use an empty array for title-only slides.',
        },
        layoutId: layoutIdProperty,
      },
      required: ['title', 'points', 'layoutId'],
    },
  };
};

const buildLayoutPrompt = (layouts: TemplateLayout[]): string => {
  if (layouts.length === 0) {
    return 'No template provided. Use standard slide structures with appropriate content.';
  }

  const layoutDescriptions = layouts
    .map((l) => {
      const placeholderSummary =
        l.placeholders.length === 0
          ? '  (no placeholders)'
          : l.placeholders.map((p) => `    - slot[${p.index}]: ${p.type}`).join('\n');
      return `• Layout: "${l.name}" | ID: ${l.layoutId}\n${placeholderSummary}`;
    })
    .join('\n\n');

  return `Available template layouts (you MUST choose a layoutId exactly from this list):

${layoutDescriptions}

Layout selection rules:
1. For the TITLE/COVER slide → prefer a layout whose first placeholder type is CENTERED_TEXT or TITLE with a SUBTITLE below it.
2. For content slides with multiple bullet points → prefer layouts that contain a BODY placeholder. Match the number of points to the number of available BODY/content slots when possible.
3. For transition/section-header slides → prefer layouts with only a TITLE or CENTERED_TEXT and no BODY.
4. Never invent a layoutId — only use IDs from the list above.`;
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Server misconfiguration: GEMINI_API_KEY is not set.' });
  }

  const { topic, layouts = [] }: { topic: string; layouts: TemplateLayout[] } = req.body;

  if (!topic || typeof topic !== 'string') {
    return res.status(400).json({ error: 'Missing or invalid "topic" in request body.' });
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const layoutPrompt = buildLayoutPrompt(layouts);
    const schema = buildSlideSchema(layouts);

    const prompt = `Create a professional presentation about "${topic}".
The presentation should include a title slide and approximately 10-12 informative slides following a storytelling structure:
(Cover → Problem → Why It Matters → Solution → Key Features → Lessons Learned → Data/Results → Vision → Call to Action → Q&A).

${layoutPrompt}

For each slide provide:
1. A concise, engaging title.
2. Bullet points (points) — write only as many as the chosen layout's BODY/content slots can hold. Max 6 per slide. Use an empty array for title-only slides.
3. The exact layoutId string from the list above (or empty string if no template).

Keep bullet points crisp — each under 12 words. Ensure the JSON is valid and matches the response schema exactly.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: schema,
      },
    });

    const jsonText = response.text.trim();
    const slides: SlideContent[] = JSON.parse(jsonText);

    const sanitized = slides.map((s) => ({
      ...s,
      layoutId: s.layoutId ?? '',
    }));

    return res.status(200).json({ slides: sanitized });
  } catch (error) {
    console.error('[generate-slides] Error:', error);
    return res.status(500).json({ error: 'Failed to generate slide content.' });
  }
}
