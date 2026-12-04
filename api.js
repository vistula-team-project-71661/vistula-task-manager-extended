/* global fetch */
'use strict';

window.TaskData = (() => {
  async function request(url, options = {}) {
    let response;
    try {
      response = await fetch(url, { ...options, cache: 'no-store', signal: AbortSignal.timeout(20000) });
    } catch (error) {
      throw new Error(error.name === 'TimeoutError'
        ? 'The request timed out. Refresh before retrying a change.'
        : 'Cannot reach the server. Check your connection.');
    }
    const value = response.status === 204 ? [] : await response.json().catch(() => null);
    if (!response.ok) throw new Error(value?.message || `Request failed (${response.status}).`);
    if (value === null) throw new Error('The server returned an invalid response.');
    return value;
  }

  const config = request('./config.json').then(value => {
    if (!/^https:\/\/[a-z\d-]+\.supabase\.co\/?$/.test(value.supabaseUrl || '') ||
        !/^sb_publishable_[\w-]+$/.test(value.supabasePublishableKey || '') ||
        value.tableName !== 'extended_tasks' || value.categoryTable !== 'extended_categories') {
      throw new Error('Configure the demonstration database in config.json.');
    }
    return value;
  });

  async function data(resource, method, params, body) {
    const settings = await config;
    const table = resource === 'tasks' ? settings.tableName : settings.categoryTable;
    const url = new URL(`/rest/v1/${table}`, settings.supabaseUrl);
    url.search = new URLSearchParams(params);
    const headers = { apikey: settings.supabasePublishableKey };
    if (method !== 'GET') {
      headers['Content-Type'] = 'application/json';
      headers.Prefer = 'return=representation';
    }
    return request(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  }

  async function all(resource, params) {
    const rows = [];
    const limit = 100;
    for (let offset = 0; ; offset += limit) {
      const page = await data(resource, 'GET', { ...params, limit, offset });
      rows.push(...page);
      if (page.length < limit) return rows;
    }
  }

  async function write(resource, method, id, fields) {
    const rows = await data(resource, method, id === null ? {} : { id: `eq.${id}` }, fields);
    if (rows.length !== 1) throw new Error('The record changed or is no longer available. Refresh and retry.');
    return rows[0];
  }

  return {
    categories: () => all('categories', { select: '*', order: 'name.asc,id.asc' }),
    tasks(category = '', completed = '') {
      const query = { select: '*,categories:extended_categories(name)', order: 'id.desc' };
      if (category) query.category_id = `eq.${category}`;
      if (completed) query.completed = `eq.${completed}`;
      return all('tasks', query);
    },
    task: async id => (await data('tasks', 'GET', { select: '*', id: `eq.${id}` }))[0],
    saveCategory: name => write('categories', 'POST', null, { name }),
    saveTask: (fields, id = null) => write('tasks', id === null ? 'POST' : 'PATCH', id, fields),
    deleteTask: id => write('tasks', 'DELETE', id)
  };
})();
