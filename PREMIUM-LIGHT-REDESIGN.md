# MenuMargin — Premium Light UI

The frontend has been restyled with a warm ivory, forest-green, sage and terracotta visual system.

## What changed
- Replaced the dark navy/purple visual language with warm light surfaces and forest-green accents.
- Updated the application shell, sidebar, header, page headings, reusable cards, buttons, empty states and sign-in page.
- Applied the new palette across Dashboard, Recipes, Ingredients, Analytics and Price Impact pages.
- Removed the student USN from the sidebar footer and changed it to a workspace descriptor.
- Preserved React routes, API service calls, form state, authentication handlers, calculations and backend source.

## Run locally
1. Extract the ZIP.
2. In `backend`, create `.env` from `.env.example` and enter your MongoDB URI and a private JWT secret.
3. Run `npm install` in `backend`, then `npm run dev`.
4. In a second terminal, run `npm install` in `frontend`, then `npm run dev`.
5. Open the Vite local URL printed in the frontend terminal.

Do not upload `.env` files or database credentials to GitHub.
