import React from 'react';
import { SlideContent } from '@/src/shared/types';

interface SlideProps {
  slide: SlideContent;
}

const Slide: React.FC<SlideProps> = ({ slide }) => {
  const isTitleSlide = slide.points.length <= 1;

  return (
    <div className={`w-full h-full p-8 md:p-12 flex flex-col justify-center bg-slate-800/80 backdrop-blur-sm border border-slate-700 rounded-xl shadow-2xl transition-all duration-300 ease-in-out`}>
      {isTitleSlide ? (
        <div className="text-center">
            <h1 className="text-4xl md:text-6xl font-extrabold text-white leading-tight tracking-tight">
                {slide.title}
            </h1>
            {slide.points[0] && <p className="mt-4 text-xl md:text-2xl text-sky-300">{slide.points[0]}</p>}
        </div>
      ) : (
        <div>
          <h2 className="text-3xl md:text-4xl font-bold text-sky-400 mb-6 border-b-2 border-sky-400/30 pb-3">
            {slide.title}
          </h2>
          <ul className="space-y-4">
            {slide.points.map((point, index) => (
              <li key={index} className="flex items-start">
                <svg className="w-6 h-6 text-sky-400 mr-4 mt-1 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7"></path></svg>
                <span className="text-slate-200 text-lg md:text-xl">{point}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default Slide;
