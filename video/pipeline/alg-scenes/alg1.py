import json, sys
sys.path.insert(0, ".")
from alg_common import write
D = json.load(open(r"D:\first-step\video\public\data.json", encoding="utf-8"))

# ---------- intro
names = ["DAG", "friction", "scheduler", "decay", "MVT ladder", "CSP", "learning"]
write("alg-intro", "i", 0, "", "", "", """
    #i-big { position: absolute; left: 0; right: 0; top: 230px; text-align: center; }
    #i-big .n { font-size: 260px; font-weight: 700; color: #5b3fa8; line-height: 1; }
    #i-big .w { font-size: 84px; font-weight: 700; }
    #i-tags { position: absolute; left: 0; right: 0; top: 640px; text-align: center; font-size: 44px; color: #4a4060; }
    #i-tags b { color: #2a2140; }
    #i-list { position: absolute; left: 0; right: 0; top: 760px; display: flex; justify-content: center; gap: 22px; font-size: 32px; }
    #i-list span { background: #fff; border-radius: 14px; padding: 8px 18px; box-shadow: 0 4px 12px rgba(42,33,64,.08); }
    #i-list span em { font-style: normal; color: #5b3fa8; font-weight: 700; margin-right: 8px; }
""", """    <div id="i-big"><div class="n" id="i-n">7</div><div class="w" id="i-w">algorithms in <span class="mono" style="font-size:72px">src/core</span></div></div>
    <p id="i-tags"><b id="i-t1">deterministic</b> · <b id="i-t2">rule-based</b> · <b id="i-t3">no machine learning</b></p>
    <div id="i-list">""" + "".join(f'<span><em>{i+1}</em>{n}</span>' for i, n in enumerate(names)) + "</div>", """
      tl.fromTo("#i-n", { opacity: 0, scale: 0.6, filter: "blur(10px)" }, { opacity: 1, scale: 1, filter: "blur(0px)", duration: 0.6, ease: "expo.out" }, 0.3);
      tl.fromTo("#i-w", { opacity: 0, filter: "blur(8px)" }, IN, 0.6);
      tl.fromTo("#i-t1", { opacity: 0 }, { opacity: 1, duration: 0.3 }, at("intro", 0.55));
      tl.fromTo("#i-t2", { opacity: 0 }, { opacity: 1, duration: 0.3 }, at("intro", 0.66));
      tl.fromTo("#i-t3", { opacity: 0 }, { opacity: 1, duration: 0.3 }, at("intro", 0.8));
      tl.fromTo("#i-list span", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.4, stagger: 0.08, ease: "expo.out" }, 1.4);
""")

# ---------- DAG
nodes = D["dag"]["nodes"]
by = {n["id"]: n for n in nodes}
layer = {}
def L(i):
    if i not in layer:
        layer[i] = 0 if not by[i]["needs"] else 1 + max(L(x) for x in by[i]["needs"])
    return layer[i]
for n in nodes: L(n["id"])
rows = {}
for n in nodes: rows.setdefault(layer[n["id"]], []).append(n["id"])
pos = {}
for l, ids in rows.items():
    ys = [470] if len(ids) == 1 else [350, 590]
    for k, i in enumerate(ids): pos[i] = (110 + l * 288, ys[k])
W, H = 244, 108
indeg = {n["id"]: len(n["needs"]) for n in nodes}
cards = "\n".join(f'    <div class="card dn" id="d-{i}" style="left:{x}px;top:{y}px"><span>{by[i]["label"]}</span><b class="deg" id="d-deg-{i}">{indeg[i]}</b><b class="deg0" id="d-zero-{i}">0</b></div>' for i, (x, y) in pos.items())
edges = []
for n in nodes:
    for s in n["needs"]:
        x1, y1 = pos[s]; x2, y2 = pos[n["id"]]
        x1 += W; y1 += H / 2; y2 += H / 2
        mx = (x1 + x2) / 2
        edges.append(f'<path class="de" id="d-e-{s}--{n["id"]}" data-from="{s}" pathLength="100" d="M{x1} {y1} C{mx} {y1} {mx} {y2} {x2} {y2}" />')
write("alg-dag", "d", 1, "Task graph", "What can I do now?", "src/core/dag.ts:21", """
    .dn { width: %dpx; height: %dpx; padding: 14px 18px; display: flex; align-items: center; font-size: 27px; line-height: 1.2; border: 3px solid #2a2140; }
    .deg, .deg0 { position: absolute; left: -16px; top: -16px; width: 50px; height: 50px; border-radius: 50%%; background: #cfe3f5; display: grid; place-items: center; font-size: 28px; }
    .deg0 { background: #cdebc8; }
    #d-wires { position: absolute; inset: 0; width: 1920px; height: 1080px; overflow: visible; }
    #d-kahn { left: 110px; top: 760px; padding: 18px 26px; font-size: 32px; }
    #d-kahn b { color: #5b3fa8; }
    #d-ready { position: absolute; left: 110px; top: 250px; font-size: 30px; color: #4a4060; }
    #d-ready b { color: #2a2140; background: #cdebc8; padding: 2px 10px; border-radius: 8px; }
""" % (W, H), """    <svg id="d-wires" viewBox="0 0 1920 1080"><g fill="none" stroke="#2a2140" stroke-width="4" stroke-linecap="round">""" + "".join(edges) + """</g></svg>
""" + cards + """
    <p id="d-ready">ready now: <b id="d-r1">Walk to the kitchen</b> <b id="d-r2">Open the fridge</b> <b id="d-r3">Get a bowl</b></p>
    <div id="d-kahn" class="card">Kahn's algorithm: <b>no cycle</b>, checked in <b>O(V + E)</b></div>""", """
      const layer = %s;
      tl.set(".de", { strokeDasharray: "100 120", strokeDashoffset: 110 }, 0);
      tl.set([".deg", ".deg0", "#d-kahn", "#d-ready", "#d-r2", "#d-r3"], { opacity: 0 }, 0);
      Object.entries(layer).forEach(([id, l]) => {
        tl.fromTo("#d-" + id, { opacity: 0, scale: 0.85 }, { opacity: 1, scale: 1, duration: 0.45, ease: "expo.out" }, at("dag", 0.45) + l * 0.35);
        const out = '.de[data-from="' + id + '"]';
        if (document.querySelector(out)) tl.to(out, { strokeDashoffset: 0, duration: 0.4, ease: "power2.inOut" }, at("dag", 0.45) + l * 0.35 + 0.25);
      });
      tl.fromTo("#d-kahn", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.5, ease: "expo.out" }, at("dag2", 0.05));
      tl.fromTo(".deg", { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.35, stagger: 0.05, ease: "back.out(2)" }, at("dag2", 0.5));
      tl.to("#d-walk-to-kitchen", { backgroundColor: "#cdebc8", duration: 0.3 }, at("dag2", 0.68));
      tl.fromTo("#d-ready", { opacity: 0 }, { opacity: 1, duration: 0.3 }, at("dag2", 0.68));
      // walk to the kitchen is done: its edges go, and two counters drop to zero
      tl.to("#d-walk-to-kitchen", { opacity: 0.35, duration: 0.4 }, at("dag2", 0.84));
      tl.to('.de[data-from="walk-to-kitchen"]', { opacity: 0.15, duration: 0.4 }, at("dag2", 0.84));
      tl.to("#d-r1", { opacity: 0.35, duration: 0.3 }, at("dag2", 0.84));
      ["open-fridge", "get-bowl"].forEach((id) => {
        tl.to("#d-deg-" + id, { opacity: 0, duration: 0.2 }, at("dag2", 0.88));
        tl.fromTo("#d-zero-" + id, { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.3, ease: "back.out(2)" }, at("dag2", 0.88));
        tl.to("#d-" + id, { backgroundColor: "#cdebc8", duration: 0.3 }, at("dag2", 0.9));
      });
      tl.fromTo(["#d-r2", "#d-r3"], { opacity: 0 }, { opacity: 1, duration: 0.3 }, at("dag2", 0.92));
""" % json.dumps(layer))

# ---------- friction
f = D["walk"]["features"]
rows = [("vague", "amb", f["amb"]), ("physical", "phys", f["phys"]), ("new", "nov", f["nov"]), ("sensory", "sens", f["sens"])]
bars = "\n".join(f'''    <div class="fr" id="f-{k}" style="top:{300 + i*110}px"><span class="lab">{lab} <i class="mono">{k}</i></span><span class="track"><span class="fill" id="f-fill-{k}" style="width:{v*600:.0f}px"></span></span><span class="val mono">{v:.1f}</span><span class="w mono">× 0.25</span></div>''' for i, (lab, k, v) in enumerate(rows))
write("alg-friction", "f", 2, "Friction", "How hard does it feel?", "src/core/friction.ts:34", """
    #f-task { position: absolute; left: 110px; top: 210px; font-size: 34px; color: #4a4060; }
    #f-task b { color: #2a2140; }
    .fr { position: absolute; left: 110px; height: 80px; display: flex; align-items: center; gap: 26px; }
    .fr .lab { width: 300px; font-size: 40px; font-weight: 700; }
    .fr .lab i { font-style: normal; font-size: 24px; color: #4a4060; font-weight: 400; }
    .fr .track { width: 600px; height: 44px; background: #ece6f7; border-radius: 22px; position: relative; overflow: hidden; }
    .fr .fill { position: absolute; left: 0; top: 0; height: 44px; background: #c9b6f2; border-radius: 22px; transform-origin: left center; }
    #f-fill-nov { background: #5b3fa8; }
    .fr .val { font-size: 36px; width: 70px; } .fr .w { font-size: 28px; color: #4a4060; }
    #f-sum { left: 1300px; top: 300px; width: 520px; padding: 30px 34px; }
    #f-sum p { font-size: 30px; color: #4a4060; }
    #f-sum .F { white-space: nowrap; font-size: 96px; font-weight: 700; color: #5b3fa8; line-height: 1.1; }
    #f-why { position: absolute; left: 1300px; top: 620px; width: 520px; font-size: 34px; }
    #f-why b { color: #5b3fa8; }
""", f"""    <p id="f-task">step: <b>Walk to the kitchen</b></p>
{bars}
    <div id="f-sum" class="card"><p>weighted average</p><div class="F" id="f-F">F = {D['walk']['F']:.2f}</div><p class="mono" style="font-size:24px">0.25 × (0.2 + 0.4 + 1.0 + 0.2)</p></div>
    <p id="f-why">mostly because it is <b>new</b>: <span class="mono">nov = 1.0</span></p>""", """
      tl.fromTo("#f-task", { opacity: 0 }, { opacity: 1, duration: 0.4 }, 0.6);
      [["amb", 0.6], ["phys", 0.69], ["nov", 0.79], ["sens", 0.9]].forEach(([k, fr]) => {
        tl.fromTo("#f-" + k, { opacity: 0, x: -20 }, { opacity: 1, x: 0, duration: 0.4, ease: "expo.out" }, at("friction", fr) - 0.2);
        tl.fromTo("#f-fill-" + k, { scaleX: 0 }, { scaleX: 1, duration: 0.6, ease: "expo.out" }, at("friction", fr));
      });
      tl.fromTo("#f-sum", { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.5, ease: "expo.out" }, at("friction2", 0.1));
      tl.fromTo("#f-F", { opacity: 0, filter: "blur(8px)" }, IN, at("friction2", 0.4));
      tl.fromTo("#f-why", { opacity: 0 }, { opacity: 1, duration: 0.4 }, at("friction2", 0.5));
      tl.to(["#f-amb", "#f-phys", "#f-sens"], { opacity: 0.45, duration: 0.4 }, at("friction2", 0.5));
""")
