// OpenAI GPT (Chat Completions API).
Debate.registerProvider({
  id: 'openai',
  label: 'GPT (OpenAI)',
  defaultModel: 'gpt-5',
  keyHint: 'sk-...',
  async generate({ system, prompt, apiKey, model, signal }) {
    const data = await Debate.postJSON('https://api.openai.com/v1/chat/completions', {
      authorization: 'Bearer ' + apiKey,
    }, {
      model,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: prompt },
      ],
    }, signal);
    const c = data.choices && data.choices[0] && data.choices[0].message;
    return ((c && c.content) || '').trim();
  },
});
