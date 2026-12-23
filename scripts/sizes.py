"""Writes components/case/sizes.ts: the size of every window picture, so a page keeps their room before they load and never grows under the reader."""
import re, struct, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
def webp(p):
    b = p.read_bytes()[:40]
    if b[12:16] == b"VP8X": return 1 + int.from_bytes(b[24:27], "little"), 1 + int.from_bytes(b[27:30], "little")
    if b[12:16] == b"VP8L": n = struct.unpack("<I", b[21:25])[0]; return (n & 0x3FFF) + 1, ((n >> 14) & 0x3FFF) + 1
    w, h = struct.unpack("<HH", b[26:30]); return w & 0x3FFF, h & 0x3FFF
code = "".join(p.read_text() for p in (root / "components/case").rglob("*.ts*") if p.name != "sizes.ts")
used = set(re.findall(r'(?:src|ph): "(/world/[^"]+\.webp)"', code)) | set(re.findall(r'Window: "(/world/[^"]+\.webp)"', code))
used |= {f"/world/case/{n}-ph.webp" for n in re.findall(r'"([\w-]+)"', code[code.index("const NEAR"):].split("}")[0]) if (root / f"public/world/case/{n}-ph.webp").exists()}
used |= {f"/world/open/{p.name}" for p in (root / "public/world/open").glob("*.webp")}
rows = [f'    "{u}": [{", ".join(map(str, webp(root / "public" / u[1:])))}],' for u in sorted(used)]
(root / "components/case/sizes.ts").write_text("// written by scripts/sizes.py\nconst SIZES: Record<string, [number, number]> = {\n" + "\n".join(rows) + "\n};\n/** the room a picture needs, known before it loads */\nexport const roomOf = (src?: string | null) => { const s = src ? SIZES[src] : undefined; return s ? { width: s[0], height: s[1] } : {}; };\n/** the same as a proportion, for a phone that shows another cut of it */\nexport const ratioOf = (src?: string | null) => { const s = src ? SIZES[src] : undefined; return (s ? { \"--rp\": `${s[0]} / ${s[1]}` } : undefined) as React.CSSProperties | undefined; };\n")
print(len(rows))
