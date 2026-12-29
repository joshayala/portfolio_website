# Portfolio_Website

## Description
The Purpose of this project is to build a static portfolio website, where other built projects from CodeCademy's Learning Path can be shared from. This website contains projects, references, and contact information should anyone desire further contact. The project was developed for the Personal Portfolio Project, which is part of the Full-Stack Engineer Career Path in CodeCademy.

## Revision December 2025
Project has been revised to include new ongoing projects and remove other smaller projects that can be found on Github. Project also now includes Tailwind and has replaced removed older CSS methods.

## Revision December 2026
Tailwind moved from the Play CDN to a compiled build, unused files were removed, images were converted to optimized WebP, and SEO/social meta tags were added.

The design was then refreshed: a calmer palette with a muted teal accent, a light/dark toggle that remembers the visitor's choice, a sticky header with a mobile hamburger menu, consistent project cards, and grouped technologies. Site JavaScript lives in `js/main.js`.

## Project Goals
+ To Build a portfolio website using HTML and CSS
+ Add at least one interactive feature using JavaScript
+ Use Git Version Control
+ Use the Command Line and file navigation
+ Develop localy on a computer
+ Deploy the website to the web using GitHub Pages

## Technologies
+ HTML
+ Tailwind CSS v4 (compiled with the Tailwind CLI)
+ JavaScript
+ Cloudflare Pages

## Development
Requires Node.js 24 (pinned in `.nvmrc`; run `nvm use` first).

```
npm install
npm run dev       # watches and compiles Tailwind to assets/site.css; open index.html in a browser
npm run preview   # production build served at http://localhost:8080
npm run build     # outputs the deployable site to dist/
```

Tailwind classes are only picked up from files listed with `@source` in `src/styles.css`. Add any new HTML or JS files there, include static pages and crawler files in the `package.json` build copy list, and keep `sitemap.xml` in sync with the canonical page URLs.

For temporary project badges in `index.html`, add `hidden` and set `data-badge-expires="YYYY-MM-DD"` to one calendar month after the badge is added. The homepage only shows the badge before midnight UTC at the start of that date.

## GitHub activity
The Activity section is rendered by `js/activity.js` from `data/activity.json`.

+ `.github/workflows/activity.yml` runs daily (06:17 UTC) and can be run manually from the repo's **Actions** tab.
+ It runs `scripts/fetch-activity.mjs`, which uses the workflow's built-in `GITHUB_TOKEN` (no personal token needed) to query the GitHub GraphQL API, and commits `data/activity.json` only when it changes. That commit triggers a Cloudflare Pages deploy.
+ Private work is included only as anonymous daily counts (the "Include private contributions on my profile" setting). Only public repositories are listed by name; `portfolio_website` is excluded.
+ To refresh the data locally with the GitHub CLI: `GITHUB_TOKEN=$(gh auth token) npm run activity`

Because the workflow commits to `main`, run `git pull` before starting a new branch.

## About page
`about.html` is a standalone introduction (background, how I approach building, and a link back to selected work). The homepage intro stays short and links to it from the About nav item.

## Archive page
`archive.html` showcases early Codecademy projects, kept as originally written, in a viewer with a timeline stepper, Previous/Next pager, and per-project links (e.g. `archive.html#jamming`). The logic lives in `js/archive.js`.

+ **mixedMessages** runs in a small in-browser terminal. `data/mixed-messages/main.js` is an unmodified copy of the original script (commit `166e766`, February 2024); the terminal executes it and routes its `console.log` output to the screen.
+ **Jamming** shows a screen recording (`images/archive/jamming-demo.mp4`, with a WebP poster), because Spotify only allows allowlisted accounts to log in to personal projects.
+ **Appointment Planner** embeds the live Netlify app in an iframe on larger screens and shows a screenshot with a link on phones.

To add a project, add a tab button and a matching `tabpanel` in `archive.html`; the pager, keyboard navigation, and URL hash pick it up automatically.

## Deployment
The site is deployed by Cloudflare Pages from the `main` branch. Pull request branches get preview deployments.

+ Build command: `npm run build`
+ Build output directory: `dist`
+ Node.js version: read from `.nvmrc`

## How to use
To view the website, click the follwing link:
```
https://joshuaayala.com/
```

## Status
The goals for the assignnment have been completed as of February 20, 2024, however additional components for this project are in the progress.

## License
This Project has a MIT License.