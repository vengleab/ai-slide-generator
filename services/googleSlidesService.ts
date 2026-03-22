import { SlideContent, TemplateLayout } from '../types';

const GOOGLE_API_KEY = import.meta.env.VITE_GOOGLE_API_KEY as string | undefined;
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;
/** Optional: set this env var to the Drive folder ID where preview files should land */
const DUMMY_FOLDER_ID = import.meta.env.VITE_DUMMY_FOLDER_ID as string | undefined;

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

// ─────────────────────────────────────────────────────────────────────────────
// Preview & Export options
// ─────────────────────────────────────────────────────────────────────────────
export interface PreviewOptions {
    /**
     * Browser session ID (from sessionService).
     * Used to name the preview file `slide_preview_<sessionId>`
     */
    sessionId: string;
    /**
     * Google Drive folder ID for preview files (overrides VITE_DUMMY_FOLDER_ID).
     * Should be publicly shared for iframe embedding.
     */
    dummyFolderId?: string;
    /**
     * Presentation ID from the previous preview for this session.
     * If provided, it will be deleted before creating the new preview.
     */
    existingPreviewId?: string;
}

export interface ExportOptions {
    /**
     * Custom title for the exported presentation.
     * Defaults to the first slide's title.
     */
    title?: string;
}

export interface PresentationResult {
    presentationId: string;
    presentationUrl: string;
    /** URL for embedding in an <iframe> on your site */
    embedUrl: string;
}

const populateSlides = async (
    presentationId: string,
    slides: SlideContent[],
    templateLayouts: any[]
): Promise<void> => {
    // ── Pass 1: Delete old slides, create new blank slides ──────────────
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

    slideMap.forEach(({ slideId, slide }) => {
        const createdSlide = createdSlides.find((s: any) => s.objectId === slideId);
        if (!createdSlide) return;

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
};

export const generatePreview = async (
    slides: SlideContent[],
    templateId: string | undefined,
    options: PreviewOptions,
): Promise<PresentationResult | null> => {
    try {
        let presentationId: string;
        let templateLayouts: any[] = [];
        const cleanTemplateId = templateId?.trim() || '';

        const fileName = `slide_preview_${options.sessionId}`;
        const targetFolder = options.dummyFolderId || DUMMY_FOLDER_ID || '';

        // ── Step 1: Create/copy presentation (optionally into a specific folder) ──
        if (cleanTemplateId) {
            const templateMetadata = await window.gapi.client.slides.presentations.get({
                presentationId: cleanTemplateId,
            });
            templateLayouts = templateMetadata.result.layouts;

            const copyResource: Record<string, any> = { name: fileName };
            if (targetFolder) copyResource.parents = [targetFolder];

            const copyResponse = await window.gapi.client.drive.files.copy({
                fileId: cleanTemplateId,
                resource: copyResource,
            });
            presentationId = copyResponse.result.id;
        } else {
            const presentation = await window.gapi.client.slides.presentations.create({
                title: fileName,
            });
            presentationId = presentation.result.presentationId;
            const newMeta = await window.gapi.client.slides.presentations.get({ presentationId });
            templateLayouts = newMeta.result.layouts;

            if (targetFolder) {
                // Move from root into the target folder
                await window.gapi.client.drive.files.update({
                    fileId: presentationId,
                    addParents: targetFolder,
                    removeParents: 'root',
                    resource: {},
                });
            }
        }

        // ── Step 2: Delete the previous preview file for this session ──
        if (options.existingPreviewId) {
            try {
                await window.gapi.client.drive.files.delete({
                    fileId: options.existingPreviewId,
                });
            } catch (e: any) {
                if (e?.status === 404 || e?.result?.error?.code === 404) {
                    console.info('[preview] Previous preview file not found, skipping deletion');
                } else {
                    console.warn('[preview] Could not delete old preview file:', e);
                }
            }
        }

        // ── Step 3: Make the file publicly readable (for iframe embed) ──
        try {
            await window.gapi.client.drive.permissions.create({
                fileId: presentationId,
                resource: { type: 'anyone', role: 'reader' },
            });
        } catch (e) {
            console.warn('[preview] Could not set public read permission:', e);
        }

        // ── Step 4: Populate slides with content ──
        await populateSlides(presentationId, slides, templateLayouts);

        const embedUrl = `https://docs.google.com/presentation/d/${presentationId}/embed?start=false&loop=false&rm=minimal&slide=id.p`;

        return {
            presentationId,
            presentationUrl: `https://docs.google.com/presentation/d/${presentationId}/edit`,
            embedUrl,
        };
    } catch (error: any) {
        console.error('[preview] Google API Error:', error);
        throw new Error(error?.result?.error?.message || error?.message || "Preview generation failed.");
    }
};

export const exportToGoogleDrive = async (
    slides: SlideContent[],
    templateId?: string,
    options?: ExportOptions,
): Promise<PresentationResult | null> => {
    try {
        let presentationId: string;
        let templateLayouts: any[] = [];
        const cleanTemplateId = templateId?.trim() || '';

        const fileName = options?.title || (slides[0]?.title || 'AI Presentation') + ' (Generated)';

        // ── Step 1: Create/copy presentation in user's Drive (root) ──
        if (cleanTemplateId) {
            const templateMetadata = await window.gapi.client.slides.presentations.get({
                presentationId: cleanTemplateId,
            });
            templateLayouts = templateMetadata.result.layouts;

            const copyResponse = await window.gapi.client.drive.files.copy({
                fileId: cleanTemplateId,
                resource: { name: fileName },
            });
            presentationId = copyResponse.result.id;
        } else {
            const presentation = await window.gapi.client.slides.presentations.create({
                title: fileName,
            });
            presentationId = presentation.result.presentationId;
            const newMeta = await window.gapi.client.slides.presentations.get({ presentationId });
            templateLayouts = newMeta.result.layouts;
        }

        // ── Step 2: Populate slides with content ──
        await populateSlides(presentationId, slides, templateLayouts);

        const embedUrl = `https://docs.google.com/presentation/d/${presentationId}/embed?start=false&loop=false&rm=minimal&slide=id.p`;

        return {
            presentationId,
            presentationUrl: `https://docs.google.com/presentation/d/${presentationId}/edit`,
            embedUrl,
        };
    } catch (error: any) {
        console.error('[export] Google API Error:', error);
        throw new Error(error?.result?.error?.message || error?.message || "Export failed.");
    }
};