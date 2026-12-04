// Question image tools (host + preview):
//  - Drag the handle under an image down/up to make it bigger/smaller in place (pushes the tiles down).
//    Double-click the handle to reset. Sizes are remembered per image file in localStorage.
//  - Click an image to show it full-screen. Click anywhere or press Esc to close.
// Works across re-renders: a MutationObserver wraps each new .md img, and listeners are delegated.

const KEY = 'er_imgw:';
let overlay = null;
let drag = null;

const keyFor = img => KEY + new URL(img.src).pathname;

function wrap(img) {
    if (img.parentElement?.classList.contains('imgbox')) return;
    const box = document.createElement('span');
    box.className = 'imgbox';
    img.replaceWith(box);
    const handle = document.createElement('span');
    handle.className = 'imgdrag';
    handle.title = 'Drag to resize · double-click to reset';
    box.append(img, handle);
    const w = parseFloat(localStorage.getItem(keyFor(img)));
    if (w) setWidth(img, w);
}

function setWidth(img, w) {
    img.style.maxHeight = 'none';
    img.style.width = `${Math.round(w)}px`;
}

function resetWidth(img) {
    img.style.maxHeight = '';
    img.style.width = '';
    localStorage.removeItem(keyFor(img));
}



// ### FULL-SCREEN ###

function open(src) {
    overlay = document.createElement('div');
    overlay.className = 'zoom';
    overlay.innerHTML = `<img alt=""><span class="zoom-hint">click or Esc to close</span>`;
    overlay.querySelector('img').src = src;
    overlay.onclick = close;
    document.body.append(overlay);
}

function close() {
    overlay?.remove();
    overlay = null;
}



// ### SETUP ###

export function enableZoom() {
    const scan = root => root.querySelectorAll?.('.md img').forEach(wrap);
    scan(document);
    new MutationObserver(muts => {
        for (const m of muts) for (const n of m.addedNodes) if (n.nodeType === 1) {
            if (n.matches('.md img')) wrap(n);
            else scan(n);
        }
    }).observe(document.body, { childList: true, subtree: true });

    document.addEventListener('pointerdown', e => {
        const handle = e.target.closest('.imgdrag');
        if (!handle) return;
        e.preventDefault();
        const img = handle.previousElementSibling;
        const r = img.getBoundingClientRect();
        // Max width = the content area the image sits in.
        const maxW = img.closest('.md')?.clientWidth || window.innerWidth;
        drag = { img, startY: e.clientY, startW: r.width, startH: r.height, maxW };
        handle.setPointerCapture(e.pointerId);
        document.body.classList.add('resizing');
    });
    document.addEventListener('pointermove', e => {
        if (!drag) return;
        const { img, startY, startW, startH, maxW } = drag;
        const h = Math.max(40, startH + (e.clientY - startY));
        setWidth(img, Math.min(maxW, Math.max(60, (startW * h) / startH)));
    });
    const end = () => {
        if (!drag) return;
        localStorage.setItem(keyFor(drag.img), parseFloat(drag.img.style.width));
        drag = null;
        document.body.classList.remove('resizing');
    };
    document.addEventListener('pointerup', end);
    document.addEventListener('pointercancel', end);
    document.addEventListener('dblclick', e => {
        const handle = e.target.closest('.imgdrag');
        if (handle) resetWidth(handle.previousElementSibling);
    });

    document.addEventListener('click', e => {
        if (e.target.closest('.imgdrag')) { e.stopPropagation(); return; }
        const img = e.target.closest('.md img');
        if (img && !overlay) {
            e.stopPropagation();
            open(img.src);
        }
    }, true);
    // Capture phase so page shortcuts (arrows, R, A) don't fire while zoomed.
    document.addEventListener('keydown', e => {
        if (!overlay) return;
        e.stopPropagation();
        e.preventDefault();
        if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') close();
    }, true);
}
