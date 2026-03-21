/**
 * sessionService.ts
 *
 * Manages a persistent, anonymous session ID stored in localStorage.
 * The session ID is used to name the "live preview" Google Slides file
 * so that every re-export from this browser silently replaces the same file.
 */

const SESSION_KEY = 'aisg_session_id';
const PREVIEW_ID_KEY = 'aisg_preview_presentation_id';

/**
 * Returns the existing session ID or creates + persists a new one.
 * Format: a UUID v4 (or a fallback random string in older browsers).
 */
export const getOrCreateSessionId = (): string => {
    let id = localStorage.getItem(SESSION_KEY);
    if (!id) {
        id = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
        localStorage.setItem(SESSION_KEY, id);
    }
    return id;
};

/** Returns the Google Slides presentation ID from the last successful export, or null. */
export const getStoredPreviewId = (): string | null =>
    localStorage.getItem(PREVIEW_ID_KEY);

/** Persists the presentation ID after a successful export. */
export const storePreviewId = (id: string): void =>
    localStorage.setItem(PREVIEW_ID_KEY, id);

/** Removes the stored preview ID (e.g. after user resets). */
export const clearStoredPreviewId = (): void =>
    localStorage.removeItem(PREVIEW_ID_KEY);
