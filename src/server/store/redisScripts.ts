/**
 * The Lua scripts the Redis store runs, one per atomic update. `fakeUpstash` matches them by
 * text and runs their JavaScript equivalents.
 */

/**
 * Takes one slot of the bucket at KEYS[1] when fewer than ARGV[1] are taken. The bucket gets
 * its lifetime (ARGV[2] seconds) the first time, so a busy bucket still expires on schedule.
 */
export const claimScript = `
local used = tonumber(redis.call('GET', KEYS[1]) or '0') or 0
if used >= tonumber(ARGV[1]) then return 0 end
redis.call('INCR', KEYS[1])
if redis.call('TTL', KEYS[1]) < 0 then redis.call('EXPIRE', KEYS[1], ARGV[2]) end
return 1
`;

/**
 * Puts ARGV[1] first in the JSON list at KEYS[1], once, keeping the newest ARGV[2]. A value
 * that is not a list is replaced, as the file store does.
 */
export const prependScript = `
local raw = redis.call('GET', KEYS[1])
local list = {}
if raw then
  local ok, decoded = pcall(cjson.decode, raw)
  if ok and type(decoded) == 'table' then list = decoded end
end
local cap = tonumber(ARGV[2])
if cap < 1 then
  redis.call('SET', KEYS[1], '[]')
  return 0
end
local kept = { ARGV[1] }
for _, entry in ipairs(list) do
  if #kept >= cap then break end
  if type(entry) == 'string' and entry ~= ARGV[1] then kept[#kept + 1] = entry end
end
redis.call('SET', KEYS[1], cjson.encode(kept))
return #kept
`;

/** Puts ARGV[1] last in the JSON list at KEYS[1] unless it is there, and answers its place from 1. */
export const enqueueScript = `
local raw = redis.call('GET', KEYS[1])
local queue = {}
if raw then
  local ok, decoded = pcall(cjson.decode, raw)
  if ok and type(decoded) == 'table' then queue = decoded end
end
local kept = {}
for _, entry in ipairs(queue) do
  if type(entry) == 'string' then
    if entry == ARGV[1] then return #kept + 1 end
    kept[#kept + 1] = entry
  end
end
kept[#kept + 1] = ARGV[1]
redis.call('SET', KEYS[1], cjson.encode(kept))
return #kept
`;

/**
 * KEYS: the queue list, the map of running ids to start times, the budget's claim bucket.
 * ARGV: concurrency, budget cap, stale-before and now (epoch milliseconds). Drops running
 * entries that started before ARGV[3]; then, when fewer than ARGV[1] run and the bucket counted
 * fewer than ARGV[2], moves the first queued id not already running into the map and counts it
 * in the bucket, which gets its lifetime (ARGV[5] seconds) the first time. Answers that id, or
 * nil. An empty list is written `[]`, since cjson writes an empty table as `{}`.
 */
export const startNextScript = `
local function decode(key)
  local raw = redis.call('GET', key)
  if raw then
    local ok, decoded = pcall(cjson.decode, raw)
    if ok and type(decoded) == 'table' then return decoded end
  end
  return {}
end
local running = {}
local count = 0
for id, startedAt in pairs(decode(KEYS[2])) do
  if type(startedAt) == 'number' and startedAt >= tonumber(ARGV[3]) then
    running[id] = startedAt
    count = count + 1
  end
end
local queue = {}
for _, entry in ipairs(decode(KEYS[1])) do
  if type(entry) == 'string' then queue[#queue + 1] = entry end
end
local used = tonumber(redis.call('GET', KEYS[3]) or '0') or 0
local started = nil
if count < tonumber(ARGV[1]) and used < tonumber(ARGV[2]) then
  while #queue > 0 and started == nil do
    local id = table.remove(queue, 1)
    if running[id] == nil then
      running[id] = tonumber(ARGV[4])
      started = id
    end
  end
end
if #queue == 0 then redis.call('SET', KEYS[1], '[]') else redis.call('SET', KEYS[1], cjson.encode(queue)) end
redis.call('SET', KEYS[2], cjson.encode(running))
if started then
  redis.call('INCR', KEYS[3])
  if redis.call('TTL', KEYS[3]) < 0 then redis.call('EXPIRE', KEYS[3], ARGV[5]) end
end
return started
`;

/** Removes ARGV[1] from the JSON map of running ids at KEYS[1]. */
export const releaseScript = `
local raw = redis.call('GET', KEYS[1])
if not raw then return 0 end
local ok, running = pcall(cjson.decode, raw)
if not ok or type(running) ~= 'table' or running[ARGV[1]] == nil then return 0 end
running[ARGV[1]] = nil
redis.call('SET', KEYS[1], cjson.encode(running))
return 1
`;
