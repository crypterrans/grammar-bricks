import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://fqbhxbafyseunznceqkw.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZxYmh4YmFmeXNldW56bmNlcWt3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkxNjE2OTIsImV4cCI6MjA5NDczNzY5Mn0.zm_upMiRSzW6m6C-r7uPpiRZOtMiD3-iJVWDtzAiiRU';

export const supabase = createClient(supabaseUrl, supabaseKey);
