import { useEffect, useMemo, useRef, useState } from "react";
import {
  STORAGE_KEY, SNAPSHOT_KEY, OTHER_SLICE, label, localDate, localMonth, loadData, normalizeData,
  addCategory, renameCategory, removeCategory, addSaved, renameSaved, removeSaved,
  descriptionCounts, mergeDescriptions, undoMerge, findSuggestions,
  planFor, planTotal, sum, groupTotals, savedBucket, addMonths, rangeMonths, monthlySeries,
} from "./lib/data.js";
import { PALETTE, PieWithLegend, LineChart } from "./components/Charts.jsx";

const TEXT = {
  en: {
    appTitle: "Expense Tracker", dashboard: "Dashboard", expenses: "Expenses", settings: "Settings",
    year: "Year", month: "Month", monthSpending: "This month", yearSpending: "This year", budgetLeft: "Budget left", overBudget: "Over budget", noPlan: "No plan set", planned: "Planned", unplanned: "Unplanned spending", setPlanHint: "Set your monthly plan in Settings.",
    pieTitle: "Spending by category", noData: "No spending in this period.",
    categoryDetail: "Category details", spentOfPlan: "of", allIn: "100% in", otherDesc: "Other",
    trend: "Spending trend", total: "All expenses", custom: "Custom", from: "From", to: "To", thisYear: "This year", all: "All", tapHint: "Tap the chart to read a month. Up to 3 categories.",
    scaleAmount: "Amount", scaleShape: "Trend shape", shapeNote: "Trend shape: each line is stretched to its own highest month so you can compare how they move. Tap a month for the real amounts.",
    addExpense: "Add expense", updateExpense: "Update expense", cancel: "Cancel", date: "Date", category: "Category", description: "Description (optional)", savedHint: "Tap a saved description or type your own.", amountHkd: "Amount (HKD)", requiredMessage: "Please enter a date and an amount greater than zero.",
    history: "Expense history", search: "Search expenses", edit: "Edit", delete: "Delete", noExpenses: "No expenses yet.", noMatches: "No matching expenses.", records: "records", confirmDelete: "Delete this expense?",
    categories: "Categories & saved descriptions", categoryHelp: "Tap a category to manage its saved descriptions.", newCategory: "New category", newSaved: "New saved description", add: "Add", rename: "Rename", remove: "Remove", renamePrompt: "New name", nameExists: "That name already exists.", nameRequired: "Please enter a name.", categoryInUse: "Expenses in this category will move to \"Other\" (or the first category). Their descriptions are kept. Continue?", renameSavedConfirm: n => `${n} record(s) with this description will also be renamed. Continue?`, lastCategory: "At least one category must remain.", noSaved: "No saved descriptions yet.",
    cleanup: "Clean up descriptions", cleanupHelp: "Fix typos in past records. Only the description changes - date, category and amount are never touched.", suggestions: "Looks similar", noSuggestions: "No similar descriptions found.", mergeInto: "Merge into", dismiss: "Dismiss", allDescriptions: "All descriptions in this category", tickHint: "Tick the descriptions to combine, then choose the correct one.", correctName: "Correct description", preview: (n, from, to) => `${n} record(s) will change from ${from} → ${to}`, merge: "Merge", undo: "Undo last merge", merged: n => `${n} record(s) updated.`, undone: "Last merge undone.", noDescriptions: "No descriptions in this category yet.",
    plan: "Monthly expense plan", planHelp: "Leave a category blank to keep it out of the plan.", defaultPlan: "Default plan", monthOverride: "Month override", usingDefault: "This month uses the default plan.", customize: "Customize this month", resetDefault: "Reset to default", customMonths: "Custom months", planTotal: "Plan total", customTag: "custom",
    language: "Language", appearance: "Appearance", lightMode: "Light", darkMode: "Dark",
    dataBackup: "Data backup", backupHelp: "Your data is stored only in this browser. Export a backup regularly and keep it in OneDrive or iCloud. Importing replaces the current data in this browser.", exportBackup: "Export backup", importBackup: "Import backup", exportSuccess: "Backup downloaded.", importSuccess: "Backup imported successfully.", importError: "The selected file is not a valid Expense Tracker backup.", importConfirm: "Importing will replace all data in this browser. Continue?", lastBackup: "Last backup", never: "never", snapshot: "Download pre-V7 safety copy",
    clearData: "Clear all expenses", clearConfirm: "Delete all expenses from this browser? This cannot be undone.",
  },
  zh: {
    appTitle: "個人開支追蹤", dashboard: "總覽", expenses: "開支", settings: "設定",
    year: "年份", month: "月份", monthSpending: "本月開支", yearSpending: "本年開支", budgetLeft: "預算餘額", overBudget: "超出預算", noPlan: "未設定計劃", planned: "計劃", unplanned: "計劃以外開支", setPlanHint: "請在設定中設定每月開支計劃。",
    pieTitle: "按類別劃分開支", noData: "此期間沒有開支。",
    categoryDetail: "類別明細", spentOfPlan: "／", allIn: "全部屬於", otherDesc: "其他",
    trend: "開支趨勢", total: "全部開支", custom: "自訂", from: "由", to: "至", thisYear: "今年", all: "全部", tapHint: "點按圖表查看該月數值。最多 3 個類別。",
    scaleAmount: "金額", scaleShape: "趨勢形狀", shapeNote: "趨勢形狀：每條線按其自身最高月份伸展，方便比較升跌。點按月份可查看實際金額。",
    addExpense: "新增開支", updateExpense: "更新開支", cancel: "取消", date: "日期", category: "類別", description: "描述（選填）", savedHint: "點選已儲存的描述，或自行輸入。", amountHkd: "金額（港元）", requiredMessage: "請輸入日期及大於零的金額。",
    history: "開支記錄", search: "搜尋開支", edit: "編輯", delete: "刪除", noExpenses: "暫時沒有開支。", noMatches: "沒有符合的開支。", records: "筆記錄", confirmDelete: "確定刪除此開支？",
    categories: "類別及常用描述", categoryHelp: "點按類別以管理常用描述。", newCategory: "新類別", newSaved: "新常用描述", add: "新增", rename: "重新命名", remove: "移除", renamePrompt: "新名稱", nameExists: "此名稱已存在。", nameRequired: "請輸入名稱。", categoryInUse: "此類別的開支會移至「其他」（或第一個類別），描述會保留。是否繼續？", renameSavedConfirm: n => `使用此描述的 ${n} 筆記錄亦會一併更改。是否繼續？`, lastCategory: "必須保留至少一個類別。", noSaved: "暫時沒有常用描述。",
    cleanup: "整理描述", cleanupHelp: "修正過往記錄的錯字。只會更改描述，日期、類別及金額不會改動。", suggestions: "疑似相同", noSuggestions: "沒有發現相似的描述。", mergeInto: "合併為", dismiss: "忽略", allDescriptions: "此類別的所有描述", tickHint: "勾選要合併的描述，再選擇正確名稱。", correctName: "正確描述", preview: (n, from, to) => `${n} 筆記錄會由 ${from} 改為 ${to}`, merge: "合併", undo: "復原上一次合併", merged: n => `已更新 ${n} 筆記錄。`, undone: "已復原上一次合併。", noDescriptions: "此類別暫時沒有描述。",
    plan: "每月開支計劃", planHelp: "留空的類別不會計入計劃。", defaultPlan: "預設計劃", monthOverride: "個別月份", usingDefault: "此月份使用預設計劃。", customize: "自訂此月份", resetDefault: "重設為預設", customMonths: "已自訂月份", planTotal: "計劃總額", customTag: "自訂",
    language: "語言", appearance: "外觀", lightMode: "淺色", darkMode: "深色",
    dataBackup: "資料備份", backupHelp: "資料只儲存在此瀏覽器。請定期匯出備份並存放於 OneDrive 或 iCloud。匯入會取代此瀏覽器目前的資料。", exportBackup: "匯出備份", importBackup: "匯入備份", exportSuccess: "備份已下載。", importSuccess: "備份已成功匯入。", importError: "所選檔案不是有效的開支追蹤備份。", importConfirm: "匯入會取代此瀏覽器內所有資料。是否繼續？", lastBackup: "上次備份", never: "從未", snapshot: "下載 V7 升級前的安全副本",
    clearData: "清除所有開支", clearConfirm: "確定刪除此瀏覽器內的所有開支？此操作無法復原。",
  },
};

const money = value => new Intl.NumberFormat("en-HK", { style: "currency", currency: "HKD", maximumFractionDigits: 2 }).format(Number(value || 0));
const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const monthName = (m, lang) => lang === "zh" ? `${m}月` : MONTHS_EN[m - 1];
const TWO_COLS = "grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2"; // equal columns that never overflow (iPhone fix)

function formatDate(value, lang) {
  if (!value) return "";
  const [y, m, d] = value.split("-").map(Number);
  return new Intl.DateTimeFormat(lang === "zh" ? "zh-HK" : "en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(y, m - 1, d));
}

function SummaryCard({ card, muted, label: text, value, negative, note, wide }) {
  return <div className={`${card} p-4 ${wide ? "col-span-2 lg:col-span-1" : ""}`}><p className={`text-xs ${muted}`}>{text}</p><p className={`mt-1 text-lg font-black sm:text-xl ${negative ? "text-red-500" : ""}`}>{value}</p>{note && <p className={`mt-1 text-xs ${muted}`}>{note}</p>}</div>;
}

export default function App() {
  const [data, setData] = useState(() => loadData());
  const importRef = useRef(null);
  const nowMonth = localMonth();
  const { expenses, categories, descriptions, plan, language, darkMode } = data;
  const t = TEXT[language];
  const L = name => label(name, language);
  const update = patch => setData(d => ({ ...d, ...(typeof patch === "function" ? patch(d) : patch) }));

  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }, [data]);

  // ---------- UI state ----------
  const [tab, setTab] = useState("expenses");
  const [selYear, setSelYear] = useState(nowMonth.slice(0, 4));
  const [selMonth, setSelMonth] = useState(nowMonth.slice(5, 7));
  const selectedMonth = `${selYear}-${selMonth}`;
  const [editingId, setEditingId] = useState(null);
  const [date, setDate] = useState(localDate());
  const [category, setCategory] = useState(categories[0]);
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [search, setSearch] = useState("");
  const [formError, setFormError] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [newSaved, setNewSaved] = useState("");
  const [openCat, setOpenCat] = useState(null);
  const [nameError, setNameError] = useState("");
  const [backupMessage, setBackupMessage] = useState("");
  const [planMode, setPlanMode] = useState("default");
  const [planMonth, setPlanMonth] = useState(nowMonth);
  const defaultRange = { range: "12M", from: addMonths(nowMonth, -11), to: nowMonth };
  const [pieRange, setPieRange] = useState(defaultRange);
  const [trendRange, setTrendRange] = useState(defaultRange);
  const [showTotal, setShowTotal] = useState(true);
  const [chips, setChips] = useState([]);
  const [scaleMode, setScaleMode] = useState("amount");
  const [cleanCat, setCleanCat] = useState(categories[0]);
  const [ticked, setTicked] = useState([]);
  const [target, setTarget] = useState("");
  const [lastUndo, setLastUndo] = useState(null);
  const [cleanMessage, setCleanMessage] = useState("");

  useEffect(() => { if (!categories.includes(category)) setCategory(categories[0]); }, [categories, category]);
  useEffect(() => { if (!categories.includes(cleanCat)) setCleanCat(categories[0]); }, [categories, cleanCat]);
  useEffect(() => { setChips(c => c.filter(x => categories.includes(x))); }, [categories]);
  useEffect(() => { if (!showTotal && !chips.length) setShowTotal(true); }, [showTotal, chips]); // the chart always shows at least one line

  const colorOf = name => PALETTE[Math.max(0, categories.indexOf(name)) % PALETTE.length];
  const savedOf = cat => descriptions[cat] || [];

  // ---------- dashboard numbers ----------
  const years = useMemo(() => [...new Set([nowMonth.slice(0, 4), ...expenses.map(e => e.date.slice(0, 4))])].sort().reverse(), [expenses, nowMonth]);
  const monthExpenses = useMemo(() => expenses.filter(e => e.date.startsWith(selectedMonth)), [expenses, selectedMonth]);
  const monthTotal = sum(monthExpenses);
  const yearTotal = sum(expenses.filter(e => e.date.startsWith(selYear)));
  const monthPlan = planFor(plan, selectedMonth);
  const monthPlanTotal = planTotal(monthPlan);
  const budgetLeft = monthPlanTotal - monthTotal;
  const unplannedTotal = sum(monthExpenses.filter(e => monthPlan[e.category] === undefined));

  const pieMonths = useMemo(() => rangeMonths(pieRange.range, pieRange.from, pieRange.to, nowMonth, expenses), [pieRange, expenses, nowMonth]);
  const pieSlices = useMemo(() => {
    const inRange = new Set(pieMonths);
    return groupTotals(expenses.filter(e => inRange.has(e.date.slice(0, 7))), e => e.category).map(x => ({ ...x, label: L(x.name), color: colorOf(x.name) }));
  }, [pieMonths, expenses, categories, language]);

  const categoryBlocks = groupTotals(monthExpenses, e => e.category).map(c => {
    const saved = savedOf(c.name);
    const slices = saved.length ? groupTotals(monthExpenses.filter(e => e.category === c.name), e => savedBucket(e.description, saved))
      .map((s, i) => ({ ...s, label: s.name === OTHER_SLICE ? t.otherDesc : s.name, color: s.name === OTHER_SLICE ? "#94a3b8" : PALETTE[i % PALETTE.length] })) : [];
    return { ...c, slices };
  });

  const trendMonths = useMemo(() => rangeMonths(trendRange.range, trendRange.from, trendRange.to, nowMonth, expenses), [trendRange, expenses, nowMonth]);
  const trendSeries = [
    ...(showTotal || !chips.length ? [{ name: "__total", label: t.total, color: darkMode ? "#f8fafc" : "#0f172a", bold: true, points: monthlySeries(expenses, trendMonths) }] : []),
    ...chips.map(c => ({ name: c, label: L(c), color: colorOf(c), points: monthlySeries(expenses, trendMonths, c) })),
  ];
  const monthLabel = (m, long) => {
    const [y, mm] = m.split("-").map(Number);
    if (long) return language === "zh" ? `${y}年${mm}月` : `${MONTHS_EN[mm - 1]} ${y}`;
    return language === "zh" ? `${String(y).slice(2)}/${mm}` : `${MONTHS_EN[mm - 1]} ${String(y).slice(2)}`;
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...expenses].filter(e => !q || [e.description, e.category, L(e.category), e.date, e.amount].join(" ").toLowerCase().includes(q))
      .sort((a, b) => b.date.localeCompare(a.date) || Number(b.id) - Number(a.id));
  }, [expenses, search, language]);

  // ---------- clean-up numbers ----------
  const cleanCounts = useMemo(() => descriptionCounts(expenses, cleanCat), [expenses, cleanCat]);
  const suggestions = useMemo(() => findSuggestions(cleanCounts, savedOf(cleanCat), cleanCat, data.dismissedSuggestions), [cleanCounts, descriptions, cleanCat, data.dismissedSuggestions]);
  const tickedCount = cleanCounts.filter(c => ticked.includes(c.text) && c.text !== target.trim()).reduce((s, c) => s + c.count, 0);

  // ---------- expense actions ----------
  function resetForm() {
    setEditingId(null); setDate(localDate()); setCategory(categories[0]); setDescription(""); setAmount(""); setFormError("");
  }

  function saveExpense(event) {
    event.preventDefault();
    const numeric = Number(amount);
    if (!date || !Number.isFinite(numeric) || numeric <= 0) return setFormError(t.requiredMessage);
    const record = { id: editingId ?? Date.now(), date, category, description: description.trim(), amount: numeric };
    update(d => ({ expenses: editingId !== null ? d.expenses.map(e => e.id === editingId ? { ...e, ...record } : e) : [record, ...d.expenses] }));
    resetForm(); // stays on Expenses; the dashboard month is not changed
  }

  function editExpense(e) {
    setEditingId(e.id); setDate(e.date); setCategory(e.category); setDescription(e.description); setAmount(String(e.amount)); setFormError(""); setTab("expenses"); window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function deleteExpense(id) {
    if (!window.confirm(t.confirmDelete)) return;
    update(d => ({ expenses: d.expenses.filter(e => e.id !== id) }));
    if (editingId === id) resetForm();
  }

  // ---------- category + saved description actions ----------
  const exists = (list, name) => list.some(x => x.toLowerCase() === name.toLowerCase());

  function submitCategory(event) {
    event.preventDefault();
    const name = newCategory.trim();
    if (!name) return setNameError(t.nameRequired);
    if (exists(categories, name)) return setNameError(t.nameExists);
    setData(d => addCategory(d, name)); setNewCategory(""); setNameError("");
  }

  function doRenameCategory(oldName) {
    const next = window.prompt(t.renamePrompt, oldName)?.trim();
    if (!next || next === oldName) return;
    if (exists(categories.filter(c => c !== oldName), next)) return window.alert(t.nameExists);
    setData(d => renameCategory(d, oldName, next));
    if (category === oldName) setCategory(next);
    if (openCat === oldName) setOpenCat(next);
    if (cleanCat === oldName) setCleanCat(next);
    setChips(c => c.map(x => x === oldName ? next : x));
    setLastUndo(null);
  }

  function doRemoveCategory(name) {
    if (categories.length <= 1) return window.alert(t.lastCategory);
    if (expenses.some(e => e.category === name) && !window.confirm(t.categoryInUse)) return;
    setData(d => removeCategory(d, name)); setLastUndo(null);
  }

  function submitSaved(event, cat) {
    event.preventDefault();
    const name = newSaved.trim();
    if (!name) return setNameError(t.nameRequired);
    if (exists(savedOf(cat), name)) return setNameError(t.nameExists);
    setData(d => addSaved(d, cat, name)); setNewSaved(""); setNameError("");
  }

  function doRenameSaved(cat, oldName) {
    const next = window.prompt(t.renamePrompt, oldName)?.trim();
    if (!next || next === oldName) return;
    if (exists(savedOf(cat).filter(s => s !== oldName), next)) return window.alert(t.nameExists);
    const affected = expenses.filter(e => e.category === cat && e.description === oldName).length;
    if (affected && !window.confirm(t.renameSavedConfirm(affected))) return;
    setData(d => renameSaved(d, cat, oldName, next)); setLastUndo(null);
  }

  // ---------- clean-up actions ----------
  function chooseCleanCat(cat) { setCleanCat(cat); setTicked([]); setTarget(""); setCleanMessage(""); }

  function runMerge(cat, fromTexts, to) {
    const name = to.trim();
    if (!name) return;
    const result = mergeDescriptions(data, cat, fromTexts, name);
    setData(result.data);
    setLastUndo(result.undo); setTicked([]); setTarget(""); setCleanMessage(t.merged(result.undo.changed.length));
  }

  function doUndo() {
    if (!lastUndo) return;
    setData(d => undoMerge(d, lastUndo)); setLastUndo(null); setCleanMessage(t.undone);
  }

  const dismissSuggestion = key => update(d => ({ dismissedSuggestions: [...d.dismissedSuggestions, key] }));

  // ---------- plan actions ----------
  const editingPlan = planMode === "default" ? plan.defaultPlan : plan.overrides[planMonth];
  function setPlanValue(cat, raw) {
    update(d => {
      const target = planMode === "default" ? { ...d.plan.defaultPlan } : { ...d.plan.overrides[planMonth] };
      if (raw === "") delete target[cat]; else target[cat] = Math.max(0, Number(raw) || 0);
      return { plan: planMode === "default" ? { ...d.plan, defaultPlan: target } : { ...d.plan, overrides: { ...d.plan.overrides, [planMonth]: target } } };
    });
  }
  const customizeMonth = () => update(d => ({ plan: { ...d.plan, overrides: { ...d.plan.overrides, [planMonth]: { ...d.plan.defaultPlan } } } }));
  const resetMonth = () => update(d => { const o = { ...d.plan.overrides }; delete o[planMonth]; return { plan: { ...d.plan, overrides: o } }; });

  // ---------- backup ----------
  function download(content, filename) {
    const url = URL.createObjectURL(new Blob([content], { type: "application/json" }));
    const a = document.createElement("a"); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
  }

  function exportBackup() {
    const stamp = new Date().toISOString();
    download(JSON.stringify({ app: "Expense Tracker V7", exportedAt: stamp, version: data.version, data: { ...data, lastBackupAt: stamp } }, null, 2), `expense-tracker-backup-${localDate()}.json`);
    update({ lastBackupAt: stamp }); setBackupMessage(t.exportSuccess);
  }

  async function importBackup(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const raw = parsed.data || parsed;
      if (!Array.isArray(raw) && !Array.isArray(raw.expenses)) throw new Error();
      if (!window.confirm(t.importConfirm)) return;
      const next = normalizeData(raw);
      setData(next); resetForm(); setLastUndo(null); setBackupMessage(TEXT[next.language].importSuccess);
    } catch {
      setBackupMessage(t.importError);
    } finally {
      event.target.value = "";
    }
  }

  const snapshotRaw = typeof localStorage !== "undefined" ? localStorage.getItem(SNAPSHOT_KEY) : null;

  function clearAll() {
    if (window.confirm(t.clearConfirm)) { update({ expenses: [] }); resetForm(); setLastUndo(null); }
  }

  // ---------- styles ----------
  const page = darkMode ? "min-h-screen bg-slate-950 text-slate-100" : "min-h-screen bg-slate-100 text-slate-900";
  const card = darkMode ? "rounded-2xl border border-slate-700 bg-slate-900" : "rounded-2xl border border-slate-200 bg-white";
  const input = darkMode ? "w-full min-w-0 rounded-xl border border-slate-700 bg-slate-950 p-3 text-slate-100 outline-none focus:ring-2 focus:ring-blue-500" : "w-full min-w-0 rounded-xl border border-slate-300 bg-white p-3 text-slate-900 outline-none focus:ring-2 focus:ring-blue-500";
  const muted = darkMode ? "text-slate-400" : "text-slate-500";
  const soft = darkMode ? "bg-slate-800" : "bg-slate-100";
  const border = darkMode ? "border-slate-700" : "border-slate-200";
  const pill = active => `rounded-full px-3 py-1.5 text-sm ${active ? "bg-blue-600 font-semibold text-white" : soft}`;
  const nav = [{ id: "expenses", label: t.expenses, icon: "$" }, { id: "dashboard", label: t.dashboard, icon: "◔" }, { id: "settings", label: t.settings, icon: "⚙" }];

  const yearMonthPickers = (y, setY, m, setM, yearList) => <div className={TWO_COLS}>
    <label className="block min-w-0"><span className={`text-xs ${muted}`}>{t.year}</span><select value={y} onChange={e => setY(e.target.value)} className={input}>{yearList.map(v => <option key={v} value={v}>{v}</option>)}</select></label>
    <label className="block min-w-0"><span className={`text-xs ${muted}`}>{t.month}</span><select value={m} onChange={e => setM(e.target.value)} className={input}>{Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0")).map(v => <option key={v} value={v}>{monthName(Number(v), language)}</option>)}</select></label>
  </div>;

  // Shared time range control: All / 6M / 12M / This year / Custom (From and To with Year + Month dropdowns).
  const rangeYears = [...new Set([...years, String(Number(nowMonth.slice(0, 4)) + 1)])].sort().reverse();
  const RangeControl = ({ value, onChange }) => <div className="space-y-3">
    <div className="flex flex-wrap gap-2">
      {[["ALL", t.all], ["6M", "6M"], ["12M", "12M"], ["YEAR", t.thisYear], ["CUSTOM", t.custom]].map(([id, text]) => <button key={id} type="button" onClick={() => onChange({ ...value, range: id })} className={pill(value.range === id)}>{text}</button>)}
    </div>
    {value.range === "CUSTOM" && <div className="space-y-2">
      {[["from", t.from], ["to", t.to]].map(([key, text]) => <div key={key}>
        <p className="mb-1 text-sm font-semibold">{text}</p>
        {yearMonthPickers(value[key].slice(0, 4), y => onChange({ ...value, [key]: `${y}-${value[key].slice(5, 7)}` }), value[key].slice(5, 7), m => onChange({ ...value, [key]: `${value[key].slice(0, 4)}-${m}` }), rangeYears)}
      </div>)}
    </div>}
  </div>;

  const quote = list => list.map(x => `"${x}"`).join(", ");

  return <div className={page}>
    <header className={`sticky top-0 z-30 h-16 border-b ${darkMode ? "border-slate-800 bg-slate-950" : "border-slate-200 bg-white"}`}>
      <div className="mx-auto flex h-full max-w-5xl items-center justify-between px-4">
        <button type="button" onClick={() => setTab("expenses")} className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-2xl bg-blue-600 text-xl font-black text-white">$</span><span className="font-bold">{t.appTitle}</span></button>
        <div className="flex gap-2"><button type="button" onClick={() => update(d => ({ language: d.language === "en" ? "zh" : "en" }))} className={`rounded-xl px-3 py-2 text-sm ${soft}`}>{language === "en" ? "中文" : "EN"}</button><button type="button" onClick={() => update(d => ({ darkMode: !d.darkMode }))} className={`rounded-xl px-3 py-2 ${soft}`}>{darkMode ? "☀" : "☾"}</button></div>
      </div>
    </header>

    <main className="mx-auto max-w-5xl px-4 pb-28 pt-5">
      {tab === "expenses" && <section className="space-y-5">
        <h1 className="text-3xl font-black">{t.expenses}</h1>
        <form onSubmit={saveExpense} className={`${card} space-y-3 p-4`}>
          <div className={TWO_COLS}>
            <label className="block min-w-0 space-y-1"><span className="text-sm font-semibold">{t.date}</span><input type="date" value={date} onChange={e => { setDate(e.target.value); setFormError(""); }} className={input} /></label>
            <label className="block min-w-0 space-y-1"><span className="text-sm font-semibold">{t.category}</span><select value={category} onChange={e => setCategory(e.target.value)} className={input}>{categories.map(name => <option key={name} value={name}>{L(name)}</option>)}</select></label>
          </div>
          <label className="block space-y-1"><span className="text-sm font-semibold">{t.amountHkd}</span><input type="number" inputMode="decimal" min="0.01" step="0.01" value={amount} onChange={e => { setAmount(e.target.value); setFormError(""); }} className={input} /></label>
          <div className="space-y-1">
            <label className="block space-y-1"><span className="text-sm font-semibold">{t.description}</span><input value={description} onChange={e => setDescription(e.target.value)} className={input} /></label>
            {savedOf(category).length > 0 && <>
              <p className={`text-xs ${muted}`}>{t.savedHint}</p>
              <div className="flex flex-wrap gap-2">{savedOf(category).map(s => <button key={s} type="button" onClick={() => setDescription(s)} className={pill(description === s)}>{s}</button>)}</div>
            </>}
          </div>
          {formError && <p className="text-sm text-red-500">{formError}</p>}
          <div className="flex gap-2"><button type="submit" className="flex-1 rounded-xl bg-blue-600 p-3 font-semibold text-white">{editingId !== null ? t.updateExpense : t.addExpense}</button>{editingId !== null && <button type="button" onClick={resetForm} className="rounded-xl bg-slate-500 px-4 text-white">{t.cancel}</button>}</div>
        </form>
        <div>
          <div className="mb-3"><h2 className="text-xl font-bold">{t.history}</h2><p className={`text-sm ${muted}`}>{expenses.length} {t.records}</p></div>
          <input type="search" value={search} onChange={e => setSearch(e.target.value)} className={`${input} mb-4`} placeholder={t.search} />
          <div className="space-y-3">
            {filtered.map(e => <article key={e.id} className={`${card} p-4`}><div className="flex items-start justify-between gap-4"><div className="min-w-0">
              <h3 className="truncate font-bold">{e.description || L(e.category)}</h3>
              <p className="text-sm font-semibold text-blue-600">{L(e.category)}</p>
              <p className={`text-sm ${muted}`}>{formatDate(e.date, language)}</p>
              <p className="mt-1 font-bold">{money(e.amount)}</p>
            </div><div className="flex flex-col gap-2">
              <button type="button" onClick={() => editExpense(e)} className="rounded-lg bg-amber-500 px-3 py-2 text-sm font-semibold text-white">{t.edit}</button>
              <button type="button" onClick={() => deleteExpense(e.id)} className="rounded-lg bg-red-500 px-3 py-2 text-sm font-semibold text-white">{t.delete}</button>
            </div></div></article>)}
            {!expenses.length && <div className={`${card} p-8 text-center ${muted}`}>{t.noExpenses}</div>}
            {expenses.length > 0 && !filtered.length && <div className={`${card} p-8 text-center ${muted}`}>{t.noMatches}</div>}
          </div>
        </div>
      </section>}

      {tab === "dashboard" && <section className="space-y-5">
        <h1 className="text-3xl font-black">{t.dashboard}</h1>
        <div className={`sticky top-16 z-20 -mx-4 px-4 py-2 ${darkMode ? "bg-slate-950" : "bg-slate-100"}`}>{yearMonthPickers(selYear, setSelYear, selMonth, setSelMonth, years)}</div>

        {/* 1. Summary cards (selected month / year) */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          <SummaryCard card={card} muted={muted} label={t.monthSpending} value={money(monthTotal)} />
          {monthPlanTotal > 0
            ? <SummaryCard card={card} muted={muted} label={budgetLeft < 0 ? t.overBudget : t.budgetLeft} value={money(Math.abs(budgetLeft))} negative={budgetLeft < 0} note={`${t.planned} ${money(monthPlanTotal)}`} />
            : <SummaryCard card={card} muted={muted} label={t.budgetLeft} value={t.noPlan} note={t.setPlanHint} />}
          <SummaryCard card={card} muted={muted} label={t.yearSpending} value={money(yearTotal)} wide />
        </div>
        {monthPlanTotal > 0 && unplannedTotal > 0 && <p className={`text-sm ${muted}`}>{t.unplanned}: <strong className="text-amber-500">{money(unplannedTotal)}</strong></p>}

        {/* 2. One pie chart with its own time range */}
        <div className={`${card} space-y-4 p-5`}>
          <h2 className="text-lg font-bold">{t.pieTitle}</h2>
          <RangeControl value={pieRange} onChange={setPieRange} />
          <p className={`text-xs ${muted}`}>{monthLabel(pieMonths[0], true)} – {monthLabel(pieMonths[pieMonths.length - 1], true)}</p>
          {pieSlices.length ? <PieWithLegend slices={pieSlices} money={money} dark={darkMode} /> : <p className={`py-8 text-center ${muted}`}>{t.noData}</p>}
        </div>

        {/* 3. Spending trend */}
        <div className={`${card} space-y-3 p-5`}>
          <h2 className="text-lg font-bold">{t.trend}</h2>
          <RangeControl value={trendRange} onChange={setTrendRange} />
          <div className={`grid grid-cols-2 gap-1 rounded-xl p-1 ${soft}`}>
            {[["amount", t.scaleAmount], ["shape", t.scaleShape]].map(([id, text]) => <button key={id} type="button" onClick={() => setScaleMode(id)} className={`rounded-lg p-2 text-sm ${scaleMode === id ? "bg-blue-600 font-semibold text-white" : ""}`}>{text}</button>)}
          </div>
          <LineChart series={trendSeries} months={trendMonths} monthLabel={monthLabel} money={money} dark={darkMode} mode={scaleMode} />
          {scaleMode === "shape" && <p className="rounded-xl bg-amber-100 p-2 text-xs text-amber-900">{t.shapeNote}</p>}
          <p className={`text-xs ${muted}`}>{t.tapHint}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setShowTotal(v => !v)} className={`rounded-full border px-3 py-1.5 text-sm ${showTotal || !chips.length ? (darkMode ? "border-slate-100 bg-slate-100 font-semibold text-slate-900" : "border-slate-900 bg-slate-900 font-semibold text-white") : darkMode ? "border-slate-700" : "border-slate-300"}`}>{t.total}</button>
            {categories.map(c => {
              const active = chips.includes(c);
              return <button key={c} type="button" disabled={!active && chips.length >= 3} onClick={() => setChips(list => active ? list.filter(x => x !== c) : [...list, c])}
                className={`rounded-full border px-3 py-1.5 text-sm disabled:opacity-40 ${active ? "font-semibold text-white" : darkMode ? "border-slate-700" : "border-slate-300"}`}
                style={active ? { background: colorOf(c), borderColor: colorOf(c) } : undefined}>{L(c)}</button>;
            })}
          </div>
        </div>

        {/* 4. Category details (selected month) */}
        {categoryBlocks.length > 0 && <div className="space-y-3">
          <h2 className="text-lg font-bold">{t.categoryDetail} · {monthLabel(selectedMonth, true)}</h2>
          {categoryBlocks.map(c => {
            const planned = monthPlan[c.name];
            const over = planned !== undefined && c.value > planned;
            return <div key={c.name} className={`${card} p-5`}>
              <div className="flex items-baseline justify-between gap-2"><h3 className="flex items-center gap-2 font-bold"><span className="h-3 w-3 rounded-full" style={{ background: colorOf(c.name) }} />{L(c.name)}</h3>
                <p className="text-right text-sm"><strong className={over ? "text-red-500" : ""}>{money(c.value)}</strong>{planned !== undefined && <span className={muted}> {t.spentOfPlan} {money(planned)}</span>}</p></div>
              {planned !== undefined && <div className={`mt-2 h-2 overflow-hidden rounded-full ${soft}`}><div className={`h-full rounded-full ${over ? "bg-red-500" : "bg-emerald-500"}`} style={{ width: `${planned ? Math.min(100, c.value / planned * 100) : 100}%` }} /></div>}
              {c.slices.length === 1 && <p className={`mt-3 text-sm ${muted}`}>{t.allIn} <strong>{c.slices[0].label}</strong></p>}
              {c.slices.length > 1 && <div className="mt-4"><PieWithLegend slices={c.slices} money={money} dark={darkMode} size={140} /></div>}
            </div>;
          })}
        </div>}
      </section>}

      {tab === "settings" && <section className="space-y-5"><h1 className="text-3xl font-black">{t.settings}</h1>

        <div className={`${card} p-5`}>
          <h2 className="text-lg font-bold">{t.categories}</h2><p className={`mt-1 text-sm ${muted}`}>{t.categoryHelp}</p>
          <form onSubmit={submitCategory} className="mt-4 flex gap-2"><input value={newCategory} onChange={e => { setNewCategory(e.target.value); setNameError(""); }} className={input} placeholder={t.newCategory} /><button type="submit" className="shrink-0 rounded-xl bg-blue-600 px-4 font-semibold text-white">{t.add}</button></form>
          {nameError && <p className="mt-2 text-sm text-red-500">{nameError}</p>}
          <div className="mt-4 space-y-2">{categories.map(name => <div key={name} className={`rounded-xl border ${border}`}>
            <div className="flex items-center justify-between gap-2 p-3">
              <button type="button" onClick={() => { setOpenCat(openCat === name ? null : name); setNewSaved(""); setNameError(""); }} className="flex min-w-0 flex-1 items-center gap-2 text-left"><span className={muted}>{openCat === name ? "▾" : "▸"}</span><span className="truncate">{L(name)}</span><span className={`text-xs ${muted}`}>({savedOf(name).length})</span></button>
              <div className="flex shrink-0 gap-1"><button type="button" onClick={() => doRenameCategory(name)} className={`rounded-lg px-2 py-1.5 text-xs ${soft}`}>{t.rename}</button><button type="button" onClick={() => doRemoveCategory(name)} className="rounded-lg px-2 py-1.5 text-xs text-red-500">{t.remove}</button></div>
            </div>
            {openCat === name && <div className={`space-y-2 border-t p-3 ${border}`}>
              {!savedOf(name).length && <p className={`pl-5 text-sm ${muted}`}>{t.noSaved}</p>}
              {savedOf(name).map(s => <div key={s} className="flex items-center justify-between gap-2 pl-5 text-sm">
                <span className="truncate">{s}</span>
                <div className="flex gap-1"><button type="button" onClick={() => doRenameSaved(name, s)} className={`rounded-lg px-3 py-1.5 ${soft}`}>{t.rename}</button><button type="button" onClick={() => setData(d => removeSaved(d, name, s))} className="rounded-lg px-3 py-1.5 text-red-500">{t.remove}</button></div>
              </div>)}
              <form onSubmit={e => submitSaved(e, name)} className="flex gap-2 pl-5"><input value={newSaved} onChange={e => { setNewSaved(e.target.value); setNameError(""); }} className={`${input} p-2`} placeholder={t.newSaved} /><button type="submit" className="shrink-0 rounded-xl bg-blue-600 px-3 text-sm font-semibold text-white">{t.add}</button></form>
            </div>}
          </div>)}</div>
        </div>

        <div className={`${card} space-y-4 p-5`}>
          <div><h2 className="text-lg font-bold">{t.cleanup}</h2><p className={`mt-1 text-sm ${muted}`}>{t.cleanupHelp}</p></div>
          <select value={cleanCat} onChange={e => chooseCleanCat(e.target.value)} className={input}>{categories.map(c => <option key={c} value={c}>{L(c)}</option>)}</select>
          {cleanMessage && <p className="text-sm font-semibold text-blue-500">{cleanMessage}</p>}
          {lastUndo && <button type="button" onClick={doUndo} className="w-full rounded-xl border border-slate-400 p-3 text-sm font-semibold">↶ {t.undo}</button>}

          {!cleanCounts.length ? <p className={`text-sm ${muted}`}>{t.noDescriptions}</p> : <>
            <div>
              <h3 className="mb-2 font-semibold">{t.suggestions}</h3>
              {!suggestions.length && <p className={`text-sm ${muted}`}>{t.noSuggestions}</p>}
              <div className="space-y-2">{suggestions.map(s => {
                const from = s.items.filter(i => i.text !== s.target);
                const n = from.reduce((a, i) => a + i.count, 0);
                return <div key={s.key} className="rounded-xl border border-amber-400 p-3 text-sm">
                  <p>{s.items.map(i => `${i.text} (${i.count})`).join(" · ")}</p>
                  <p className={`mt-1 text-xs ${muted}`}>{t.preview(n, quote(from.map(i => i.text)), `"${s.target}"`)}</p>
                  <div className="mt-2 flex gap-2">
                    <button type="button" onClick={() => runMerge(cleanCat, from.map(i => i.text), s.target)} className="rounded-lg bg-blue-600 px-3 py-2 font-semibold text-white">{t.mergeInto} "{s.target}"</button>
                    <button type="button" onClick={() => { setTicked(s.items.map(i => i.text)); setTarget(s.target); }} className={`rounded-lg px-3 py-2 ${soft}`}>{t.edit}</button>
                    <button type="button" onClick={() => dismissSuggestion(s.key)} className={`rounded-lg px-3 py-2 ${muted}`}>{t.dismiss}</button>
                  </div>
                </div>;
              })}</div>
            </div>

            <div>
              <h3 className="font-semibold">{t.allDescriptions}</h3>
              <p className={`mb-2 text-xs ${muted}`}>{t.tickHint}</p>
              <div className={`max-h-72 space-y-1 overflow-y-auto rounded-xl border p-2 ${border}`}>{cleanCounts.map(c => <label key={c.text} className="flex items-center gap-3 rounded-lg p-2 text-sm">
                <input type="checkbox" checked={ticked.includes(c.text)} onChange={e => setTicked(list => e.target.checked ? [...list, c.text] : list.filter(x => x !== c.text))} className="h-4 w-4 shrink-0" />
                <span className="min-w-0 flex-1 truncate">{c.text}</span><span className={muted}>{c.count}</span>
              </label>)}</div>
            </div>

            {ticked.length > 0 && <div className="space-y-2">
              <label className="block space-y-1"><span className="text-sm font-semibold">{t.correctName}</span><input value={target} onChange={e => setTarget(e.target.value)} className={input} /></label>
              <div className="flex flex-wrap gap-2">{[...new Set([...ticked, ...savedOf(cleanCat)])].map(s => <button key={s} type="button" onClick={() => setTarget(s)} className={pill(target === s)}>{s}</button>)}</div>
              {target.trim() && tickedCount > 0 && <p className={`text-sm ${muted}`}>{t.preview(tickedCount, quote(ticked.filter(x => x !== target.trim())), `"${target.trim()}"`)}</p>}
              <button type="button" disabled={!target.trim() || tickedCount === 0} onClick={() => runMerge(cleanCat, ticked, target)} className="w-full rounded-xl bg-blue-600 p-3 font-semibold text-white disabled:opacity-40">{t.merge}</button>
            </div>}
          </>}
        </div>

        <div className={`${card} space-y-4 p-5`}>
          <div><h2 className="text-lg font-bold">{t.plan}</h2><p className={`mt-1 text-sm ${muted}`}>{t.planHelp}</p></div>
          <div className={TWO_COLS}>
            <button type="button" onClick={() => setPlanMode("default")} className={`rounded-xl p-3 ${planMode === "default" ? "bg-blue-600 font-semibold text-white" : soft}`}>{t.defaultPlan}</button>
            <button type="button" onClick={() => setPlanMode("month")} className={`rounded-xl p-3 ${planMode === "month" ? "bg-blue-600 font-semibold text-white" : soft}`}>{t.monthOverride}</button>
          </div>
          {planMode === "month" && <>
            {yearMonthPickers(planMonth.slice(0, 4), y => setPlanMonth(`${y}-${planMonth.slice(5, 7)}`), planMonth.slice(5, 7), m => setPlanMonth(`${planMonth.slice(0, 4)}-${m}`), rangeYears)}
            {Object.keys(plan.overrides).length > 0 && <div><p className={`mb-1 text-xs ${muted}`}>{t.customMonths}</p><div className="flex flex-wrap gap-2">{Object.keys(plan.overrides).sort().map(m => <button key={m} type="button" onClick={() => setPlanMonth(m)} className={pill(m === planMonth)}>{monthLabel(m, true)} · {t.customTag}</button>)}</div></div>}
            {!plan.overrides[planMonth] && <div className={`rounded-xl p-3 text-sm ${soft}`}><p>{t.usingDefault}</p><button type="button" onClick={customizeMonth} className="mt-2 rounded-lg bg-blue-600 px-3 py-2 font-semibold text-white">{t.customize}</button></div>}
          </>}
          {editingPlan && <>
            <div className="space-y-2">{categories.map(c => <label key={c} className="flex items-center justify-between gap-3">
              <span className="flex min-w-0 flex-1 items-center gap-2 text-sm"><span className="h-3 w-3 shrink-0 rounded-full" style={{ background: colorOf(c) }} /><span className="truncate">{L(c)}</span></span>
              <input type="number" inputMode="numeric" min="0" step="1" value={editingPlan[c] ?? ""} onChange={e => setPlanValue(c, e.target.value)} className={`${input.replace("w-full ", "")} w-32 shrink-0 p-2 text-right`} placeholder="—" />
            </label>)}</div>
            <div className={`flex justify-between rounded-xl p-3 font-bold ${soft}`}><span>{t.planTotal}</span><span>{money(planTotal(editingPlan))}</span></div>
            {planMode === "month" && <button type="button" onClick={resetMonth} className="w-full rounded-xl border border-slate-400 p-3 text-sm font-semibold">{t.resetDefault}</button>}
          </>}
        </div>

        <div className={`${card} p-5`}><h2 className="text-lg font-bold">{t.language}</h2><div className={`mt-3 ${TWO_COLS}`}>
          <button type="button" onClick={() => update({ language: "en" })} className={`rounded-xl p-3 ${language === "en" ? "bg-blue-600 font-semibold text-white" : soft}`}>English</button>
          <button type="button" onClick={() => update({ language: "zh" })} className={`rounded-xl p-3 ${language === "zh" ? "bg-blue-600 font-semibold text-white" : soft}`}>繁體中文</button>
        </div></div>

        <div className={`${card} p-5`}><h2 className="text-lg font-bold">{t.appearance}</h2><div className={`mt-3 ${TWO_COLS}`}>
          <button type="button" onClick={() => update({ darkMode: false })} className={`rounded-xl p-3 ${!darkMode ? "bg-blue-600 font-semibold text-white" : soft}`}>☀ {t.lightMode}</button>
          <button type="button" onClick={() => update({ darkMode: true })} className={`rounded-xl p-3 ${darkMode ? "bg-blue-600 font-semibold text-white" : soft}`}>☾ {t.darkMode}</button>
        </div></div>

        <div className={`${card} p-5`}>
          <h2 className="text-lg font-bold">{t.dataBackup}</h2><p className={`mt-1 text-sm ${muted}`}>{t.backupHelp}</p>
          <p className={`mt-2 text-sm ${muted}`}>{t.lastBackup}: {data.lastBackupAt ? formatDate(localDate(new Date(data.lastBackupAt)), language) : t.never}</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <button type="button" onClick={exportBackup} className="rounded-xl bg-blue-600 p-3 font-semibold text-white">{t.exportBackup}</button>
            <button type="button" onClick={() => importRef.current?.click()} className="rounded-xl bg-emerald-600 p-3 font-semibold text-white">{t.importBackup}</button>
          </div>
          {snapshotRaw && <button type="button" onClick={() => download(snapshotRaw, "expense-tracker-pre-v7-safety-copy.json")} className={`mt-2 w-full rounded-xl p-3 text-sm ${soft}`}>{t.snapshot}</button>}
          <input ref={importRef} type="file" accept=".json,application/json" className="hidden" onChange={importBackup} />
          {backupMessage && <p className="mt-3 text-sm font-semibold text-blue-500">{backupMessage}</p>}
        </div>

        <div className={`${card} p-5`}><button type="button" onClick={clearAll} className="w-full rounded-xl border border-red-500 p-3 font-semibold text-red-500">{t.clearData}</button></div>
      </section>}
    </main>

    <nav className={`fixed bottom-0 left-0 right-0 z-40 border-t p-2 ${darkMode ? "border-slate-800 bg-slate-950" : "border-slate-200 bg-white"}`}><div className="mx-auto grid max-w-xl grid-cols-3 gap-1">{nav.map(item => <button key={item.id} type="button" onClick={() => setTab(item.id)} className={tab === item.id ? "flex min-w-0 flex-col items-center rounded-xl bg-blue-600 p-2 text-xs font-semibold text-white" : `flex min-w-0 flex-col items-center rounded-xl p-2 text-xs ${muted}`}><span className="text-lg">{item.icon}</span><span className="truncate">{item.label}</span></button>)}</div></nav>
  </div>;
}
