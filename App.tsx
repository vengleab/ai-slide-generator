import React, { useState, useCallback, useEffect } from 'react';
import { SlideContent } from './types';
import { generateSlidesContent } from './services/geminiService';
import * as googleSlidesService from './services/googleSlidesService';
import { getOrCreateSessionId, getStoredPreviewId, storePreviewId, clearStoredPreviewId } from './services/sessionService';
import TopicForm from './components/TopicForm';
import Presentation from './components/Presentation';

interface PresentationResult {
  presentationId: string;
  presentationUrl: string;
  embedUrl: string;
}

const App: React.FC = () => {
  const [slides, setSlides] = useState<SlideContent[] | null>(null);
  const [templateId, setTemplateId] = useState<string>('');
  const [currentTopic, setCurrentTopic] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [isSignedIn, setIsSignedIn] = useState<boolean>(false);
  const [previewResult, setPreviewResult] = useState<PresentationResult | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  useEffect(() => {
    const initializeGapi = () => {
      googleSlidesService.initGapiClient(() => {
        googleSlidesService.initTokenClient((tokenResponse) => {
          if (tokenResponse.access_token) {
            window.gapi.client.setToken(tokenResponse);
            setIsSignedIn(true);
          }
        });
      });
    };
    
    const script = document.createElement('script');
    script.src = 'https://apis.google.com/js/api.js';
    script.onload = () => {
      window.gapi.load('client', initializeGapi);
    };
    document.body.appendChild(script);
  }, []);

  const handleSignIn = () => {
    googleSlidesService.requestAccessToken();
  };

  const handleSignOut = () => {
    googleSlidesService.revokeAccessToken();
    setIsSignedIn(false);
  };

  const handleGenerate = useCallback(async (topic: string, tid: string) => {
    if (!topic) {
      setError('Please enter a topic.');
      return;
    }
    if (!isSignedIn) {
      setError('Please sign in to generate slides.');
      return;
    }
    setIsLoading(true);
    setError(null);
    setPreviewError(null);
    setTemplateId(tid);
    setCurrentTopic(topic);
    setPreviewResult(null);
    
    try {
      let layouts = [];
      if (tid.trim()) {
        try {
          layouts = await googleSlidesService.getTemplateMetadata(tid);
        } catch (layoutErr: any) {
          console.error("Error fetching layouts:", layoutErr);
          setError(`Could not read template: ${layoutErr?.result?.error?.message || layoutErr?.message || 'Make sure you are signed in and the Template ID is correct.'}`);
          setIsLoading(false);
          return;
        }
      }
      
      const generatedSlides = await generateSlidesContent(topic, layouts);
      setSlides(generatedSlides);

      // Immediately create a preview in Google Drive
      const sessionId = getOrCreateSessionId();
      const existingPreviewId = getStoredPreviewId() ?? undefined;
      
      try {
        const result = await googleSlidesService.generatePreview(generatedSlides, tid, {
          sessionId,
          existingPreviewId,
        });
        
        if (result?.presentationId) {
          storePreviewId(result.presentationId);
          setPreviewResult(result);
        }
      } catch (previewErr: any) {
        const msg = previewErr?.result?.error?.message || previewErr?.message || 'Unknown error';
        console.error('[preview] Failed to create preview:', msg, previewErr);
        setPreviewError(msg);
      }
    } catch (err) {
      console.error(err);
      setError('Failed to generate slides. Please try another topic or check your Template ID.');
    } finally {
      setIsLoading(false);
    }
  }, [isSignedIn]);

  const handleReset = () => {
    setSlides(null);
    setError(null);
    setPreviewError(null);
    setIsLoading(false);
    setTemplateId('');
    setCurrentTopic('');
    setPreviewResult(null);
    // Don't clear the preview ID — the next generation in this session
    // will override the same preview file on Drive.
  };
  
  const handleExport = async (slidesToExport: SlideContent[]) => {
    if (!isSignedIn) {
      throw new Error("You must be signed in to export.");
    }

    // Export creates a NEW file in the user's Drive (not the preview file)
    const result = await googleSlidesService.exportToGoogleDrive(slidesToExport, templateId, {
      title: currentTopic ? `${currentTopic} (AI Generated)` : undefined,
    });

    return result;
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex font-sans overflow-hidden">
      {/* Background Effects */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-sky-500/10 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-indigo-500/10 rounded-full blur-[120px]"></div>
        <div className="absolute inset-0 bg-grid-white/[0.02] bg-[size:40px_40px]"></div>
      </div>

      {slides && (
        <aside className="w-80 h-screen flex-shrink-0 z-20">
          <TopicForm 
            onGenerate={handleGenerate} 
            compact 
            initialTopic={currentTopic} 
            initialTemplateId={templateId} 
          />
        </aside>
      )}

      <main className="flex-grow flex flex-col items-center justify-center p-8 relative z-10 overflow-y-auto">
        <div className="absolute top-6 right-6 z-30 flex items-center gap-4">
          {isSignedIn ? (
            <div className="flex items-center gap-3 bg-slate-800/50 backdrop-blur-md p-1 pr-4 rounded-full border border-slate-700/50 transition-all hover:bg-slate-800">
               <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-sky-500 to-indigo-500"></div>
               <button onClick={handleSignOut} className="text-sm font-medium text-slate-300 hover:text-white transition-colors">
                 Sign Out
               </button>
            </div>
          ) : (
            <button onClick={handleSignIn} className="bg-white text-slate-900 font-bold py-2 px-6 rounded-full shadow-xl hover:bg-slate-200 transition-all flex items-center gap-2 active:scale-[0.98]">
              <svg className="w-5 h-5" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
                <path fill="#4285F4" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l8.59 6.57C13.21 13.98 18.27 9.5 24 9.5z"></path>
                <path fill="#34A853" d="M46.44 24.27c0-1.66-.15-3.26-.42-4.8H24v9.02h12.47c-.55 3.01-2.26 5.48-4.8 7.28l7.98 6.18C43.08 39.09 46.44 32.4 46.44 24.27z"></path>
                <path fill="#FBBC05" d="M11.15 28.79c-1.09-3.26-1.09-6.91 0-10.17l-8.59-6.57C.93 16.38 0 20.08 0 24s.93 7.62 2.56 11.21l8.59-6.42z"></path>
                <path fill="#EA4335" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.98-6.18c-2.18 1.45-4.96 2.3-8.01 2.3-5.71 0-10.77-4.48-12.85-10.43l-8.59 6.57C6.51 42.62 14.62 48 24 48z"></path>
              </svg>
              Sign in with Google
            </button>
          )}
        </div>

        <div className="w-full max-w-5xl flex flex-col items-center justify-center min-h-0 py-8">
            {isLoading ? (
                <div className="flex flex-col items-center justify-center text-center animate-in fade-in zoom-in duration-500">
                    <div className="relative w-24 h-24 mb-8">
                        <div className="absolute inset-0 border-4 border-sky-500/20 rounded-full"></div>
                        <div className="absolute inset-0 border-4 border-t-sky-500 rounded-full animate-spin"></div>
                    </div>
                    <h2 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-sky-400 to-indigo-400">Crafting Reality...</h2>
                    <p className="text-slate-500 mt-4 text-lg">Gemini is synthesizing your presentation content.</p>
                </div>
            ) : error ? (
                <div className="max-w-md text-center bg-slate-900/50 backdrop-blur-xl p-10 rounded-3xl border border-red-500/20 shadow-2xl">
                    <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
                        <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                    </div>
                    <h2 className="text-2xl font-bold text-white mb-2">Something went wrong</h2>
                    <p className="text-slate-400 mb-8">{error}</p>
                    <button onClick={handleReset} className="px-8 py-3 bg-slate-800 hover:bg-slate-700 text-white font-semibold rounded-xl transition-all">
                        Try Another Topic
                    </button>
                </div>
            ) : slides ? (
                <div className="w-full animate-in slide-in-from-bottom-8 fade-in duration-700">
                    <Presentation slides={slides} onReset={handleReset} onExport={handleExport} isSignedIn={isSignedIn} previewResult={previewResult} previewError={previewError} />
                </div>
            ) : (
                <div className="animate-in zoom-in-95 fade-in duration-1000">
                  <TopicForm onGenerate={handleGenerate} />
                </div>
            )}
        </div>

        {!slides && (
          <footer className="mt-12 text-slate-600 text-sm">
            <p className="flex items-center gap-2">
              <span className="w-1 h-1 bg-sky-500 rounded-full"></span>
              Designed for professional thinkers and creators
            </p>
          </footer>
        )}
      </main>
    </div>
  );
};

export default App;