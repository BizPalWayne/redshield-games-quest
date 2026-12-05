# Redshield Games Studio: Season 1 Quest

A game-style progress tracker for Ian's and Nick's 12-week game-building programme. Each boy has a player card, a quest map of 6 worlds and 12 weekly power-ups. The Coach unlocks tasks with a PIN.

- **Live page:** https://bizpalwayne.github.io/redshield-games-quest/ (once GitHub Pages is switched on)
- **Progress storage:** the "Redshield Games Progress Data" Google Sheet, through the Apps Script in `apps-script.gs`
- **Coach PIN:** kept in the sheet's Settings tab and checked by the script, so it never appears in this public code

## Files

| File | What it is |
| --- | --- |
| `index.html` | The whole page: layout, quest data and logic |
| `apps-script.gs` | Paste into the progress sheet (Extensions > Apps Script) and deploy as a web app |
| `lessons/` | Flipped-classroom lesson packs (learn before Wednesday, Meet, then do). `lesson.css` and `lesson.js` are shared by every module page |

## Connecting the page to the sheet

1. In the progress sheet, open Extensions > Apps Script, paste `apps-script.gs` and save.
2. Click Deploy > New deployment > Web app. Set "Execute as: Me" and "Who has access: Anyone", then deploy.
3. Copy the Web app URL into `index.html`, on the line `const API = "";`.

Until the URL is set, the page still works but saves progress only on the device it's opened on.

## Changing the quest

The weekly tasks, power-ups and worlds are in the `WEEKS` and `WORLDS` lists near the top of the script in `index.html`.

## Adding a lesson

Copy `lessons/module-1.html` to `module-N.html`, change the content and the `window.LESSON` quiz, then add `"mN"` to `LESSONS_READY` in `index.html` and set the module to ready in `lessons/index.html`.
