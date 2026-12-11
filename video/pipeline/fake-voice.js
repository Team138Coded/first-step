(() => {
  const w = window;
  w.__heard = [];
  w.__said = [];
  Object.defineProperty(window, "speechSynthesis", {
    configurable: true,
    value: {
      speak(u) {
        w.__said.push(u.text);
        setTimeout(() => u.onend?.(new Event("end")), 20);
      },
      cancel() {},
      getVoices: () => [],
      addEventListener() {},
      removeEventListener() {},
    },
  });
  class FakeRecognition {
    active = false;
    
    
    
    start() {
      this.active = true;
      const tick = (left) => {
        if (!this.active) return;
        const phrase = w.__heard.shift();
        if (phrase !== undefined) {
          this.onresult?.({ results: [[{ transcript: phrase }]] });
          this.finish();
        } else if (left <= 0) {
          this.onerror?.({ error: "no-speech" });
          this.finish();
        } else setTimeout(() => tick(left - 1), 50);
      };
      setTimeout(() => tick(100), 50);
    }
    finish() {
      this.active = false;
      this.onend?.();
    }
    abort() {
      if (!this.active) return;
      this.onerror?.({ error: "aborted" });
      this.finish();
    }
  }
  // Chrome ships both names; replace both so the real service is never reached.
  for (const name of ["SpeechRecognition", "webkitSpeechRecognition"]) {
    Object.defineProperty(window, name, { configurable: true, value: FakeRecognition });
  }
})();