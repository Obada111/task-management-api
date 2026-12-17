const assert = require('node:assert/strict');
const { test } = require('node:test');

const {
  clearTaskCacheForUser,
  getCachedTaskList,
  getCachedTaskStats,
  setCachedTaskList,
  setCachedTaskStats,
} = require('../dist/services/task-cache');

test('task list and statistics cache entries expire after 30 seconds', (t) => {
  const userId = 'cache-ttl-test-user';
  let now = Date.now();
  t.mock.method(Date, 'now', () => now);

  const listKey = `${userId}:query`;
  const list = {
    tasks: [],
    pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
  };
  const stats = {
    total: 0,
    byStatus: { pending: 0, 'in-progress': 0, completed: 0 },
    byPriority: { low: 0, medium: 0, high: 0 },
  };

  setCachedTaskList(listKey, list);
  setCachedTaskStats(userId, stats);
  assert.equal(getCachedTaskList(listKey), list);
  assert.equal(getCachedTaskStats(userId), stats);

  now += 30_000;
  assert.equal(getCachedTaskList(listKey), undefined);
  assert.equal(getCachedTaskStats(userId), undefined);
  clearTaskCacheForUser(userId);
});
