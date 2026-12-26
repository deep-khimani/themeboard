# Themeboard

**Live site:** https://themeboard.deepkhimani.workers.dev

Themeboard is a visual builder for web pages. Pick one of ten themes, arrange widgets on a live canvas, edit their content, styles and interactions, and preview the page at desktop, tablet and phone width. Then copy or download it as one HTML file, as separate HTML, CSS and JavaScript files, or as a React component.

Everything runs in the browser: there is no server, database or account. The current project is saved in the browser's `localStorage`. To move it to another computer, download it as a project file and open that file there.

## Install and run

You need Node.js 26, version 26.15.1 or later. Earlier versions of Node.js 26 have a critical security hole.

```
npm ci
npm run dev
```

Then open http://localhost:5173.

Every code file starts with a comment that says what it does, why it exists and which files it works with.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Starts the studio and updates it while you edit the code |
| `npm run typecheck` | Checks the types |
| `npm run lint` | Looks for common mistakes |
| `npm test` | Runs the tests |
| `npm run build` | Checks the types, then writes the finished site to `dist/` |
| `npm run preview` | Serves `dist/` at http://localhost:4173 with the security headers of the live site (build first) |

## Add a theme

1. Copy `src/themes/minimalism.ts` to a new file, for example `src/themes/ocean.ts`. Rename the exported constant and fill in your own values. `src/themes/theme.ts` explains what each one is for.
2. In `src/themes/index.ts`, import the new theme and add one line to `THEMES`, for example `ocean,`.
3. Run `npm test`. It fails if any text color of the theme is hard to read on its backgrounds (WCAG AA).

The theme now appears in the Themes tab and works in every export. Don't rename its key in `THEMES` later, because saved projects refer to it.

## Deploy

The build is a static site, so the free plans of both hosts below are enough. This repository is private, but anyone who has the address of the live site can read its HTML, CSS and JavaScript.

### Cloudflare

The live site is a Cloudflare Worker that only hands out the built files, and its settings are in `wrangler.jsonc`. To set it up in another account:

1. In the Cloudflare dashboard, go to **Workers & Pages**, select **Create application**, then **GitHub**.
2. Connect GitHub. Under **Repository access**, choose **Only select repositories** and pick only this one.
3. Select the repository and enter these values:

   | Setting | Value |
   |---|---|
   | Name | `themeboard`, the same as in `wrangler.jsonc` |
   | Build command | `npm test && npm run build` |
   | Deploy command | `npx wrangler deploy` |

4. Select **Save and Deploy**. From now on, every push to `main` updates the site, unless a test fails.

The Node.js version comes from `.node-version`, and the security headers come from `public/_headers`.

Cloudflare also builds all other branches. These builds get no public address, because `wrangler.jsonc` turns preview addresses off. To stop the builds too, go to **Settings > Build > Branch control** in the Worker and clear **Enable Preview Builds**.

### Vercel

Import the repository and keep the suggested settings. The Node.js version comes from `package.json`, and the build command and the security headers come from `vercel.json`. The free plan is for non-commercial use only.

### Security headers

The headers tell the browser what the site may load, for example fonts from Google Fonts and videos from YouTube and Vimeo. They are written in `public/_headers` and again in `vercel.json`, so change both. `npm test` fails when they differ.
