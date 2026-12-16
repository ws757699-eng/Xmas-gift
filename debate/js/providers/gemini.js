// Google Gemini (generateContent API).
Debate.registerProvider({
  id: 'gemini',
  label: 'Gemini (Google)',
  defaultModel: 'gemini-2.5-pro',
  keyHint: 'AIza...',
  async generate({ system, prompt, apiKey, model, signal }) {
    const url = 'https://generativelanguage.googleapis.com/v1beta/models/' +
      encodeURIComponent(model) + ':generateContent';
    const data = await Debate.postJSON(url, { 'x-goog-api-key': apiKey }, {
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
    }, signal);
    const cand = data.candidates && data.candidates[0];
    const parts = (cand && cand.content && cand.content.parts) || [];
    return parts.map((p) => p.text || '').join('\n').trim();
  },
});
