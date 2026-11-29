# LEVEL 2

# Submission checklist
Status of the required features for each project and how they were checked. "Checked" means an automated or manual check was run; items that depend on something outside this repository are listed at the end.

## Calculator

- All required features are implemented: display, digits, decimal point, four operations, equals, clear, backspace, division by zero message, operator chaining, CSS Grid layout, `addEventListener`, keyboard input, edge cases, responsive layout. No `eval()`.
- Checked: 30 logic tests (`node tests/engine.test.js`) and a browser run covering clicks, keyboard input and layout at three screen widths.

## Tribute page

- All required features are implemented: title, hero with image, tagline, four biography paragraphs, timeline, achievements, quote block, several background colours, two fonts, responsive layout, smooth scrolling navigation, footer with sources.
- Checked in a browser: section content and counts, navigation and active link, sticky header, smooth scrolling, layout at three screen widths, behaviour with and without the portrait file.
- The portrait file is not in the repository (see the README). Dates were compared across four sources; check them against a specialist source before citing.

## To-do app

- All required features are implemented: add, edit, delete, complete and restore, separate lists and counts, empty states, timestamps, LocalStorage persistence, search, filters, priorities, sorting, delete confirmation, validation, feedback messages.
- Checked: 20 logic tests (`node tests/task-core.test.js`) and a browser run with 51 checks that also reads LocalStorage after each operation (persistence after refresh, damaged data, blocked storage, layout at three screen widths).

## Authentication system

- All required features are implemented: registration and login pages, dashboard, validation on the server, bcrypt hashing, sessions with HttpOnly and SameSite cookies, protected dashboard, logout that destroys the session, rate limiting, environment variables, SQLite with migrations, `.env.example` and `.gitignore`.
- Checked: 53 unit tests that run with Node alone, using a real SQLite database.
- The integration tests (`npm test` after `npm install`) and the real `express`, `express-session` and `bcrypt` packages have not been run by me. An earlier version of the project was run with temporary stand-ins for those three packages and passed; the code has not changed since apart from comments.

## Component structure (calculator, tribute page, to-do app)

- Each page is split into components under `components/`, one folder per component with its own `.js` and `.css`.
- Checked: screenshots of the old and the new version were compared pixel by pixel at phone, tablet and desktop widths and are identical.

## Still to do on your side

- Add the portrait image to the tribute page.
- In the authentication project, run `npm install` and `npm test`, then go through the manual checks in its README.
- Take screenshots and put them in each project's `docs/screenshots/` folder.
- Open each project in Firefox and Safari and on a phone.
