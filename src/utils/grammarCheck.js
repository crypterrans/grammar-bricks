import nlp from 'compromise';

export const checkSentence = (words) => {
  if (!words || words.length === 0) return { isValid: false, errors: ["Sentence is empty."] };
  
  const sentence = words.join(' ');
  const doc = nlp(sentence);
  
  const hasNoun = doc.has('#Noun') || doc.has('#Pronoun');
  const hasVerb = doc.has('#Verb');
  
  const errors = [];
  if (!hasNoun) errors.push("Missing a subject (Noun/Pronoun).");
  if (!hasVerb) errors.push("Missing an action (Verb).");
  
  return {
    isValid: errors.length === 0,
    errors
  };
};
