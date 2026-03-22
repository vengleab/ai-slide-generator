export interface PlaceholderInfo {
  type: string;   // e.g. TITLE, BODY, SUBTITLE, CENTERED_TEXT, OBJECT, etc.
  index: number;  // placeholder index within the layout
}

export interface TemplateLayout {
  layoutId: string;
  name: string;
  placeholderCount: number;
  placeholders: PlaceholderInfo[];
}

export interface SlideContent {
  title: string;
  points: string[];
  layoutId: string; // always present; empty string means "no template"
}

export interface PresentationResult {
  presentationId: string;
  presentationUrl: string;
  /** URL for embedding in an <iframe> on your site */
  embedUrl: string;
}

declare global {
  interface Window {
    gapi: any;
    google: any;
  }
}
