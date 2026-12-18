# set

Browser version of the card game [SET](https://en.wikipedia.org/wiki/Set_(card_game)), built with HTML, CSS and JavaScript. [Play it here](https://kuimetra.github.io/set/).

## How to play

The deck has 81 cards, one for every combination of four features with three values each:

- **Number:** one, two or three
- **Colour:** three colours
- **Shape:** diamond, squiggle or oval
- **Shading:** open, striped or solid

Find three cards where each feature is either **all the same** or **all different**. For example, one solid orange diamond, two solid orange squiggles and three solid orange ovals is a set: colour and shading are the same, number and shape are all different.

12 cards are dealt from the shuffled deck. A found set is replaced with new cards; if there is no set on the table, three more are dealt. The game ends when the deck is empty and no sets remain.

## Features

- Hints: highlight one card of a set, then a second
- Feedback on wrong guesses: shows which feature broke the rule
- Timer, set counter and best time
- Light and dark themes
- Keyboard shortcuts: `H` hint, `N` new game, `T` theme, `Esc` clear selection

## Project structure

```
index.html    page markup
styles.css    layout, animation and themes
set.js        game logic and card drawing
favicon.svg   icon (vector)
favicon.ico   icon (fallback)
```

## Run locally

Clone the repo and open `index.html` in a browser.

---

Based on SET, designed by Marsha Falco.

Built with the help of [Claude Code](https://claude.com/claude-code) (Claude Opus 5.5).
