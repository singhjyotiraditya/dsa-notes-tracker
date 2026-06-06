export const STORAGE_KEY = "dsa-prep-v3";
export const DAY = 86400000;

export const uid = (p = "id") => p + "_" + Math.random().toString(36).slice(2, 9);
export const now = () => Date.now();
export const isoDate = (ts) => new Date(ts).toISOString().slice(0, 10);
export const todayISO = () => isoDate(now());
export const daysAgoTs = (n) => now() - n * DAY;

export function fmtDate(ts) {
  return new Date(ts).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function relDay(ts) {
  const d = Math.floor((new Date(todayISO()) - new Date(isoDate(ts))) / DAY);
  if (d <= 0) return "Today";
  if (d === 1) return "Yesterday";
  if (d < 7) return d + " days ago";
  if (d < 14) return "Last week";
  return fmtDate(ts);
}

export const TOPIC_EMOJIS = ["🔢","↔️","🪟","📚","🔍","🔗","🌳","🌲","⛰️","🔙","🕸️","🧬","💰","📊","🔟","♟️","🧮","⚡","🎯","🧩"];

// recency: most recent of created / updated / any review
export function lastTouch(item) {
  return Math.max(item.updatedAt || 0, item.createdAt || 0, ...(item.reviewLog || [0]));
}

export function daysSince(ts) { 
  return Math.floor((new Date(todayISO()) - new Date(isoDate(ts))) / DAY); 
}

// ============================================================
// AI SYNTHESIS (simulated — parses your plain-text notes)
// ============================================================
export function toLines(text) {
  return (text || "").split(/\n+/).map((s) => s.trim()).filter(Boolean);
}

export function isBullet(l) { return /^[-*•·▪‣]\s+/.test(l); }

export function cleanBullet(l) { 
  return l.replace(/^[-*•·▪‣]\s+/, "").replace(/^\d+[.)]\s+/, "").trim(); 
}

export function looksLikeHeader(l) { 
  return l.length <= 52 && !/[.!?,;:]$/.test(l) && !isBullet(l); 
}

export function toSentences(text) {
  return (text || "").replace(/\n/g, " ").split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter((s) => s.length > 12);
}

export function dedupe(arr, cap) {
  const seen = new Set(); 
  const out = [];
  for (let s of arr) {
    s = s.trim(); 
    const k = s.toLowerCase().slice(0, 60);
    if (s.length > 2 && !seen.has(k)) { 
      seen.add(k); 
      out.push(s.length > 130 ? s.slice(0, 127) + "…" : s); 
    }
    if (out.length >= cap) break;
  }
  return out;
}

export function generateTopicSummary(topic) {
  const docs = topic.documents || [];
  if (!docs.length) return null;
  let allText = "", concepts = [];
  docs.forEach((d) => {
    allText += "\n" + (d.content || "");
    const ls = toLines(d.content);
    ls.forEach((l) => { 
      if (isBullet(l)) concepts.push(cleanBullet(l)); 
      else if (looksLikeHeader(l)) concepts.push(l); 
    });
  });
  const sents = toSentences(allText);
  const complexity = dedupe(
    [...toLines(allText).map((l) => isBullet(l) ? cleanBullet(l) : l), ...sents]
      .filter((s) => /\bO\(|time complex|space complex|amortiz/i.test(s)), 4);
  const pitfalls = dedupe(
    [...toLines(allText).map((l) => isBullet(l) ? cleanBullet(l) : l), ...sents]
      .filter((s) => /\b(edge|careful|watch|note that|pitfall|gotcha|overflow|null|empty|off.by|duplicat|negative|corner|remember|don'?t forget)\b/i.test(s)), 4);
  const keyConcepts = dedupe(concepts.filter((c) => !/^\s*\/\//.test(c) && !/\bO\(/.test(c)), 7);
  const probTitles = (topic.problems || []).map((p) => p.title);
  const wordCount = allText.split(/\s+/).filter(Boolean).length;

  const overview =
    `These ${docs.length} ${docs.length === 1 ? "note" : "notes"} (~${wordCount} words) on ${topic.name} distill ` +
    `${keyConcepts.length || "the"} core ${keyConcepts.length === 1 ? "idea" : "ideas"}` +
    (probTitles.length ? `, with ${probTitles.length} problem${probTitles.length > 1 ? "s" : ""} logged to drill.` : ".");

  return { 
    overview, 
    keyConcepts, 
    complexity, 
    pitfalls, 
    problems: probTitles,
    docCount: docs.length, 
    generatedAt: now(), 
    sources: docs.map((d) => d.title) 
  };
}

// ---------- global weighted recap (across all topics) ----------
export function allEventDays(state) {
  const ev = [];
  (state.topics || []).forEach((t) => {
    (t.documents || []).forEach((d) => ev.push({ ts: d.createdAt, kind: "note", title: d.title, content: d.content, topic: t }));
    (t.problems || []).forEach((p) => ev.push({ ts: p.createdAt, kind: "problem", title: p.title, content: p.notes, topic: t }));
  });
  const byDate = {};
  ev.forEach((e) => { 
    const k = isoDate(e.ts); 
    (byDate[k] = byDate[k] || []).push(e); 
  });
  return Object.keys(byDate).sort().map((k) => ({ date: k, ts: new Date(k).getTime(), items: byDate[k] }));
}

export function dayTakeaway(day) {
  const note = day.items.find((i) => i.kind === "note" && i.content);
  if (note) {
    const c = dedupe(toLines(note.content).map((l) => isBullet(l) ? cleanBullet(l) : l).filter(looksLikeHeader), 1)[0];
    if (c) return c;
  }
  const titles = day.items.map((i) => i.title).filter(Boolean);
  return titles.slice(0, 2).join(" · ") || "Review session";
}

export function generateGlobalRecap(state) {
  const days = allEventDays(state);
  if (days.length === 0) return { empty: true, totalDays: 0 };
  const latest = days[days.length - 1];
  const earlier = days.slice(0, -1);
  return {
    empty: false, 
    totalDays: days.length,
    yesterday: {
      dayNum: days.length, 
      dateLabel: relDay(latest.ts), 
      ts: latest.ts,
      items: latest.items.map((i) => ({ kind: i.kind, title: i.title, emoji: i.topic.emoji })),
      takeaway: dayTakeaway(latest),
    },
    earlier: earlier.map((d, i) => ({ dayNum: i + 1, dateLabel: relDay(d.ts), count: d.items.length, takeaway: dayTakeaway(d) })).reverse(),
  };
}

// ---------- what to revise (recency-based) ----------
export function revisionItems(state) {
  const items = [];
  (state.topics || []).forEach((t) => {
    (t.documents || []).forEach((d) => items.push({ kind: "note", topic: t, ref: d, last: lastTouch(d) }));
    (t.problems || []).forEach((p) => items.push({ kind: "problem", topic: t, ref: p, last: lastTouch(p) }));
  });
  return items.sort((a, b) => a.last - b.last);
}

// ============================================================
// ACTIVITY / STREAK
// ============================================================
export function collectEvents(state) {
  const ev = [];
  (state.topics || []).forEach((t) => {
    (t.documents || []).forEach((d) => { 
      ev.push(d.createdAt); 
      if (d.updatedAt && d.updatedAt !== d.createdAt) ev.push(d.updatedAt); 
      (d.reviewLog || []).forEach((ts) => ev.push(ts)); 
    });
    (t.problems || []).forEach((p) => { 
      ev.push(p.createdAt); 
      if (p.updatedAt && p.updatedAt !== p.createdAt) ev.push(p.updatedAt); 
      (p.reviewLog || []).forEach((ts) => ev.push(ts)); 
    });
  });
  return ev;
}

export function activityMap(state) {
  const m = {};
  collectEvents(state).forEach((ts) => { 
    const k = isoDate(ts); 
    m[k] = (m[k] || 0) + 1; 
  });
  return m;
}

export function computeStreak(state) {
  const m = activityMap(state);
  let start = new Date(todayISO()).getTime();
  if (!m[isoDate(start)]) start -= DAY;
  let streak = 0, cur = start;
  while (m[isoDate(cur)]) { 
    streak++; 
    cur -= DAY; 
  }
  return streak;
}

// ============================================================
// PERSISTENCE (client-side only wrappers)
// ============================================================
export function loadLocalState() {
  if (typeof window === "undefined") return null;
  try { 
    const raw = localStorage.getItem(STORAGE_KEY); 
    if (raw) return JSON.parse(raw); 
  } catch (e) { 
    console.warn("load failed", e); 
  }
  return null;
}

export function saveLocalState(state) {
  if (typeof window === "undefined") return;
  try { 
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); 
  } catch (e) { 
    console.warn("save failed", e); 
  }
}

// ============================================================
// MODEL FACTORIES
// ============================================================
export function mkTopic(o) {
  return { 
    id: uid("t"), 
    name: o.name, 
    emoji: o.emoji, 
    target: o.target || 8,
    documents: o.documents || [], 
    problems: o.problems || [], 
    summary: o.summary || null,
    createdAt: o.createdAt || now(), 
    order: o.order || 0 
  };
}

export function mkNote(o) {
  return { 
    id: uid("d"), 
    title: o.title || "", 
    content: o.content || "",
    createdAt: o.createdAt || now(), 
    updatedAt: o.updatedAt || o.createdAt || now(), 
    reviewLog: o.reviewLog || [] 
  };
}

export function mkProb(o) {
  return { 
    id: uid("p"), 
    title: o.title || "", 
    link: o.link || "", 
    notes: o.notes || "", 
    code: o.code || "",
    createdAt: o.createdAt || now(), 
    updatedAt: o.updatedAt || o.createdAt || now(), 
    reviewLog: o.reviewLog || [] 
  };
}

export function stripHtml(html) {
  return (html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

// ============================================================
// SEED
// ============================================================
export function seedState() {
  return {
    topics: [],
    goal: { role: "SDE-1 @ FAANG", lang: "Java" },
    createdAt: now(),
    schemaVersion: 2,
  };
}

// kept for reference — not used in app
function _oldSeedState() {
  const T = (n) => daysAgoTs(n);
  const arrays = mkTopic({
    name: "Arrays & Hashing", emoji: "🔢", target: 9, order: 0, createdAt: T(10),
    documents: [
      mkNote({ title: "Hashing & frequency counting", createdAt: T(9), updatedAt: T(9),
        content: `The single most leveraged tool for array problems.
A HashMap trades O(n) space for O(1) lookups — collapses O(n^2) brute force into O(n).

When to reach for a HashMap
- "have I seen this before?" -> HashSet membership
- "how many times does X occur?" -> HashMap<value,count> frequency map
- "does a complement exist?" (target - x in Two Sum) -> store seen, look up complement

Java idioms
- map.merge(x, 1, Integer::sum)   // one-line frequency map
- map.getOrDefault(x, 0) + 1

Edge cases: watch for integer overflow when summing, and remember HashMap iteration order is not guaranteed.` }),
      mkNote({ title: "Prefix sums", createdAt: T(6), updatedAt: T(6), reviewLog: [T(3)],
        content: `prefix[i] = sum of nums[0..i-1], so range sum [i,j] = prefix[j+1] - prefix[i]. O(1) per query after O(n) build.

Subarray sum = k trick
- store running prefix sums in a HashMap, look for (prefix - k)
- turns O(n^2) double loop into one O(n) pass
- careful: init the map with {0:1} to count subarrays starting at index 0. off-by-one here is the classic bug.` }),
    ],
    problems: [
      mkProb({ title: "Two Sum", link: "https://leetcode.com/problems/two-sum/", createdAt: T(9), reviewLog: [T(2)],
        notes: "Classic. Store seen values in a map, look up target - nums[i]. One pass.",
        code: `public int[] twoSum(int[] nums, int target) {\n  Map<Integer,Integer> seen = new HashMap<>();\n  for (int i = 0; i < nums.length; i++) {\n    int need = target - nums[i];\n    if (seen.containsKey(need)) return new int[]{seen.get(need), i};\n    seen.put(nums[i], i);\n  }\n  return new int[]{};\n}` }),
      mkProb({ title: "Group Anagrams", link: "https://leetcode.com/problems/group-anagrams/", createdAt: T(7), reviewLog: [T(7)],
        notes: "Key = sorted string OR a char-count signature. Bucket words under the same key.", code: "" }),
      mkProb({ title: "Subarray Sum Equals K", link: "https://leetcode.com/problems/subarray-sum-equals-k/", createdAt: T(6), reviewLog: [T(6)],
        notes: "Got stuck on the {0:1} init. Prefix-sum map. DRILL AGAIN.", code: "" }),
    ],
  });
  arrays.summary = generateTopicSummary(arrays);

  const twoP = mkTopic({
    name: "Two Pointers", emoji: "↔️", target: 6, order: 1, createdAt: T(5),
    documents: [
      mkNote({ title: "Two-pointer patterns", createdAt: T(4), updatedAt: T(4),
        content: `Three flavours show up in interviews:

Converging (sorted array)
- l=0, r=n-1, move inward on a comparison. find-a-pair-summing-to-target in sorted arrays.

Fast & slow
- different speeds -> cycle detection, find midpoint.

Read / write (in place)
- one pointer scans, the other marks the write position. remove duplicates in place.

Careful: converging only works on sorted input (or sort first, paying O(n log n)).` }),
    ],
    problems: [
      mkProb({ title: "Valid Palindrome", link: "https://leetcode.com/problems/valid-palindrome/", createdAt: T(4), reviewLog: [T(4)], notes: "Skip non-alphanumeric, lowercase, converge from both ends." }),
      mkProb({ title: "3Sum", link: "https://leetcode.com/problems/3sum/", createdAt: T(3), reviewLog: [T(3)], notes: "Sort, fix i, two-pointer the rest. Duplicate-skipping logic is fiddly — review the while-loop skips." }),
    ],
  });
  twoP.summary = generateTopicSummary(twoP);

  const sliding = mkTopic({
    name: "Sliding Window", emoji: "🪟", target: 6, order: 2, createdAt: T(2),
    problems: [
      mkProb({ title: "Best Time to Buy and Sell Stock", link: "https://leetcode.com/problems/best-time-to-buy-and-sell-stock/", createdAt: T(1), reviewLog: [T(1)], notes: "Track min price so far, max profit at each step." }),
      mkProb({ title: "Longest Substring Without Repeating Characters", link: "https://leetcode.com/problems/longest-substring-without-repeating-characters/", createdAt: T(1), notes: "Window + set/map of last seen index. Shrink from the left on repeat." }),
    ],
  });

  const roadmap = [
    { name: "Stack", emoji: "📚", target: 6 }, { name: "Binary Search", emoji: "🔍", target: 7 },
    { name: "Linked List", emoji: "🔗", target: 8 }, { name: "Trees", emoji: "🌳", target: 12 },
    { name: "Tries", emoji: "🌲", target: 4 }, { name: "Heap / Priority Queue", emoji: "⛰️", target: 6 },
    { name: "Backtracking", emoji: "🔙", target: 7 }, { name: "Graphs", emoji: "🕸️", target: 10 },
    { name: "Dynamic Programming", emoji: "🧬", target: 14 }, { name: "Greedy", emoji: "💰", target: 5 },
    { name: "Intervals", emoji: "📊", target: 5 }, { name: "Bit Manipulation", emoji: "🔟", target: 4 },
  ].map((o, i) => mkTopic({ ...o, order: 3 + i, createdAt: T(10) }));

  return {
    topics: [arrays, twoP, sliding, ...roadmap],
    goal: { role: "SDE-1 @ FAANG", lang: "Java" },
    createdAt: now(),
    schemaVersion: 2,
  };
}
