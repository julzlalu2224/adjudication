# Adjudication Services UI Redesign Prompt

We already have a working Adjudication Services application.

The backend, auth, roles, case CRUD, document upload/download, workflow, policies, and portals are already working.

Do **not** change backend logic.
Do **not** change database schema.
Do **not** break routes, auth, API calls, roles, or security.
This task is **frontend UI/UX redesign only**.

Use the **Taste Skill** design guidance to improve visual quality and avoid generic AI-generated UI.

---

## Main Goal

Redesign the current UI so Adjudication Services looks like a **premium modern legal SaaS platform**.

The current implementation is functional but visually too plain. It looks like a wireframe/admin skeleton with too much black background and harsh white borders.

I want the platform to feel:

* premium
* modern
* calm
* trustworthy
* professional
* clean
* visually appealing
* not boring
* not like a generic admin template
* not like an old legal website

Design inspiration:

* Linear
* Stripe Dashboard
* Vercel
* Clerk
* Notion
* Raycast

---

## Important Theme Direction

**Light mode must be the main/default theme.**

Dark mode should still exist, but the primary design should be optimized for light mode first.

When someone opens the public website or portal, the default visual impression should be:

* clean white/light background
* elegant cards
* strong typography
* soft borders
* subtle shadows
* professional legal SaaS feel

Dark mode should be polished too, but secondary.

---

## Design System Direction

Use a monochrome black/white/neutral design system.

### Light Mode Main Theme

Use this as the primary theme:

```txt
background: #FAFAFA
surface: #FFFFFF
panel: #F4F4F5
elevated: #FFFFFF
border: #E4E4E7
soft border: rgba(9,9,11,0.08)
text: #09090B
muted text: #71717A
subtle text: #A1A1AA
```

### Dark Mode Secondary Theme

```txt
background: #09090B
surface: #111113
panel: #18181B
elevated: #1F1F23
border: rgba(255,255,255,0.08)
soft border: rgba(255,255,255,0.05)
text: #FAFAFA
muted text: #A1A1AA
```

Use subtle status colours only:

* blue = active / in progress
* amber = deadline / warning
* green = completed / success
* red = overdue / critical
* purple = use sparingly only

Avoid excessive gradients.
Use subtle gradients only where they improve depth.

---

## Current UI Problems To Fix

The current UI has these issues:

* too much plain black background
* harsh white outlines everywhere
* dashboard feels empty
* public homepage feels unfinished
* cards look like boxes
* typography hierarchy is weak
* sidebar feels basic
* activity feed looks raw
* buttons look too plain
* tables/lists lack polish
* case detail page does not feel like a premium product
* workflow timeline is not visually impressive enough
* light mode is not treated as the main theme

Fix these without breaking functionality.

---

## Public Website Redesign

Redesign the public marketing site first.

Routes:

* /
* /services
* /about
* /pricing
* /resources
* /contact

The homepage should have a strong first impression.

Improve:

* header/navigation
* hero section
* CTA buttons
* trust indicators
* process section
* service cards
* stat cards
* contact CTA
* footer

Add tasteful visual depth:

* subtle grid
* soft radial background
* layered cards
* mock portal preview
* timeline/process preview
* clean section spacing

Avoid cheesy legal images, stock photo vibes, or courtroom cliché.

The messaging should feel like:

> Construction adjudication, managed clearly from notice to decision.

Do not use overly casual copy like “without the drama” unless it fits the final design. Prefer professional confidence.

---

## Admin Portal Redesign

Improve:

* admin sidebar
* topbar
* dashboard cards
* recent activity
* upcoming deadlines
* cases list
* clients list
* documents list
* users list
* settings layout
* case detail page
* tabs
* workflow timeline

The admin portal should feel like a serious operational dashboard for managing adjudication cases.

Use:

* better page headers
* breadcrumbs where useful
* cleaner stat cards
* soft shadows
* rounded cards
* modern empty states
* proper spacing
* better hover states
* status badges
* improved icon containers

---

## Client Portal Redesign

Client portal should feel simpler and calmer than admin.

Improve:

* client dashboard
* case cards
* required actions
* upcoming deadlines
* recent documents
* case progress
* case detail page

Client users should immediately understand:

* what case they are involved in
* what stage it is at
* what deadlines are coming
* what action they need to take
* what documents are available

---

## Sidebar Requirements

Make the sidebar feel premium and intentional.

Improve:

* logo block
* spacing
* nav active state
* nav hover state
* icons alignment
* bottom user profile
* logout button
* overall visual balance

Do not make it too wide.
Do not make it feel like a default template.

---

## Cards

Replace harsh outlined boxes with modern cards.

Use:

* rounded-2xl
* soft border
* subtle shadow
* comfortable padding
* hover state
* better text hierarchy
* icon containers
* optional subtle background gradient

Example direction:

```txt
bg-white
border border-zinc-200/70
shadow-sm
rounded-2xl
dark:bg-zinc-900/80
dark:border-white/10
```

---

## Buttons

Create/standardize button styles:

* primary
* secondary
* ghost
* outline
* danger
* icon

Buttons should have:

* rounded-xl
* good height
* clear hover state
* focus state
* disabled state
* consistent spacing

---

## Typography

Improve hierarchy:

* homepage hero should look premium
* page titles should be strong
* section titles should be clear
* metadata should be muted
* dashboard numbers should look intentional
* table/list text should be readable

Use Inter or existing font setup.

Avoid huge text that feels clumsy.
Avoid tiny text that looks unfinished.

---

## Workflow Timeline

This is one of the most important product visuals.

Make the adjudication workflow timeline look impressive and clear.

It should show:

* completed stages
* current stage
* upcoming stages
* overdue stages
* deadlines
* responsible party
* completion date
* admin actions where available

Use a polished visual style:

* vertical timeline or horizontal process strip
* stage cards
* status badges
* deadline chips
* connecting line
* current-stage emphasis

This should be one of the strongest UI pieces in the app.

---

## Activity Feed

Improve activity feed design.

Use:

* avatar/initials circle
* action title
* actor name
* timestamp
* subtle vertical timeline or grouped list
* cleaner spacing
* muted metadata
* proper empty state

It should not look like raw logs.

---

## Tables and Lists

Improve all major lists:

* cases
* clients
* documents
* users

Use:

* rounded container
* soft table header
* hover rows
* status badges
* cleaner actions
* better spacing
* search/filter area if already available
* good empty states

Do not overbuild new filtering features unless already present.

---

## Implementation Rules

Strict rules:

* Do not modify backend unless absolutely necessary.
* Do not change API response shapes.
* Do not change auth logic.
* Do not change role logic.
* Do not break document upload/download.
* Do not break case CRUD.
* Do not break client isolation.
* Preserve all working features.
* Keep light/dark mode working.
* Make light mode the default and best-looking theme.
* Use reusable components.
* Avoid one-off styling everywhere.
* Keep code maintainable.
* Do not overengineer.

---

## Suggested Implementation Order

1. Inspect current frontend structure.
2. Identify shared layout and UI components.
3. Improve global theme tokens and Tailwind classes.
4. Redesign public layout/header/homepage.
5. Redesign shared cards/buttons/badges.
6. Redesign admin shell/sidebar/topbar.
7. Redesign admin dashboard.
8. Redesign case lists and client lists.
9. Redesign case detail page and workflow timeline.
10. Redesign client portal dashboard.
11. Test light mode and dark mode.
12. Verify all existing functionality still works.

---

## Deliverables

After implementation, provide:

1. Summary of UI changes made.
2. List of files changed.
3. Confirmation that backend was not changed.
4. Confirmation that auth/routes/roles still work.
5. Confirmation that light mode is the default/main theme.
6. Any remaining UI polish recommendations.

Start by inspecting the current frontend and creating a short redesign plan, then implement.
