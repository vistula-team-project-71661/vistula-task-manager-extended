# Advanced Task Manager and Team Collaboration

**Student:** Denys Rybka (71661)  
**Course:** Vistula Team Project IT

- [GitHub Pages application](https://vistula-team-project-71661.github.io/vistula-task-manager-extended/)
- [Application metadata (info.json)](https://vistula-team-project-71661.github.io/vistula-task-manager-extended/info.json)
- [Task statistics](https://vistula-team-project-71661.github.io/vistula-task-manager-extended/statistics.html)

The app lists, creates, edits, completes, reopens and deletes tasks. Users can create categories, assign and change a task's category, and combine category and completion filters. The browser uses the Supabase REST API directly.

## Database

Run [database.sql](database.sql) in the course demo project. The new tables use the `extended_` prefix to keep this assignment isolated from the original application.

| Table | Columns |
| --- | --- |
| `extended_categories` | `id BIGINT` identity primary key, `name TEXT` required and unique |
| `extended_tasks` | `id BIGINT` identity primary key, required `title TEXT`, optional `description TEXT`, `completed BOOLEAN DEFAULT false`, required `category_id BIGINT` |

`extended_tasks.category_id` references `extended_categories.id`. A task belongs to exactly one category. A category can have zero or more tasks. The SQL seeds University, Work and Personal. It enables row-level security and grants the anonymous API role only the operations needed for this shared public demo. Use fictional task data.

## REST examples

Use the project URL and public publishable key from [config.json](config.json). Requests are relative to `/rest/v1` and include the `apikey` header. JSON writes also send `Content-Type: application/json` and `Prefer: return=representation`. Replace `CATEGORY_ID` and `TASK_ID` with IDs returned by the API.

| Method | Path and query | JSON body |
| --- | --- | --- |
| GET | `/extended_categories?select=*` | |
| POST | `/extended_categories` | `{"name":"Errands"}` |
| GET | `/extended_tasks?select=*,categories:extended_categories(name)` | |
| GET | `/extended_tasks?category_id=eq.CATEGORY_ID` | |
| GET | `/extended_tasks?completed=eq.false` | |
| GET | `/extended_tasks?category_id=eq.CATEGORY_ID&completed=eq.false` | |
| POST | `/extended_tasks` | `{"title":"Prepare worksheet","category_id":CATEGORY_ID}` |
| PATCH | `/extended_tasks?id=eq.TASK_ID` | `{"category_id":CATEGORY_ID,"completed":true}` |
| DELETE | `/extended_tasks?id=eq.TASK_ID` | |

## Run and verify

- Locally, run `python -m http.server 8000` from the repository root and open http://localhost:8000/.
- On GitHub, publish branch `main` and folder `/(root)` in Settings → Pages.
- On the deployed site, add a category and a task, refresh, then edit its category and toggle its status. Combine both filters and check that the task appears only when it matches. Delete the test task and refresh again.
- After the incoming PR is merged, open Statistics and click **Refresh Statistics** after a task change. Verify the total, completed and incomplete counts, completion percentage, and counts per category.

## Team pull requests

- [Incoming statistics PR #1 by Kateryna Kalyna (72354)](https://github.com/vistula-team-project-71661/vistula-task-manager-extended/pull/1) — approved and merged.
- [Outgoing statistics PR #1 by Denys Rybka (71661)](https://github.com/vistula-team-project-72354/vistula-task-manager-extended/pull/1) — open for the partner's review.
