import React, { useState, useEffect } from 'react';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, DragOverlay } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, horizontalListSortingStrategy, rectSortingStrategy } from '@dnd-kit/sortable';
import { SortableBrick } from './components/SortableBrick';
import { WordBrick } from './components/WordBrick';
import { DroppableContainer } from './components/DroppableContainer';
import { checkSentence } from './utils/grammarCheck';
import { Auth } from './components/Auth';
import { supabase } from './utils/supabaseClient';
import { Loader2 } from 'lucide-react';

const MOCK_LEVELS = [
  { id: 1, target_sentence: "The cat sleeps" },
  { id: 2, target_sentence: "The quick brown fox jumps" },
  { id: 3, target_sentence: "She quickly ran to the store" },
  { id: 4, target_sentence: "The lazy dog was very sleepy" },
  { id: 5, target_sentence: "Grammar bricks make learning fun" }
];

const INITIAL_WORDS = [
  { id: '1', word: 'The', partOfSpeech: 'Article' },
  { id: '2', word: 'quick', partOfSpeech: 'Adjective' },
  { id: '3', word: 'brown', partOfSpeech: 'Adjective' },
  { id: '4', word: 'fox', partOfSpeech: 'Noun' },
  { id: '5', word: 'jumps', partOfSpeech: 'Verb' },
  { id: '6', word: 'over', partOfSpeech: 'Preposition' },
  { id: '7', word: 'lazy', partOfSpeech: 'Adjective' },
  { id: '8', word: 'dog', partOfSpeech: 'Noun' },
];

const shuffleArray = (array) => {
  const newArr = [...array];
  for (let i = newArr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArr[i], newArr[j]] = [newArr[j], newArr[i]];
  }
  return newArr;
};

export default function App() {
  const [session, setSession] = useState(null);
  const [items, setItems] = useState({ dropzone: [], repository: shuffleArray(INITIAL_WORDS) });
  const [activeId, setActiveId] = useState(null);
  const [mode, setMode] = useState('sandbox'); 
  const [validation, setValidation] = useState(null);
  
  const [highestLevel, setHighestLevel] = useState(1);
  const [currentLevel, setCurrentLevel] = useState(1);
  const [targetSentence, setTargetSentence] = useState("");
  const [loadingAI, setLoadingAI] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) fetchProgress(session.user.id);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) fetchProgress(session.user.id);
    });
    return () => subscription.unsubscribe();
  }, []);

  const fetchProgress = async (userId) => {
    try {
      const { data } = await supabase.from('user_progress').select('highest_unlocked_level').eq('user_id', userId).single();
      if (data) setHighestLevel(data.highest_unlocked_level);
    } catch {}
  };

  const updateProgress = async () => {
    if (!session) return;
    const nextLevel = currentLevel + 1;
    if (nextLevel > highestLevel) {
      try {
        await supabase.from('user_progress').upsert({ user_id: session.user.id, highest_unlocked_level: nextLevel });
        setHighestLevel(nextLevel);
      } catch {}
    }
  };

  const loadPuzzle = async (levelId) => {
    let data = MOCK_LEVELS.find(l => l.id === levelId) || MOCK_LEVELS[0];
    setCurrentLevel(levelId);
    setTargetSentence(data.target_sentence);
    const words = data.target_sentence.split(' ').map((w, i) => ({
      id: `puz-${levelId}-${i}`, word: w, partOfSpeech: 'Default'
    }));
    
    setItems({ dropzone: [], repository: shuffleArray(words) });
    setValidation(null);
  };

  const loadSandbox = () => {
    setTargetSentence("");
    setItems({ dropzone: [], repository: shuffleArray(INITIAL_WORDS) });
    setValidation(null);
  };

  const generateAISentence = async () => {
    setLoadingAI(true);
    try {
      const { data, error } = await supabase.functions.invoke('generate-sentence', {
        body: { difficulty: 'intermediate', grammarFocus: 'mixed grammar' }
      });
      if (error) throw new Error(error.message || 'Edge function failed');
      
      setTargetSentence(data.targetSentence);
      const scrambled = shuffleArray(data.scrambledWords.map((w, i) => ({ ...w, id: `ai-${Date.now()}-${i}` })));
      setItems({ dropzone: [], repository: scrambled });
      setValidation(null);
    } catch (err) {
      console.error('AI Gen Error:', err);
      alert('AI Error: ' + err.message);
    }
    setLoadingAI(false);
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  useEffect(() => {
    if (mode === 'puzzle' && targetSentence) {
      const currentSentence = items.dropzone.map(i => i.word).join(' ');
      if (items.dropzone.length > 0 && currentSentence.toLowerCase() === targetSentence.toLowerCase()) {
        setValidation({ isValid: true, successMsg: "Perfect! Puzzle Solved!" });
        updateProgress();
      } else {
        setValidation(null);
      }
    }
  }, [items.dropzone, mode, targetSentence]);

  const handleDragStart = (e) => setActiveId(e.active.id);

  const handleDragOver = (event) => {
    const { active, over } = event;
    if (!over) return;

    const activeContainer = findContainer(active.id);
    const overContainer = findContainer(over.id) || over.id;

    if (!activeContainer || !overContainer || activeContainer === overContainer) return;

    setItems((prev) => {
      const activeItems = prev[activeContainer];
      const overItems = prev[overContainer];
      const activeIndex = activeItems.findIndex((item) => item.id === active.id);
      const overIndex = overItems.findIndex((item) => item.id === over.id);

      let newIndex = overIndex >= 0 ? overIndex : overItems.length + 1;

      return {
        ...prev,
        [activeContainer]: prev[activeContainer].filter((item) => item.id !== active.id),
        [overContainer]: [
          ...prev[overContainer].slice(0, newIndex),
          activeItems[activeIndex],
          ...prev[overContainer].slice(newIndex, prev[overContainer].length),
        ],
      };
    });
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;
    const activeContainer = findContainer(active.id);
    const overContainer = over ? findContainer(over.id) || over.id : null;

    if (!activeContainer || !overContainer) {
      setActiveId(null);
      return;
    }

    const activeIndex = items[activeContainer].findIndex((item) => item.id === active.id);
    const overIndex = items[overContainer].findIndex((item) => item.id === over.id);

    if (activeContainer === overContainer && activeIndex !== overIndex) {
      setItems((prev) => ({
        ...prev,
        [activeContainer]: arrayMove(prev[activeContainer], activeIndex, overIndex),
      }));
    }
    setActiveId(null);
  };

  const findContainer = (id) => {
    if (id in items) return id;
    return Object.keys(items).find((key) => items[key].find((item) => item.id === id));
  };

  const getActiveItem = () => {
    for (const key in items) {
      const item = items[key].find((i) => i.id === activeId);
      if (item) return item;
    }
    return null;
  };

  const handleBrickClick = (id) => {
    if (items.dropzone.find(i => i.id === id)) {
      setItems(prev => {
        const item = prev.dropzone.find(i => i.id === id);
        return {
          dropzone: prev.dropzone.filter(i => i.id !== id),
          repository: shuffleArray([...prev.repository, item])
        };
      });
    }
  };

  if (!session) {
    return <Auth onLogin={(user) => setSession({ user })} />;
  }

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 p-8 flex flex-col items-center font-sans">
      <header className="w-full max-w-5xl flex justify-between items-center mb-8 bg-slate-800 p-4 rounded-xl shadow-lg border border-slate-700">
        <h1 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">
          Grammar Bricks
        </h1>
        <div className="flex gap-4 items-center">
          {mode === 'puzzle' && <span className="text-slate-400 font-medium">Level: {highestLevel}</span>}
          <button
            onClick={() => { setMode('sandbox'); loadSandbox(); }}
            className={`px-4 py-2 rounded-lg font-bold transition-all ${mode === 'sandbox' ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
          >
            Sandbox Mode
          </button>
          <button
            onClick={() => { setMode('puzzle'); loadPuzzle(currentLevel); }}
            className={`px-4 py-2 rounded-lg font-bold transition-all ${mode === 'puzzle' ? 'bg-purple-600 text-white shadow-lg shadow-purple-500/30' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
          >
            Puzzle Mode
          </button>
          <button onClick={() => setSession(null)} className="px-3 py-2 bg-red-500/20 text-red-400 hover:bg-red-500/30 rounded-lg font-bold ml-4">
            Logout
          </button>
        </div>
      </header>

      {mode === 'puzzle' && (
        <div className="w-full max-w-4xl mb-6 flex gap-4 overflow-x-auto py-2">
          {[1, 2, 3, 4, 5].map(lvl => (
            <button
              key={lvl}
              disabled={lvl > highestLevel}
              onClick={() => loadPuzzle(lvl)}
              className={`min-w-[4rem] p-2 rounded-lg font-bold border-2 transition-all ${currentLevel === lvl ? 'border-purple-500 bg-purple-500/20 text-purple-300' : lvl <= highestLevel ? 'border-slate-600 bg-slate-700 hover:bg-slate-600' : 'border-slate-800 bg-slate-800 text-slate-600 cursor-not-allowed'}`}
            >
              Lvl {lvl}
            </button>
          ))}
        </div>
      )}

      {mode === 'puzzle' && (
        <div className="w-full max-w-4xl mb-8 p-6 bg-purple-900/30 border border-purple-500/50 rounded-2xl text-center shadow-inner">
          <p className="text-purple-300 font-semibold uppercase tracking-widest text-xs mb-2">Target Sentence</p>
          <p className="text-3xl font-black text-white tracking-wide">"{targetSentence}"</p>
        </div>
      )}

      {mode === 'sandbox' && (
        <div className="w-full max-w-4xl mb-6 flex justify-end">
          <button
            onClick={generateAISentence}
            disabled={loadingAI}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-fuchsia-600 to-pink-600 hover:from-fuchsia-500 hover:to-pink-500 rounded-lg font-bold shadow-lg disabled:opacity-50 transition-all"
          >
            {loadingAI ? <Loader2 className="animate-spin w-5 h-5" /> : null}
            Generate AI Practice
          </button>
        </div>
      )}

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        <div className="w-full max-w-4xl space-y-8">
          <DroppableContainer id="dropzone" title="Sentence Builder (Click word to remove)">
            <SortableContext id="dropzone" items={items.dropzone.map((i) => i.id)} strategy={horizontalListSortingStrategy}>
              <div className={`flex flex-wrap gap-2 min-h-[120px] p-6 bg-slate-800 rounded-2xl border-4 transition-all duration-300 ${validation?.isValid && mode === 'puzzle' ? 'border-green-500 bg-green-900/20 shadow-[0_0_30px_rgba(34,197,94,0.3)]' : 'border-dashed border-slate-600 hover:border-slate-500'}`}>
                {items.dropzone.map((item) => (
                  <SortableBrick key={item.id} {...item} onClick={() => handleBrickClick(item.id)} />
                ))}
                {items.dropzone.length === 0 && (
                  <div className="text-slate-500 w-full text-center mt-6 font-medium text-lg italic select-none">
                    Drag words here to build a sentence...
                  </div>
                )}
              </div>
            </SortableContext>
          </DroppableContainer>

          {mode === 'sandbox' && (
            <div className="flex flex-col items-center gap-4">
              <button
                onClick={() => setValidation(checkSentence(items.dropzone.map(i => i.word)))}
                className="px-10 py-4 bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 rounded-xl font-extrabold text-xl shadow-lg shadow-green-500/20 hover:shadow-green-500/40 transition-all transform hover:-translate-y-1 active:translate-y-0"
              >
                Check Sentence
              </button>
              {validation && (
                <div className={`p-4 rounded-xl w-full max-w-md text-center font-bold text-lg ${validation.isValid ? 'bg-green-500/20 text-green-400 border border-green-500/50' : 'bg-red-500/20 text-red-400 border border-red-500/50'}`}>
                  {validation.isValid ? '✓ Valid Sentence!' : validation.errors.join(' ')}
                </div>
              )}
            </div>
          )}

          {mode === 'puzzle' && validation?.isValid && (
            <div className="text-center p-6 bg-green-500/20 text-green-400 border border-green-500/50 rounded-xl font-bold text-2xl animate-bounce shadow-lg">
              {validation.successMsg}
            </div>
          )}

          <DroppableContainer id="repository" title="Word Bank">
            <SortableContext id="repository" items={items.repository.map((i) => i.id)} strategy={rectSortingStrategy}>
              <div className="flex flex-wrap gap-3 min-h-[160px] p-8 bg-slate-800/60 rounded-2xl border border-slate-700 shadow-inner">
                {items.repository.map((item) => (
                  <SortableBrick key={item.id} {...item} />
                ))}
              </div>
            </SortableContext>
          </DroppableContainer>
        </div>

        <DragOverlay>
          {activeId ? (
            <WordBrick word={getActiveItem()?.word} partOfSpeech={getActiveItem()?.partOfSpeech} isDragging />
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
