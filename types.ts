export interface SlideContent {
  title: string;
  points: string[];
}

declare global {
  interface Window {
    gapi: any;
    google: any;
  }
}
