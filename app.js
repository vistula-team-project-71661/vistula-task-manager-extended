'use strict';

const byId = id => document.getElementById(id);
const form = byId('task-form');
const categoryForm = byId('category-form');
const category = byId('task-category');
const categoryFilter = byId('category-filter');
const statusFilter = byId('status-filter');
const list = byId('task-list');
const title = byId('task-title');
const description = byId('task-description');
let tasks = [];
let editing = null;
let busy = false;
let ready = false;

function message(text, kind = 'success') {
  const status = byId('status-message');
  status.textContent = text;
  status.dataset.kind = kind;
}

function setBusy(value) {
  busy = value;
  byId('task-fields').disabled = value || !ready || !category.options.length;
  byId('category-fields').disabled = value || !ready;
  byId('refresh-tasks').disabled = value;
  categoryFilter.disabled = statusFilter.disabled = value || !ready;
  list.setAttribute('aria-busy', String(value));
  list.querySelectorAll('button').forEach(button => { button.disabled = value; });
}

async function run(action) {
  if (busy) return;
  setBusy(true);
  try {
    await action();
  } catch (error) {
    message(error.message, 'error');
  } finally {
    setBusy(false);
  }
}

function updateOptions(select, categories, includeAll) {
  const active = select.value;
  select.replaceChildren();
  if (includeAll) select.add(new Option('All categories', ''));
  for (const item of categories) select.add(new Option(item.name, String(item.id)));
  if ([...select.options].some(option => option.value === active)) select.value = active;
}

async function loadCategories() {
  const categories = await TaskData.categories();
  updateOptions(category, categories, false);
  updateOptions(categoryFilter, categories, true);
}

function render() {
  const fragment = document.createDocumentFragment();
  for (const task of tasks) {
    const item = byId('task-template').content.firstElementChild.cloneNode(true);
    item.dataset.id = String(task.id);
    item.classList.toggle('is-completed', task.completed);
    item.querySelector('.task-title').textContent = task.title;
    item.querySelector('.task-description').textContent = task.description || '';
    item.querySelector('.task-status').textContent = task.completed ? 'Completed' : 'Incomplete';
    item.querySelector('.task-category').textContent = task.categories?.name ?? '';
    item.querySelector('.task-number').textContent = `#${task.id}`;
    item.querySelector('.toggle-task').textContent = task.completed ? 'Mark incomplete' : 'Mark complete';
    fragment.append(item);
  }
  list.replaceChildren(fragment);
  byId('task-count').textContent = String(tasks.length);
  const completed = tasks.filter(task => task.completed).length;
  byId('task-summary').textContent = `${tasks.length - completed} incomplete · ${completed} completed in this view`;
  byId('empty-state').hidden = tasks.length > 0;
}

async function loadTasks() {
  tasks = await TaskData.tasks(categoryFilter.value, statusFilter.value);
  render();
}

async function refresh() {
  await loadCategories();
  ready = true;
  await loadTasks();
  message('Task list refreshed.');
}

async function refreshAfterWrite(text) {
  try {
    await loadTasks();
    message(text);
  } catch (error) {
    message(`${text} Refresh the list. ${error.message}`, 'error');
  }
}

function resetForm() {
  editing = null;
  form.reset();
  title.setCustomValidity('');
  byId('form-heading').textContent = 'New task';
  byId('task-submit').textContent = 'Add task';
  byId('cancel-edit').hidden = true;
}

form.addEventListener('submit', event => {
  event.preventDefault();
  const value = title.value.trim();
  if (!value) {
    title.setCustomValidity('Enter a task title.');
    title.reportValidity();
    return;
  }
  run(async () => {
    const wasEditing = editing !== null;
    await TaskData.saveTask({ title: value, description: description.value.trim() || null, category_id: category.value }, editing);
    resetForm();
    await refreshAfterWrite(wasEditing ? 'Task updated.' : 'Task added.');
  });
});

title.addEventListener('input', () => title.setCustomValidity(''));
const name = byId('category-name');
name.addEventListener('input', () => name.setCustomValidity(''));
categoryForm.addEventListener('submit', event => {
  event.preventDefault();
  if (!name.value.trim()) {
    name.setCustomValidity('Enter a category name.');
    name.reportValidity();
    return;
  }
  run(async () => {
    const created = await TaskData.saveCategory(name.value.trim());
    categoryForm.reset();
    try {
      await loadCategories();
      if (editing === null) category.value = String(created.id);
      message('Category added.');
    } catch (error) {
      message(`Category added. Refresh to see it. ${error.message}`, 'error');
    }
  });
});

list.addEventListener('click', event => {
  const button = event.target.closest('button');
  const id = button?.closest('.task-item')?.dataset.id;
  const task = tasks.find(item => String(item.id) === id);
  if (!task || busy) return;
  if (button.classList.contains('edit-task')) {
    run(async () => {
      const latest = await TaskData.task(id);
      if (!latest) throw new Error('The task was removed. Refresh the list.');
      await loadCategories();
      editing = id;
      title.value = latest.title;
      description.value = latest.description || '';
      category.value = String(latest.category_id);
      byId('form-heading').textContent = 'Edit task';
      byId('task-submit').textContent = 'Save changes';
      byId('cancel-edit').hidden = false;
      message(`Editing task #${id}.`);
    }).then(() => { if (editing === id) title.focus(); });
  } else if (button.classList.contains('toggle-task')) {
    run(async () => {
      await TaskData.saveTask({ completed: !task.completed }, id);
      await refreshAfterWrite(task.completed ? 'Marked incomplete.' : 'Marked complete.');
    });
  } else if (button.classList.contains('delete-task') && window.confirm('Delete this task?')) {
    run(async () => {
      await TaskData.deleteTask(id);
      if (editing === id) resetForm();
      await refreshAfterWrite('Task deleted.');
    });
  }
});

byId('cancel-edit').addEventListener('click', resetForm);
byId('refresh-tasks').addEventListener('click', () => run(refresh));
for (const filter of [categoryFilter, statusFilter]) {
  filter.addEventListener('change', () => run(async () => {
    await loadTasks();
    message('Filters applied.');
  }));
}
run(refresh);
