export interface TemplateLayout {
  layoutId: string;
  name: string;
  placeholderCount: number;
}

export interface SlideContent {
  title: string;
  points: string[];
  layoutId?: string;
}

declare global {
  interface Window {
    gapi: any;
    google: any;
  }
}
