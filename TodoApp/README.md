# Taskboard

A task manager that runs in the browser. Tasks can be added, edited, completed and deleted, given a priority, searched, filtered and sorted. They are kept in LocalStorage, so they are still there after a refresh.

Part of the OASIS INFOBYTE Web Development Level 2 internship (OIBSIP).

## Overview

A summary at the top shows the number of pending tasks, the number of completed tasks and the percentage done. Below it are a form for new tasks, a toolbar for search, filter and sort, and two lists: Pending tasks and Completed tasks. Completing a task moves it to the second list with a timestamp, and restoring it moves it back.

The code is split into layers:

| File | Role |
| --- | --- |
| `js/task-core.js` | Task logic: validation, creating and updating tasks, filtering, sorting, counting, cleaning loaded data. No DOM, no storage. |
| `js/storage.js` | The only file that uses `localStorage`. |
| `js/dom-utils.js` | Small helpers for creating elements and formatting dates. |
| `js/app.js` | Connects the page to the logic and the storage: events, rendering, dialog and messages. |
| `components/` | The markup and styles of each part of the page. |

## Features

- Add tasks, shown immediately
- Edit a task's title and priority in place
- Delete with a confirmation dialog
- Mark tasks completed; restore them to pending
- Separate Pending and Completed lists, each with a count
- Percentage of tasks done, with a progress bar
- Empty states for no tasks, all tasks done and no search results
- Created and completed timestamps
- Search by title
- Filters: All, Pending, Completed
- Priorities: Low, Medium, High, shown with a coloured edge and a text badge
- Sorting by newest, oldest, priority high to low and priority low to high
- Validation of empty and over-long titles (120 characters), with messages for each action
- Handling of damaged data and of browsers that block storage
- Keyboard support, labelled controls and visible focus

## Technologies

- HTML5
- CSS3 (Grid, custom properties)
- Vanilla JavaScript, including the native Custom Elements API
- Browser LocalStorage
- Google Fonts (DM Sans), with system fonts as fallbacks
- Node.js, only to run the logic tests

## Folder structure

```
WebDev-L2-TodoApp/
  index.html
  components/
    app-header/
    summary-stats/
    task-form/
    task-toolbar/
    task-section/
    task-card/
    confirm-dialog/
    toast-region/
  css/
    base.css
  js/
    task-core.js
    storage.js
    dom-utils.js
    app.js
  assets/
    favicon.svg
  tests/
    task-core.test.js
  docs/
    screenshots/
  README.md
```

Each folder in `components/` holds a `.js` and a `.css` file with the folder's name.

## Components

`index.html` is made of these elements:

```html
<app-header></app-header>

<main class="layout">
  <summary-stats></summary-stats>
  <task-form></task-form>
  <task-toolbar></task-toolbar>
  <task-section name="pending" heading="Pending tasks"></task-section>
  <task-section name="completed" heading="Completed tasks"></task-section>
</main>

<confirm-dialog></confirm-dialog>
<toast-region></toast-region>
```

`<task-section>` is used twice. Its `name` attribute decides the element ids (`pending-list`, `completed-list`, and so on) and its `heading` attribute sets the title.

`task-card` is different from the others: tasks are created while the app runs, so it is a function (`TaskCard.create(task, isEditing)`) that returns a list item, not a tag in the HTML. The same file builds the edit form that replaces a card while it is being edited.

The elements use the native Custom Elements API. There is no framework and no build step. The base styles, form controls and buttons shared by all components are in `css/base.css`.

## How to run

No installation is needed. Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

To run the logic tests (Node.js 18 or newer):

```bash
node tests/task-core.test.js
```

## How LocalStorage works in this project

LocalStorage is a key and value store in the browser. It keeps text between visits, for one browser and one site address. Taskboard stores JSON under three keys:

| Key | Contents |
| --- | --- |
| `taskboard.tasks.v1` | Array of all tasks, pending and completed |
| `taskboard.prefs.v1` | The chosen filter and sort order |
| `taskboard.tasks.v1.backup` | A raw copy of task data that could not be read |

A stored task looks like this:

```json
{
  "id": "0b8f1c0e-5b7e-4a39-9a47-4d9d0f3f5a11",
  "title": "Write report",
  "priority": "high",
  "completed": true,
  "createdAt": "2026-11-16T07:27:12.000Z",
  "completedAt": "2026-11-16T09:02:40.000Z"
}
```

- On load, `storage.js` reads and parses the tasks and `task-core.js` cleans the result. Entries that are not objects, have no id or have an empty title are dropped, unknown priorities become `medium` and duplicate ids are removed.
- After every change (add, edit, complete, restore, delete) the whole list is written back and the page is drawn again from that list, so the screen and the stored data stay in step.
- `storage.js` never throws. If saving fails, for example in private mode or when the quota is full, the app shows a message instead.

To look at the data, open the browser developer tools, go to the Application tab (Chrome) or Storage tab (Firefox) and choose Local Storage. Tasks stay in that browser and are not shared between devices.

## Screenshots

![Taskboard on desktop](docs/screenshots/desktop.png)

![Taskboard on mobile](docs/screenshots/mobile.png)

## Limits

- Deleting a task cannot be undone; the confirmation dialog is the only safeguard.
- Typing in the search box while a task is being edited discards the unsaved edit, because the lists are drawn again.

## Learning outcomes

- Separating logic, storage and interface, and testing the logic without a browser
- Saving application state in LocalStorage and handling blocked, full or damaged storage
- Validating input and cleaning untrusted data before using it
- Drawing the screen from one list of tasks so it always matches the stored data
- Splitting a page into components and keeping their styles beside their code
- Event delegation for buttons and checkboxes that are created at runtime
- Accessible interaction: a native `<dialog>`, labelled controls, focus handling
- Using `textContent` instead of `innerHTML` for user text
