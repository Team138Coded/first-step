HEAD = """<template>
  <style>
    @font-face { font-family: "Atkinson Hyperlegible Next"; src: url("assets/fonts/ahn.woff2"); font-weight: 200 800; }
    #root { position: absolute; inset: 0; background: #fbf8f3; color: #2a2140; font-family: "Atkinson Hyperlegible Next", sans-serif; overflow: hidden; }
    .hdr { position: absolute; left: 96px; top: 56px; display: flex; align-items: baseline; gap: 26px; }
    .hdr .num { font-size: 100px; font-weight: 700; color: #5b3fa8; line-height: 1; }
    .hdr .name { font-size: 64px; font-weight: 700; }
    .hdr .q { font-size: 40px; color: #4a4060; }
    .file { position: absolute; right: 96px; top: 70px; font-family: "JetBrains Mono", monospace; font-size: 28px; color: #5b3fa8; background: #f3eefc; padding: 6px 14px; border-radius: 10px; }
    .pips { position: absolute; right: 96px; top: 124px; display: flex; gap: 12px; }
    .pips i { display: block; width: 18px; height: 18px; border-radius: 50%%; background: #e4dcf5; }
    .pips i.done { background: #c9b6f2; } .pips i.now { background: #5b3fa8; }
    .card { position: absolute; background: #fff; border-radius: 24px; box-shadow: 0 8px 24px rgba(42, 33, 64, 0.1); }
    .mono { font-family: "JetBrains Mono", monospace; }
%(css)s
  </style>
  <div id="root" data-composition-id="%(id)s" data-width="1920" data-height="1080">
%(hdr)s
%(body)s
  </div>
  <script>
    (function () {
      const F = window.FILM, S = F.scenes["%(id)s"].start, D = F.data;
      const at = (n, f = 0) => F.cue[n].s - S + (F.cue[n].e - F.cue[n].s) * f;
      const tl = gsap.timeline({ paused: true });
      const IN = { opacity: 1, filter: "blur(0px)", duration: 0.35, ease: "expo.out" };
%(js)s
      window.__timelines["%(id)s"] = tl;
    })();
  </script>
</template>
"""
def hdr(n, name, q, file, p):
    pips = "".join('<i class="%s"></i>' % ("done" if i < n - 1 else "now" if i == n - 1 else "") for i in range(7))
    return f"""    <div class="hdr" id="{p}-hdr"><span class="num">{n}</span><span class="name">{name}</span><span class="q">{q}</span></div>
    <p class="file" id="{p}-file">{file}</p>
    <div class="pips">{pips}</div>"""
HDR_JS = """      tl.fromTo("#%(p)s-hdr", { opacity: 0, x: -30 }, { opacity: 1, x: 0, duration: 0.5, ease: "expo.out" }, 0.1);
      tl.fromTo("#%(p)s-file", { opacity: 0 }, { opacity: 1, duration: 0.4 }, 0.4);
"""
def write(id, p, n, name, q, file, css, body, js):
    path = rf"D:\first-step\video\hf\compositions\{id}.html"
    open(path, "w", encoding="utf-8").write(HEAD % dict(id=id, css=css, body=body, hdr=hdr(n, name, q, file, p) if n else "", js=(HDR_JS % dict(p=p) if n else "") + js))
    print("wrote", path)
