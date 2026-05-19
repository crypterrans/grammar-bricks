import React from 'react';

const colorMap = {
  Noun: 'bg-blue-500 text-white',
  Verb: 'bg-red-500 text-white',
  Adjective: 'bg-yellow-400 text-slate-900',
  Adverb: 'bg-purple-500 text-white',
  Article: 'bg-slate-500 text-white',
  Pronoun: 'bg-indigo-500 text-white',
  Preposition: 'bg-emerald-500 text-white',
  Conjunction: 'bg-orange-500 text-white',
  Default: 'bg-gray-500 text-white',
};

export const WordBrick = React.forwardRef(({ word, partOfSpeech, isDragging, style, onClick, ...props }, ref) => {
  const colorClass = colorMap[partOfSpeech] || colorMap.Default;
  
  return (
    <div
      ref={ref}
      style={style}
      onClick={onClick}
      className={`px-4 py-2 rounded-md shadow-md text-lg font-bold select-none cursor-grab active:cursor-grabbing border-b-4 border-black/20 hover:-translate-y-0.5 transition-transform ${colorClass} ${
        isDragging ? 'opacity-50 scale-105 shadow-xl z-50' : ''
      }`}
      {...props}
    >
      {word}
    </div>
  );
});

WordBrick.displayName = 'WordBrick';
