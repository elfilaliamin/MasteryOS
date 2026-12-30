# MasteryOS UI/UX & Functionality Audit

**Site tested:** `https://masteryos.aminlab.site/`  
**Date:** December 30, 2026  
**Account used:** Brand-new test account (`test` / `test@test.com`), cleaned back to its empty Level 1 state after testing  
**Viewports tested:** 375×812 (mobile), 768×1024 (tablet), 1440×900 (desktop)

---

## 1. Summary

MasteryOS is in solid overall shape: every core flow (creating, editing, completing, filtering, and deleting tasks, goals, courses, habits, and categories) works end-to-end with data surviving page refreshes, zero unexpected console errors, and zero failed network requests. Light and dark modes look sharp, empty states and first-run onboarding work well, and the new delete confirmation popups (`ConfirmModal`) work cleanly on Goals, Courses, Tasks, and Habits.

The **5 most important things to fix**:

1. **Long task titles break layouts across the app (T01, T02, T03):** An unbroken long title overflows cards on `/focus` (pushing mobile width to `1069px` and tablet to `1355px`), clips in Kanban cards, and pushes table columns off-screen on `/tasks` (List view) and the Dashboard `Upcoming & Nearest Deadlines` widget.
2. **Categories delete immediately without confirmation (T04):** Unlike Goals, Courses, Tasks, and Habits, clicking the trash icon on `/categories` deletes the category instantly.
3. **Contradictory Habits badge on Dashboard (T05):** With 1 active completed habit and 1 paused habit, Dashboard shows `1 of 2 Done (100%)` because the count includes paused habits while the percentage excludes them.
4. **Tasks due today are counted as overdue on Analytics (T06):** A task due today (`2026-12-30`) shows `Due today` on Dashboard and Focus Mode, but `/analytics` reports `Overdue Tasks: 1`.
5. **Fake "vs baseline" metric on Habits (T07):** The `Up X% vs baseline` badge is capped at `24%` (`Math.min(periodAchievement.percent, 24)`) and compares against nothing real.

---

## 2. Feature Status Table

| Feature | Status | Related task IDs |
| --- | --- | --- |
| First-run OnboardingGuide (`/`) | Partly | T25, T26, T27, T28 |
| Dashboard KPIs & widgets (`/`) | Partly | T03, T05, T12 |
| Dashboard Customize View (`/settings`) | Works | — |
| Focus Mode checklist & filters (`/focus`) | Partly | T01, T14 |
| Focus Mode Pomodoro timer (`/focus`) | Works | — |
| Habits CRUD, streaks & views (`/habits`) | Partly | T07, T16, T18 |
| Goals CRUD, filters, sort & drawer (`/goals`) | Partly | T10, T11, T16, T29 |
| Courses CRUD, +1 lesson & filters (`/courses`) | Partly | T10, T29 |
| Tasks CRUD, Kanban & List views (`/tasks`) | Partly | T02, T08, T09, T10, T13, T15 |
| Categories CRUD (`/categories`) | Partly | T04 |
| Analytics calculations (`/analytics`) | Partly | T06 |
| Gamification XP, levels & titles | Partly | T17, T19 |
| Settings Profile, Sound & Data Export (`/settings`) | Partly | T23, T24 |
| Theme toggle (Light / Dark) | Works | — |
| Sound effects mute toggle | Works | — |
| Delete confirmation popups (`ConfirmModal`) | Partly | T04, T18 |
| Login, Logout & session persistence | Works | — |
| Login & Register validation (`/login`, `/register`) | Partly | T20 |
| 404 page & Back/Forward navigation | Partly | T21 |
| Responsive layout (375px / 768px / 1440px) | Partly | T01, T02, T03, T12 |
| Console errors & failed network requests | Works | — |
| Security headers on API responses | Partly | T22 |
| Icon system & consistency | Partly | T30, T31, T32, T33, T34 |
| File uploads (course certificates / avatars) | Not tested | — |
| Data Import & Reset Data (`/settings`) | Not tested | — |
| Password / email change (`/settings`) | Not tested | — |
| Slow network / offline throttling | Not tested | — |

---

## 3. Tasks

### Critical

None found. Core authentication, data persistence, and CRUD flows all work without crashes or data loss.

### High

- [x] **T01: Long unbroken task title breaks `/focus` layout on all screen sizes**
  - Where: `https://masteryos.aminlab.site/focus` — task cards in the main checklist
  - Problem: A task with a long unbroken title bursts outside its card border, overlaps the right-hand Daily Habits column on desktop, and forces horizontal scrolling on mobile (`1069px` wide at `375px`) and tablet (`1355px` wide at `768px`).
  - Steps to reproduce:
    1. Create a task with a ~120-character title containing no spaces (e.g., `[TEST] Long Title ABCDEF...EndOfTitle`).
    2. Open `/focus` at `1440px`, `768px`, and `375px`.
  - Expected: Long titles wrap cleanly inside the card or truncate with ellipsis without breaking the page width.
  - Fix: Add `min-w-0` on flex containers and `break-words` / `overflow-wrap: anywhere` (or `truncate`) on the task title element in `frontend/src/pages/FocusPage.jsx`.
  - Screenshot: [recording_2.mp4](file:///C:/Users/PC/.gemini/antigravity/brain/a9b4cd38-a807-41d6-91ad-7f125206e002/recording_2.mp4)

- [x] **T02: Long unbroken task title clips in Kanban cards and breaks `/tasks` List table width**
  - Where: `https://masteryos.aminlab.site/tasks` — Kanban `TO DO` card and List view table
  - Problem: In Kanban view, the title clips mid-letter past the right edge of the card. In List view, the table expands horizontally and pushes the `STATUS`, `PRIORITY`, `CATEGORY`, `DUE DATE`, and `ACTIONS` columns off-screen.
  - Steps to reproduce:
    1. Create a task with a ~120-character unbroken title.
    2. View it on `/tasks` in Kanban view and in List view.
  - Expected: The title wraps cleanly or truncates with `...` so cards and table columns stay within the viewport.
  - Fix: Apply `break-words` / `overflow-wrap: anywhere` or `truncate` with `min-w-0` in `frontend/src/components/tasks/TaskCard.jsx`, and constrain the title column (`max-w-xs truncate` or `break-all`) in `frontend/src/pages/TasksPage.jsx`.
  - Screenshot: [recording.mp4](file:///C:/Users/PC/.gemini/antigravity/brain/a9b4cd38-a807-41d6-91ad-7f125206e002/recording.mp4)

- [x] **T03: Long unbroken task title overflows Dashboard `Upcoming & Nearest Deadlines` table**
  - Where: `https://masteryos.aminlab.site/` — `Upcoming & Nearest Deadlines` widget
  - Problem: The table stretches horizontally (`1671px` inside a `1038px` container), hiding `STATUS`, `PRIORITY`, `CATEGORY`, `DUE DATE`, and `ACTION` until the user scrolls sideways.
  - Steps to reproduce:
    1. Create a task with a ~120-character unbroken title.
    2. Open `/` on desktop and scroll to `Upcoming & Nearest Deadlines`.
  - Expected: Title column is constrained so all table columns stay visible without horizontal scrolling.
  - Fix: Add `max-w-*` and `truncate` (or `break-words`) on the task title cell in `frontend/src/pages/DashboardPage.jsx`.
  - Screenshot: [recording_2.mp4](file:///C:/Users/PC/.gemini/antigravity/brain/a9b4cd38-a807-41d6-91ad-7f125206e002/recording_2.mp4)

- [x] **T26: `View Starter Guide` button on Dashboard progress banner does nothing**
  - Where: `https://masteryos.aminlab.site/` — `STARTER QUESTS IN PROGRESS` compact banner (`1/4`–`3/4` completed)
  - Problem: After completing Quest #1, the full guide collapses to a compact banner with a **`View Starter Guide`** button, but clicking it does nothing (no modal, navigation, or expand).
  - Steps to reproduce:
    1. On a new account, complete 1 Starter Quest (e.g., create a Goal) and return to `/`.
    2. Click `View Starter Guide` on the progress banner.
  - Expected: Clicking it reopens or expands the Starter Guide so the user can view remaining quests and use their CTA buttons.
  - Fix: Wire up the click handler / toggle state for `View Starter Guide` in `frontend/src/pages/DashboardPage.jsx` or `frontend/src/components/gamification/OnboardingGuide.jsx`.
  - Screenshot: [recording_6.mp4](file:///C:/Users/PC/.gemini/antigravity/brain/822ae2f1-8c94-4a01-a904-448242638ef5/recording_6.mp4)

### Medium

- [x] **T04: Deleting a category has no confirmation popup**
  - Where: `https://masteryos.aminlab.site/categories` — trash icon (`Delete category`)
  - Problem: Clicking delete on a category removes it immediately with no `ConfirmModal`, unlike Goals, Courses, Tasks, and Habits.
  - Steps to reproduce:
    1. Go to `/categories` and create a test category.
    2. Click the trash icon on that category.
  - Expected: A confirmation popup appears asking to confirm before deleting the category.
  - Fix: Wire up the existing `ConfirmModal` component in `frontend/src/pages/CategoriesPage.jsx`.
  - Screenshot: [recording_3.mp4](file:///C:/Users/PC/.gemini/antigravity/brain/a9b4cd38-a807-41d6-91ad-7f125206e002/recording_3.mp4)

- [x] **T05: Dashboard habits badge shows contradictory count and percentage (`1 of 2 Done (100%)`)**
  - Where: `https://masteryos.aminlab.site/` — `Today's Habits & Streaks` widget header badge
  - Problem: The badge uses all habits (including paused ones) as the denominator while the percentage only counts active habits.
  - Steps to reproduce:
    1. Have 1 active habit (completed today) and 1 paused habit.
    2. Open `/` and check the `Today's Habits & Streaks` badge.
  - Expected: Both the count and percentage exclude paused habits (`1 of 1 Done (100%)`).
  - Fix: Replace `habits.length` with the active habits count in `frontend/src/pages/DashboardPage.jsx` around line 568.
  - Screenshot: [recording_2.mp4](file:///C:/Users/PC/.gemini/antigravity/brain/a9b4cd38-a807-41d6-91ad-7f125206e002/recording_2.mp4)

- [x] **T06: `/analytics` counts a task due today as overdue**
  - Where: `https://masteryos.aminlab.site/analytics` — `Overdue Tasks` badge
  - Problem: An unfinished task due today (`2026-12-30`) displays `Due today` on Dashboard and Focus Mode, but `/analytics` shows `Overdue Tasks: 1`.
  - Steps to reproduce:
    1. Create an unfinished task with today's date as the due date.
    2. Open `/analytics` and check the `Overdue Tasks` count.
  - Expected: Tasks due today are not counted as overdue (`Overdue Tasks: 0`).
  - Fix: Compare calendar dates (start of day) rather than raw timestamps in `frontend/src/pages/AnalyticsPage.jsx` line 25, and in `backend/src/models/task.model.js` change line 362 from `due_date < CURRENT_TIMESTAMP` to a date-only comparison (e.g., `due_date::date < CURRENT_DATE`) and line 384 from `new Date(t.due_date) < now` to start-of-day comparison.
  - Screenshot: [recording_2.mp4](file:///C:/Users/PC/.gemini/antigravity/brain/a9b4cd38-a807-41d6-91ad-7f125206e002/recording_2.mp4)

- [x] **T07: Habits page shows a misleading `Up X% vs baseline` badge**
  - Where: `https://masteryos.aminlab.site/habits` — top summary banner
  - Problem: The badge renders `Up {Math.min(periodAchievement.percent, 24)}% vs baseline`, which caps the value at 24% and implies a baseline that doesn't exist. It also shows active-habit stats even when viewing the `Paused` tab.
  - Steps to reproduce:
    1. Open `/habits` with 0 habits (`Up 0% vs baseline`), 1 habit at 29% (`Up 24% vs baseline`), or switch to the `Paused` tab.
  - Expected: Either compare against a real prior period, remove the fake baseline label, and scope the summary banner clearly.
  - Fix: Update the summary badge logic in `frontend/src/pages/HabitsPage.jsx` around line 506.
  - Screenshot: [recording.mp4](file:///C:/Users/PC/.gemini/antigravity/brain/a9b4cd38-a807-41d6-91ad-7f125206e002/recording.mp4)

- [ ] **T08: Default `Not Completed` filter hides today's completed tasks from `COMPLETED Today` Kanban column**
  - Where: `https://masteryos.aminlab.site/tasks` — Kanban board view
  - Problem: The `COMPLETED Today` column always shows `0` / `No tasks in Completed` until the user manually changes the default Status filter from `Not Completed` to `All Statuses`.
  - Steps to reproduce:
    1. Go to `/tasks` in Kanban view (default filter is `Not Completed`).
    2. Create or complete a task today.
  - Expected: Either `COMPLETED Today` ignores the `Not Completed` filter or clearly notes that completed tasks are hidden by the filter.
  - Fix: Adjust Kanban column filtering in `frontend/src/pages/TasksPage.jsx`.
  - Screenshot: [recording.mp4](file:///C:/Users/PC/.gemini/antigravity/brain/a9b4cd38-a807-41d6-91ad-7f125206e002/recording.mp4)

- [x] **T09: Task creation modal validation error can be hidden above the scroll position**
  - Where: `https://masteryos.aminlab.site/tasks` — `Create New Task` modal
  - Problem: If you scroll down to the `Create Task` button and submit with an empty title, `"Task title is required"` appears at the top of the modal, out of view.
  - Steps to reproduce:
    1. Open `Create New Task` modal and scroll to the bottom.
    2. Click `Create Task` with an empty title.
  - Expected: The modal scrolls to the error message or focuses the invalid title input.
  - Fix: Scroll the error banner into view or focus the title input on validation failure in `frontend/src/components/tasks/TaskModal.jsx`.
  - Screenshot: [recording.mp4](file:///C:/Users/PC/.gemini/antigravity/brain/a9b4cd38-a807-41d6-91ad-7f125206e002/recording.mp4)

- [ ] **T27: Starter Quest XP rewards don't match promised `+50 XP each` (`+200 XP` total)**
  - Where: `https://masteryos.aminlab.site/` — OnboardingGuide quest cards & XP bar
  - Problem: Cards promise `Reward: +50 XP` each (`+200 XP` total), but completing them awarded `+25 XP` (Goal), `+40 XP` (Course with 1/4 lessons), `+25 XP` (Task), and `+75 XP` (Habit) = **`165 XP`** total instead of `200 XP`.
  - Steps to reproduce:
    1. Start on a brand-new `0 XP` account and complete each Starter Quest one by one.
    2. Check the XP badge after each item is created.
  - Expected: Either award the promised `+50 XP` per Starter Quest or update the copy to reflect the real per-item XP values.
  - Fix: Align quest reward copy and XP calculation in `frontend/src/components/gamification/OnboardingGuide.jsx` and `frontend/src/services/gamification.js`.
  - Screenshot: [recording_6.mp4](file:///C:/Users/PC/.gemini/antigravity/brain/822ae2f1-8c94-4a01-a904-448242638ef5/recording_6.mp4)

### Low

- [x] **T10: Duplicate `Showing X of Y` counts and stacked Filter/Sort bars**
  - Where: `/goals`, `/courses`, and `/tasks` (List view)
  - Problem: Both the Filters row and Sort row display item counts (taking extra vertical space and duplicating text). `/goals` also prints `1 of 1 goals` (plural).
  - Steps to reproduce: Open `/goals`, `/courses`, or `/tasks` (List view) on desktop.
  - Expected: Show the count once with proper singular/plural wording (`1 goal` vs `2 goals`).
  - Fix: Consolidate duplicate counters in `frontend/src/pages/GoalsPage.jsx`, `frontend/src/pages/CoursesPage.jsx`, and `frontend/src/pages/TasksPage.jsx`.
  - Screenshot: [recording.mp4](file:///C:/Users/PC/.gemini/antigravity/brain/a9b4cd38-a807-41d6-91ad-7f125206e002/recording.mp4)

- [x] **T11: Duplicate `No due date` / `No Due Date` text on Goal cards**
  - Where: `https://masteryos.aminlab.site/goals` — goal card without a due date
  - Problem: Displays both a calendar label `No due date` and an adjacent pill badge `No Due Date`.
  - Steps to reproduce: Create a goal without a due date and view it on `/goals`.
  - Expected: Show the missing due date only once.
  - Fix: Hide one of the two labels when `goal.due_date` is empty in `frontend/src/pages/GoalsPage.jsx`.
  - Screenshot: [recording.mp4](file:///C:/Users/PC/.gemini/antigravity/brain/a9b4cd38-a807-41d6-91ad-7f125206e002/recording.mp4)

- [x] **T12: Dashboard `TOTAL TASKS` subtitle misleading & minor 375px text truncation**
  - Where: `https://masteryos.aminlab.site/` — KPI cards & mobile hero
  - Problem: `TOTAL TASKS` displays subtitle `Active items` even though it counts completed tasks. At `375px`, the hero heading truncates to `Mastery Execution Dashbo...`, `COMPLETION RA...` truncates, and the `1 of 2 Done (100%)` pill wraps onto 2 lines.
  - Steps to reproduce: Open `/` with completed tasks, then resize to `375×812`.
  - Expected: Change subtitle to `All tasks` (or count active items only) and tighten mobile font/padding slightly so labels fit cleanly.
  - Fix: Update line 438 and mobile spacing classes in `frontend/src/pages/DashboardPage.jsx`.
  - Screenshot: [recording_2.mp4](file:///C:/Users/PC/.gemini/antigravity/brain/a9b4cd38-a807-41d6-91ad-7f125206e002/recording_2.mp4)

- [x] **T13: `/tasks` List view count denominator uses filtered count instead of total**
  - Where: `https://masteryos.aminlab.site/tasks` — List view counter
  - Problem: Displays `Showing 0 of 0 tasks` when searching for no matches and `Showing 2 of 2 tasks` with `Not Completed` filter active (when there are 3 total tasks).
  - Steps to reproduce: Open `/tasks` in List view with 3 tasks and apply a filter or search.
  - Expected: Show `Showing 0 of 3 tasks` and `Showing 2 of 3 tasks`.
  - Fix: Use `tasks.length` as the denominator in `frontend/src/pages/TasksPage.jsx` line 636.
  - Screenshot: [recording_2.mp4](file:///C:/Users/PC/.gemini/antigravity/brain/a9b4cd38-a807-41d6-91ad-7f125206e002/recording_2.mp4)

- [x] **T14: Minor copy & pluralization nits on `/focus`**
  - Where: `https://masteryos.aminlab.site/focus`
  - Problem: At exact `50%`, the message says `"Over halfway through today’s checklist!"`. Filter count always says `items` (e.g., `Showing 1 items`).
  - Steps to reproduce: Complete 2 of 4 items on `/focus`, or filter down to 1 item.
  - Expected: Say `"Halfway through..."` at 50% (or use `> 50`), and pluralize `item` / `items`.
  - Fix: Update lines 366–367 and 434 in `frontend/src/pages/FocusPage.jsx`.
  - Screenshot: [recording_2.mp4](file:///C:/Users/PC/.gemini/antigravity/brain/a9b4cd38-a807-41d6-91ad-7f125206e002/recording_2.mp4)

- [x] **T15: Raw enum strings shown in `/tasks` labels and tooltips**
  - Where: `https://masteryos.aminlab.site/tasks`
  - Problem: Kanban button tooltips say `Advance to IN_PROGRESS` / `Advance to TODO`, and List view shows `TODO`, `IN PROGRESS`, `COMPLETED` in uppercase enum style.
  - Steps to reproduce: Hover the advance button on a Kanban card or switch to List view.
  - Expected: Human-friendly labels (`In Progress`, `To Do`, `Completed`).
  - Fix: Map status keys to display labels in `frontend/src/components/tasks/TaskCard.jsx` line 205 and `frontend/src/pages/TasksPage.jsx`.
  - Screenshot: [recording.mp4](file:///C:/Users/PC/.gemini/antigravity/brain/a9b4cd38-a807-41d6-91ad-7f125206e002/recording.mp4)

- [x] **T16: Color picker swatches lack accessible names in Goal and Habit modals**
  - Where: `/goals` (`Badge Accent Color`) and `/habits` (`Theme Accent`) modals
  - Problem: Circular color buttons have no `aria-label` or `title` attributes (unlike `/categories`).
  - Steps to reproduce: Inspect the color buttons in either modal with a screen reader or DevTools accessibility tree.
  - Expected: Each swatch has a descriptive `aria-label` / `title` (color name or hex).
  - Fix: Add `aria-label` and `title` in `frontend/src/components/goals/GoalModal.jsx` and `frontend/src/components/habits/HabitModal.jsx`.
  - Screenshot: [recording.mp4](file:///C:/Users/PC/.gemini/antigravity/brain/a9b4cd38-a807-41d6-91ad-7f125206e002/recording.mp4)

- [x] **T17: Level Up modal copy always says "By completing tasks"**
  - Where: `LevelUpModal` popup
  - Problem: Even when leveling up from completing a Course, the modal says `"By completing tasks, you earned XP..."`.
  - Steps to reproduce: Level up by creating a completed course.
  - Expected: Neutral copy like `"By completing tasks, goals, courses, and habits, you earned XP..."`.
  - Fix: Update copy in `frontend/src/components/gamification/LevelUpModal.jsx` line 74.
  - Screenshot: [recording.mp4](file:///C:/Users/PC/.gemini/antigravity/brain/a9b4cd38-a807-41d6-91ad-7f125206e002/recording.mp4)

- [x] **T18: Minor copy difference between Habit delete confirmations**
  - Where: `/habits` page vs Edit Habit modal
  - Problem: Page delete confirmation says `"streak history"`, while the modal delete confirmation says `"streak logs"`.
  - Steps to reproduce: Click Delete on a habit from the page, then open Edit and click Delete Habit.
  - Expected: Identical wording in both places.
  - Fix: Align copy in `frontend/src/pages/HabitsPage.jsx` and `frontend/src/components/habits/HabitModal.jsx`.
  - Screenshot: [recording_3.mp4](file:///C:/Users/PC/.gemini/antigravity/brain/a9b4cd38-a807-41d6-91ad-7f125206e002/recording_3.mp4)

- [x] **T19: Sidebar shows a slight scrollbar clipping the bottom profile card; Equipped Title vs Level Tier can confuse users**
  - Where: Sidebar across all protected pages
  - Problem: At standard laptop height, a vertical scrollbar appears in the sidebar and slightly clips the profile card. Also, Navbar/Sidebar show `Lv.3 Practitioner` (Equipped Title) while the Level Up modal shows `Level 3 "High-Impact Operator"` (Level Tier), which can look like a mismatch until users inspect `/settings`.
  - Steps to reproduce: View the sidebar on a standard desktop viewport and compare with the Level Up modal.
  - Expected: Slightly tighter sidebar vertical padding so it fits without scrolling on 768px–900px heights, and clearer distinction between Level Tier and Equipped Title.
  - Fix: Tighten spacing in `frontend/src/components/layout/Sidebar.jsx`.
  - Screenshot: [recording.mp4](file:///C:/Users/PC/.gemini/antigravity/brain/a9b4cd38-a807-41d6-91ad-7f125206e002/recording.mp4)

- [x] **T20: Auth forms (`/login`, `/register`) missing `htmlFor`/`id`, `name`, and `autocomplete` attributes**
  - Where: `https://masteryos.aminlab.site/login` and `/register`
  - Problem: DevTools logs 6 accessibility/autofill warnings: labels aren't linked to inputs, fields lack `id`/`name`, and password inputs lack `autocomplete` (`current-password` / `new-password`).
  - Steps to reproduce: Open `/login` or `/register` and check DevTools Issues panel.
  - Expected: Clean DevTools Issues panel with proper label associations and autofill support.
  - Fix: Support `id`/`name`/`autoComplete` forwarding and `htmlFor={id}` in `frontend/src/components/ui/Input.jsx`, and pass them from `LoginPage.jsx` and `RegisterPage.jsx`.
  - Screenshot: [recording_3.mp4](file:///C:/Users/PC/.gemini/antigravity/brain/a9b4cd38-a807-41d6-91ad-7f125206e002/recording_3.mp4)

- [x] **T21: 404 page nests `<button>` inside `<a>`**
  - Where: Any invalid URL (e.g., `/nonexistent-page-xyz`)
  - Problem: `<Link>` wraps `<Button>`, producing invalid nested interactive HTML (`<a><button>...</button></a>`).
  - Steps to reproduce: Navigate to `/nonexistent-page-xyz` and inspect the CTA buttons.
  - Expected: Style the `<Link>` directly or use `onClick={() => navigate(...)}` on `<Button>`.
  - Fix: Update `frontend/src/pages/NotFoundPage.jsx`.
  - Screenshot: [recording_2.mp4](file:///C:/Users/PC/.gemini/antigravity/brain/a9b4cd38-a807-41d6-91ad-7f125206e002/recording_2.mp4)

- [ ] **T22: Duplicate security headers & localhost CSP entries on production API responses**
  - Where: `POST https://masteryos.aminlab.site/api/auth/login` (response headers)
  - Problem: `content-security-policy`, `referrer-policy`, `x-content-type-options`, and `x-frame-options` are each sent twice. The second `content-security-policy` header on production includes `http://localhost:5000 http://127.0.0.1:5000` in `connect-src` and `'unsafe-inline'` in `script-src`.
  - Steps to reproduce: Submit a login request on `/login` and inspect the response headers in DevTools Network tab.
  - Expected: Each security header is sent once, without localhost origins in production CSP.
  - Fix: Deduplicate security headers between backend middleware and reverse proxy (unverified which proxy sets them), and remove localhost origins from the production CSP config.
  - Screenshot: [recording_4.mp4](file:///C:/Users/PC/.gemini/antigravity/brain/822ae2f1-8c94-4a01-a904-448242638ef5/recording_4.mp4)

- [x] **T23: `/settings` form fields missing `htmlFor`/`id`, `name`, and `autocomplete` attributes**
  - Where: `https://masteryos.aminlab.site/settings` — Profile & Change Password forms
  - Problem: DevTools reports 6 unassociated labels, 5 fields missing `id`/`name`, and missing `autocomplete` (`current-password` / `new-password`) on password inputs.
  - Steps to reproduce: Open `/settings` and check the DevTools Issues panel.
  - Expected: Clean DevTools Issues panel with accessible label associations and autofill support.
  - Fix: Forward `id`, `name`, and `autoComplete` props with `htmlFor={id}` in `frontend/src/components/ui/Input.jsx` and pass them from `frontend/src/pages/SettingsPage.jsx`.
  - Screenshot: [recording_5.mp4](file:///C:/Users/PC/.gemini/antigravity/brain/822ae2f1-8c94-4a01-a904-448242638ef5/recording_5.mp4)

- [x] **T24: Avatar upload UI does not state a max file size limit**
  - Where: `https://masteryos.aminlab.site/settings` — Avatar upload control
  - Problem: Shows `"PNG, JPG, WebP"` with `accept="image/*"` but omits the maximum file size (unlike `/courses` cover upload, which states `"under 5MB"`).
  - Steps to reproduce: Open `/settings` and inspect the avatar upload helper text.
  - Expected: Display the max allowed file size clearly so users don't hit an unexpected `413` error.
  - Fix: Add max size helper text in `frontend/src/pages/SettingsPage.jsx`.
  - Screenshot: [recording_5.mp4](file:///C:/Users/PC/.gemini/antigravity/brain/822ae2f1-8c94-4a01-a904-448242638ef5/recording_5.mp4)

- [x] **T25: OnboardingGuide has no option to skip/dismiss to preview the Dashboard**
  - Where: `https://masteryos.aminlab.site/` — brand-new account view (0 items)
  - Problem: Users can collapse `"How MasteryOS Works"`, but cannot dismiss or skip the OnboardingGuide to preview the main Dashboard without creating at least one Goal, Course, Task, or Habit.
  - Steps to reproduce: Log in with a brand-new account with 0 items and look for a skip/dismiss control on `/`.
  - Expected: Provide a subtle `"Skip for now"` / `"Go to Dashboard"` option.
  - Fix: Add a dismiss/explore workspace button (or surface the existing one if gated) in `frontend/src/components/gamification/OnboardingGuide.jsx`.
  - Screenshot: [recording_5.mp4](file:///C:/Users/PC/.gemini/antigravity/brain/822ae2f1-8c94-4a01-a904-448242638ef5/recording_5.mp4)

- [ ] **T28: No completion feedback when finishing all 4/4 Starter Quests**
  - Where: `https://masteryos.aminlab.site/` — `STARTER QUESTS IN PROGRESS` banner
  - Problem: After creating the 4th quest item (Habit), the banner disappears silently with no confirmation toast, summary, or celebration.
  - Steps to reproduce: Complete all 4 Starter Quests and return to `/`.
  - Expected: Show a brief completion confirmation recognizing all 4 quests are done.
  - Fix: Add a one-time completion banner/toast when `completedQuests === 4` in `frontend/src/pages/DashboardPage.jsx`.
  - Screenshot: [recording_6.mp4](file:///C:/Users/PC/.gemini/antigravity/brain/822ae2f1-8c94-4a01-a904-448242638ef5/recording_6.mp4)

- [x] **T29: Edit Goal & Edit Course modals say `1 tasks selected`**
  - Where: `/goals` (`Edit Goal` modal) and `/courses` (`Edit Course` modal)
  - Problem: Task selection counter always uses plural `tasks` (`1 tasks selected`).
  - Steps to reproduce: Edit a Goal or Course with exactly 1 linked task.
  - Expected: Display `1 task selected` when count is 1.
  - Fix: Pluralize in `frontend/src/components/goals/GoalModal.jsx` and `frontend/src/components/courses/CourseModal.jsx`.
  - Screenshot: [recording_6.mp4](file:///C:/Users/PC/.gemini/antigravity/brain/822ae2f1-8c94-4a01-a904-448242638ef5/recording_6.mp4)

- [ ] **T30: Replace raw system UI emojis with `lucide-react` icons (keep emojis only for Goal/Habit user pickers)**
  - Where: `SettingsPage.jsx` (`DASHBOARD_WIDGET_META` and sound preview buttons), `HabitModal.jsx` (time-of-day pills), and `gamification.js` (level/badge icons)
  - Problem: Raw OS emojis render inconsistently across platforms, don't adapt cleanly to dark/light mode, and clash with vector line icons used in the rest of the UI.
  - Steps to reproduce: Inspect Settings widget toggles/sound previews, Habit time-of-day selector, and Level badges on Windows/macOS/mobile.
  - Expected: Consistent `lucide-react` vector icons for all system UI chrome (e.g., `BarChart3`, `Flame`, `Zap`, `Calendar`, `GraduationCap`, `Target`, `Sun`, `Sunrise`, `CloudSun`, `Moon`), while keeping emojis only for user-selectable Goal and Habit icons (no DB migration needed).
  - Fix: Swap system UI emojis for Lucide components in `frontend/src/pages/SettingsPage.jsx`, `frontend/src/components/habits/HabitModal.jsx`, and `frontend/src/services/gamification.js` (with matching rendering in consuming components).
  - Screenshot: Codebase audit (no individual screenshot captured).

- [x] **T31: Create a central icon config & standardize icon sizes and `strokeWidth`**
  - Where: All pages & components under `frontend/src/`
  - Problem: Action icons vary in size (`Edit2`/`Trash2` use `12`, `13`, `14`, `16`; `Plus` uses `14`, `15` with custom `strokeWidth={2.5}`, `16`; `CheckCircle2` uses `14`, `15`, `17`, `22`). Goal and Habit modals also duplicate overlapping emoji lists.
  - Steps to reproduce: Compare icon sizes across `CoursesPage.jsx`, `HabitsPage.jsx`, `GoalsPage.jsx`, and `CategoriesPage.jsx`.
  - Expected: One shared scale (`xs: 12`, `sm: 14`, `md: 16`, `lg: 18`, `xl: 22`), default `strokeWidth={2}` (allowing `2.5–3` only inside filled circular checkboxes), and shared entity/picker icon definitions.
  - Fix: Create `frontend/src/constants/icons.js` exporting `ICON_SIZE`, standard entity icon mappings, and shared picker emoji presets used by `GoalModal.jsx` and `HabitModal.jsx`.
  - Screenshot: Codebase audit (no individual screenshot captured).

- [x] **T32: Replace inline SVG spinner in `Button.jsx` with Lucide `Loader2`**
  - Where: `frontend/src/components/ui/Button.jsx` (line 40)
  - Problem: Loading buttons render a hand-coded `<svg>` spinner (`strokeWidth="4"`) instead of a matching `lucide-react` icon.
  - Steps to reproduce: Inspect the loading state inside `Button.jsx`.
  - Expected: Use `<Loader2 size={16} className="animate-spin" />` to match the rest of the icon system.
  - Fix: Update `frontend/src/components/ui/Button.jsx`.
  - Screenshot: Codebase audit (no individual screenshot captured).

- [x] **T33: Unify Edit/Delete actions with a reusable `<IconActionButton />` component**
  - Where: `GoalsPage.jsx`, `CoursesPage.jsx`, `TasksPage.jsx` (List view uses text `Edit`/`Delete` links), `HabitsPage.jsx`, and `CategoriesPage.jsx`
  - Problem: Edit and Delete actions differ in presentation (icon buttons vs text links), icon sizes, hover states, and accessibility labels across pages.
  - Steps to reproduce: Compare row/card actions across `/tasks` (List view), `/goals`, `/courses`, `/habits`, and `/categories`.
  - Expected: Identical icon action button styling, size (`14px`), hover feedback, `title`, and `aria-label` across every list/card.
  - Fix: Add a small reusable button component (e.g., `frontend/src/components/ui/IconActionButton.jsx`) and use it across the 5 pages.
  - Screenshot: Codebase audit (no individual screenshot captured).

- [x] **T34: Standardize semantic status & empty-state icons**
  - Where: `GoalsPage.jsx` (line 858) and status badges/alerts across pages
  - Problem: `AlertCircle` is used for both form errors (Login/Register/Settings) and the empty assigned-tasks state in `GoalsPage.jsx`, while `AlertTriangle` is shared between Urgent KPI cards and overdue pills.
  - Steps to reproduce: Expand a goal with no tasks on `/goals` and compare its icon to form error banners.
  - Expected: Form/API errors use `AlertCircle`, warnings/urgent/delete confirmations use `AlertTriangle`, and empty states use the domain icon (`Target`, `BookOpen`, `CheckSquare`, `Flame`).
  - Fix: Swap empty-state `AlertCircle` in `frontend/src/pages/GoalsPage.jsx` for `Target` or `CheckSquare`.
  - Screenshot: Codebase audit (no individual screenshot captured).

---

## 4. Improvement Ideas (not bugs)

- **Add Edit for Categories (`/categories`):** Currently categories can only be created or deleted; adding inline rename / color editing would prevent having to delete and recreate a category (and re-link tasks).
- **Add a Habits tab to Settings `Mastery Tracks` (`/settings`):** Only `Tasks`, `Goals`, and `Courses` tracks are shown.
- **Unify Filter & Sort rows on `/goals`, `/courses`, and `/tasks`:** Merging the two stacked bars into a single toolbar on desktop would give more vertical room for content above the fold.
- **Focus Mode `PENDING` / `DONE` quick filter:** Adding a toggle to hide completed items in Focus Mode would make long daily checklists easier to scan.
- **Highlight the current user's equipped title vs. level tier tooltip** in the Navbar XP badge so new users immediately understand the two concepts.
- **Icon strategy decision (recommended):** Use `lucide-react` everywhere for system/UI chrome (T30–T34) and keep emojis **only** for user-selectable Goal and Habit icons. This gives full visual consistency across platforms without requiring a database migration for existing emoji values.

---

## 5. What Couldn't Be Tested (and Why)

- **File uploads (course certificates / avatars):** UI controls inspected (`accept="image/*"` on Settings avatar, `accept=".json,application/json"` on Backup Import); actual file upload skipped to avoid uploading arbitrary files to live backend storage.
- **Data Import & Reset Data (`/settings`):** Export JSON was tested and worked cleanly. Import and Reset Data were skipped because Reset Data is destructive/irreversible (rules forbid irreversible actions) and importing would add external test data.
- **Change Password / Change Email / Account Deletion (`/settings`):** Explicitly out of scope per instructions.
- **Slow network / offline error recovery:** Not simulated via throttling in this session.
- **Multi-day streak rollover across midnight:** Could not fast-forward server/browser clock; tested multi-day toggling within the current week instead.
