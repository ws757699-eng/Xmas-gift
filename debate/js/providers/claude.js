// Anthropic Claude (Messages API). 브라우저에서 직접 부르려면 direct-browser-access 헤더가 필요하다.
Debate.registerProvider({
  id: 'claude',
  label: 'Claude (Anthropic)',
  defaultModel: 'claude-sonnet-5-5',
  keyHint: 'sk-ant-...',
  async generate({ system, prompt, apiKey, model, signal }) {
    const data = await Debate.postJSON('https://api.anthropic.com/v1/messages', {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    }, {
      model,
      max_tokens: 4000,
      system,
      messages: [{ role: 'user', content: prompt }],
    }, signal);
    return (data.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim();
  },
});
