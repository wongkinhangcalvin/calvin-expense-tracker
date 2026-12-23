// Data model, migration and calculations for Expense Tracker V7.
// IMPORTANT: STORAGE_KEY must stay the same so existing records on the phone are read.
export const STORAGE_KEY = "expense-tracker-v6-final";
export const LEGACY_KEYS = ["expense-tracker-v6-full", "expense-tracker-v6"];
export const SNAPSHOT_KEY = "expense-tracker-pre-v7-snapshot";
export const DATA_VERSION = 2;
export const OTHER_SLICE = "__other";

export const DEFAULT_CATEGORIES = [
  "Transportation", "Food", "Family", "Entertainment",
  "SS Household & Utilities", "CSW Household & Utilities",
  "Financial", "Personal", "Shopping", "Travel", "Other",
];

// Chinese display names for the built-in category names only. User-created names are shown as typed.
const ZH_NAMES = {
  Transportation: "交通", Food: "飲食", Family: "家庭", Entertainment: "娛樂",
  "SS Household & Utilities": "SS 家居及雜費", "CSW Household & Utilities": "CSW 家居及雜費",
  Financial: "財務", Personal: "個人", Shopping: "購物", Travel: "旅遊", Other: "其他",
};
export const label = (name, lang) => (lang === "zh" && ZH_NAMES[name]) || name;

const pad = n => String(n).padStart(2, "0");
// Local (phone) date, not UTC - fixes the 00:00-07:59 wrong-date bug in Hong Kong.
export const localDate = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const localMonth = (d = new Date()) => localDate(d).slice(0, 7);

const isText = v => typeof v === "string" && v.trim() !== "";
const unique = list => [...new Set(list)];

export function normalizeExpense(e) {
  // Spread first so any field we do not know about is preserved untouched.
  return {
    ...e,
    id: e.id ?? Date.now() + Math.random(),
    date: e.date || localDate(),
    category: e.category || "Other",
    description: e.description ?? "",
    amount: Number(e.amount || 0),
  };
}

function cleanAmounts(obj) {
  const out = {};
  if (obj && typeof obj === "object") {
    for (const [k, v] of Object.entries(obj)) {
      const n = Number(v);
      if (isText(k) && v !== "" && v !== null && Number.isFinite(n) && n >= 0) out[k] = n;
    }
  }
  return out;
}

function cleanPlan(plan) {
  const overrides = {};
  if (plan?.overrides && typeof plan.overrides === "object") {
    for (const [m, p] of Object.entries(plan.overrides)) if (/^\d{4}-\d{2}$/.test(m)) overrides[m] = cleanAmounts(p);
  }
  return { defaultPlan: cleanAmounts(plan?.defaultPlan), overrides };
}

export function defaultData() {
  return {
    version: DATA_VERSION,
    expenses: [],
    categories: [...DEFAULT_CATEGORIES],
    descriptions: Object.fromEntries(DEFAULT_CATEGORIES.map(c => [c, []])),
    plan: { defaultPlan: {}, overrides: {} },
    dismissedSuggestions: [],
    language: "en",
    darkMode: false,
    lastBackupAt: null,
  };
}

// Accepts: very old array format, V6 object format, earlier V7 test build (sub-categories), V7 format.
export function normalizeData(parsed) {
  const d = defaultData();
  if (!parsed || typeof parsed !== "object") return d;
  const src = Array.isArray(parsed) ? { expenses: parsed } : parsed;
  const expenses = Array.isArray(src.expenses) ? src.expenses.filter(e => e && typeof e === "object").map(normalizeExpense) : [];

  let categories = Array.isArray(src.categories) ? unique(src.categories.filter(isText)) : [];
  if (!categories.length) categories = [...DEFAULT_CATEGORIES];
  for (const e of expenses) if (!categories.includes(e.category)) categories.push(e.category);

  const descIn = src.descriptions && typeof src.descriptions === "object" ? src.descriptions : {};
  const subIn = src.subCategories && typeof src.subCategories === "object" ? src.subCategories : {};
  const descriptions = {};
  for (const c of categories) {
    const saved = Array.isArray(descIn[c]) ? descIn[c].filter(isText) : [];
    const fromSubs = Array.isArray(subIn[c]) ? subIn[c].filter(s => isText(s) && s !== "General") : [];
    descriptions[c] = unique([...saved, ...fromSubs]);
  }

  // Fields no longer used are dropped; anything else unknown (e.g. legacy monthlyBudget) is kept.
  const { selectedMonth, subCategories, installment, excludeInstallment, ...rest } = src;
  return {
    ...rest,
    version: DATA_VERSION,
    expenses,
    categories,
    descriptions,
    plan: cleanPlan(src.plan),
    dismissedSuggestions: Array.isArray(src.dismissedSuggestions) ? src.dismissedSuggestions.filter(isText) : [],
    language: src.language === "zh" ? "zh" : "en",
    darkMode: Boolean(src.darkMode),
    lastBackupAt: src.lastBackupAt || null,
  };
}

export function loadData(storage = globalThis.localStorage) {
  try {
    let raw = storage.getItem(STORAGE_KEY);
    if (!raw) for (const key of LEGACY_KEYS) { raw = storage.getItem(key); if (raw) break; }
    if (!raw) return defaultData();
    const parsed = JSON.parse(raw);
    // One-time untouched safety copy of the pre-V7 data, taken before anything is changed.
    const isOld = Array.isArray(parsed) || parsed?.version !== DATA_VERSION;
    if (isOld && !storage.getItem(SNAPSHOT_KEY)) storage.setItem(SNAPSHOT_KEY, raw);
    return normalizeData(parsed);
  } catch {
    return defaultData();
  }
}

// ---------- category / saved-description operations (return new data objects) ----------
const renameKey = (obj, from, to) => Object.fromEntries(Object.entries(obj).map(([k, v]) => [k === from ? to : k, v]));
const dropKey = (obj, key) => Object.fromEntries(Object.entries(obj).filter(([k]) => k !== key));

export function addCategory(data, name) {
  return { ...data, categories: [...data.categories, name], descriptions: { ...data.descriptions, [name]: [] } };
}

export function renameCategory(data, from, to) {
  return {
    ...data,
    categories: data.categories.map(c => (c === from ? to : c)),
    descriptions: renameKey(data.descriptions, from, to),
    expenses: data.expenses.map(e => (e.category === from ? { ...e, category: to } : e)),
    plan: {
      defaultPlan: renameKey(data.plan.defaultPlan, from, to),
      overrides: Object.fromEntries(Object.entries(data.plan.overrides).map(([m, p]) => [m, renameKey(p, from, to)])),
    },
  };
}

export function removeCategory(data, name) {
  const categories = data.categories.filter(c => c !== name);
  const fallback = categories.includes("Other") ? "Other" : categories[0];
  return {
    ...data,
    categories,
    descriptions: dropKey(data.descriptions, name),
    expenses: data.expenses.map(e => (e.category === name ? { ...e, category: fallback } : e)), // description kept
    plan: {
      defaultPlan: dropKey(data.plan.defaultPlan, name),
      overrides: Object.fromEntries(Object.entries(data.plan.overrides).map(([m, p]) => [m, dropKey(p, name)])),
    },
  };
}

export function addSaved(data, cat, text) {
  return { ...data, descriptions: { ...data.descriptions, [cat]: [...(data.descriptions[cat] || []), text] } };
}

// Renaming a saved description also updates records in that category with exactly the old text.
export function renameSaved(data, cat, from, to) {
  return {
    ...data,
    descriptions: { ...data.descriptions, [cat]: unique(data.descriptions[cat].map(s => (s === from ? to : s))) },
    expenses: data.expenses.map(e => (e.category === cat && e.description === from ? { ...e, description: to } : e)),
  };
}

// Removing a saved description never changes records.
export function removeSaved(data, cat, text) {
  return { ...data, descriptions: { ...data.descriptions, [cat]: data.descriptions[cat].filter(s => s !== text) } };
}

// ---------- description clean-up ----------
export function descriptionCounts(expenses, cat) {
  const counts = {};
  for (const e of expenses) if (e.category === cat && isText(e.description)) counts[e.description] = (counts[e.description] || 0) + 1;
  return Object.entries(counts).map(([text, count]) => ({ text, count })).sort((a, b) => b.count - a.count || a.text.localeCompare(b.text));
}

// Merge: only the description of matching records in ONE category changes. Returns data + undo info.
export function mergeDescriptions(data, cat, fromTexts, to) {
  const from = new Set(fromTexts.filter(t => t !== to));
  const changed = [];
  const expenses = data.expenses.map(e => {
    if (e.category === cat && from.has(e.description)) { changed.push({ id: e.id, old: e.description }); return { ...e, description: to }; }
    return e;
  });
  const saved = data.descriptions[cat] || [];
  const nextSaved = unique(saved.map(s => (from.has(s) ? to : s)));
  return { data: { ...data, expenses, descriptions: { ...data.descriptions, [cat]: nextSaved } }, undo: { cat, changed, savedBefore: saved } };
}

export function undoMerge(data, undo) {
  const back = new Map(undo.changed.map(c => [c.id, c.old]));
  return {
    ...data,
    expenses: data.expenses.map(e => (back.has(e.id) ? { ...e, description: back.get(e.id) } : e)),
    descriptions: { ...data.descriptions, [undo.cat]: undo.savedBefore },
  };
}

const CJK = /[\u3000-\u9fff\uf900-\ufaff\uff00-\uffef]/;
const normalize = s => s.trim().toLowerCase().replace(/\s+/g, " ");
const normalizeCjk = s => s.replace(/[\s\p{P}]/gu, "");

function editDistanceAtMostOne(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

// Two neighbouring letters swapped, e.g. "Grocery" vs "Grocrey".
function isAdjacentSwap(a, b) {
  if (a.length !== b.length) return false;
  const diff = [];
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) diff.push(i);
  return diff.length === 2 && diff[1] === diff[0] + 1 && a[diff[0]] === b[diff[1]] && a[diff[1]] === b[diff[0]];
}

// Rule-based (no AI) similarity: case/spaces, singular-plural, one letter different or two letters swapped (5+ letters, non-Chinese),
// exact match after removing spaces/punctuation for Chinese.
export function isSimilar(a, b) {
  if (a === b) return false;
  if (CJK.test(a) || CJK.test(b)) return normalizeCjk(a) === normalizeCjk(b);
  const x = normalize(a), y = normalize(b);
  if (x === y) return true;
  if (x + "s" === y || y + "s" === x || x + "es" === y || y + "es" === x) return true;
  return Math.min(x.length, y.length) >= 5 && (editDistanceAtMostOne(x, y) || isAdjacentSwap(x, y));
}

export const suggestionKey = (cat, texts) => `${cat}|${[...texts].sort().join("|")}`;

// Groups of similar descriptions in a category. Target = saved description if any, else the most used.
export function findSuggestions(counts, saved, cat, dismissed = []) {
  const n = counts.length, parent = counts.map((_, i) => i);
  const find = i => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (isSimilar(counts[i].text, counts[j].text)) parent[find(i)] = find(j);
  const groups = {};
  counts.forEach((c, i) => { (groups[find(i)] ||= []).push(c); });
  return Object.values(groups).filter(g => g.length > 1).map(g => {
    const target = (g.find(c => saved.includes(c.text)) || [...g].sort((a, b) => b.count - a.count)[0]).text;
    return { key: suggestionKey(cat, g.map(c => c.text)), target, items: g };
  }).filter(s => !dismissed.includes(s.key));
}

// ---------- plan ----------
export const planFor = (plan, month) => plan.overrides[month] ?? plan.defaultPlan;
export const planTotal = p => Object.values(p).reduce((s, v) => s + v, 0);

// ---------- calculations ----------
export const sum = list => list.reduce((s, e) => s + Number(e.amount || 0), 0);

export function groupTotals(list, keyFn) {
  const totals = {};
  for (const e of list) { const k = keyFn(e); totals[k] = (totals[k] || 0) + Number(e.amount || 0); }
  return Object.entries(totals).map(([name, value]) => ({ name, value })).filter(x => x.value > 0).sort((a, b) => b.value - a.value);
}

// For category pies: match a record to a saved description (ignoring capitals/extra spaces), else "Other".
export function savedBucket(description, saved) {
  const n = normalize(description || "");
  return saved.find(s => normalize(s) === n) ?? OTHER_SLICE;
}

export function addMonths(month, n) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

export function monthsBetween(from, to) {
  if (from > to) [from, to] = [to, from];
  const out = [];
  for (let m = from; m <= to && out.length < 600; m = addMonths(m, 1)) out.push(m);
  return out;
}

// Time range shared by the pie chart and the line chart: "ALL", "6M", "12M", "YEAR", "CUSTOM".
export function rangeMonths(range, from, to, nowMonth, expenses) {
  if (range === "6M") return monthsBetween(addMonths(nowMonth, -5), nowMonth);
  if (range === "12M") return monthsBetween(addMonths(nowMonth, -11), nowMonth);
  if (range === "YEAR") return monthsBetween(`${nowMonth.slice(0, 4)}-01`, nowMonth);
  if (range === "ALL") {
    const first = expenses.reduce((m, e) => (e.date.slice(0, 7) < m ? e.date.slice(0, 7) : m), nowMonth);
    const last = expenses.reduce((m, e) => (e.date.slice(0, 7) > m ? e.date.slice(0, 7) : m), nowMonth);
    return monthsBetween(first, last);
  }
  return monthsBetween(from, to);
}

export function monthlySeries(expenses, months, category = null) {
  const totals = {};
  for (const e of expenses) {
    if (category && e.category !== category) continue;
    const m = e.date.slice(0, 7);
    totals[m] = (totals[m] || 0) + Number(e.amount || 0);
  }
  return months.map(m => ({ month: m, value: totals[m] || 0 }));
}
