# Adding mini-games

Whenever you add a game, include it in the About Me section of the root `index.html` in the same commit. Put the game first in `#about .ai-adventures ul` with its title, a direct link and a short description.

Before committing, verify that the staged About Me link and the card in `projects/mini-games/index.html` point to the same game file.

For game changes, follow the checklist in `SECURITY.md`. Run `node _checks/verify.cjs` from the repository root. Keep personal details and private assets out of published files.
