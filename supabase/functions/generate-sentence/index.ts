import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import Groq from "npm:groq-sdk";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { difficulty, grammarFocus } = await req.json();
    const apiKey = Deno.env.get('GROQ_API_KEY');
    if (!apiKey) throw new Error('GROQ_API_KEY not configured');

    const groq = new Groq({ apiKey });

    const prompt = `Generate a single valid English sentence matching difficulty level ${difficulty || 'easy'} and focusing on ${grammarFocus || 'basic grammar'}. 
    Return ONLY a JSON object with this exact structure, no markdown:
    {
      "sentence": "The target sentence.",
      "words": [
        {"id": "uuid-1", "word": "The", "partOfSpeech": "Article"}
      ]
    }`;

    const chatCompletion = await groq.chat.completions.create({
      messages: [{ role: "user", content: prompt }],
      model: "openai/gpt-oss-120b",
    });

    const content = chatCompletion.choices[0]?.message?.content || "{}";
    let data;
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error("No JSON found");
      data = JSON.parse(jsonMatch[0]);
    } catch (err) {
      throw new Error("Failed to parse AI output: " + content);
    }

    const scrambled = [...data.words].sort(() => Math.random() - 0.5);
    scrambled.forEach((w, i) => w.id = `gen-${i}`); // Ensure unique IDs

    return new Response(
      JSON.stringify({ targetSentence: data.sentence, scrambledWords: scrambled }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    });
  }
});
