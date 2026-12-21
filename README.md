# KBC Project Controls — Open Day 2027 landing page

Export of the published version at https://kent-project-controls.kent-busines-1517.chatgpt.site/ (18 December 2026).

## Run locally
Extract this ZIP, open the kbc-website directory in VS Code, then open index.html in a browser or launch it with Live Server. Alternatively, from inside the directory run:

    python -m http.server 8000

Visit http://localhost:8000/.

## Deploy
This is a static HTML site. Upload the directory contents to your web host's public directory. No npm installation or build step is required.

The page's CSS and JavaScript are embedded in index.html. All local assets referenced by the page (event photos, crest, fonts, calendar invitation and QR code) are included. External booking, college, maps and social links require internet access.

This export contains the live public frontend rather than the private source repository, which was unavailable to this account. The hosting provider's injected anti-bot script was removed for portability; the site's own code was retained. If you deploy to a different domain, regenerate the billboard QR code when you want it to point to that new address. The included QR still targets the existing live Site.

## Visit statistics
`kbc-landing.js` and `kbc-landing.css` (shared by every KBC landing page) count visits, clicks, scroll depth and time on page (**Landing pages** tab). Visits are counted without cookies. Google Analytics 4 and Microsoft Clarity load only if you fill in their IDs and the visitor accepts the cookie banner.

The settings are in `window.KBC_LANDING` in the `<head>` of index.html. `page` must match a live page on the Landing pages tab, and the site must be served from the web address saved there, or its visits are not counted. If you change either file, copy it to the other landing page folders too.
