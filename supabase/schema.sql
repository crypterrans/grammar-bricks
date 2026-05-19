-- Phase 3 Schema

CREATE TABLE levels (
  id SERIAL PRIMARY KEY,
  difficulty_tier INTEGER NOT NULL,
  target_sentence TEXT NOT NULL,
  grammar_focus TEXT NOT NULL
);

CREATE TABLE user_progress (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id),
  highest_unlocked_level INTEGER DEFAULT 1
);

-- Insert dummy levels
INSERT INTO levels (difficulty_tier, target_sentence, grammar_focus) VALUES
(1, 'The cat sleeps', 'Basic Noun-Verb'),
(2, 'The quick brown fox jumps', 'Adjectives'),
(3, 'She quickly ran to the store', 'Adverbs & Prepositions');

-- Enable RLS
ALTER TABLE levels ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Levels are viewable by everyone" ON levels FOR SELECT USING (true);
CREATE POLICY "Users can view their own progress" ON user_progress FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update their own progress" ON user_progress FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own progress" ON user_progress FOR INSERT WITH CHECK (auth.uid() = user_id);
