# Junta todo en un único index.html:  python3 armar.py <carpeta node_modules>
import base64, sys, json, os
N = sys.argv[1]; aca = os.path.dirname(os.path.abspath(__file__)); lee = lambda p: open(os.path.join(aca, p), encoding="utf8").read()
b = lambda p: base64.b64encode(open(p, "rb").read()).decode()
f = "".join(f'@font-face{{font-family:{n};font-weight:{"400 700" if n == "Pixelify" else w};src:url(data:font/woff2;base64,{b(f"{N}/@fontsource/{k}/files/{k}-latin-{w}-normal.woff2")})}}' for n, k, w in [("Pixelify", "jersey-15", 400), ("Legible", "atkinson-hyperlegible", 400), ("Legible", "atkinson-hyperlegible", 700)])
t = open(f"{N}/three/build/three.min.js", encoding="utf8").read(); assert "</script" not in t
F = json.loads(lee("fotos.json"))
for v in F.values(): v["src"] = "data:image/jpeg;base64," + b(os.path.join(aca, v.pop("archivo")))
fotos = "Object.assign(FOTOS," + json.dumps(F, ensure_ascii=False) + ");"
j = "\n".join([lee("datos.js"), fotos, lee("arte.js"), lee("mundo.js"), lee("juego.js")])
h = lee("plantilla.html").replace("/*FUENTES*/", f).replace("/*THREE*/", t).replace("/*JUEGO*/", j)
open(os.path.join(aca, "index.html"), "w", encoding="utf8").write(h); print(len(h) // 1024, "KB")
