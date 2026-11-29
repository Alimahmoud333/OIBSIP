const assert = require("node:assert/strict");
const C = require("../js/task-core.js");

let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log("PASS", name); }
  catch (e) { failed++; console.log("FAIL", name, "\n    ", e.message); }
}
const at = (iso) => new Date(iso);
const make = (title, priority, iso) => C.createTask(title, priority, at(iso));

test("empty and whitespace-only titles are rejected", () => {
  assert.equal(C.validateTitle("").valid, false);
  assert.equal(C.validateTitle("    ").valid, false);
  assert.equal(C.validateTitle(null).valid, false);
  assert.equal(C.validateTitle(undefined).valid, false);
});
test("title is trimmed and inner whitespace collapsed", () => {
  assert.equal(C.validateTitle("  Buy   milk \n").value, "Buy milk");
});
test("120 characters allowed, 121 rejected", () => {
  assert.equal(C.validateTitle("a".repeat(120)).valid, true);
  const tooLong = C.validateTitle("a".repeat(121));
  assert.equal(tooLong.valid, false);
  assert.match(tooLong.message, /121/);
});
test("createTask sets defaults", () => {
  const t = make("Write report", "high", "2026-11-12T10:00:00Z");
  assert.equal(t.completed, false);
  assert.equal(t.completedAt, null);
  assert.equal(t.priority, "high");
  assert.equal(t.createdAt, "2026-11-12T10:00:00.000Z");
  assert.ok(t.id && typeof t.id === "string");
});
test("invalid priority falls back to medium", () => {
  assert.equal(make("x", "urgent", "2026-01-01T00:00:00Z").priority, "medium");
});
test("ids are unique", () => {
  const ids = new Set(Array.from({ length: 200 }, () => C.createTask("x", "low").id));
  assert.equal(ids.size, 200);
});
test("setCompleted records and clears completedAt, without mutating", () => {
  const t = make("x", "low", "2026-01-01T00:00:00Z");
  const done = C.setCompleted(t, true, at("2026-01-02T09:30:00Z"));
  assert.equal(done.completed, true);
  assert.equal(done.completedAt, "2026-01-02T09:30:00.000Z");
  assert.equal(t.completed, false);
  const back = C.setCompleted(done, false);
  assert.equal(back.completed, false);
  assert.equal(back.completedAt, null);
  assert.equal(back.createdAt, t.createdAt);
});
test("updateTask changes title and priority only", () => {
  const t = make("Old", "low", "2026-01-01T00:00:00Z");
  const u = C.updateTask(t, { title: "  New  title ", priority: "high" });
  assert.equal(u.title, "New title");
  assert.equal(u.priority, "high");
  assert.equal(u.id, t.id);
  assert.equal(u.createdAt, t.createdAt);
  assert.equal(t.title, "Old");
});

const sample = () => {
  const a = make("Buy milk", "low", "2026-01-01T08:00:00Z");
  const b = make("Write REPORT", "high", "2026-01-02T08:00:00Z");
  const c = C.setCompleted(make("Call mum", "medium", "2026-01-03T08:00:00Z"), true, at("2026-01-03T09:00:00Z"));
  const d = make("Book flights", "high", "2026-01-04T08:00:00Z");
  return [a, b, c, d];
};
const titles = (list) => list.map((t) => t.title);

test("filter by status", () => {
  const s = sample();
  assert.deepEqual(titles(C.filterTasks(s, { status: "pending" })).sort(), ["Book flights", "Buy milk", "Write REPORT"]);
  assert.deepEqual(titles(C.filterTasks(s, { status: "completed" })), ["Call mum"]);
  assert.equal(C.filterTasks(s, { status: "all" }).length, 4);
});
test("search is case-insensitive and trims", () => {
  const s = sample();
  assert.deepEqual(titles(C.filterTasks(s, { query: "  report " })), ["Write REPORT"]);
  assert.deepEqual(titles(C.filterTasks(s, { query: "MILK" })), ["Buy milk"]);
  assert.equal(C.filterTasks(s, { query: "zzz" }).length, 0);
});
test("search and status combine", () => {
  assert.equal(C.filterTasks(sample(), { status: "completed", query: "milk" }).length, 0);
});
test("sort newest / oldest", () => {
  const s = sample();
  assert.deepEqual(titles(C.sortTasks(s, "newest")), ["Book flights", "Call mum", "Write REPORT", "Buy milk"]);
  assert.deepEqual(titles(C.sortTasks(s, "oldest")), ["Buy milk", "Write REPORT", "Call mum", "Book flights"]);
});
test("sort by priority high-to-low keeps newest first within a priority", () => {
  assert.deepEqual(titles(C.sortTasks(sample(), "priority-high")), ["Book flights", "Write REPORT", "Call mum", "Buy milk"]);
});
test("sort by priority low-to-high", () => {
  assert.deepEqual(titles(C.sortTasks(sample(), "priority-low")), ["Buy milk", "Call mum", "Book flights", "Write REPORT"]);
});
test("sort does not mutate the input", () => {
  const s = sample(); const before = titles(s);
  C.sortTasks(s, "oldest");
  assert.deepEqual(titles(s), before);
});
test("date sort can use completedAt", () => {
  const x = C.setCompleted(make("X", "low", "2026-01-01T00:00:00Z"), true, at("2026-02-01T00:00:00Z"));
  const y = C.setCompleted(make("Y", "low", "2026-01-05T00:00:00Z"), true, at("2026-01-10T00:00:00Z"));
  assert.deepEqual(titles(C.sortTasks([x, y], "newest", "completedAt")), ["X", "Y"]);
  assert.deepEqual(titles(C.sortTasks([x, y], "newest", "createdAt")), ["Y", "X"]);
});
test("counts", () => {
  assert.deepEqual(C.countByStatus(sample()), { total: 4, completed: 1, pending: 3 });
  assert.deepEqual(C.countByStatus([]), { total: 0, completed: 0, pending: 0 });
});
test("sanitize rejects non-arrays and junk entries", () => {
  assert.deepEqual(C.sanitizeLoadedTasks(null), []);
  assert.deepEqual(C.sanitizeLoadedTasks({ a: 1 }), []);
  assert.deepEqual(C.sanitizeLoadedTasks("text"), []);
  assert.deepEqual(C.sanitizeLoadedTasks([null, 5, "x", [], { id: "" , title: "a" }, { id: "1", title: "   " }]), []);
});
test("sanitize repairs fields and removes duplicate ids", () => {
  const out = C.sanitizeLoadedTasks([
    { id: "1", title: " Hello  world ", priority: "weird", completed: "yes", createdAt: "not a date" },
    { id: "1", title: "Duplicate id" },
    { id: "2", title: "Done", completed: true, createdAt: "2026-01-01T00:00:00.000Z" },
    { id: "3", title: "x".repeat(300) },
  ]);
  assert.equal(out.length, 3);
  assert.equal(out[0].title, "Hello world");
  assert.equal(out[0].priority, "medium");
  assert.equal(out[0].completed, false);
  assert.equal(out[0].completedAt, null);
  assert.ok(!isNaN(Date.parse(out[0].createdAt)));
  assert.equal(out[1].completed, true);
  assert.equal(out[1].completedAt, "2026-01-01T00:00:00.000Z");
  assert.equal(out[2].title.length, 120);
});
test("round trip through JSON keeps tasks intact", () => {
  const s = sample();
  assert.deepEqual(C.sanitizeLoadedTasks(JSON.parse(JSON.stringify(s))), s);
});

console.log(failed ? `\n${failed} failed, ${passed} passed` : `\nAll ${passed} tests passed`);
process.exit(failed ? 1 : 0);
