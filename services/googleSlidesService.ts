import { SlideContent, TemplateLayout } from '../types';

const GOOGLE_API_KEY = import.meta.env.VITE_GOOGLE_API_KEY as string | undefined;
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;

const DISCOVERY_DOCS = [
    "https://slides.googleapis.com/$discovery/rest?version=v1",
    "https://www.googleapis.com/discovery/v1/apis/drive/v3/rest"
];
const SCOPES = "https://www.googleapis.com/auth/presentations https://www.googleapis.com/auth/drive";

let tokenClient: any;

export const initGapiClient = (callback: () => void) => {
    window.gapi.load('client', async () => {
        await window.gapi.client.init({
            apiKey: GOOGLE_API_KEY,
            discoveryDocs: DISCOVERY_DOCS,
        });
        callback();
    });
};

export const initTokenClient = (callback: (tokenResponse: any) => void) => {
    if (!GOOGLE_CLIENT_ID) {
        console.error('Missing GOOGLE_CLIENT_ID.');
        return;
    }
    tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: GOOGLE_CLIENT_ID,
        scope: SCOPES,
        callback: callback,
    });
};

export const isTokenClientInitialized = (): boolean => !!tokenClient;

export const requestAccessToken = () => {
    if (tokenClient) {
        tokenClient.requestAccessToken({ prompt: 'consent' });
    }
};

export const revokeAccessToken = () => {
    const token = window.gapi.client.getToken();
    if (token) {
        window.google.accounts.oauth2.revoke(token.access_token, () => {
            window.gapi.client.setToken(null);
        });
    }
};

const generateUniqueId = (prefix: string) => {
    return `${prefix}${Math.random().toString(36).substring(2, 11)}${Date.now()}`;
};

export const getTemplateMetadata = async (templateId: string): Promise<TemplateLayout[]> => {
    const response = await window.gapi.client.slides.presentations.get({
        presentationId: templateId.trim(),
    });
    
    const layouts = response.result.layouts || [];
    return layouts.map((l: any) => {
        const rawPlaceholders: any[] = l.pageElements?.filter((el: any) => el.shape?.placeholder) || [];
        // Sort top-to-bottom, left-to-right to get a predictable order
        rawPlaceholders.sort((a: any, b: any) => {
            const aY = a.transform?.translateY ?? 0;
            const bY = b.transform?.translateY ?? 0;
            const aX = a.transform?.translateX ?? 0;
            const bX = b.transform?.translateX ?? 0;
            return aY !== bY ? aY - bY : aX - bX;
        });
        const placeholders = rawPlaceholders.map((el: any) => ({
            type: el.shape.placeholder.type as string,    // TITLE, BODY, SUBTITLE, CENTERED_TEXT, OBJECT, etc.
            index: el.shape.placeholder.index ?? 0,
        }));
        return {
            layoutId: l.objectId,
            name: l.layoutProperties?.displayName || l.layoutProperties?.name || l.objectId,
            placeholderCount: placeholders.length,
            placeholders,
        };
    });
};

const buildCreateSlideRequests = (slides: SlideContent[], templateLayouts: any[]): { slideId: string; slide: SlideContent; layout: any }[] => {
    return slides.map((slide) => {
        const slideId = generateUniqueId('slide');
        let layout = templateLayouts.find(l => l.objectId === slide.layoutId);
        if (!layout) {
            layout = templateLayouts.find(l => l.layoutProperties?.name?.toUpperCase().includes('BODY')) || templateLayouts[0];
        }
        return { slideId, slide, layout };
    });
};

export const createPresentation = async (slides: SlideContent[], templateId?: string): Promise<{ presentationId: string; presentationUrl: string } | null> => {
    try {
        let presentationId: string;
        let templateLayouts: any[] = [];
        const cleanTemplateId = templateId?.trim() || '';

        if (cleanTemplateId) {
            const templateMetadata = await window.gapi.client.slides.presentations.get({
                presentationId: cleanTemplateId,
            });
            templateLayouts = templateMetadata.result.layouts;

            const copyResponse = await window.gapi.client.drive.files.copy({
                fileId: cleanTemplateId,
                resource: {
                    name: (slides[0].title || 'AI Presentation') + ' (Generated)',
                },
            });
            presentationId = copyResponse.result.id;
        } else {
            const presentation = await window.gapi.client.slides.presentations.create({
                title: slides[0].title || 'AI Generated Presentation',
            });
            presentationId = presentation.result.presentationId;
            const newMeta = await window.gapi.client.slides.presentations.get({ presentationId });
            templateLayouts = newMeta.result.layouts;
        }

        // ── PASS 1: Delete old slides and create new blank slides with the correct layout ──
        const slideMap = buildCreateSlideRequests(slides, templateLayouts);

        const pass1: any[] = [];

        // Delete all existing slides first
        const current = await window.gapi.client.slides.presentations.get({ presentationId });
        current.result.slides?.forEach((s: any) => {
            pass1.push({ deleteObject: { objectId: s.objectId } });
        });

        // Create new slides
        slideMap.forEach(({ slideId, layout }) => {
            pass1.push({
                createSlide: {
                    objectId: slideId,
                    slideLayoutReference: { layoutId: layout.objectId },
                }
            });
        });

        await window.gapi.client.slides.presentations.batchUpdate({ presentationId, requests: pass1 });

        // ── PASS 2: Fetch newly created slides, read actual placeholder IDs, then insert text ──
        const updatedPresentation = await window.gapi.client.slides.presentations.get({ presentationId });
        const createdSlides: any[] = updatedPresentation.result.slides;

        const pass2: any[] = [];

        slideMap.forEach(({ slideId, slide }, idx) => {
            const createdSlide = createdSlides.find((s: any) => s.objectId === slideId);
            if (!createdSlide) return;

            // Sort placeholder elements top-to-bottom, left-to-right
            const placeholders: any[] = (createdSlide.pageElements || [])
                .filter((el: any) => el.shape?.placeholder)
                .map((el: any) => ({
                    objectId: el.objectId,
                    type: el.shape.placeholder.type,
                    top: el.transform?.translateY || 0,
                    left: el.transform?.translateX || 0,
                }))
                .sort((a: any, b: any) => a.top - b.top || a.left - b.left);

            if (placeholders.length === 0) return;

            // First placeholder → Title
            pass2.push({ insertText: { objectId: placeholders[0].objectId, text: slide.title } });

            // Remaining placeholders → Points
            const rest = placeholders.slice(1);
            if (rest.length === 1) {
                pass2.push({ insertText: { objectId: rest[0].objectId, text: slide.points.join('\n') } });
            } else if (rest.length > 1) {
                // Distribute one point per box
                slide.points.slice(0, rest.length).forEach((point, pIdx) => {
                    pass2.push({ insertText: { objectId: rest[pIdx].objectId, text: point } });
                });
            }
        });

        if (pass2.length > 0) {
            await window.gapi.client.slides.presentations.batchUpdate({ presentationId, requests: pass2 });
        }

        return {
            presentationId,
            presentationUrl: `https://docs.google.com/presentation/d/${presentationId}/edit`
        };
    } catch (error: any) {
        console.error('Detailed Google API Error:', error);
        throw new Error(error?.result?.error?.message || error?.message || "Export failed.");
    }
};