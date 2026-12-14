---
name: list-page
description: Use when building or changing a paginated list page (records with search, filters, sort and pages) on the client, or a list endpoint behind it.
---

# A list page

The contract: root `CLAUDE.md`, "Lists and pagination". The recipe: `client/README.md`, "Lists with pagination"
(server: `server/README.md`, "Lists and pagination").

1. **Server:** `validateQuery(paginationQuery({ sort, defaultSort }))`, `paginate(...)` in the repository, `sort` only on
   indexed fields; `search` trimmed; filters as query parameters (`status`, ...). Never all documents.
2. **Address:** page, search, sort and filters live in the URL through `useListParams`; the search box uses
   `useSearchBox` (debounced, follows Back). A new search, sort or filter goes back to page 1.
3. **Query:** a hook keyed by every parameter (`queryKeys.<feature>.list(params)`) with
   `placeholderData: keepPreviousData`.
4. **Page:** `PageHeader` with its action; the toolbar from `styles/listPage.module.css` (search, then the filters
   inside `FilterPanel` with a `count` of the ones set, so phones get a "Filters" button); `Table` with a `label`
   (cards on phones: the first column is the card's title, then status and actions); `PaginationHandler`.
5. **Every state:** `Skeleton` on the first load, the table dimmed (`loading={isPlaceholderData}`) for the next page, an
   empty message naming the search, an `Alert` with a retry on errors.
6. **Tests:** unit for the page with MSW (search, filter, page, empty, error); E2E flow (filters through
   `openFilters(page)`, picks through `choose()`); the page in `e2e/pages.js` and its screenshots.
