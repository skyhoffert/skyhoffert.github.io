"""Turn an exam-review set (.md) into a printable quiz PDF: questions first, answer key on the last page.

Usage:  python tools/set_pdf.py sets/255fa26/final_review.md  [out.pdf]
Default output sits next to the .md, e.g. 255fa26_final_review.pdf.  Needs Microsoft Edge and internet (KaTeX from CDN).

On paper every question is visible at once, so a follow-up question can give away the one before it.
Add rewordings to PAPER_EDITS below, keyed by set filename then question title.
"""
import re, sys, html, pathlib, subprocess, tempfile

PAPER_EDITS = {
    "109fa26.md": {
        "What's wrong with R2?": ("What's wrong with it?", "In the faulty circuit, what is wrong with the faulty component?"),
        "What's wrong with R1?": ("What's wrong with it? (again)", "In the faulty circuit, what is wrong with the faulty component?"),
        "Which lead is positive?": ("Positive lead", "Which side of this component is the **positive (+)** lead?"),
        "LED positive lead": ("Positive lead (2)", "Which side of this component is the **positive (+)** lead?"),
    },
    "final_review.md": {
        # The live wording repeats the previous question's answer (6 + j8).
        "Magnitude on the complex plane": (None, "An impedance $Z$ plotted on the complex plane:"),
    },
}
# (new title or None, replacement for the paragraph that gave it away).  For the 109 entries the
# replacement is the final question line; for others it replaces the first text paragraph.

EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
FIELDS = {"type", "answer", "tolerance", "units", "timer", "topic"}
LETTERS = "ABCDEFGHIJ"
WIDE = {"fault", "joints", "pcb", "fault_open", "bulbs"}
CHART = {"color_code"}

src = pathlib.Path(sys.argv[1]).resolve()
_name = src.stem if src.stem.startswith(src.parent.name) else f"{src.parent.name}_{src.stem}"
_name += "" if "review" in _name else "_review"
out = pathlib.Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else src.with_name(_name + ".pdf")
text = src.read_text(encoding="utf-8").replace("\r\n", "\n")
edits = PAPER_EDITS.get(src.name, {})

fm = re.match(r"---\n(.*?)\n---\n", text, re.S)
title = "Exam Review"
if fm:
    for line in fm.group(1).splitlines():
        if line.startswith("title:"):
            title = line.split(":", 1)[1].strip()
body = text[fm.end():] if fm else text


def inline(s):
    """Markdown-lite: $math$, $$math$$, **bold**, <u>, \\$.  Math becomes spans KaTeX fills in."""
    keep = []
    def stash(h):
        keep.append(h); return f"\x00{len(keep) - 1}\x00"
    s = s.replace(r"\$", stash("$"))
    s = re.sub(r"\$\$(.+?)\$\$", lambda m: stash(f'<div class="tex d" data-tex="{html.escape(m.group(1))}"></div>'), s)
    s = re.sub(r"\$(.+?)\$", lambda m: stash(f'<span class="tex" data-tex="{html.escape(m.group(1))}"></span>'), s)
    s = re.sub(r"</?u>", lambda m: stash(m.group(0)), s)
    s = html.escape(s, quote=False)
    s = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", s)
    return re.sub("\x00(\\d+)\x00", lambda m: keep[int(m.group(1))], s)


def block(p):
    m = re.fullmatch(r"!\[\]\((.+?)\)", p)
    if m:
        f = (src.parent / m.group(1)).resolve()
        cls = "chart" if f.stem in CHART else "wide" if f.stem in WIDE else ""
        return f'<div class="fig"><img class="{cls}" src="{f.as_uri()}"></div>'
    if p.startswith("|"):
        rows = [r for r in p.split("\n") if not re.fullmatch(r"\|[-|: ]+\|", r)]
        cells = [[c.strip() for c in r.strip("|").split("|")] for r in rows]
        head = "".join(f"<th>{inline(c)}</th>" for c in cells[0])
        rest = "".join("<tr>" + "".join(f"<td>{inline(c)}</td>" for c in r) + "</tr>" for r in cells[1:])
        return f"<table><tr>{head}</tr>{rest}</table>"
    if p.startswith("$$"):
        return inline(p)
    return f"<p>{inline(p)}</p>"


questions = []
for chunk in re.split(r"^## Q: ", body, flags=re.M)[1:]:
    lines = chunk.split("\n")
    qtitle, meta, i = lines[0].strip(), {}, 1
    while i < len(lines):
        m = re.match(r"(\w+):\s*(.*)", lines[i])
        if not lines[i].strip():
            i += 1
        elif m and m.group(1) in FIELDS:
            meta[m.group(1)] = m.group(2).strip(); i += 1
        else:
            break
    choices, paras, cur = [], [], []
    for line in lines[i:]:
        c = re.match(r"- \[( |x)\]\s*(.*)", line)
        if c:
            choices.append((c.group(2).strip(), c.group(1) == "x"))
        elif not line.strip():
            if cur: paras.append(cur); cur = []
        else:
            cur.append(line.strip())
    if cur: paras.append(cur)
    # tables keep their line breaks; prose lines join with spaces
    paras = ["\n".join(p) if p[0].startswith("|") else " ".join(p) for p in paras]
    if qtitle in edits:
        new_title, new_text = edits[qtitle]
        texts = [k for k, p in enumerate(paras) if not p.startswith(("![", "|", "$$"))]
        if src.name == "109fa26.md":
            paras = [p for p in paras if p.startswith("![")] + [new_text]
        else:
            paras[texts[0]] = new_text
        qtitle = new_title or qtitle
    t = meta.get("type") or ("tf" if meta.get("answer") in ("true", "false") else
                             "numeric" if not choices else
                             "multi" if sum(ok for _, ok in choices) > 1 else "single")
    t = {"mc": "single", "truefalse": "tf", "bool": "tf"}.get(t, t)
    if t == "tf":
        choices = [("True", meta["answer"] == "true"), ("False", meta["answer"] == "false")]
    questions.append(dict(title=qtitle, paras=paras, choices=choices, type=t, meta=meta))

qhtml, khtml = [], []
for n, q in enumerate(questions, 1):
    parts = [f'<div class="q"><h3><span class="num">{n}.</span> {inline(q["title"])}</h3>']
    parts += [block(p) for p in q["paras"]]
    ch = [(c or LETTERS[k], ok) for k, (c, ok) in enumerate(q["choices"])]
    labels_only = ch and all(len(c) <= 3 or c in ("True", "False") for c, _ in ch)
    if q["type"] == "multi":
        parts.append('<p class="hint">Select <b>all</b> that apply.</p>')
    if q["type"] == "numeric":
        units = q["meta"].get("units", "")
        parts.append(f'<p class="blank">Answer: <span class="line"></span> {html.escape(units)}</p>')
        a = q["meta"]["answer"].replace("-", "−")
        ans = f"{a} {html.escape(units)}".strip()
    elif labels_only:
        parts.append('<div class="row">' + "".join(
            f'<span class="opt"><span class="box"></span>{inline(c)}</span>' for c, _ in ch) + "</div>")
        ans = ", ".join(inline(c) for c, ok in ch if ok)
    else:
        parts.append('<ol class="ch">' + "".join(
            f'<li><span class="let">{LETTERS[k]}.</span> {inline(c)}</li>' for k, (c, _) in enumerate(ch)) + "</ol>")
        right = [f"{LETTERS[k]}. {inline(c)}" for k, (c, ok) in enumerate(ch) if ok]
        if q["type"] == "single" and len(right) == len(ch) > 2:
            ans = "Any of them (" + ", ".join(LETTERS[:len(ch)]) + ")"
        else:
            ans = ("All of them: " if q["type"] == "multi" and len(right) == len(ch) else "") + \
                  (" or " if q["type"] == "single" else "; ").join(right)
    parts.append("</div>")
    qhtml.append("\n".join(parts))
    khtml.append(f"<li><b>{inline(q['title'])}</b>: {ans}</li>")

doc = f"""<!DOCTYPE html><html><head><meta charset="utf-8"><title>{html.escape(title)}</title>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css">
<script src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js"></script>
<style>
@page {{ size: letter; margin: 0.6in 0.7in; }}
body {{ font-family: "Segoe UI", Helvetica, Arial, sans-serif; font-size: 11pt; color: #111; }}
h1 {{ font-size: 20pt; margin: 0 0 2pt; }}
.sub {{ color: #555; margin: 0 0 14pt; }}
.name {{ margin: 0 0 16pt; }}
.q {{ break-inside: avoid; border-top: 1px solid #ccc; padding: 8pt 0 10pt; }}
h3 {{ font-size: 12pt; margin: 0 0 4pt; }}
.num {{ display: inline-block; min-width: 1.6em; }}
p {{ margin: 4pt 0; }}
.katex {{ font-size: 1.08em; }}
.tex.d {{ margin: 6pt 0; }}
.fig {{ margin: 6pt 0; }}
.fig img {{ max-width: 55%; max-height: 2.4in; }}
.fig img.wide {{ max-width: 100%; max-height: 2.6in; }}
.fig img.chart {{ max-width: 80%; max-height: 3.6in; }}
table {{ border-collapse: collapse; margin: 6pt 0; }}
th, td {{ border: 1px solid #999; padding: 2pt 8pt; text-align: left; }}
th {{ background: #eee; }}
ol.ch {{ list-style: none; padding-left: 1.2em; margin: 6pt 0 0; }}
ol.ch li {{ margin: 3pt 0; }}
.let {{ display: inline-block; min-width: 1.4em; font-weight: 600; }}
.row {{ padding-left: 1.2em; margin-top: 6pt; }}
.opt {{ display: inline-block; margin-right: 1.6em; font-weight: 600; }}
.box {{ display: inline-block; width: 10pt; height: 10pt; border: 1.3px solid #333; border-radius: 50%; margin-right: 5pt; vertical-align: -1pt; }}
.hint {{ font-style: italic; color: #444; }}
.blank {{ padding-left: 1.2em; margin-top: 10pt; }}
.line {{ display: inline-block; width: 1.6in; border-bottom: 1px solid #333; }}
.key {{ break-before: page; }}
.key ol {{ columns: 2; column-gap: 2em; padding-left: 1.8em; }}
.key li {{ margin: 0 0 5pt; break-inside: avoid; }}
</style></head><body>
<h1>{html.escape(title)}</h1>
<p class="sub">{len(questions)} questions. The answer key is on the last page.</p>
<p class="name">Name: ________________________________</p>
{''.join(qhtml)}
<div class="key"><h1>Answer Key</h1><p class="sub">{html.escape(title)}</p><ol>{''.join(khtml)}</ol></div>
<script>
document.querySelectorAll('.tex').forEach(el => katex.render(el.dataset.tex, el,
  {{ displayMode: el.classList.contains('d'), throwOnError: false }}));
</script>
</body></html>"""

tmp = pathlib.Path(tempfile.gettempdir()) / (src.stem + "_review.html")
tmp.write_text(doc, encoding="utf-8")
subprocess.run([EDGE, "--headless", "--disable-gpu", "--no-pdf-header-footer", "--virtual-time-budget=15000",
                f"--print-to-pdf={out}", tmp.as_uri()], check=True, capture_output=True)
print(f"{len(questions)} questions -> {out}")
