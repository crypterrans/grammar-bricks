import React from 'react';
import { useDroppable } from '@dnd-kit/core';

export function DroppableContainer({ id, title, children }) {
  const { setNodeRef } = useDroppable({ id });

  return (
    <div className="flex flex-col">
      <h2 className="text-xl font-bold mb-3 text-slate-300 ml-2">{title}</h2>
      <div ref={setNodeRef} className="w-full">
        {children}
      </div>
    </div>
  );
}
