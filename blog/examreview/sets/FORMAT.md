# Question set format

A question set is one Markdown file, `sets/<class>/<name>.md`. Its images go in `sets/<class>/img/`. The parser is `js/set.js`. To check a set, open `preview.html?set=sets/<class>/<name>.md`: it renders each question as the projector shows it and lists parser warnings.

## File layout

```markdown
---
title: ECE 301 Final Review
default_timer: 60
---

Notes for yourself. Everything between the front matter and the first "## Q:" is ignored.

## Q: First question title
...

## Q: Second question title
...
```

### Front matter (optional)

| Key | Meaning | Default |
|---|---|---|
| `title` | Set title shown on the host screen | `Exam Review` |
| `default_timer` | Seconds per question; `0` = no timer | `0` (no timer) |

## Questions

Each question starts with a line `## Q: <title>`. The title is shown as the question heading.

Convention: make the title a short topic label (e.g. `Voltmeter loading`), and make the **last line of the prompt** the question students answer, as its own paragraph. Put setup, tables and formulas above it. For `tf`, the last line is `True or false: <statement>`.

### 1. Fields (directly under the title)

One `key: value` per line. Blank lines between fields are allowed. Field parsing stops at the first line that is not a recognized field, and everything from there on is the prompt.

| Field | Applies to | Meaning |
|---|---|---|
| `type` | all | `single`, `multi`, `numeric` or `tf`. Aliases: `mc` → single; `truefalse`/`bool` → tf. If omitted, it is inferred (see below). |
| `answer` | numeric, tf | Numeric value, or `true`/`false` for tf. Not used for single/multi. |
| `tolerance` | numeric | `2%` = relative; `0.05`, `50m` or `±0.05` = absolute, in the question's units. Default `1%`. |
| `units` | numeric | Unit text shown next to the phone's input box, e.g. `V`, `Hz`, `Ω`. Students may also type it after their number. |
| `timer` | all | Seconds; overrides `default_timer`. `0` = no timer. |
| `topic` | all | Tag used to group results in the export. |

Type inference when `type` is omitted:
- Has choices with more than one `[x]` → `multi`
- Has choices with exactly one `[x]` → `single`
- `answer: true` or `answer: false` → `tf`
- Otherwise → `numeric`

### 2. Prompt

Everything after the fields, apart from the choice lines, is the prompt. It supports:
- Markdown (bold, lists, tables, code, …)
- `$inline math$` and `$$display math$$` (KaTeX). Inline math must stay on one line; display math can span lines.
- Images: `![](img/file.svg)`, with paths relative to the .md file. SVG and PNG both work.
- `\$` for a literal dollar sign.
- Inline HTML such as `<u>underline</u>`, since Markdown has no underline.

### 3. Choices (single / multi only)

```markdown
- [x] correct choice
- [ ] wrong choice
```

- Choices appear in file order and are labeled A, B, C… on both the projector and the phones.
- Choice text can contain inline Markdown and `$math$`.
- A choice can be empty (`- [ ]` or `- [x]` with nothing after it). The tile then shows only its letter. Use this when a figure labels its parts A, B, C…
- `single` normally has one `[x]`. To accept any of several answers (e.g. two names for the same thing), write `type: single` explicitly and mark each with `[x]`: picking any one of them is correct. Without `type: single`, more than one `[x]` makes the question `multi`.
- `multi` needs at least one `[x]` and is graded all-or-nothing: the student must pick exactly the correct set.
- At least 2 choices are required.
- **Any** line of the form `- [ ] …` / `- [x] …` anywhere in the question becomes a choice, so don't use checkbox-list syntax in the prompt.
- tf questions get True/False choices automatically. Don't write choices for them.

## Numbers (numeric `answer`, `tolerance`, and student input)

- Plain or scientific: `3.3`, `-1,200`, `1e-3`, `.5`
- SI prefixes: `f p n u µ m k M G T` (`K` = k; `meg` = 1e6). Examples: `4.7k`, `100n`, `2.2u`.
- An optional unit after the number must match `units` (case-insensitive): `330mV` works when `units: V`.
- Beware: `m` is milli and `M` is mega.
- Grading: `|student − answer| ≤ tolerance`. With a relative tolerance, the reference is `|answer|`, so an answer of exactly `0` needs an absolute tolerance (e.g. `tolerance: 0.01`) to accept anything other than an exact 0.

## Complete example

```markdown
---
title: Demo Review
default_timer: 45
---

## Q: Voltage divider
type: numeric
answer: 3.333
tolerance: 2%
units: V
timer: 90
topic: DC circuits

Find $V_{out}$ for $R_1 = 10\,k\Omega$, $R_2 = 20\,k\Omega$, $V_{in} = 5\,V$.

![](img/divider.svg)

## Q: Inverting amplifier gain
type: single
topic: Op-amps

An ideal inverting amplifier has $R_f = 10\,k\Omega$ and $R_{in} = 1\,k\Omega$. What is its gain?

- [ ] $10$
- [x] $-10$
- [ ] $11$
- [ ] $-11$

## Q: Which components are passive?
type: multi
topic: Fundamentals

Select **all** that apply.

- [x] Resistor
- [x] Capacitor
- [ ] Op-amp
- [x] Inductor

## Q: Ideal op-amp input current
type: tf
answer: true
timer: 20
topic: Op-amps

An ideal op-amp draws zero current into its input terminals.
```

## Warnings the parser reports

The preview page and the host lobby list these:
- No `## Q:` headings found
- Unknown `type` (the question falls back to `single`)
- single/multi with fewer than 2 choices or with no `[x]`
- tf without `answer: true|false`
- numeric with a missing or unreadable `answer`
- unreadable `tolerance` (falls back to 1%)
