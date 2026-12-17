# LeeJY-KW.github.io

Personal CV site served by GitHub Pages.

- `/` : AI developer CV (`index.html`)
- `/research-cv/` : research CV (`research-cv/index.html`)
- `/item/?id=<id>` : detail page for one paper or project (`item/index.html`)

All pages render the same content file, `cv.json`, with shared `cv-site.css` / `cv-site.js`.
To update the CV, edit `cv.json`, then run `python -I tools/check_cv.py cv.json` (see `CV_DATA_GUIDE.md`).
Images live in `media/`.
