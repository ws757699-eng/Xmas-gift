// 토론 진행 엔진. 화면을 모른다: 상태가 바뀔 때마다 onChange(result) 만 부른다.
// 흐름: 1라운드(동시) -> 2라운드(1라운드 전부 읽고 반박·수정, 동시) -> 최종 정리(정리 담당 1명)
(function (D) {
  class TimeoutError extends Error {}

  D.DebateEngine = class {
    // participants: [{ id, name, role, provider, model, apiKey }]
    constructor({ participants, timeoutMs, onChange }) {
      this.participants = participants;
      this.timeoutMs = timeoutMs || D.RULES.timeoutMs;
      this.onChange = onChange || (() => {});
      this.controllers = new Set();
      this.cancelled = false;
    }

    cancel() {
      this.cancelled = true;
      this.controllers.forEach((c) => c.abort());
    }

    async run(topic) {
      const P = this.participants;
      const res = this.result = D.newResult(topic, P);
      const [r1, r2, fin] = res.stages;
      this.onChange(res);

      // 1라운드: 각자 답
      await Promise.all(P.map((p) => this.ask(r1, p, D.prompts.round1(topic, p))));

      // 2라운드: 1라운드 미제출 AI는 빼고 나머지로 진행
      await Promise.all(P.map((p) => {
        if (r1.entries[p.id].status !== D.STATUS.DONE) return this.skip(r2, p, '1라운드 미제출로 제외');
        return this.ask(r2, p, D.prompts.round2(topic, p, r1, P));
      }));

      // 최종 정리
      const f = P.find((p) => p.id === res.finalizerId);
      if (r2.entries[f.id].status !== D.STATUS.DONE) await this.skip(fin, f, '정리 담당이 2라운드 미제출');
      else await this.ask(fin, f, D.prompts.final(topic, f, r1, r2, P));

      res.endedAt = new Date().toISOString();
      this.onChange(res);
      return res;
    }

    skip(stage, p, reason) {
      Object.assign(stage.entries[p.id], { status: D.STATUS.MISSED, reason });
      this.onChange(this.result);
    }

    async ask(stage, p, prompt) {
      const e = stage.entries[p.id];
      if (this.cancelled) return this.skip(stage, p, '사용자가 중단');
      const provider = D.getProvider(p.provider);
      if (!provider) return this.skip(stage, p, '공급자 없음: ' + p.provider);
      if (provider.keyHint && !p.apiKey) return this.skip(stage, p, 'API 키 없음 (설정에서 입력)');

      Object.assign(e, { status: D.STATUS.WRITING, startedAt: Date.now() });
      this.onChange(this.result);

      const ctrl = new AbortController();
      this.controllers.add(ctrl);
      let timer;
      const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => { reject(new TimeoutError()); ctrl.abort(); }, this.timeoutMs);
      });
      try {
        const text = await Promise.race([
          provider.generate({ system: D.prompts.system(p), prompt, apiKey: p.apiKey, model: p.model, signal: ctrl.signal, participant: p }),
          timeout,
        ]);
        if (!text) throw new Error('빈 답변');
        Object.assign(e, { status: D.STATUS.DONE, text });
      } catch (err) {
        let reason;
        if (err instanceof TimeoutError) reason = Math.round(this.timeoutMs / 1000) + '초 안에 답하지 않음';
        else if (this.cancelled) reason = '사용자가 중단';
        else reason = err.message || String(err);
        Object.assign(e, { status: D.STATUS.MISSED, reason });
      } finally {
        clearTimeout(timer);
        this.controllers.delete(ctrl);
        e.endedAt = Date.now();
        this.onChange(this.result);
      }
    }
  };
})(window.Debate);
