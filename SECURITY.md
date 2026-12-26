# Security and privacy

This portfolio runs as a static website. Each game should work without an account, analytics, advertising or a private API key. See [Privacy and saved games](privacy.html) for what the games store and how to remove it.

## Reporting a problem

If the repository has a **Report a vulnerability** button under **Security**, use it for a private report. Include the game title, browser version and a description of the problem. Leave personal details, real saves, credentials and student photos out of public issues and screenshots.

## Checklist for a new or updated game

- [ ] Review the public page, comments, artwork, image metadata, screenshots, filenames and staged diff for identifying details, secrets, private links and debug output. Keep local copies of private assets outside the published files.
- [ ] Use local assets with clear licenses. Check the version and upstream advisories before changing a vendored library. Review credit links and make external destinations clear.
- [ ] Limit answer length in the form and validate again in JavaScript. Render player content as text. Escape values used in markup. Never execute saved strings or build resource paths from unchecked data.
- [ ] Treat saves as optional and untrusted. Check types, bounds, allowed values and IDs. Keep valid older saves. Handle missing, damaged and unavailable storage. Document new keys and add them to the game-specific removal control in `privacy.js`.
- [ ] Save only what the game needs. Avoid retaining unfinished input. Check shared-device behavior, cancel and confirmation, and verify that deleting one game leaves other games alone.
- [ ] Keep retries and per-frame work bounded. Check pause, resume, restart, background tabs and a long session. Test keyboard, touch, reduced motion and small screens. Keep heavy rendering optional.
- [ ] Run `node _checks/verify.cjs` with Node 22 and Git from the repository root, then `git diff --cached --check`. Compare the staged About Me link with the newest Mini Games card.
- [ ] Open the game from a local file and a static preview in more than one browser. Check the console, network requests, asset paths and saved progress after a reload. After publication, check the HTTPS site under its repository path.

## Checks and their limits

The verification script runs the game tests, checks local page references and common patterns involving credentials and active content, and compares the vendored Three.js file with the reviewed build. It prints a filename for a possible credential match without printing the matched text. Pattern checks can miss problems. Review changes by hand too.

The workflow uses a read-only repository token without persisted checkout credentials. It runs on pull requests, pushes to `main` and pushes to `security/**`. It has no deployment step. Dependabot checks the action versions monthly. The checked-in Three.js build needs a separate review and browser tests before its checksum changes.

Browser storage can be read by other scripts on the same origin. Local scores, coins and completions are personal records. Players can edit their own copies. Do not use these records to verify competition results or award real prizes.

Samurai Bow stores the two mode records and sound preference in `samurai-bow.v1`. It also reads the previous `stickman-bow.v1` save for compatibility. Removing Samurai Bow data clears both keys.

Word Rush stores one-minute records in `word-rush-best-60s-<level>` and reads earlier three-minute records from `word-rush-best-<level>`. Removing Word Rush data clears both sets for easy, medium and hard.

## Repository owner checks

- Review [GitHub security features](https://docs.github.com/en/code-security/getting-started/github-security-features). Check secret scanning, push protection, private vulnerability reporting and CodeQL default setup where available.
- Once the workflow has run, consider requiring the `verify` check before merging to `main`. Limit deployment permissions to the publishing branch and trusted maintainers. Verify the Pages source, HTTPS enforcement and deployed file list.
- If a real secret enters Git, revoke or rotate it first. Removing a file from the latest version leaves previous Git revisions and existing copies available. Assess any history cleanup separately with the repository owner.
- Test any future Content Security Policy on a preview first, including local scripts, diagrams, media, fonts and optional 3D rendering. Keep browser security settings enabled during testing.
