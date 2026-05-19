import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { WordBrick } from './WordBrick';

export function SortableBrick({ id, word, partOfSpeech, onClick }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <WordBrick
      ref={setNodeRef}
      style={style}
      word={word}
      partOfSpeech={partOfSpeech}
      isDragging={isDragging}
      onClick={onClick}
      {...attributes}
      {...listeners}
    />
  );
}
