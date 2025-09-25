import { SlideContent } from '../types';

const GOOGLE_API_KEY = import.meta.env.VITE_GOOGLE_API_KEY as string | undefined;
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;

const DISCOVERY_DOCS = ["https://slides.googleapis.com/$discovery/rest?version=v1"];
const SCOPES = "https://www.googleapis.com/auth/presentations";

let tokenClient: any;

// Do not log secrets


export const initGapiClient = (callback: () => void) => {
    // Fix: Cannot find name 'gapi'.
    window.gapi.load('client', async () => {
        // Fix: Cannot find name 'gapi'.
        await window.gapi.client.init({
            apiKey: GOOGLE_API_KEY,
            discoveryDocs: DISCOVERY_DOCS,
        });
        callback();
    });
};

export const initTokenClient = (callback: (tokenResponse: any) => void) => {
    // Fix: Cannot find name 'google'.
    if (!GOOGLE_CLIENT_ID) {
        console.error('Missing GOOGLE_CLIENT_ID. Set VITE_GOOGLE_CLIENT_ID in .env.local');
        return;
    }
    tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: GOOGLE_CLIENT_ID,
        scope: SCOPES,
        callback: callback,
    });
};

export const isTokenClientInitialized = (): boolean => {
    return !!tokenClient;
};

export const requestAccessToken = () => {
    if (tokenClient) {
        tokenClient.requestAccessToken({ prompt: 'consent' });
    } else {
        console.error("Token client not initialized.");
    }
};

export const revokeAccessToken = () => {
    // Fix: Cannot find name 'gapi'.
    const token = window.gapi.client.getToken();
    if (token) {
        // Fix: Cannot find name 'google'.
        window.google.accounts.oauth2.revoke(token.access_token, () => {
            // Fix: Cannot find name 'gapi'.
            window.gapi.client.setToken(null);
        });
    }
};

const createSlideRequests = (slides: SlideContent[]) => {
    const requests = [];

    // Title Slide
    const titleSlide = slides[0];
    const titleSlideObjectId = `title_slide_${Date.now()}`;
    const titleObjectId = `title_object_${Date.now()}`;
    const subtitleOrBodyObjectId = `subtitle_or_body_object_${Date.now()}`;
    
    requests.push({
        createSlide: {
            objectId: titleSlideObjectId,
            // Use a valid predefined layout and matching placeholders
            slideLayoutReference: { predefinedLayout: 'TITLE_AND_BODY' },
            placeholderIdMappings: [
                { layoutPlaceholder: { type: 'TITLE' }, objectId: titleObjectId },
                { layoutPlaceholder: { type: 'BODY' }, objectId: subtitleOrBodyObjectId },
            ],
        },
    });
    requests.push({ insertText: { objectId: titleObjectId, text: titleSlide.title } });
    if (titleSlide.points[0]) {
        requests.push({ insertText: { objectId: subtitleOrBodyObjectId, text: titleSlide.points[0] } });
    }

    // Content Slides
    slides.slice(1).forEach((slide, index) => {
        const slideObjectId = `content_slide_${index}_${Date.now()}`;
        const titleId = `content_title_${index}_${Date.now()}`;
        const bodyId = `content_body_${index}_${Date.now()}`;
        
        requests.push({
            createSlide: {
                objectId: slideObjectId,
                slideLayoutReference: { predefinedLayout: 'TITLE_AND_BODY' },
                placeholderIdMappings: [
                    { layoutPlaceholder: { type: 'TITLE' }, objectId: titleId },
                    { layoutPlaceholder: { type: 'BODY' }, objectId: bodyId },
                ],
            },
        });
        requests.push({ insertText: { objectId: titleId, text: slide.title } });
        requests.push({ insertText: { objectId: bodyId, text: slide.points.join('\n') } });
        requests.push({
            createParagraphBullets: {
                objectId: bodyId,
                textRange: { type: 'ALL' },
                bulletPreset: 'BULLET_DISC_CIRCLE_SQUARE'
            }
        });
    });

    return requests;
};


export const createPresentation = async (slides: SlideContent[]): Promise<{ presentationId: string; presentationUrl: string } | null> => {
    if (!slides || slides.length === 0) {
        throw new Error("No slides content provided.");
    }
    
    if (GOOGLE_API_KEY === 'YOUR_GOOGLE_API_KEY') {
        throw new Error("Cannot create presentation: Google API Key is a placeholder. Please configure it in your environment.");
    }

    try {
        // Fix: Cannot find name 'gapi'.
        const presentation = await window.gapi.client.slides.presentations.create({
            title: slides[0].title || 'AI Generated Presentation',
        });

        const presentationId = presentation.result.presentationId;
        if (!presentationId) {
            throw new Error("Failed to create presentation.");
        }

        const requests = createSlideRequests(slides);
        
        // The first slide is created by default, so we need to delete it.
        const defaultSlideId = presentation.result.slides[0].objectId;
        requests.unshift({ deleteObject: { objectId: defaultSlideId } });

        // Fix: Cannot find name 'gapi'.
        await window.gapi.client.slides.presentations.batchUpdate({
            presentationId,
            requests,
        });
        
        const presentationUrl = `https://docs.google.com/presentation/d/${presentationId}/edit`;
        return { presentationId, presentationUrl };

    } catch (error) {
        console.error('Error creating presentation:', error);
        throw new Error("An error occurred while communicating with the Google Slides API.");
    }
};