INK="#2A2140"; LAV="#C9B6F2"; LAV2="#B49DE6"; CREAM="#FBF8F3"; PEACH="#F8D9BE"; MINT="#CDEBC8"; BEAK="#F2B38A"
def wren(kind, x, label):
    tilt = 8 if kind=="curious" else 0
    up = kind=="cheering"
    # wings
    if up:
        wl='<ellipse cx="38" cy="92" rx="14" ry="28" transform="rotate(-35 38 92)" fill="%s" stroke="%s" stroke-width="3"/>'%(LAV2,INK)
        wr='<ellipse cx="162" cy="92" rx="14" ry="28" transform="rotate(35 162 92)" fill="%s" stroke="%s" stroke-width="3"/>'%(LAV2,INK)
    elif kind=="worried":
        wl='<ellipse cx="52" cy="128" rx="13" ry="24" transform="rotate(25 52 128)" fill="%s" stroke="%s" stroke-width="3"/>'%(LAV2,INK)
        wr='<ellipse cx="148" cy="128" rx="13" ry="24" transform="rotate(-25 148 128)" fill="%s" stroke="%s" stroke-width="3"/>'%(LAV2,INK)
    else:
        wl='<ellipse cx="40" cy="120" rx="13" ry="26" transform="rotate(-12 40 120)" fill="%s" stroke="%s" stroke-width="3"/>'%(LAV2,INK)
        wr='<ellipse cx="160" cy="120" rx="13" ry="26" transform="rotate(12 160 120)" fill="%s" stroke="%s" stroke-width="3"/>'%(LAV2,INK)
    # eyes
    if kind in("calm","curious","worried"):
        r = 6 if kind=="curious" else 5
        eyes='<circle cx="80" cy="98" r="%d" fill="%s"/><circle cx="120" cy="98" r="%d" fill="%s"/><circle cx="82" cy="96" r="1.8" fill="#fff"/><circle cx="122" cy="96" r="1.8" fill="#fff"/>'%(r,INK,r,INK)
    elif kind=="cheering":
        eyes='<path d="M72 100 Q80 90 88 100" fill="none" stroke="%s" stroke-width="4" stroke-linecap="round"/><path d="M112 100 Q120 90 128 100" fill="none" stroke="%s" stroke-width="4" stroke-linecap="round"/>'%(INK,INK)
    else: # sleepy
        eyes='<path d="M72 98 Q80 106 88 98" fill="none" stroke="%s" stroke-width="4" stroke-linecap="round"/><path d="M112 98 Q120 106 128 98" fill="none" stroke="%s" stroke-width="4" stroke-linecap="round"/>'%(INK,INK)
    brows=""
    if kind=="worried":
        brows='<path d="M72 84 L88 80" stroke="%s" stroke-width="3.5" stroke-linecap="round"/><path d="M128 84 L112 80" stroke="%s" stroke-width="3.5" stroke-linecap="round"/><path d="M146 84 Q150 92 146 96 Q142 92 146 84Z" fill="#CFE3F5" stroke="%s" stroke-width="2"/>'%(INK,INK,INK)
    if kind=="curious":
        brows='<path d="M112 84 Q120 78 128 82" fill="none" stroke="%s" stroke-width="3.5" stroke-linecap="round"/>'%INK
    extra=""
    if kind=="cheering":
        extra='<path d="M22 40 L26 50 L36 54 L26 58 L22 68 L18 58 L8 54 L18 50Z" fill="%s" stroke="%s" stroke-width="2"/><path d="M172 30 L175 38 L183 41 L175 44 L172 52 L169 44 L161 41 L169 38Z" fill="%s" stroke="%s" stroke-width="2"/>'%(PEACH,INK,MINT,INK)
    if kind=="sleepy":
        extra='<path d="M150 52 L166 52 L150 68 L166 68" fill="none" stroke="%s" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M168 30 L178 30 L168 40 L178 40" fill="none" stroke="%s" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'%(INK,INK)
    body=f'''
<g transform="rotate({tilt} 100 110)">
  <path d="M100 46 Q94 36 88 38 M100 46 Q104 34 112 36" fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round"/>
  <path d="M82 166 L82 178 M74 178 L90 178 M118 166 L118 178 M110 178 L126 178" stroke="{INK}" stroke-width="3.5" stroke-linecap="round" fill="none"/>
  {wl}{wr}
  <ellipse cx="100" cy="108" rx="62" ry="60" fill="{LAV}" stroke="{INK}" stroke-width="3"/>
  <ellipse cx="100" cy="132" rx="38" ry="32" fill="{CREAM}"/>
  <circle cx="66" cy="116" r="8" fill="{PEACH}"/><circle cx="134" cy="116" r="8" fill="{PEACH}"/>
  {eyes}{brows}
  <path d="M93 107 L107 107 L100 118 Z" fill="{BEAK}" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M56 142 Q100 164 144 142 L142 156 Q100 178 58 156 Z" fill="{MINT}" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M126 160 L134 184 L148 180 L140 156 Z" fill="{MINT}" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>
</g>{extra}'''
    return f'<g transform="translate({x} 10)">{body}<text x="100" y="212" text-anchor="middle" font-family="Atkinson Hyperlegible, Arial, sans-serif" font-size="16" fill="{INK}">{label}</text></g>'
kinds=[("calm","Calm"),("curious","Curious"),("cheering","Cheering"),("worried","Worried"),("sleepy","Sleepy")]
W=200*5
svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} 230" width="{W}" height="230" role="img" aria-label="Wren the bird in five expressions: calm, curious, cheering, worried and sleepy"><rect width="{W}" height="230" fill="{CREAM}"/>'
for i,(k,l) in enumerate(kinds): svg+=wren(k,i*200,l)
svg+='</svg>'
open('wren-sheet.svg','w').write(svg)
# single calm Wren, standalone
single=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200" role="img" aria-label="Wren, a small round lavender bird with a mint scarf">'+wren("calm",0,"").replace('<text','<text style="display:none"')+'</svg>'
open('wren-calm.svg','w').write(single)
print("written")
