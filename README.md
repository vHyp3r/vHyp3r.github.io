# vHyp3r.github.io

PS5-style game launcher clone of the browser frontend from `gamesemu.cv`.
The launcher, game pages, fonts, artwork and small assets are served from this
repository. Large game videos stream from the original public media host.

**Live site:** https://vhyp3r.github.io/

## Notes

- Open in landscape. The home screen loads directly; click a game tile and
  double-click it (or press Enter) to launch.
- 15 playable browser simulations and 4 trailer pages are included.
- Removed from the original: the 3-minute offers gate, ads, analytics, tracking
  scripts, anti-debug guard and restrictive CSP.
- This is a static site for GitHub Pages. GitHub Pages serves the files in this
  repository root directly; `.nojekyll` keeps Jekyll out of the way.

## Credits / notices

- Launcher frontend: PS5 Game Launcher 2.0.0 portions from
  https://github.com/arisqz/PS5-GameLauncher (MIT, Copyright (c) 2026 Aris).
  The license notice is preserved in the source headers.
- SST fonts are by Linotype/Monotype; their license notice is in the font
  metadata and must be respected.
- Game footage, artwork and marks belong to their respective publishers. The
  clone was made with the permission the site owner granted to the requester.
- Source workspace copy: `gamesemu-clone/` (includes `server.js`, mirror and
  finalize scripts, and the Cloudflare Worker variant).
