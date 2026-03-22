import React, { useState, useEffect } from 'react';
import { SlideContent } from '../types';
import Slide from './Slide';

interface PresentationResult {
    presentationId: string;
    presentationUrl: string;
    embedUrl: string;
}

interface PresentationProps {
  slides: SlideContent[];
  onReset: () => void;
  onExport: (slides: SlideContent[]) => Promise<PresentationResult | null>;
  isSignedIn: boolean;
  previewResult?: PresentationResult | null;
  previewError?: string | null;
}

const Presentation: React.FC<PresentationProps> = ({ slides, onReset, onExport, isSignedIn, previewResult: initialPreviewResult, previewError }) => {
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportResult, setExportResult] = useState<PresentationResult | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'preview' | 'google' | 'exported'>('preview');

  const totalSlides = slides.length;
  const currentSlide = slides[currentSlideIndex];

  useEffect(() => {
    if (initialPreviewResult) {
      setViewMode('google');
    }
  }, [initialPreviewResult]);

  const changeSlide = (newIndex: number) => {
    if (isTransitioning) return;
    setIsTransitioning(true);
    setTimeout(() => {
      setCurrentSlideIndex(newIndex);
      setIsTransitioning(false);
    }, 50);
  };

  const handleNext = () => {
    if (currentSlideIndex < totalSlides - 1) changeSlide(currentSlideIndex + 1);
  };

  const handlePrev = () => {
    if (currentSlideIndex > 0) changeSlide(currentSlideIndex - 1);
  };
  
  const handleExportClick = async () => {
    if (!isSignedIn) return;
    setIsExporting(true);
    setExportError(null);
    try {
      const result = await onExport(slides);
      if (result) {
        setExportResult(result);
        setViewMode('exported');
      } else {
        throw new Error("Export failed to return a result.");
      }
    } catch (err: any) {
      setExportError(`Failed to export: ${err.message || 'Please try again.'}`);
      console.error(err);
    } finally {
      setIsExporting(false);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (viewMode !== 'preview') return;
      if (e.key === 'ArrowRight') handleNext();
      else if (e.key === 'ArrowLeft') handlePrev();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentSlideIndex, isTransitioning, viewMode]);

  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-4">

      {/* ── View toggle tabs ── */}
      {(initialPreviewResult || exportResult) && (
        <div className="flex items-center bg-slate-800/60 backdrop-blur rounded-full p-1 border border-slate-700/50 gap-1">
          <button
            onClick={() => setViewMode('preview')}
            className={`px-5 py-1.5 rounded-full text-sm font-semibold transition-all ${
              viewMode === 'preview'
                ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/30'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            ✦ AI Preview
          </button>
          {initialPreviewResult && (
            <button
              onClick={() => setViewMode('google')}
              className={`px-5 py-1.5 rounded-full text-sm font-semibold transition-all ${
                viewMode === 'google'
                  ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <SlideIcon />
                Google Slides Preview
              </span>
            </button>
          )}
          {exportResult && (
            <button
              onClick={() => setViewMode('exported')}
              className={`px-5 py-1.5 rounded-full text-sm font-semibold transition-all ${
                viewMode === 'exported'
                  ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <SlideIcon />
                Exported File
              </span>
            </button>
          )}
        </div>
      )}

      {/* ── Main viewer area ── */}
      <div className="w-full max-w-4xl aspect-[16/9] relative rounded-2xl overflow-hidden shadow-2xl shadow-black/40 border border-slate-700/40">
        {viewMode === 'exported' && exportResult ? (
          /* Live Google Slides embed of exported file */
          <iframe
            key={exportResult.presentationId}
            src={exportResult.embedUrl}
            className="w-full h-full border-0"
            allowFullScreen
            title="Exported Google Slides"
            loading="lazy"
          />
        ) : viewMode === 'google' && initialPreviewResult ? (
          /* Live Google Slides embed of generated preview */
          <iframe
            key={initialPreviewResult.presentationId}
            src={initialPreviewResult.embedUrl}
            className="w-full h-full border-0"
            allowFullScreen
            title="Google Slides Preview"
            loading="lazy"
          />
        ) : (
          /* Custom AI preview */
          <div key={currentSlideIndex} className="slide-container w-full h-full">
            <Slide slide={currentSlide} />
          </div>
        )}

        {/* Badge shown in google preview mode */}
        {viewMode === 'google' && initialPreviewResult && (
          <div className="absolute top-3 right-3 flex items-center gap-2">
            <span className="text-[10px] text-slate-400 bg-slate-900/70 backdrop-blur px-2 py-0.5 rounded-full border border-slate-700/50">
              Google Slides Preview
            </span>
          </div>
        )}

        {/* Badge shown in exported mode */}
        {viewMode === 'exported' && exportResult && (
          <div className="absolute top-3 right-3 flex items-center gap-2">
            <span className="text-[10px] text-slate-400 bg-slate-900/70 backdrop-blur px-2 py-0.5 rounded-full border border-slate-700/50">
              Your Exported File
            </span>
          </div>
        )}
      </div>

      {/* ── Controls bar ── */}
      <div className="flex items-center justify-between w-full max-w-4xl">
        {/* Left: Start Over */}
        <button
          onClick={onReset}
          className="text-slate-400 hover:text-white text-sm transition-colors"
        >
          Start Over
        </button>

        {/* Centre: slide navigation (only in AI preview mode) */}
        {viewMode === 'preview' && (
          <div className="flex items-center gap-4">
            <button
              onClick={handlePrev}
              disabled={currentSlideIndex === 0 || isTransitioning}
              className="p-2 rounded-full bg-slate-800/50 hover:bg-slate-700/70 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <span className="text-slate-400 text-sm font-medium tabular-nums">
              {currentSlideIndex + 1} / {totalSlides}
            </span>
            <button
              onClick={handleNext}
              disabled={currentSlideIndex === totalSlides - 1 || isTransitioning}
              className="p-2 rounded-full bg-slate-800/50 hover:bg-slate-700/70 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        )}

        {/* Centre: open link for Google Slides modes */}
        {viewMode === 'google' && initialPreviewResult && (
          <a
            href={initialPreviewResult.presentationUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-sky-400 hover:text-sky-300 underline underline-offset-2 transition-colors"
          >
            Open in Slides ↗
          </a>
        )}
        {viewMode === 'exported' && exportResult && (
          <a
            href={exportResult.presentationUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-sky-400 hover:text-sky-300 underline underline-offset-2 transition-colors"
          >
            Open in Slides ↗
          </a>
        )}

        {/* Right: Export button */}
        <div className="flex flex-col items-end gap-1">
          <button
            onClick={handleExportClick}
            disabled={!isSignedIn || isExporting}
            className={`font-bold py-2 px-5 rounded-xl transition-all duration-300 shadow-lg text-sm ${
              isExporting
                ? 'bg-slate-700 text-slate-400 cursor-not-allowed'
                : 'bg-sky-600 hover:bg-sky-500 text-white shadow-sky-500/20'
            } disabled:bg-slate-700 disabled:text-slate-500 disabled:cursor-not-allowed`}
            title={!isSignedIn ? 'Please sign in to export' : 'Save a copy to your Google Drive'}
          >
            {isExporting
              ? 'Exporting…'
              : exportResult
              ? '✓ Exported'
              : 'Export to My Drive'}
          </button>
          {exportResult && (
            <span className="text-[11px] text-emerald-400">
              ✓ Saved to your Drive
            </span>
          )}
        </div>
      </div>

      {/* ── Export error banner ── */}
      {exportError && (
        <div className="mt-2 p-4 bg-red-900/40 border border-red-700/60 rounded-xl text-center w-full max-w-4xl">
          <p className="text-red-300 text-sm">{exportError}</p>
        </div>
      )}

      {/* ── Google Slides preview error banner ── */}
      {previewError && !initialPreviewResult && (
        <div className="mt-2 p-3 bg-amber-900/30 border border-amber-700/50 rounded-xl w-full max-w-4xl flex items-start gap-3">
          <svg className="w-4 h-4 text-amber-400 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
          </svg>
          <p className="text-amber-300 text-xs leading-relaxed">
            <span className="font-semibold">Google Slides preview unavailable:</span> {previewError}
          </p>
        </div>
      )}
    </div>
  );
};

// Small Google-Slides-style icon
const SlideIcon = () => (
  <svg viewBox="0 0 20 20" className="w-3.5 h-3.5 fill-current" xmlns="http://www.w3.org/2000/svg">
    <rect x="2" y="4" width="16" height="12" rx="1.5" className="opacity-20" />
    <rect x="2" y="4" width="16" height="12" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
    <rect x="5" y="7" width="10" height="1.5" rx="0.75" />
    <rect x="5" y="10" width="7" height="1.5" rx="0.75" />
  </svg>
);

export default Presentation;