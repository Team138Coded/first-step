import json, math, sys
sys.path.insert(0, ".")
from alg_common import write
D = json.load(open(r"D:\first-step\video\public\data.json", encoding="utf-8"))
esc = lambda s: s.replace("&", "&amp;").replace("<", "&lt;")

# ---------- scheduler
c = D["candidates"]
code = esc(D["code"]["pHat"]["code"])
write("alg-scheduler", "s", 3, "Scheduler", "Which step wins?", "src/core/scheduler.ts:49", """
    #s-formula { position: absolute; left: 110px; top: 230px; font-size: 64px; font-weight: 700; }
    #s-formula span { display: inline-block; margin-right: 18px; }
    #s-formula .acc { color: #5b3fa8; }
    #s-calc { position: absolute; left: 110px; top: 340px; font-size: 40px; color: #4a4060; }
    #s-calc b { color: #2a2140; }
    #s-res { position: absolute; left: 1300px; top: 230px; font-size: 100px; font-weight: 700; color: #5b3fa8; }
    .race { position: absolute; left: 110px; width: 1400px; height: 104px; display: flex; align-items: center; gap: 24px; }
    .race .who { width: 520px; font-size: 36px; font-weight: 700; } .race .who i { display: block; font-style: normal; font-size: 26px; font-weight: 400; color: #4a4060; }
    .race .bar { height: 50px; width: 640px; border-radius: 25px; background: #c9b6f2; transform-origin: left center; }
    .race .v { font-size: 40px; font-weight: 700; }
    #s-r1 { top: 500px; } #s-r2 { top: 630px; }
    #s-r1 .bar { background: #5b3fa8; }
    #s-tie { position: absolute; left: 1440px; top: 560px; background: #ffc56b; font-size: 34px; font-weight: 700; padding: 8px 20px; border-radius: 14px; }
    #s-old { position: absolute; left: 1440px; top: 640px; font-size: 32px; width: 380px; }
    #s-heap { position: absolute; left: 1440px; top: 470px; width: 380px; height: 330px; }
    #s-heap .hn { position: absolute; background: #fff; border: 3px solid #2a2140; border-radius: 16px; padding: 8px 14px; font-size: 24px; box-shadow: 0 6px 16px rgba(42,33,64,.1); }
    #s-code { left: 110px; top: 790px; width: 1540px; padding: 14px 22px; background: #1b1530; color: #f4effa; font-size: 26px; line-height: 1.35; white-space: pre; }
""", f"""    <p id="s-formula"><span>P̂ =</span><span id="s-t1">(1 − F)</span><span id="s-t2" class="acc">+ 0.3R</span><span id="s-t3" class="acc">+ 0.2H</span><span id="s-t4" class="acc">− 0.2K</span></p>
    <p id="s-calc"><b>Walk to the kitchen:</b> <span id="s-c1">1 − 0.45 = 0.55</span> <span id="s-c2">· recent success and this hour, minus skips: + 0.25</span></p>
    <p id="s-res">= {c[0]['P']:.2f}</p>
    <div class="race" id="s-r1"><span class="who">{c[0]['label']}<i>{c[0]['task']} · older task</i></span><span class="bar" id="s-b1"></span><span class="v">{c[0]['P']:.2f}</span></div>
    <div class="race" id="s-r2"><span class="who">{c[1]['label']}<i>{c[1]['task']}</i></span><span class="bar" id="s-b2"></span><span class="v">{c[1]['P']:.2f}</span></div>
    <p id="s-tie">a tie</p>
    <p id="s-old">tie-break: the older task wins</p>
    <div id="s-heap"><div class="hn" id="s-h1" style="left:60px;top:0">{c[0]['label']} · {c[0]['P']:.2f}</div><svg width="380" height="330" style="position:absolute;left:0;top:0"><path id="s-hl" d="M170 50 L120 120" stroke="#2a2140" stroke-width="4" /></svg><div class="hn" id="s-h2" style="left:0;top:120px">{c[1]['label']} · {c[1]['P']:.2f}</div><p style="position:absolute;left:0;top:210px;font-size:28px;color:#4a4060">max-heap: the top is offered</p></div>
    <pre id="s-code" class="card mono">{code}</pre>""", """
      tl.set(["#s-heap", "#s-tie", "#s-old"], { opacity: 0 }, 0);
      tl.fromTo("#s-formula > span:first-child", { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0.6);
      tl.fromTo("#s-t1", { opacity: 0, filter: "blur(8px)" }, IN, 0.8);
      tl.fromTo("#s-t2", { opacity: 0, filter: "blur(8px)" }, IN, at("scheduler", 0.36));
      tl.fromTo("#s-t3", { opacity: 0, filter: "blur(8px)" }, IN, at("scheduler", 0.52));
      tl.fromTo("#s-t4", { opacity: 0, filter: "blur(8px)" }, IN, at("scheduler", 0.72));
      tl.fromTo("#s-code", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.5, ease: "expo.out" }, at("scheduler", 0.4));
      tl.fromTo("#s-c1", { opacity: 0 }, { opacity: 1, duration: 0.3 }, at("scheduler", 0.6));
      tl.fromTo("#s-c2", { opacity: 0 }, { opacity: 1, duration: 0.3 }, at("scheduler", 0.8));
      tl.fromTo("#s-res", { opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1, duration: 0.45, ease: "back.out(1.8)" }, at("scheduler", 0.9));
      tl.fromTo(["#s-r1", "#s-r2"], { opacity: 0 }, { opacity: 1, duration: 0.3 }, at("scheduler2") - 0.1);
      tl.fromTo(["#s-b1", "#s-b2"], { scaleX: 0 }, { scaleX: 1, duration: 1.0, ease: "power2.inOut" }, at("scheduler2"));
      tl.fromTo("#s-tie", { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.35, ease: "back.out(2)" }, at("scheduler2", 0.15));
      tl.fromTo("#s-old", { opacity: 0 }, { opacity: 1, duration: 0.3 }, at("scheduler2", 0.3));
      tl.to("#s-r2", { opacity: 0.45, duration: 0.4 }, at("scheduler2", 0.38));
      tl.to(["#s-tie", "#s-old"], { opacity: 0, duration: 0.25 }, at("scheduler2", 0.55));
      tl.fromTo("#s-heap", { opacity: 0 }, { opacity: 1, duration: 0.2 }, at("scheduler2", 0.56));
      tl.fromTo("#s-h1", { opacity: 0, y: -20 }, { opacity: 1, y: 0, duration: 0.45, ease: "expo.out" }, at("scheduler2", 0.58));
      tl.fromTo("#s-h2", { opacity: 0, y: -20 }, { opacity: 1, y: 0, duration: 0.45, ease: "expo.out" }, at("scheduler2", 0.63));
      tl.to("#s-h1", { borderColor: "#5b3fa8", backgroundColor: "#f3eefc", duration: 0.3 }, at("scheduler2", 0.7));
""")

# ---------- decay
X = lambda t: 110 + t * 130
Y = lambda d: 820 - d * 250
lam = math.log(2) / 3
pts = " ".join(f"L{X(t/10):.1f} {Y(math.exp(-lam*t/10)):.1f}" for t in range(0, 71))
week = f"M{X(0)} {Y(0)} L{X(0)} {Y(1)} " + pts[pts.index('L', 1):] + f" L{X(7)} {Y(math.exp(-lam*7)+1):.1f} " + " ".join(f"L{X(7+t/10):.1f} {Y((math.exp(-lam*7)+1)*math.exp(-lam*t/10)):.1f}" for t in range(1, 11))
dA, dB = D["decay"][0], D["decay"][1]
morning = f"M{X(0)} {Y(0)} L{X(0)} {Y(1)} L{X(0.08):.1f} {Y(math.exp(-lam*0.08)):.1f} L{X(0.08):.1f} {Y(dA['D2'])} " + " ".join(f"L{X(0.08+t/10):.1f} {Y(dA['D2']*math.exp(-lam*t/10)):.1f}" for t in range(1, 71))
ticks = "".join(f'<text x="{X(t)}" y="862" text-anchor="middle">{t}</text>' for t in range(0, 9))
write("alg-decay", "y", 4, "Decay", "How stuck is it?", "src/core/decay.ts:13", """
    #y-chart { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; overflow: visible; }
    #y-chart text { font-family: "Atkinson Hyperlegible Next", sans-serif; font-size: 26px; fill: #4a4060; }
    #y-chart .big { font-size: 30px; fill: #2a2140; font-weight: 700; }
    .res { left: 1330px; width: 490px; padding: 22px 28px; font-size: 32px; }
    .res b { display: block; font-size: 38px; } .res .mono { font-size: 30px; }
    #y-a { top: 330px; background: #cdebc8; } #y-b { top: 560px; }
""", f"""    <svg id="y-chart" viewBox="0 0 1920 1080">
      <g stroke="#2a2140" stroke-width="3"><path d="M{X(0)} {Y(0)} L{X(8)} {Y(0)}" /><path d="M{X(0)} {Y(0)} L{X(0)} {Y(2.2)}" /></g>
      {ticks}<text x="{X(8)}" y="900" text-anchor="end">days</text>
      <text class="big" x="{X(0)+14}" y="{Y(2.2)-6}">D, failure score</text>
      <g id="y-half"><path d="M{X(3)} {Y(0)} L{X(3)} {Y(0.5)} L{X(0)} {Y(0.5)}" stroke="#5b3fa8" stroke-width="3" stroke-dasharray="10 8" fill="none" /><text x="{X(3)+14}" y="{Y(0.5)-14}" style="fill:#5b3fa8;font-weight:700">half-life: 3 days</text></g>
      <g id="y-split"><path d="M{X(0)} {Y(2)} L{X(8)} {Y(2)}" stroke="#2a2140" stroke-width="3" stroke-dasharray="14 10" /><text x="{X(8)}" y="{Y(2)-14}" text-anchor="end" class="big">split line: 2.0</text></g>
      <path id="y-week" pathLength="100" d="{week}" fill="none" stroke="#c9b6f2" stroke-width="6" stroke-linejoin="round" />
      <path id="y-morn" pathLength="100" d="{morning}" fill="none" stroke="#5b3fa8" stroke-width="6" stroke-linejoin="round" />
    </svg>
    <div id="y-a" class="card res"><b>{dA['label']}</b>two not nows: <span class="mono">1 → {dA['D2']:.2f}</span><br />within 12 hours counts as back to back: <b style="display:inline;font-size:32px">split</b></div>
    <div id="y-b" class="card res"><b>{dB['label']}</b>two not nows: <span class="mono">1 → {dB['D2']:.2f}</span><br />no split</div>""", """
      tl.set(["#y-week", "#y-morn"], { strokeDasharray: "100 120", strokeDashoffset: 110 }, 0);
      tl.set(["#y-half", "#y-split", "#y-a", "#y-b", "#y-morn"], { opacity: 0 }, 0);
      tl.to("#y-week", { strokeDashoffset: 38, duration: 2.4, ease: "power1.inOut" }, at("decay", 0.4));
      tl.fromTo("#y-half", { opacity: 0 }, { opacity: 1, duration: 0.4 }, at("decay", 0.72));
      tl.fromTo("#y-split", { opacity: 0 }, { opacity: 1, duration: 0.4 }, at("decay2", 0.05));
      tl.set("#y-morn", { opacity: 1 }, at("decay2", 0.12));
      tl.to("#y-morn", { strokeDashoffset: 0, duration: 0.9, ease: "power2.out" }, at("decay2", 0.12));
      tl.fromTo("#y-a", { opacity: 0, x: 30 }, { opacity: 1, x: 0, duration: 0.45, ease: "expo.out" }, at("decay2", 0.22));
      tl.to("#y-week", { strokeDashoffset: 0, duration: 0.8, ease: "power2.inOut" }, at("decay2", 0.42));
      tl.fromTo("#y-b", { opacity: 0, x: 30 }, { opacity: 1, x: 0, duration: 0.45, ease: "expo.out" }, at("decay2", 0.58));
""")

# ---------- MVT ladder
lad = D["ladder"]
ry = lambda i: 830 - i * 66
rungs = "\n".join(f'    <div class="rung" id="m-r{i}" style="top:{ry(i)}px"></div><p class="rl" id="m-l{i}" style="top:{ry(i)-20}px"><span>{i+1}</span>{lad[i]}</p>' for i in range(len(lad)))
write("alg-mvt", "m", 5, "Entry ladder", "Where should tomorrow start?", "src/core/mvt.ts:29", """
    .rail { position: absolute; top: %dpx; width: 10px; height: %dpx; background: #2a2140; border-radius: 5px; }
    .rung { position: absolute; left: 520px; width: 230px; height: 12px; background: #2a2140; border-radius: 6px; }
    .rl { position: absolute; left: 790px; font-size: 30px; color: #4a4060; white-space: nowrap; }
    .rl span { display: inline-block; width: 40px; color: #5b3fa8; font-weight: 700; }
    #m-wren { position: absolute; left: 330px; width: 170px; height: 170px; }
    #m-days { left: 1360px; top: 260px; width: 460px; padding: 24px 28px; }
    #m-days p { font-size: 32px; margin: 6px 0; }
    #m-days .d b { display: inline-block; width: 160px; }
    #m-start { position: absolute; left: 1360px; top: 600px; width: 460px; font-size: 34px; }
    #m-start b { color: #5b3fa8; }
    #m-floor { position: absolute; left: 330px; top: 868px; font-size: 26px; color: #4a4060; }
""" % (ry(len(lad) - 1) - 20, ry(0) - ry(len(lad) - 1) + 50), f"""    <div class="rail" style="left:510px"></div><div class="rail" style="left:750px"></div>
{rungs}
    <img id="m-wren" src="assets/wren-calm.svg" alt="" />
    <div id="m-days" class="card"><p class="d" id="m-d1"><b>Mon</b>entry step done</p><p class="d" id="m-d2"><b>Tue</b>entry step done</p><p class="d" id="m-d3"><b>Wed</b>entry step done</p><p class="d" id="m-d4"><b>Next Mon</b>after a quiet spell</p></div>
    <p id="m-start">starts at: <b id="m-s1">{lad[0]}</b><b id="m-s2" style="position:absolute;left:150px">{lad[1]}</b><b id="m-s3" style="position:absolute;left:150px">{lad[0]}</b></p>
    <p id="m-floor">never below rung 1</p>""", """
      const ry = (i) => %s - i * 66;
      tl.set(["#m-d1", "#m-d2", "#m-d3", "#m-d4", "#m-s2", "#m-s3", "#m-floor"], { opacity: 0 }, 0);
      tl.fromTo(".rung", { scaleX: 0 }, { scaleX: 1, duration: 0.35, stagger: 0.06, ease: "expo.out" }, 0.5);
      tl.fromTo(".rl", { opacity: 0 }, { opacity: 1, duration: 0.3, stagger: 0.06 }, 0.6);
      tl.fromTo("#m-wren", { opacity: 0, y: ry(0) - 158 - 40 }, { opacity: 1, y: ry(0) - 158, duration: 0.5, ease: "back.out(1.6)" }, 1.0);
      tl.fromTo("#m-days", { opacity: 0 }, { opacity: 1, duration: 0.3 }, at("mvt", 0.5));
      tl.fromTo("#m-start", { opacity: 0 }, { opacity: 1, duration: 0.3 }, at("mvt", 0.5));
      tl.to("#m-l0", { color: "#2a2140", fontWeight: 700, duration: 0.2 }, at("mvt", 0.5));
      ["#m-d1", "#m-d2", "#m-d3"].forEach((id, i) => tl.fromTo(id, { opacity: 0, x: 20 }, { opacity: 1, x: 0, duration: 0.35, ease: "expo.out" }, at("mvt", 0.58 + i * 0.09)));
      // up one rung
      tl.to("#m-wren", { keyframes: [{ y: ry(1) - 158 - 70, duration: 0.25, ease: "power2.out" }, { y: ry(1) - 158, duration: 0.25, ease: "power2.in" }] }, at("mvt", 0.88));
      tl.to("#m-l0", { color: "#4a4060", fontWeight: 400, duration: 0.2 }, at("mvt", 0.9));
      tl.to("#m-l1", { color: "#2a2140", fontWeight: 700, duration: 0.2 }, at("mvt", 0.9));
      tl.to("#m-s1", { opacity: 0, duration: 0.2 }, at("mvt", 0.9));
      tl.fromTo("#m-s2", { opacity: 0 }, { opacity: 1, duration: 0.3 }, at("mvt", 0.92));
      // a quiet spell: back one, never below the first
      tl.fromTo("#m-d4", { opacity: 0, x: 20 }, { opacity: 1, x: 0, duration: 0.35, ease: "expo.out" }, at("mvt2", 0.05));
      tl.to("#m-wren", { keyframes: [{ y: ry(1) - 158 - 40, duration: 0.2, ease: "power2.out" }, { y: ry(0) - 158, duration: 0.3, ease: "power2.in" }] }, at("mvt2", 0.3));
      tl.to("#m-l1", { color: "#4a4060", fontWeight: 400, duration: 0.2 }, at("mvt2", 0.35));
      tl.to("#m-l0", { color: "#2a2140", fontWeight: 700, duration: 0.2 }, at("mvt2", 0.35));
      tl.to("#m-s2", { opacity: 0, duration: 0.2 }, at("mvt2", 0.35));
      tl.fromTo("#m-s3", { opacity: 0 }, { opacity: 1, duration: 0.3 }, at("mvt2", 0.38));
      tl.fromTo("#m-floor", { opacity: 0 }, { opacity: 1, duration: 0.3 }, at("mvt2", 0.55));
      tl.to("#m-r0", { backgroundColor: "#5b3fa8", duration: 0.3 }, at("mvt2", 0.55));
""" % ry(0))

# ---------- CSP
cs = D["csp"]
colX = [330, 830, 1330]
Ty = lambda m: 290 + (m - 420) * 3.4  # 7:00 at 290, 9:00 at 698
times = "".join(f'<p class="tl" style="top:{Ty(m)-16}px">{m//60}:{m%60:02d}</p>' for m in range(420, 541, 30))
cols = ""
for d in range(3):
    x = colX[d]
    t = cs["times"][d]
    cols += f'''    <div class="day" style="left:{x}px"><p class="dh">Day {d+1}</p></div>
    <div class="free" id="c-free{d}" style="left:{x}px;top:{Ty(420)}px;height:{Ty(540)-Ty(420)}px"></div>
    <div class="busy" id="c-busy{d}" style="left:{x}px;top:{Ty(420)}px;height:{Ty(450)-Ty(420)}px"><span>you are busy</span></div>
    <div class="pin" id="c-pin{d}" style="left:{x}px;top:{Ty(t['minute'])-2}px"><b>{t['id']}</b> {t['minute']//60}:{t['minute']%60:02d}</div>
'''
write("alg-csp", "c", 6, "Check-ins", "When should a helper check in?", "src/core/csp.ts:109", """
    .day { position: absolute; top: 220px; width: 420px; }
    .dh { font-size: 34px; font-weight: 700; }
    .tl { position: absolute; left: 180px; font-size: 26px; color: #4a4060; }
    .free { position: absolute; width: 420px; background: #cdebc8; border-radius: 14px; }
    .busy { position: absolute; width: 420px; background: repeating-linear-gradient(135deg, #f8d9be 0 14px, #f3c9a6 14px 28px); border-radius: 14px 14px 0 0; display: flex; align-items: center; justify-content: center; font-size: 24px; }
    .pin { position: absolute; width: 420px; height: 6px; background: #5b3fa8; }
    .pin b, .pin { font-size: 26px; }
    .pin b { position: relative; top: 12px; left: 14px; color: #5b3fa8; margin-right: 10px; }
    #c-key { position: absolute; left: 180px; top: 740px; font-size: 28px; color: #4a4060; }
    #c-key b { color: #2a2140; }
    #c-ac3, #c-bt { position: absolute; left: 180px; font-size: 32px; }
    #c-ac3 { top: 790px; } #c-bt { top: 836px; }
    #c-ac3 b, #c-bt b { color: #5b3fa8; }
""", f"""{times}
{cols}    <p id="c-key"><b>3 check-ins</b> · values: 15-minute slots when the helper is free · rules: you are free, a gap between them, a daily limit, their order</p>
    <p id="c-ac3"><b>Arc consistency</b> removes the slots that can never work</p>
    <p id="c-bt"><b>Backtracking</b>, fewest values left first, places each check-in</p>""", """
      tl.set([".busy", ".pin", "#c-ac3", "#c-bt", "#c-key"], { opacity: 0 }, 0);
      tl.fromTo([".day", ".tl"], { opacity: 0 }, { opacity: 1, duration: 0.4, stagger: 0.05 }, 0.5);
      tl.fromTo(".free", { opacity: 0, scaleY: 0, transformOrigin: "top center" }, { opacity: 1, scaleY: 1, duration: 0.6, stagger: 0.1, ease: "expo.out" }, at("csp", 0.25));
      tl.fromTo(".busy", { opacity: 0 }, { opacity: 1, duration: 0.3, stagger: 0.08 }, at("csp", 0.4));
      tl.fromTo("#c-key", { opacity: 0 }, { opacity: 1, duration: 0.4 }, at("csp", 0.3));
      tl.fromTo("#c-ac3", { opacity: 0 }, { opacity: 1, duration: 0.3 }, at("csp", 0.5));
      tl.to(".busy", { opacity: 0.25, duration: 0.4 }, at("csp", 0.54));
      tl.fromTo("#c-bt", { opacity: 0 }, { opacity: 1, duration: 0.3 }, at("csp", 0.64));
      [0, 1, 2].forEach((d) => tl.fromTo("#c-pin" + d, { opacity: 0, scaleX: 0, transformOrigin: "left center" }, { opacity: 1, scaleX: 1, duration: 0.4, ease: "expo.out" }, at("csp", 0.66) + d * 0.2));
""")

# ---------- learning
L = D["learning"]
P = {"count-to-10": (130, 470), "add-small": (560, 340), "take-away-small": (560, 600), "add-tens": (990, 340), "add-carry": (1420, 340)}
NAME = {"count-to-10": "Count to 10", "add-small": "Adding small numbers", "take-away-small": "Taking away", "add-tens": "Adding tens", "add-carry": "Adding with carrying"}
W, H = 330, 110
nodes = "\n".join(f'    <div class="card ln" id="l-{i}" style="left:{x}px;top:{y}px"><span>{NAME[i]}</span><em class="st" id="l-st-{i}"></em></div>' for i, (x, y) in P.items())
edges = ""
for c in L["concepts"]:
    for n in c["needs"]:
        x1, y1 = P[n]; x2, y2 = P[c["id"]]
        edges += f'<path d="M{x1+W} {y1+H/2} C{(x1+W+x2)/2} {y1+H/2} {(x1+W+x2)/2} {y2+H/2} {x2} {y2+H/2}" />'
steps = L["steps"]
write("alg-learning", "l", 7, "Learning check", "What do you already know?", "src/core/learning.ts:37", """
    .ln { width: %dpx; height: %dpx; padding: 12px 20px; font-size: 30px; font-weight: 700; border: 3px solid #2a2140; display: flex; flex-direction: column; justify-content: center; }
    .ln .st { font-style: normal; font-size: 24px; font-weight: 400; color: #4a4060; height: 28px; }
    #l-wires { position: absolute; inset: 0; width: 1920px; height: 1080px; overflow: visible; }
    #l-ask { position: absolute; font-size: 26px; font-weight: 700; color: #fff; background: #5b3fa8; padding: 6px 14px; border-radius: 12px; }
    #l-count { left: 990px; top: 600px; width: 760px; padding: 22px 28px; font-size: 34px; }
    #l-count b { color: #5b3fa8; font-size: 48px; }
    #l-note { position: absolute; left: 130px; top: 790px; font-size: 30px; color: #4a4060; }
    #l-sample { position: absolute; left: 130px; top: 230px; font-size: 26px; color: #4a4060; }
""" % (W, H), f"""    <svg id="l-wires" viewBox="0 0 1920 1080"><g fill="none" stroke="#2a2140" stroke-width="4">{edges}</g></svg>
    <p id="l-sample">example concept graph (sample content)</p>
{nodes}
    <p id="l-ask">asks here</p>
    <div id="l-count" class="card">questions asked: <b id="l-n">0</b> <span style="color:#4a4060">· room for {L['budget']}</span></div>
    <p id="l-note">Each concept gets two questions, a third if they disagree. Plain words only: “knows it” or “not yet”, never a score.</p>""", """
      const P = %s, steps = %s;
      const box = (id) => P[id];
      tl.fromTo([".ln", "#l-wires", "#l-sample"], { opacity: 0 }, { opacity: 1, duration: 0.4, stagger: 0.08 }, at("learning", 0.3));
      tl.fromTo("#l-count", { opacity: 0 }, { opacity: 1, duration: 0.3 }, at("learning", 0.6));
      tl.set("#l-ask", { opacity: 0 }, 0);
      tl.set("#l-note", { opacity: 0 }, 0);
      const ask = (id, t) => {
        tl.to("#l-ask", { x: box(id)[0] + 150, y: box(id)[1] - 46, opacity: 1, duration: 0.35, ease: "power2.inOut" }, t);
        tl.to("#l-" + id, { borderColor: "#5b3fa8", duration: 0.2 }, t);
      };
      tl.set("#l-ask", { x: P["add-small"][0] + 150, y: P["add-small"][1] - 46 }, 0);
      ask(steps[0].asked, at("learning", 0.84));
      let prev = {};
      steps.forEach((s, i) => {
        const t = i === 0 ? at("learning2", 0.05) : at("learning2", 0.05 + i * 0.16);
        if (i > 0) ask(s.asked, t - 0.35);
        Object.entries(s.state).forEach(([id, v]) => {
          if (prev[id] === v || v === "unresolved") return;
          const known = v === "known";
          tl.to("#l-" + id, { backgroundColor: known ? "#cdebc8" : "#f8d9be", borderColor: "#2a2140", duration: 0.3 }, t);
          tl.set("#l-st-" + id, { textContent: known ? "knows it" : "not yet" }, t);
        });
        prev = s.state;
        tl.set("#l-n", { textContent: String((i + 1) * 2) }, t);
      });
      tl.to("#l-ask", { opacity: 0, duration: 0.25 }, at("learning2", 0.6));
      tl.to("#l-count", { borderColor: "#5b3fa8", duration: 0.2 }, at("learning2", 0.6));
      tl.fromTo("#l-note", { opacity: 0 }, { opacity: 1, duration: 0.4 }, at("learning2", 0.62));
""" % (json.dumps(P), json.dumps(steps)))
