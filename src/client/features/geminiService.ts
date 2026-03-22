import { SlideContent, TemplateLayout } from '@/src/shared/types';

export const generateSlidesContent = async (
  topic: string,
  layouts: TemplateLayout[] = []
): Promise<SlideContent[]> => {
  const response = await fetch('/api/generate-slides', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ topic, layouts }),
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error ?? 'Failed to generate slide content.');
  }

  const data = await response.json();
  return data.slides as SlideContent[];
};
