/* Statistics page for the extended task manager
 * Contributed by Kateryna Kalyna, Vistula student ID 72354
 *
 * Reads through the shared window.TaskData interface in api.js, so this page
 * works unchanged in either team repository and uses whichever Supabase
 * project is named in that repository's config.json.
 */
'use strict';

(() => {
  const byId = (id) => document.getElementById(id);

  const status = byId('status-message');
  const totals = byId('totals');
  const rows = byId('category-rows');
  const totalRow = byId('category-total');
  const refreshButton = byId('refresh-statistics');

  let busy = false;

  function message(text, kind = 'success') {
    status.textContent = text;
    status.dataset.kind = kind;
    status.setAttribute('role', kind === 'error' ? 'alert' : 'status');
  }

  function placeholder(text) {
    const row = document.createElement('tr');
    const cell = document.createElement('td');
    cell.colSpan = 3;
    cell.className = 'muted';
    cell.textContent = text;
    row.append(cell);
    rows.replaceChildren(row);
    totalRow.hidden = true;
  }

  function renderTotals(total, completed, incomplete, percentage) {
    byId('total-tasks').textContent = total;
    byId('completed-tasks').textContent = completed;
    byId('incomplete-tasks').textContent = incomplete;
    byId('completed-percentage').textContent = percentage;
  }

  function renderCategories(categories, tasks) {
    // Start every category at zero, so a category with no tasks still gets a
    // row. Counting from the category list rather than from the tasks is what
    // keeps those empty categories visible.
    const counts = new Map(categories.map((category) => [
      String(category.id),
      { name: category.name, tasks: 0, completed: 0 }
    ]));

    for (const task of tasks) {
      const key = String(task.category_id);
      let entry = counts.get(key);
      if (!entry) {
        // The foreign key makes this unreachable in a healthy database; keep
        // the task visible in the totals rather than silently dropping it.
        entry = { name: task.categories?.name || `Category #${key}`, tasks: 0, completed: 0 };
        counts.set(key, entry);
      }
      entry.tasks += 1;
      if (task.completed) entry.completed += 1;
    }

    if (counts.size === 0) {
      placeholder('No categories yet. Add one on the tasks page.');
      return;
    }

    const fragment = document.createDocumentFragment();
    for (const entry of counts.values()) {
      const row = document.createElement('tr');
      if (entry.tasks === 0) row.className = 'is-empty';

      const name = document.createElement('th');
      name.scope = 'row';
      name.textContent = entry.name;

      const completed = document.createElement('td');
      completed.textContent = String(entry.completed);

      const count = document.createElement('td');
      count.textContent = String(entry.tasks);

      row.append(name, completed, count);
      fragment.append(row);
    }
    rows.replaceChildren(fragment);

    byId('category-total-completed').textContent = String(tasks.filter((task) => task.completed).length);
    byId('category-total-tasks').textContent = String(tasks.length);
    totalRow.hidden = false;
  }

  async function loadStatistics() {
    if (busy) return;
    busy = true;
    refreshButton.disabled = true;
    totals.setAttribute('aria-busy', 'true');
    message('Loading statistics\u2026');

    try {
      // Every click goes back to the REST API, so the numbers are never stale.
      const [categories, tasks] = await Promise.all([
        window.TaskData.categories(),
        window.TaskData.tasks()
      ]);

      const total = tasks.length;
      const completed = tasks.filter((task) => task.completed).length;
      const incomplete = total - completed;
      const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);

      renderTotals(String(total), String(completed), String(incomplete), `${percentage}%`);
      renderCategories(categories, tasks);

      message(total === 0
        ? `No tasks yet, across ${categories.length} ${categories.length === 1 ? 'category' : 'categories'}.`
        : `${completed} of ${total} ${total === 1 ? 'task' : 'tasks'} completed (${percentage}%) across ${categories.length} ${categories.length === 1 ? 'category' : 'categories'}.`);
    } catch (error) {
      renderTotals('\u2013', '\u2013', '\u2013', '\u2013');
      byId('completed-percentage').textContent = '\u2013';
      placeholder('Statistics are unavailable.');
      message(error.message, 'error');
    } finally {
      busy = false;
      refreshButton.disabled = false;
      totals.setAttribute('aria-busy', 'false');
    }
  }

  refreshButton.addEventListener('click', loadStatistics);
  loadStatistics();
})();
