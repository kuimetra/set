// SET: find three cards where every feature is all the same or all different.
// A card is a four-digit code: number (1-3), colour, shape, shading.

const BOARD_SIZE = 12;
const FEATURES = ["number", "colour", "shape", "shading"];
const NUMBERS = {1: "one", 2: "two", 3: "three"};
const COLOURS = ["orange", "green", "purple"];
const SHAPE_NAMES = ["diamond", "squiggle", "oval"];
const SHADINGS = ["open", "striped", "solid"];
const PRAISE = ["Set!", "Nice one.", "Sharp eyes.", "Lovely.", "Got it."];

const SHAPES = [
    '<path d="M2 28 L65 2 L128 28 L65 54 Z"/>',
    '<path d="M8 46 C0 32 8 6 30 4 C50 2 60 22 80 20 C96 18 102 4 116 3 C128 2 132 18 122 34 ' +
    'C112 50 96 56 78 50 C62 44 52 30 34 40 C22 47 14 56 8 46 Z"/>',
    '<rect x="2" y="2" width="126" height="52" rx="26"/>',
];

const ALL_CODES = [];
for (const n of "123") for (const c of "012") for (const s of "012") for (const f of "012") {
    ALL_CODES.push(n + c + s + f);
}

const $ = (id) => document.getElementById(id);
const boardEl = $("board");
const toastEl = $("toast");
const cardEls = new Map();

const store = {
    get(key) {
        try {
            return localStorage.getItem(key);
        } catch {
            return null;
        }
    },
    set(key, value) {
        try {
            localStorage.setItem(key, value);
        } catch { /* storage unavailable */
        }
    },
};

let state;
let generation = 0;
let toastTimer;

function isSet(a, b, c) {
    return [0, 1, 2, 3].every((i) => new Set([a[i], b[i], c[i]]).size !== 2);
}

function findSet(cards) {
    for (let i = 0; i < cards.length; i++) {
        for (let j = i + 1; j < cards.length; j++) {
            for (let k = j + 1; k < cards.length; k++) {
                if (isSet(cards[i], cards[j], cards[k])) return [cards[i], cards[j], cards[k]];
            }
        }
    }
    return null;
}

function shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
}

function fmtTime(ms) {
    const secs = Math.floor(ms / 1000);
    return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
}

function later(ms, fn) {
    const gen = generation;
    setTimeout(() => gen === generation && fn(), ms);
}

function newGame() {
    generation++;
    clearInterval(state?.timer);
    $("modal").hidden = true;
    cardEls.clear();

    const deck = shuffle([...ALL_CODES]);
    state = {
        deck,
        board: deck.splice(-BOARD_SIZE),
        selected: [],
        hintSet: null,
        hinted: new Set(),
        sets: 0,
        mistakes: 0,
        hints: 0,
        start: Date.now(),
        end: null,
        locked: false,
        timer: setInterval(updateStats, 250),
    };
    render(state.board);
    toast("Find three cards that make a set.");
    ensureSet();
}

function ensureSet() {
    if (findSet(state.board)) {
        state.locked = false;
    } else if (!state.deck.length) {
        finish();
    } else {
        state.locked = true;
        toast("No set on the table. Dealing three more.", "hint");
        const fresh = state.deck.splice(-3);
        state.board.push(...fresh);
        later(250, () => {
            render(fresh);
            later(500, ensureSet);
        });
    }
}

function toggle(code) {
    if (state.locked) return;
    const i = state.selected.indexOf(code);
    if (i >= 0) state.selected.splice(i, 1);
    else state.selected.push(code);
    paint();
    if (state.selected.length === 3) {
        state.locked = true;
        later(160, check);
    }
}

function check() {
    const picked = state.selected;
    const els = picked.map((code) => cardEls.get(code));
    state.selected = [];

    if (isSet(...picked)) {
        state.sets++;
        state.hintSet = null;
        state.hinted.clear();
        els.forEach((el, k) => {
            el.classList.remove("selected", "hint");
            el.style.animationDelay = `${k * 50}ms`;
            el.classList.add("found");
        });
        toast(PRAISE[Math.floor(Math.random() * PRAISE.length)], "good");
        updateStats();
        later(620, () => replace(picked));
    } else {
        state.mistakes++;
        const off = FEATURES.filter((_, i) => new Set(picked.map((c) => c[i])).size === 2);
        toast(`Not a set. Look at the ${off.join(" and ")}.`, "bad");
        els.forEach((el) => el.classList.add("wrong"));
        later(480, () => {
            els.forEach((el) => el.classList.remove("wrong"));
            state.locked = false;
            paint();
        });
    }
}

function replace(found) {
    let fresh = [];
    if (state.board.length <= BOARD_SIZE && state.deck.length) {
        fresh = state.deck.splice(-3);
        found.forEach((code, k) => {
            state.board[state.board.indexOf(code)] = fresh[k];
        });
    } else {
        state.board = state.board.filter((code) => !found.includes(code));
    }
    found.forEach((code) => cardEls.delete(code));
    render(fresh);
    later(fresh.length ? 450 : 0, ensureSet);
}

function hint() {
    if (state.locked) return;
    if (!state.hintSet?.every((c) => state.board.includes(c))) {
        state.hintSet = findSet(state.board);
        state.hinted.clear();
    }
    if (state.hinted.size === 2) {
        toast("Two cards are marked. The third is up to you.", "hint");
        return;
    }
    state.hinted.add(state.hintSet.find((c) => !state.hinted.has(c)));
    state.hints++;
    paint();
    toast(state.hinted.size === 1 ? "This card is part of a set." : "These two share a set. Find the third.", "hint");
}

function clearSelection() {
    if (state.locked) return;
    state.selected = [];
    paint();
}

function finish() {
    state.locked = true;
    state.end = Date.now();
    clearInterval(state.timer);
    updateStats();

    const elapsed = state.end - state.start;
    const best = Number(store.get("set-best-time")) || null;
    const isBest = !best || elapsed < best;
    if (isBest) store.set("set-best-time", elapsed);

    $("modal-sub").textContent = `No sets left. You found ${state.sets}.`;
    $("r-time").textContent = fmtTime(elapsed);
    $("r-sets").textContent = state.sets;
    $("r-miss").textContent = state.mistakes;
    $("r-hints").textContent = state.hints;
    $("r-best").textContent = isBest ? "New best time" : `Best time ${fmtTime(best)}`;
    $("r-best").classList.toggle("new", isBest);
    later(500, () => {
        $("modal").hidden = false;
        $("again").focus();
    });
}

// ---- rendering ----

function cardSVG(code) {
    const [n, c, s, f] = [...code].map(Number);
    const id = `stripes-${code}`;
    const fill = ["none", `url(#${id})`, "currentColor"][f];
    const top = (270 - (n * 56 + (n - 1) * 18)) / 2;
    let shapes = "";
    for (let i = 0; i < n; i++) {
        shapes += `<g transform="translate(35 ${top + i * 74})">${SHAPES[s]}</g>`;
    }
    return `<svg viewBox="0 0 200 270" style="color: var(--c${c})" aria-hidden="true">
        <defs><pattern id="${id}" width="7" height="10" patternUnits="userSpaceOnUse">
            <line x1="3.5" y1="0" x2="3.5" y2="10" stroke="currentColor" stroke-width="1.7"/>
        </pattern></defs>
        <g fill="${fill}" stroke="currentColor" stroke-width="4" stroke-linejoin="round">${shapes}</g>
    </svg>`;
}

function makeCard(code) {
    const [n, c, s, f] = code;
    const el = document.createElement("button");
    el.type = "button";
    el.className = "card";
    el.ariaLabel = `${NUMBERS[n]} ${SHADINGS[f]} ${COLOURS[c]} ${SHAPE_NAMES[s]}${n === "1" ? "" : "s"}`;
    el.innerHTML = cardSVG(code);
    el.addEventListener("click", () => toggle(code));
    el.addEventListener("animationend", (e) => e.animationName === "deal" && el.classList.remove("deal"));
    return el;
}

function render(fresh = []) {
    boardEl.style.setProperty("--cols", Math.ceil(state.board.length / 3));
    boardEl.replaceChildren(...state.board.map((code) => {
        if (!cardEls.has(code)) cardEls.set(code, makeCard(code));
        const el = cardEls.get(code);
        const k = fresh.indexOf(code);
        if (k >= 0) {
            el.style.animationDelay = `${k * 70}ms`;
            el.classList.add("deal");
        }
        return el;
    }));
    paint();
    updateStats();
}

function paint() {
    for (const [code, el] of cardEls) {
        const selected = state.selected.includes(code);
        el.classList.toggle("selected", selected);
        el.classList.toggle("hint", !selected && state.hinted.has(code));
        el.ariaPressed = selected;
    }
}

function updateStats() {
    $("time").textContent = fmtTime((state.end ?? Date.now()) - state.start);
    $("sets").textContent = state.sets;
    $("deck").textContent = state.deck.length;
    $("progress").style.width = `${(state.sets * 3 / ALL_CODES.length) * 100}%`;
}

function toast(text, tone = "") {
    clearTimeout(toastTimer);
    toastEl.textContent = text;
    toastEl.dataset.tone = tone;
    toastEl.classList.remove("hide");
    toastTimer = setTimeout(() => toastEl.classList.add("hide"), 2600);
}

function toggleTheme() {
    const theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    store.set("set-theme", theme);
}


$("hint").addEventListener("click", hint);
$("new").addEventListener("click", newGame);
$("again").addEventListener("click", newGame);
$("theme").addEventListener("click", toggleTheme);

const KEYS = {h: hint, n: newGame, t: toggleTheme, escape: clearSelection};
document.addEventListener("keydown", (e) => {
    if (!e.metaKey && !e.ctrlKey && !e.altKey) KEYS[e.key.toLowerCase()]?.();
});

newGame();
