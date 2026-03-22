// electron/sessionStore.js  (CommonJS)
const sessions = new Map()

function set(id, session) { sessions.set(id, session) }
function get(id) { return sessions.get(id) }
function del(id) { sessions.delete(id) }
function all() { return [...sessions.values()] }
function has(id) { return sessions.has(id) }

module.exports = { set, get, del, all, has }
