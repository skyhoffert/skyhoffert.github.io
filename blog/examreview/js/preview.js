// Offline question-set preview: renders a set like the host projector screen, no Supabase needed.
// preview.html?set=sets/109fa26/109fa26.md#3  (hash = question number, 1-based)
// Polls the .md file and re-renders on change, so you can edit and watch.

import { parseSet, renderMd, renderInline, describeCorrect, letter } from './set.js';
import { enableZoom } from './zoom.js';

enableZoom();

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const params = new URLSearchParams(location.search);
let path = params.get('set') || localStorage.getItem('er_preview_set') || 'sets/demo/demo.md';
let set = null;
let lastText = null;
// Last question viewed in each set, so Load / switching sets / reopening the page returns there.
const positions = JSON.parse(localStorage.getItem('er_preview_pos') || '{}');
const savedIdx = p => positions[p] || 0;
const hashNum = parseInt(location.hash.slice(1), 10);
let idx = hashNum > 0 ? hashNum - 1 : savedIdx(path);
let reveal = localStorage.getItem('er_preview_reveal') === '1'; // persists across questions + reloads
let showAll = false;
let stamp = Date.now(); // cache-buster for images



// ### LOAD ###

async function load(force = false) {
    const url = new URL(path, location.href);
    let text;
    try {
        const res = await fetch(url, { cache: 'no-store' });
        if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
        text = await res.text();
    } catch (e) {
        status(`⚠ couldn't load ${path}: ${e.message}`);
        if (!set) $('#stage').innerHTML = `<div class="fatal"><h2>Couldn't load <code>${esc(path)}</code></h2>
            <p>${esc(e.message)}</p>
            <p class="muted">If you opened this file directly (file://), serve the folder instead, e.g.
            <code>python -m http.server</code> in <code>blog/examreview</code> and open
            <code>http://localhost:8000/preview.html</code>.</p></div>`;
        return;
    }
    if (!force && text === lastText) return;
    lastText = text;
    stamp = Date.now();
    set = parseSet(text);
    set.base = url.href;
    idx = Math.min(idx, Math.max(0, set.questions.length - 1));
    status(`loaded ${new Date().toLocaleTimeString()}`);
    render();
}

function status(s) { $('#status').textContent = s; }



// ### RENDER ###

function render() {
    if (!set) return;
    document.title = `Preview · ${set.title}`;
    $('#set-title').textContent = set.title;
    $('#jump').innerHTML = set.questions.map((q, i) =>
        `<option value="${i}"${i === idx ? ' selected' : ''}>${i + 1}. ${esc(q.title)}</option>`).join('');
    $('#reveal').classList.toggle('primary', reveal);
    $('#all').classList.toggle('primary', showAll);
    for (const id of ['#prev', '#next', '#jump']) $(id).disabled = showAll;
    $('#prev').disabled ||= idx === 0;
    $('#next').disabled ||= idx >= set.questions.length - 1;
    history.replaceState(null, '', `?set=${encodeURIComponent(path)}#${idx + 1}`);
    positions[path] = idx;
    localStorage.setItem('er_preview_pos', JSON.stringify(positions));

    const warn = set.warnings.length
        ? `<div class="warnings"><b>⚠ Question set warnings</b><ul>${set.warnings.map(w => `<li>${esc(w)}</li>`).join('')}</ul></div>`
        : '';
    const stage = $('#stage');
    const scroll = stage.scrollTop;
    stage.innerHTML = warn + (showAll
        ? set.questions.map((q, i) => `<section class="pv-card" data-i="${i}">${questionHtml(q, reveal)}</section>`).join('')
        : questionHtml(set.questions[idx], reveal));
    if (showAll) stage.scrollTop = scroll;
    for (const img of stage.querySelectorAll('img')) {
        const u = new URL(img.src);
        u.searchParams.set('t', stamp);
        img.src = u.href;
    }
    for (const card of stage.querySelectorAll('.pv-card')) {
        card.onclick = () => { idx = +card.dataset.i; showAll = false; render(); };
    }
}

function questionHtml(q, rev) {
    if (!q) return '<p class="muted">No questions.</p>';
    const meta = [q.type, q.timer ? `${q.timer}s` : 'no timer'];
    const head = `
        <div class="qhead">
            <span class="qnum">Question ${q.index + 1} / ${set.questions.length}</span>
            ${q.topic ? `<span class="topic">${esc(q.topic)}</span>` : ''}
            <span class="topic">${esc(meta.join(' · '))}</span>
            <span class="spacer"></span>
            ${rev ? `<span class="pv-key">✓ ${answerText(q)}</span>` : ''}
            ${q.timer ? `<div class="timer">${q.timer}</div>` : ''}
        </div>
        <h1 class="qtitle">${renderInline(q.title, set.base)}</h1>
        <div class="md">${renderMd(q.prompt, set.base)}</div>`;
    if (q.type === 'numeric') {
        return `${head}
            <div class="numeric-box">🔢 Enter a number${q.units ? ` in ${esc(q.units)}` : ''} on your phone</div>
            ${rev ? `<p class="correct-answer">✓ ${esc(describeCorrect(q))}</p>` : ''}`;
    }
    return `${head}<div class="tiles">${q.choices.map((c, i) => `
        <div class="tile c${i % 6}${rev ? (c.correct ? ' right pv-correct' : ' dim') : ''}">
            <span class="letter"><span>${q.type === 'tf' ? (i ? 'F' : 'T') : letter(i)}</span></span>
            <span class="text">${renderInline(c.text, set.base)}</span>
        </div>`).join('')}</div>`;
}



// "F: R2" for choice questions, "3.33 V (± 2%)" for numeric
function answerText(q) {
    if (q.type === 'numeric') return esc(describeCorrect(q));
    return q.choices.map((c, i) => (c.correct ? (c.text ? `${q.type === 'tf' ? '' : `${letter(i)}: `}${renderInline(c.text, set.base)}` : letter(i)) : null))
        .filter(Boolean).join(', ') || '<span class="error">none marked</span>';
}



// ### CONTROLS ###

function go(d) {
    if (!set || showAll) return;
    const n = Math.min(set.questions.length - 1, Math.max(0, idx + d));
    if (n !== idx) { idx = n; render(); }
}

$('#prev').onclick = () => go(-1);
$('#next').onclick = () => go(1);
$('#jump').onchange = e => { idx = +e.target.value; render(); };
$('#reveal').onclick = () => { reveal = !reveal; localStorage.setItem('er_preview_reveal', reveal ? '1' : '0'); render(); };
$('#all').onclick = () => { showAll = !showAll; render(); };
$('#set-path').value = path;
$('#load').onclick = () => {
    const next = $('#set-path').value.trim() || path;
    if (next !== path) idx = savedIdx(next); // same set: stay on the current question
    path = next;
    localStorage.setItem('er_preview_set', path);
    set = null;
    lastText = null;
    const pick = $('#set-pick');
    pick.value = [...pick.options].some(o => o.value === path) ? path : '';
    load(true);
};
$('#set-path').onkeydown = e => { if (e.key === 'Enter') $('#load').click(); };
$('#set-pick').onchange = e => { if (e.target.value) { $('#set-path').value = e.target.value; $('#load').click(); } };

// Set dropdown: only works where the server lists directories (python -m http.server); hidden otherwise.
async function listDir(dir) {
    const res = await fetch(dir, { cache: 'no-store' });
    if (!res.ok || !(res.headers.get('content-type') || '').includes('html')) return [];
    const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
    return [...doc.querySelectorAll('a[href]')].map(a => decodeURIComponent(a.getAttribute('href')))
        .filter(h => !/^(\.|\/|[a-z]+:|\?|#)/i.test(h));
}

async function findSets() {
    try {
        const found = [];
        for (const d of (await listDir('sets/')).filter(h => h.endsWith('/'))) {
            for (const f of await listDir(`sets/${d}`)) if (/\.md$/i.test(f)) found.push(`sets/${d}${f}`);
        }
        if (!found.length) return;
        const sel = $('#set-pick');
        sel.innerHTML = `<option value="">Sets…</option>` + found.sort().map(f =>
            `<option value="${esc(f)}"${f === path ? ' selected' : ''}>${esc(f.slice(5))}</option>`).join('');
        sel.hidden = false;
    } catch { /* no directory listing: keep the text box only */ }
}

document.addEventListener('keydown', e => {
    if (e.target.matches('input, select')) return;
    if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); go(1); }
    else if (e.key === 'ArrowLeft') go(-1);
    else if (e.key === 'r' || e.key === 'R') $('#reveal').click();
    else if (e.key === 'a' || e.key === 'A') $('#all').click();
});

setInterval(() => { if ($('#auto').checked && !document.hidden) load(); }, 1500);
localStorage.setItem('er_preview_set', path);
load(true);
findSets();
