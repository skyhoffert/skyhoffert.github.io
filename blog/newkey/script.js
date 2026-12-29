// ---- Tree node helpers -----------------------------------------------
// A "leaf" node is an action: type char/space/backspace/enter/shift.
// A "menu" node has up to one child per key symbol, which is itself a
// leaf or another menu (that's how depth/paths are built).
function C(value) { return { type: "char", value }; }
const SPACE = { type: "space" };
const BACKSPACE = { type: "backspace" };
const ENTER = { type: "enter" };
const SHIFT = { type: "shift" };
const EMPTY = { type: "empty" };
function M(label, options) { return { type: "menu", label, options }; }

// ---- Layout: 5-Key Vowel/Consonant Tree -------------------------------
// a e i o u and the 5 most common consonants (r t n s l) are 2 presses.
// Everything else is 3+ presses, nested behind a "More" option.
function buildVowelConsonantTree() {
  const vowels = M("Vowels", {
    A: C("a"), S: C("e"), D: C("i"), F: C("o"), G: C("u"),
  });

  const bMore = M("More", { A: C("k"), S: C("m"), D: C("p"), F: EMPTY, G: EMPTY });
  const groupB = M("R T B C", { A: C("r"), S: C("t"), D: C("b"), F: C("c"), G: bMore });

  const cMore = M("More", { A: C("q"), S: C("v"), D: C("w"), F: EMPTY, G: EMPTY });
  const groupC = M("N S D F", { A: C("n"), S: C("s"), D: C("d"), F: C("f"), G: cMore });

  const dMore = M("More", { A: C("x"), S: C("y"), D: C("z"), F: EMPTY, G: EMPTY });
  const groupD = M("L G H J", { A: C("l"), S: C("g"), D: C("h"), F: C("j"), G: dMore });

  const digitsPage3 = M("More", { A: C("9"), S: C("0"), D: EMPTY, F: EMPTY, G: EMPTY });
  const digitsPage2 = M("More", { A: C("5"), S: C("6"), D: C("7"), F: C("8"), G: digitsPage3 });
  const numbersMenu = M("Numbers", { A: C("1"), S: C("2"), D: C("3"), F: C("4"), G: digitsPage2 });

  const symPage2 = M("More", { A: C(":"), S: C(";"), D: C("("), F: C(")"), G: C("/") });
  const symPage1b = M("More", { A: C("!"), S: C("'"), D: C("-"), F: C('"'), G: symPage2 });
  const symbolsMenu = M("Symbols", { A: C("."), S: C(","), D: C("?"), F: numbersMenu, G: symPage1b });

  const control = M("Control", { A: SPACE, S: BACKSPACE, D: ENTER, F: symbolsMenu, G: SHIFT });

  return M("Root", { A: vowels, S: groupB, D: groupC, F: groupD, G: control });
}

// ---- Layout: 4-Key Alphabetical Tree -----------------------------------
// No frequency shortcuts this time — A/S/D just carve the alphabet into
// three contiguous ranges (A-H, I-Q, R-Z), each narrowing alphabetically
// until a single letter remains. F holds space/backspace/enter directly,
// with shift/symbols/numbers one level deeper since there's no 5th slot.
function buildAlphabetical4KeyTree() {
  const pairAB = M("A-B", { A: C("a"), S: C("b"), D: EMPTY, F: EMPTY });
  const pairCD = M("C-D", { A: C("c"), S: C("d"), D: EMPTY, F: EMPTY });
  const pairEF = M("E-F", { A: C("e"), S: C("f"), D: EMPTY, F: EMPTY });
  const pairGH = M("G-H", { A: C("g"), S: C("h"), D: EMPTY, F: EMPTY });
  const rangeAH = M("A-H", { A: pairAB, S: pairCD, D: pairEF, F: pairGH });

  const triIJK = M("I-K", { A: C("i"), S: C("j"), D: C("k"), F: EMPTY });
  const pairLM = M("L-M", { A: C("l"), S: C("m"), D: EMPTY, F: EMPTY });
  const pairNO = M("N-O", { A: C("n"), S: C("o"), D: EMPTY, F: EMPTY });
  const pairPQ = M("P-Q", { A: C("p"), S: C("q"), D: EMPTY, F: EMPTY });
  const rangeIQ = M("I-Q", { A: triIJK, S: pairLM, D: pairNO, F: pairPQ });

  const triRST = M("R-T", { A: C("r"), S: C("s"), D: C("t"), F: EMPTY });
  const pairUV = M("U-V", { A: C("u"), S: C("v"), D: EMPTY, F: EMPTY });
  const pairWX = M("W-X", { A: C("w"), S: C("x"), D: EMPTY, F: EMPTY });
  const pairYZ = M("Y-Z", { A: C("y"), S: C("z"), D: EMPTY, F: EMPTY });
  const rangeRZ = M("R-Z", { A: triRST, S: pairUV, D: pairWX, F: pairYZ });

  const numbersPage3 = M("More", { A: C("7"), S: C("8"), D: C("9"), F: C("0") });
  const numbersPage2 = M("More", { A: C("4"), S: C("5"), D: C("6"), F: numbersPage3 });
  const numbersMenu = M("Numbers", { A: C("1"), S: C("2"), D: C("3"), F: numbersPage2 });

  const symPage4 = M("More", { A: C("("), S: C(")"), D: C("/"), F: EMPTY });
  const symPage3 = M("More", { A: C('"'), S: C(":"), D: C(";"), F: symPage4 });
  const symPage2 = M("More", { A: C("!"), S: C("'"), D: C("-"), F: symPage3 });
  const symbolsMenu = M("Symbols", { A: C("."), S: C(","), D: C("?"), F: symPage2 });

  const controlMore = M("More", { A: SHIFT, S: symbolsMenu, D: numbersMenu, F: EMPTY });
  const control = M("Control", { A: SPACE, S: BACKSPACE, D: ENTER, F: controlMore });

  return M("Root", { A: rangeAH, S: rangeIQ, D: rangeRZ, F: control });
}

// ---- Layout: Joystick + 2 Buttons (paged + chorded) --------------------
// W/A/S/D are the 4 directions of a joystick; Q and E are two buttons.
// Tapping a direction commits the letter shown in that slot of the
// current page. Tapping Q/E pages the current section backward/forward.
// Holding Q or E while tapping a direction is a chord that jumps to a
// different section (letters/punctuation/numbers) or fires an instant
// action (shift/space/backspace/enter) instead of paging.
const JOY_DIRECTIONS = ["W", "A", "S", "D"];

function chunk(items, size) {
  const pages = [];
  for (let i = 0; i < items.length; i += size) pages.push(items.slice(i, i + size));
  return pages;
}

function buildJoystickLayout() {
  const letters = "abcdefghijklmnopqrstuvwxyz".split("");
  const punctuation = [".", ",", "?", "!", "'", "-", '"', ":", ";", "(", ")", "/"];
  const numbers = "1234567890".split("");

  return {
    subsections: {
      letters: { label: "Letters", pages: chunk(letters, 4) },
      punctuation: { label: "Punctuation", pages: chunk(punctuation, 4) },
      numbers: { label: "Numbers", pages: chunk(numbers, 4) },
    },
    chords: {
      Q: {
        W: { type: "jump", target: "letters", label: "Letters" },
        A: { type: "jump", target: "punctuation", label: "Punctuation" },
        S: { type: "jump", target: "numbers", label: "Numbers" },
        D: { type: "shift", label: "Shift ⇧" },
      },
      E: {
        W: { type: "space", label: "Space ␣" },
        A: { type: "backspace", label: "Backspace ⌫" },
        S: { type: "enter", label: "Enter ⏎" },
        D: { type: "none", label: "—" },
      },
    },
  };
}

// ---- Layout registry ---------------------------------------------------
// Add new experimental layouts here. `kind: "tree"` layouts only need
// `keys` + `tree`; `kind: "joystick"` layouts need `subsections` + `chords`.
const LAYOUTS = [
  {
    id: "tree5-vowel-consonant",
    name: "5-Key Vowel/Consonant Tree",
    kind: "tree",
    description:
      "A for vowels, S/D/F for consonant groups (r, t, n, s, l reachable in 2 presses), G for space/backspace/enter/symbols/shift.",
    keys: ["A", "S", "D", "F", "G"],
    tree: buildVowelConsonantTree(),
  },
  {
    id: "tree4-alphabetical",
    name: "4-Key Alphabetical Tree",
    kind: "tree",
    description:
      "A/S/D split the alphabet into three ranges (A-H, I-Q, R-Z) that narrow alphabetically with each press. F is space/backspace/enter, with shift/symbols/numbers one level deeper.",
    keys: ["A", "S", "D", "F"],
    tree: buildAlphabetical4KeyTree(),
  },
  {
    id: "joystick-2btn",
    name: "Joystick + 2 Buttons",
    kind: "joystick",
    description:
      "W/A/S/D are the 4 joystick directions, showing up to 4 characters at a time. Tap Q/E to page through the current section (starts on letters); hold Q or E and press a direction to jump to punctuation, numbers, shift, space, backspace, or enter.",
    ...buildJoystickLayout(),
  },
];

// ---- Engine state --------------------------------------------------------
let layout = LAYOUTS[0];
let node = layout.tree;
let path = [];
let shiftArmed = false;
let outputText = "";
let totalPresses = 0;

const joyState = {
  subsectionId: "letters",
  pageIndex: 0,
  qHeld: false,
  eHeld: false,
  qChordUsed: false,
  eChordUsed: false,
};

// ---- DOM references --------------------------------------------------
const layoutSelect = document.getElementById("layoutSelect");
const layoutDescription = document.getElementById("layoutDescription");
const outputEl = document.getElementById("output");
const outputTextEl = document.getElementById("outputTextEl");
const statsEl = document.getElementById("stats");
const breadcrumbEl = document.getElementById("breadcrumb");
const keypadEl = document.getElementById("keypad");
const cancelBtn = document.getElementById("cancelBtn");
const shiftIndicator = document.getElementById("shiftIndicator");
const inputHint = document.getElementById("inputHint");

const HINTS = {
  tree: "Press the matching physical key (shown in the corner of each button) or click/tap a button. Each button previews what pressing it leads to.",
  joystick: "Use W/A/S/D as the joystick, Q/E as the two buttons. Tap a direction to type the character shown there. Tap Q/E to page through the current section, or hold Q/E and press a direction to jump sections — the chord buttons below do the same thing with a click.",
};

// ---- Shared output handling ---------------------------------------------
function commitOutputChange() {
  outputTextEl.textContent = outputText;
  outputEl.scrollTop = outputEl.scrollHeight;
}

// ---- Preview: collect the leaf glyphs reachable from a tree node --------
function leafGlyph(leaf, upper) {
  switch (leaf.type) {
    case "char": return upper ? leaf.value.toUpperCase() : leaf.value;
    case "space": return "␣";
    case "backspace": return "⌫";
    case "enter": return "⏎";
    case "shift": return "⇧";
    default: return "";
  }
}

function previewOf(menuNode) {
  const glyphs = [];

  function visit(n) {
    for (const key of layout.keys) {
      const child = n.options[key];
      if (!child || child.type === "empty") continue;
      if (child.type === "menu") visit(child);
      else if (child.type === "char") glyphs.push(leafGlyph(child, false));
    }
  }
  visit(menuNode);
  return glyphs.join(" ");
}

// ---- Rendering ---------------------------------------------------------
function render() {
  shiftIndicator.classList.toggle("active", shiftArmed);
  inputHint.textContent = HINTS[layout.kind];
  if (layout.kind === "joystick") renderJoystick();
  else renderTree();

  const charCount = outputText.length;
  statsEl.textContent = `${totalPresses} key presses · ${charCount} characters` +
    (charCount ? ` · ${(totalPresses / charCount).toFixed(2)} presses/char` : "");
}

function renderTree() {
  breadcrumbEl.textContent = path.length ? path.join(" → ") : "(start)";

  keypadEl.innerHTML = "";
  layout.keys.forEach((key) => {
    const child = node.options[key];
    const btn = document.createElement("button");
    btn.className = "key";
    btn.dataset.key = key;

    if (!child || child.type === "empty") {
      btn.classList.add("empty");
      btn.disabled = true;
      btn.innerHTML = `<span class="key-letter">${key}</span><span class="key-content">–</span>`;
    } else if (child.type === "menu") {
      btn.innerHTML = `<span class="key-letter">${key}</span>
        <span class="key-label">${child.label}</span>
        <span class="key-preview">${previewOf(child)}</span>`;
    } else {
      btn.innerHTML = `<span class="key-letter">${key}</span>
        <span class="key-content">${leafGlyph(child, shiftArmed)}</span>`;
      btn.addEventListener("click", () => press(key));
    }

    if (child && child.type === "menu") btn.addEventListener("click", () => press(key));
    keypadEl.appendChild(btn);
  });
}

function renderJoystick() {
  const subsection = layout.subsections[joyState.subsectionId];
  const page = subsection.pages[joyState.pageIndex];
  const pageCount = subsection.pages.length;

  breadcrumbEl.textContent = `${subsection.label} · page ${joyState.pageIndex + 1} of ${pageCount}`;

  const dirContent = (dir) => {
    const idx = JOY_DIRECTIONS.indexOf(dir);
    const ch = page[idx];
    if (ch === undefined) return `<span class="key-letter">${dir}</span><span class="key-content">–</span>`;
    const shown = shiftArmed ? ch.toUpperCase() : ch;
    return `<span class="key-letter">${dir}</span><span class="key-content">${shown}</span>`;
  };

  const chordRow = (btnName) => {
    const chords = layout.chords[btnName];
    return JOY_DIRECTIONS.map((dir) => {
      const chord = chords[dir];
      return `<button class="chord-btn" data-chord-btn="${btnName}" data-chord-dir="${dir}">
        <span class="chord-dir">${dir}</span><span>${chord.label}</span>
      </button>`;
    }).join("");
  };

  keypadEl.innerHTML = `
    <div class="joystick">
      <div class="joy-row">
        <button class="key joy-btn ${joyState.qHeld ? "armed" : ""}" data-btn="Q">
          <span class="key-letter">Q</span>
          <span class="joy-btn-tap">◀ Prev page</span>
        </button>
        <div class="dpad">
          <button class="key dpad-btn dpad-w" data-dir="W">${dirContent("W")}</button>
          <button class="key dpad-btn dpad-a" data-dir="A">${dirContent("A")}</button>
          <div class="dpad-center"><strong>${subsection.label}</strong><span>p. ${joyState.pageIndex + 1}/${pageCount}</span></div>
          <button class="key dpad-btn dpad-s" data-dir="S">${dirContent("S")}</button>
          <button class="key dpad-btn dpad-d" data-dir="D">${dirContent("D")}</button>
        </div>
        <button class="key joy-btn ${joyState.eHeld ? "armed" : ""}" data-btn="E">
          <span class="key-letter">E</span>
          <span class="joy-btn-tap">Next page ▶</span>
        </button>
      </div>
      <div class="chord-legend">
        <div class="chord-col">
          <h4>Hold Q +</h4>
          ${chordRow("Q")}
        </div>
        <div class="chord-col">
          <h4>Hold E +</h4>
          ${chordRow("E")}
        </div>
      </div>
    </div>
  `;

  keypadEl.querySelectorAll(".dpad-btn").forEach((btn) => {
    btn.addEventListener("click", () => handleDirection(btn.dataset.dir));
  });
  keypadEl.querySelector('[data-btn="Q"]').addEventListener("click", () => pageSubsection(-1));
  keypadEl.querySelector('[data-btn="E"]').addEventListener("click", () => pageSubsection(1));
  keypadEl.querySelectorAll(".chord-btn").forEach((btn) => {
    btn.addEventListener("click", () => handleChord(btn.dataset.chordBtn, btn.dataset.chordDir));
  });
}

function flash(el) {
  if (!el) return;
  el.classList.remove("flash");
  // Force reflow so the animation can restart if triggered repeatedly.
  void el.offsetWidth;
  el.classList.add("flash");
}

function flashInvalid(key) {
  flash(keypadEl.querySelector(`[data-key="${key}"]`));
}

function flashInvalidDir(dir) {
  flash(keypadEl.querySelector(`[data-dir="${dir}"]`));
}

function flashInvalidBtn(btnName) {
  flash(keypadEl.querySelector(`[data-btn="${btnName}"]`));
}

// ---- Tree actions ----------------------------------------------------
function executeLeaf(leaf) {
  switch (leaf.type) {
    case "char": {
      const v = shiftArmed ? leaf.value.toUpperCase() : leaf.value;
      outputText += v;
      shiftArmed = false;
      break;
    }
    case "space": outputText += " "; break;
    case "enter": outputText += "\n"; break;
    case "backspace": outputText = outputText.slice(0, -1); break;
    case "shift": shiftArmed = !shiftArmed; break;
  }
  commitOutputChange();
}

function press(key) {
  const child = node.options[key];
  if (!child || child.type === "empty") {
    flashInvalid(key);
    return;
  }

  totalPresses++;

  if (child.type === "menu") {
    node = child;
    path.push(key);
    render();
    return;
  }

  path.push(key);
  executeLeaf(child);
  node = layout.tree;
  path = [];
  render();
}

function cancelPath() {
  if (layout.kind === "joystick") {
    joyState.subsectionId = "letters";
    joyState.pageIndex = 0;
    joyState.qHeld = false;
    joyState.eHeld = false;
    joyState.qChordUsed = false;
    joyState.eChordUsed = false;
  } else {
    node = layout.tree;
    path = [];
  }
  render();
}

// ---- Joystick actions ----------------------------------------------------
function handleDirection(dir) {
  const subsection = layout.subsections[joyState.subsectionId];
  const page = subsection.pages[joyState.pageIndex];
  const idx = JOY_DIRECTIONS.indexOf(dir);
  const ch = page[idx];
  if (ch === undefined) {
    flashInvalidDir(dir);
    return;
  }

  totalPresses++;
  const v = shiftArmed ? ch.toUpperCase() : ch;
  outputText += v;
  shiftArmed = false;
  commitOutputChange();
  render();
}

function pageSubsection(delta) {
  const subsection = layout.subsections[joyState.subsectionId];
  const count = subsection.pages.length;
  joyState.pageIndex = (joyState.pageIndex + delta + count) % count;
  totalPresses++;
  render();
}

function handleChord(btnName, dir) {
  const chord = layout.chords[btnName][dir];
  switch (chord.type) {
    case "jump":
      joyState.subsectionId = chord.target;
      joyState.pageIndex = 0;
      break;
    case "shift":
      shiftArmed = !shiftArmed;
      break;
    case "space":
      outputText += " ";
      commitOutputChange();
      break;
    case "backspace":
      outputText = outputText.slice(0, -1);
      commitOutputChange();
      break;
    case "enter":
      outputText += "\n";
      commitOutputChange();
      break;
    case "none":
      flashInvalidBtn(btnName);
      return;
  }
  totalPresses++;
  render();
}

// ---- Layout switching ----------------------------------------------------
function populateLayoutSelect() {
  layoutSelect.innerHTML = "";
  LAYOUTS.forEach((l) => {
    const opt = document.createElement("option");
    opt.value = l.id;
    opt.textContent = l.name;
    layoutSelect.appendChild(opt);
  });
}

function switchLayout(id) {
  const found = LAYOUTS.find((l) => l.id === id);
  if (!found) return;
  layout = found;
  shiftArmed = false;

  if (layout.kind === "joystick") {
    joyState.subsectionId = "letters";
    joyState.pageIndex = 0;
    joyState.qHeld = false;
    joyState.eHeld = false;
    joyState.qChordUsed = false;
    joyState.eChordUsed = false;
  } else {
    node = layout.tree;
    path = [];
  }

  layoutDescription.textContent = layout.description;
  render();
}

// ---- Event wiring ----------------------------------------------------
layoutSelect.addEventListener("change", (e) => switchLayout(e.target.value));
cancelBtn.addEventListener("click", cancelPath);

document.addEventListener("keydown", (e) => {
  if (document.activeElement === layoutSelect) return;

  if (layout.kind === "joystick") {
    handleJoystickKeydown(e);
    return;
  }

  if (e.key === "Escape") {
    e.preventDefault();
    cancelPath();
    return;
  }

  const key = e.key.toUpperCase();
  if (layout.keys.includes(key)) {
    e.preventDefault();
    press(key);
  }
});

document.addEventListener("keyup", (e) => {
  if (layout.kind === "joystick") handleJoystickKeyup(e);
});

window.addEventListener("blur", () => {
  if (layout.kind !== "joystick") return;
  if (joyState.qHeld || joyState.eHeld) {
    joyState.qHeld = false;
    joyState.eHeld = false;
    joyState.qChordUsed = false;
    joyState.eChordUsed = false;
    render();
  }
});

function handleJoystickKeydown(e) {
  const key = e.key.toUpperCase();

  if (key === "Q") {
    e.preventDefault();
    if (!joyState.qHeld) { joyState.qHeld = true; joyState.qChordUsed = false; render(); }
    return;
  }
  if (key === "E") {
    e.preventDefault();
    if (!joyState.eHeld) { joyState.eHeld = true; joyState.eChordUsed = false; render(); }
    return;
  }
  if (JOY_DIRECTIONS.includes(key)) {
    e.preventDefault();
    if (joyState.qHeld) { joyState.qChordUsed = true; handleChord("Q", key); return; }
    if (joyState.eHeld) { joyState.eChordUsed = true; handleChord("E", key); return; }
    handleDirection(key);
    return;
  }
  if (e.key === "Escape") {
    e.preventDefault();
    cancelPath();
  }
}

function handleJoystickKeyup(e) {
  const key = e.key.toUpperCase();

  if (key === "Q") {
    if (joyState.qHeld && !joyState.qChordUsed) pageSubsection(-1);
    joyState.qHeld = false;
    joyState.qChordUsed = false;
    render();
  }
  if (key === "E") {
    if (joyState.eHeld && !joyState.eChordUsed) pageSubsection(1);
    joyState.eHeld = false;
    joyState.eChordUsed = false;
    render();
  }
}

// ---- Init ----------------------------------------------------------------
populateLayoutSelect();
layoutSelect.value = layout.id;
layoutDescription.textContent = layout.description;
render();
