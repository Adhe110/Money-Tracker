const STORAGE_KEY = "moneywise-data-v1";
const EXPENSE_CATEGORIES = ["Makanan", "Transportasi", "Belanja", "Tagihan", "Hiburan", "Kesehatan", "Pendidikan", "Lainnya"];
const INCOME_CATEGORIES = ["Gaji", "Uang saku", "Freelance", "Hadiah", "Investasi", "Lainnya"];
const icon = (paths) => `<svg viewBox="0 0 24 24" aria-hidden="true"><g>${paths}</g></svg>`;
const CATEGORY_ICONS = {
  Makanan: icon('<path d="M7 3v7m-2.5-7v4a2.5 2.5 0 0 0 5 0V3M7 9v12m9-18c-2 2-3 4-3 7h3m0-7v18"/>'),
  Transportasi: icon('<path d="m5 11 1.5-5h11L19 11M3 11h18v7H3zM6 18v2m12-2v2"/><circle cx="7" cy="15" r="1"/><circle cx="17" cy="15" r="1"/>'),
  Belanja: icon('<path d="M5 8h14l1 13H4L5 8Z"/><path d="M9 8a3 3 0 0 1 6 0"/>'),
  Tagihan: icon('<path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z"/><path d="M9 8h6m-6 4h6m-6 4h3"/>'),
  Hiburan: icon('<circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4V8Z"/>'),
  Kesehatan: icon('<path d="M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7V3Z"/>'),
  Pendidikan: icon('<path d="M3 5.5A3.5 3.5 0 0 1 6.5 2H12v19H6.5A3.5 3.5 0 0 0 3 22V5.5Z"/><path d="M21 5.5A3.5 3.5 0 0 0 17.5 2H12v19h5.5A3.5 3.5 0 0 1 21 22V5.5Z"/>'),
  Lainnya: icon('<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>'),
  Gaji: icon('<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m-13 5h18m-11 0v2h4v-2"/>'),
  "Uang saku": icon('<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M3 10h18m-6 5h.01M7 6V4h10v2"/>'),
  Freelance: icon('<rect x="4" y="4" width="16" height="13" rx="1.5"/><path d="M2 20h20l-2 2H4l-2-2Zm7-3 1 3m5-3-1 3"/>'),
  Hadiah: icon('<path d="M3 10h18v11H3V10Zm9 0v11M3 14h18"/><path d="M12 10H7.5a2.5 2.5 0 1 1 2.5-2.5V10Zm0 0h4.5a2.5 2.5 0 1 0-2.5-2.5V10Z"/>'),
  Investasi: icon('<path d="M3 3v18h18"/><path d="m7 14 4-4 3 3 6-7m-5 0h5v5"/>')
};
const today = new Date();
const currentMonth = toMonthValue(today);
let state = loadState();
let activeMonth = currentMonth;
let editingId = null;
let editingNoteId = null;
let activeNoteFilter = "all";
let toastTimer;

const byId = (id) => document.getElementById(id);
const money = (amount) => new Intl.NumberFormat("id-ID", {
  style: "currency", currency: "IDR", maximumFractionDigits: 0
}).format(amount);
const formatGroupedNumber = (value) => String(value).replace(/\D/g, "").replace(/\B(?=(\d{3})+(?!\d))/g, ",");
const dateLabel = (value) => new Intl.DateTimeFormat("id-ID", {
  day: "numeric", month: "short", year: "numeric"
}).format(new Date(`${value}T00:00:00`));
function toMonthValue(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}
function toLocalDateValue(date) {
  return `${toMonthValue(date)}-${String(date.getDate()).padStart(2, "0")}`;
}
function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return { transactions: [], notes: [] };
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed.transactions)) {
      throw new Error("Format data tidak sesuai.");
    }
    return { transactions: parsed.transactions, notes: Array.isArray(parsed.notes) ? parsed.notes : [] };
  } catch (error) {
    console.error("Gagal membaca data Moneywise:", error);
    window.setTimeout(() => showToast("Data lokal tidak dapat dibaca. Coba muat ulang browser.", true), 0);
    return { transactions: [], notes: [] };
  }
}
function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (error) {
    console.error("Gagal menyimpan data Moneywise:", error);
    showToast("Data gagal disimpan. Periksa ruang penyimpanan browser.", true);
    return false;
  }
}
function showToast(message, isError) {
  const toast = byId("toast");
  toast.textContent = message;
  toast.classList.toggle("error", Boolean(isError));
  toast.classList.add("visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 3000);
}
function filteredByMonth(month) {
  return state.transactions.filter((transaction) => transaction.date.slice(0, 7) === month);
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}
function emptyState(title, message) {
  return `<div class="empty-state"><strong>${title}</strong>${message}</div>`;
}
function transactionMarkup(transaction) {
  const incoming = transaction.type === "income";
  const typeClass = incoming ? "income" : "expense";
  const sign = incoming ? "+" : "−";
  const title = transaction.note || transaction.category;
  const detail = transaction.note ? transaction.category : (incoming ? "Pemasukan" : "Pengeluaran");
  return `<div class="transaction-row">
    <div class="transaction-info">
      <span class="transaction-icon ${typeClass}" aria-hidden="true">${CATEGORY_ICONS[transaction.category] || CATEGORY_ICONS.Lainnya}</span>
      <div><strong>${escapeHtml(title)}</strong><span>${escapeHtml(detail)}</span></div>
    </div>
    <span class="transaction-date">${dateLabel(transaction.date)}</span>
    <span class="transaction-amount ${typeClass}">${sign}${money(transaction.amount)}</span>
    <div class="row-actions">
      <button class="row-action" type="button" data-edit="${escapeHtml(transaction.id)}" aria-label="Edit transaksi">✎</button>
      <button class="row-action" type="button" data-delete="${escapeHtml(transaction.id)}" aria-label="Hapus transaksi">×</button>
    </div>
  </div>`;
}
function renderTransactionList(target, transactions, emptyTitle, emptyMessage) {
  const sorted = [...transactions].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
  byId(target).innerHTML = sorted.length
    ? `<div class="transaction-list">${sorted.map(transactionMarkup).join("")}</div>`
    : emptyState(emptyTitle, emptyMessage);
}
function renderDashboard() {
  const monthTransactions = filteredByMonth(activeMonth);
  const income = monthTransactions.filter((item) => item.type === "income").reduce((sum, item) => sum + item.amount, 0);
  const expenses = monthTransactions.filter((item) => item.type === "expense").reduce((sum, item) => sum + item.amount, 0);
  const allTimeBalance = state.transactions.reduce((balance, item) =>
    balance + (item.type === "income" ? item.amount : -item.amount), 0);
  byId("balance-value").textContent = money(allTimeBalance);
  byId("income-value").textContent = money(income);
  byId("expense-value").textContent = money(expenses);
  renderTransactionList("recent-transactions", monthTransactions.slice().sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt).slice(0, 5), "Belum ada transaksi", "Tambahkan transaksi pertama untuk melihat ringkasanmu.");
}
function renderAllTransactions() {
  const query = byId("search-input").value.trim().toLocaleLowerCase("id");
  const type = byId("type-filter").value;
  const month = byId("transactions-month").value;
  const matches = state.transactions.filter((transaction) => {
    const content = `${transaction.category} ${transaction.note || ""}`.toLocaleLowerCase("id");
    return (!query || content.includes(query)) &&
      (type === "all" || transaction.type === type) &&
      (!month || transaction.date.startsWith(month));
  });
  renderTransactionList("all-transactions", matches, "Belum ada transaksi", "Coba ubah filter atau tambahkan transaksi baru.");
}
const NOTE_TYPES = { debt: "Utang", receivable: "Piutang", subscription: "Langganan" };
function renderNotes() {
  const notes = state.notes || [];
  const debtTotal = notes.filter((item) => item.type === "debt" && item.status !== "settled").reduce((sum, item) => sum + item.amount, 0);
  const receivableTotal = notes.filter((item) => item.type === "receivable" && item.status !== "settled").reduce((sum, item) => sum + item.amount, 0);
  const upcoming = notes.filter((item) => item.date && (item.type === "subscription" ? item.status !== "paused" : item.status === "open"))
    .sort((a, b) => a.date.localeCompare(b.date)).slice(0, 1)[0];
  byId("note-summary").innerHTML = `<article class="note-summary-card"><span>Total utang tersisa</span><strong>${money(debtTotal)}</strong></article>
    <article class="note-summary-card"><span>Total piutang belum diterima</span><strong>${money(receivableTotal)}</strong></article>
    <article class="note-summary-card upcoming-note"><span>Jatuh tempo terdekat</span><strong>${upcoming ? escapeHtml(upcoming.name) : "Belum ada"}</strong><small>${upcoming ? dateLabel(upcoming.date) : "Catatanmu aman"}</small></article>`;
  const shown = notes.filter((item) => activeNoteFilter === "all" || item.type === activeNoteFilter)
    .sort((a, b) => (a.status === "settled" ? 1 : 0) - (b.status === "settled" ? 1 : 0) || a.date.localeCompare(b.date));
  byId("notes-list").innerHTML = shown.length ? `<div class="note-list">${shown.map((item) => {
    const subscription = item.type === "subscription";
    const closed = subscription ? item.status === "paused" : item.status === "settled";
    const status = subscription ? (closed ? "Dijeda" : "Aktif") : item.type === "debt" ? (closed ? "Lunas" : "Belum lunas") : (closed ? "Sudah diterima" : "Belum diterima");
    const action = subscription ? (closed ? "Aktifkan" : "Jeda") : (closed ? "Buka lagi" : "Tandai selesai");
    const overdue = !subscription && item.status !== "settled" && item.date && item.date < toLocalDateValue(new Date());
    const dateText = item.date ? `${overdue ? "Terlambat" : subscription ? "Tagihan berikutnya" : "Jatuh tempo"}: ${dateLabel(item.date)}` : "Jatuh tempo belum ditentukan";
    const detail = `${NOTE_TYPES[item.type]} · ${subscription ? `${item.cycle === "yearly" ? "Tahunan" : "Bulanan"} · ` : ""}${dateText}`;
    return `<article class="note-row ${escapeHtml(item.type)} ${closed ? "is-closed" : ""} ${overdue ? "is-overdue" : ""}"><div class="note-main"><span class="note-type-badge ${escapeHtml(item.type)}" aria-hidden="true">${item.type === "debt" ? "−" : item.type === "receivable" ? "+" : "↻"}</span><div class="note-title"><strong>${escapeHtml(item.name)}</strong><span>${detail}${item.description ? ` · ${escapeHtml(item.description)}` : ""}</span></div></div><div class="note-value"><strong>${money(item.amount)}</strong><span class="note-status">${status}</span></div><div class="note-actions"><button class="note-action" type="button" data-note-toggle="${escapeHtml(item.id)}">${action}</button><button class="note-action" type="button" data-note-edit="${escapeHtml(item.id)}">Edit</button><button class="note-action danger" type="button" data-note-delete="${escapeHtml(item.id)}">Hapus</button></div></article>`;
  }).join("")}</div>` : emptyState("Belum ada catatan", "Tambahkan utang, piutang, atau langganan untuk mulai melacaknya.");
}
function render() {
  renderDashboard();
  renderAllTransactions();
  renderNotes();
}
function populateCategories(type, selected) {
  const categories = type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  byId("category-input").innerHTML = categories.map((category) =>
    `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`
  ).join("");
  if (selected && categories.includes(selected)) byId("category-input").value = selected;
}
function setTransactionType(type, selectedCategory) {
  const label = type === "income" ? "pemasukan" : "pengeluaran";
  byId("transaction-type").value = type;
  byId("transaction-dialog").dataset.type = type;
  byId("dialog-title").textContent = `${editingId ? "Edit" : "Tambah"} ${label}`;
  document.querySelectorAll(".type-option").forEach((button) => {
    button.classList.toggle("selected", button.dataset.type === type);
  });
  populateCategories(type, selectedCategory);
}
function openDialog(transaction) {
  editingId = transaction ? transaction.id : null;
  setTransactionType(transaction ? transaction.type : "expense", transaction && transaction.category);
  byId("amount-input").value = transaction ? formatGroupedNumber(transaction.amount) : "";
  byId("date-input").value = transaction ? transaction.date : toLocalDateValue(new Date());
  byId("note-input").value = transaction ? transaction.note || "" : "";
  byId("transaction-dialog").showModal();
  byId("amount-input").focus();
}
function setView(view) {
  document.querySelectorAll(".view-panel").forEach((panel) => panel.classList.toggle("active", panel.id === `${view}-view`));
  document.querySelectorAll("[data-view]").forEach((button) => {
    if (button.classList.contains("nav-link")) button.classList.toggle("active", button.dataset.view === view);
  });
  byId("page-title").textContent = ({ dashboard: "Ringkasan", transactions: "Transaksi", notes: "Catatan" })[view];
  byId("add-transaction").hidden = view === "notes";
  byId("add-note").hidden = view !== "notes";
  if (view === "transactions") renderAllTransactions();
  if (view === "notes") renderNotes();
}
function openNoteDialog(note) {
  editingNoteId = note ? note.id : null;
  byId("note-dialog-title").textContent = note ? "Edit catatan" : "Tambah catatan";
  byId("note-type").value = note ? note.type : "debt";
  byId("note-name").value = note ? note.name : "";
  byId("note-amount").value = note ? formatGroupedNumber(note.amount) : "";
  byId("note-use-date").checked = note ? Boolean(note.date) : false;
  byId("note-date").value = note ? note.date : "";
  byId("note-cycle").value = note && note.cycle ? note.cycle : "monthly";
  byId("note-status").value = note ? note.status : "open";
  byId("note-description").value = note ? note.description || "" : "";
  updateNoteForm();
  byId("note-dialog").showModal();
  byId("note-name").focus();
}
function updateNoteForm() {
  const type = byId("note-type").value;
  const subscription = type === "subscription";
  byId("note-dialog").dataset.type = type;
  byId("note-date-label").firstChild.textContent = subscription ? "Tagihan berikutnya" : "Jatuh tempo";
  syncNoteDateControl();
  byId("note-cycle-wrap").hidden = !subscription;
  const status = byId("note-status");
  const previousStatus = status.value;
  status.innerHTML = subscription ? '<option value="open">Aktif</option><option value="paused">Dijeda</option>' : type === "debt" ? '<option value="open">Belum lunas</option><option value="settled">Lunas</option>' : '<option value="open">Belum diterima</option><option value="settled">Sudah diterima</option>';
  status.value = [...status.options].some((option) => option.value === previousStatus) ? previousStatus : "open";
}
function syncNoteDateControl() {
  const useDate = byId("note-use-date").checked;
  byId("note-date-label").hidden = !useDate;
  byId("note-date-fields").classList.toggle("no-date", !useDate);
  if (!useDate) byId("note-date").value = "";
  else if (!byId("note-date").value) byId("note-date").value = toLocalDateValue(new Date());
}
function exportCsv() {
  if (!state.transactions.length) {
    showToast("Belum ada transaksi untuk diekspor.");
    return;
  }
  const protectSpreadsheetCell = (value) => {
    const text = String(value);
    return /^[\s\u0000-\u001f]*[=+\-@]/.test(text) ? `'${text}` : text;
  };
  const rows = [["Tanggal", "Jenis", "Kategori", "Jumlah", "Catatan"]];
  [...state.transactions].sort((a, b) => a.date.localeCompare(b.date)).forEach((item) => {
    rows.push([
      protectSpreadsheetCell(item.date),
      protectSpreadsheetCell(item.type === "income" ? "Pemasukan" : "Pengeluaran"),
      protectSpreadsheetCell(item.category),
      item.amount,
      protectSpreadsheetCell(item.note || "")
    ]);
  });
  const csv = "\uFEFF" + rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `moneywise-transaksi-${new Date().toISOString().slice(0, 10)}.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
  showToast("Laporan transaksi berhasil diekspor.");
}

byId("month-filter").value = currentMonth;
byId("transactions-month").value = currentMonth;
populateCategories("expense");
render();

document.querySelectorAll(".nav-link, .text-button").forEach((button) => {
  button.addEventListener("click", () => setView(button.dataset.view));
});
byId("add-transaction").addEventListener("click", () => openDialog(null));
byId("add-note").addEventListener("click", () => openNoteDialog(null));
byId("close-note-dialog").addEventListener("click", () => byId("note-dialog").close());
byId("cancel-note-dialog").addEventListener("click", () => byId("note-dialog").close());
byId("note-type").addEventListener("change", () => {
  updateNoteForm();
  if (!editingNoteId) {
    byId("note-use-date").checked = byId("note-type").value !== "debt";
    syncNoteDateControl();
  }
});
byId("note-use-date").addEventListener("change", syncNoteDateControl);
document.querySelectorAll("[data-note-filter]").forEach((button) => button.addEventListener("click", () => {
  activeNoteFilter = button.dataset.noteFilter;
  document.querySelectorAll("[data-note-filter]").forEach((tab) => tab.classList.toggle("active", tab === button));
  renderNotes();
}));
byId("note-amount").addEventListener("input", (event) => {
  const input = event.currentTarget;
  const digitsBeforeCaret = input.value.slice(0, input.selectionStart).replace(/\D/g, "").length;
  const formatted = formatGroupedNumber(input.value);
  input.value = formatted;
  let caret = 0; let seen = 0;
  while (caret < formatted.length && seen < digitsBeforeCaret) { if (/\d/.test(formatted[caret])) seen++; caret++; }
  input.setSelectionRange(caret, caret);
});
byId("note-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const amount = Number(byId("note-amount").value.replace(/,/g, ""));
  if (!Number.isFinite(amount) || amount <= 0) { showToast("Masukkan jumlah catatan yang valid.", true); return; }
  const old = (state.notes || []).find((item) => item.id === editingNoteId);
  const item = {
    id: editingNoteId || (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`),
    type: byId("note-type").value, name: byId("note-name").value.trim(), amount,
    date: byId("note-date").value, cycle: byId("note-cycle").value,
    status: byId("note-status").value, description: byId("note-description").value.trim(),
    createdAt: old ? old.createdAt : Date.now()
  };
  state.notes = state.notes || [];
  state.notes = editingNoteId ? state.notes.map((existing) => existing.id === editingNoteId ? item : existing) : [...state.notes, item];
  if (!saveState()) return;
  byId("note-dialog").close();
  renderNotes();
  showToast(editingNoteId ? "Catatan berhasil diperbarui." : "Catatan berhasil disimpan.");
  editingNoteId = null;
});
byId("close-dialog").addEventListener("click", () => byId("transaction-dialog").close());
byId("cancel-dialog").addEventListener("click", () => byId("transaction-dialog").close());
byId("export-button").addEventListener("click", exportCsv);
byId("month-filter").addEventListener("change", (event) => {
  activeMonth = event.target.value || currentMonth;
  renderDashboard();
});
byId("search-input").addEventListener("input", renderAllTransactions);
byId("type-filter").addEventListener("change", renderAllTransactions);
byId("transactions-month").addEventListener("change", renderAllTransactions);
byId("amount-input").addEventListener("input", (event) => {
  const input = event.currentTarget;
  const digitsBeforeCaret = input.value.slice(0, input.selectionStart).replace(/\D/g, "").length;
  const formatted = formatGroupedNumber(input.value);
  input.value = formatted;
  let caretPosition = 0;
  let digitsSeen = 0;
  while (caretPosition < formatted.length && digitsSeen < digitsBeforeCaret) {
    if (/\d/.test(formatted[caretPosition])) digitsSeen++;
    caretPosition++;
  }
  input.setSelectionRange(caretPosition, caretPosition);
});
document.querySelectorAll(".type-option").forEach((button) => {
  button.addEventListener("click", () => setTransactionType(button.dataset.type));
});
byId("transaction-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const amount = Number(byId("amount-input").value.replace(/,/g, ""));
  if (!Number.isFinite(amount) || amount <= 0) {
    showToast("Masukkan jumlah transaksi yang valid.", true);
    return;
  }
  const transaction = {
    id: editingId || (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`),
    type: byId("transaction-type").value,
    amount,
    category: byId("category-input").value,
    date: byId("date-input").value,
    note: byId("note-input").value.trim(),
    createdAt: Date.now()
  };
  if (editingId) {
    const existing = state.transactions.find((item) => item.id === editingId);
    if (existing) transaction.createdAt = existing.createdAt;
    state.transactions = state.transactions.map((item) => item.id === editingId ? transaction : item);
  } else {
    state.transactions.push(transaction);
  }
  if (!saveState()) return;
  byId("transaction-dialog").close();
  render();
  showToast(editingId ? "Transaksi berhasil diperbarui." : "Transaksi berhasil disimpan.");
  editingId = null;
});
document.addEventListener("click", (event) => {
  const editNoteButton = event.target.closest("[data-note-edit]");
  const deleteNoteButton = event.target.closest("[data-note-delete]");
  const toggleNoteButton = event.target.closest("[data-note-toggle]");
  if (editNoteButton) {
    const note = (state.notes || []).find((item) => item.id === editNoteButton.dataset.noteEdit);
    if (note) openNoteDialog(note);
  }
  if (toggleNoteButton) {
    const note = (state.notes || []).find((item) => item.id === toggleNoteButton.dataset.noteToggle);
    if (note) {
      const closed = note.type === "subscription" ? note.status === "paused" : note.status === "settled";
      note.status = note.type === "subscription" ? (closed ? "open" : "paused") : (closed ? "open" : "settled");
      if (saveState()) { renderNotes(); showToast("Status catatan diperbarui."); }
    }
  }
  if (deleteNoteButton) {
    const note = (state.notes || []).find((item) => item.id === deleteNoteButton.dataset.noteDelete);
    if (note && window.confirm(`Hapus catatan ${note.name}?`)) {
      state.notes = state.notes.filter((item) => item.id !== note.id);
      if (saveState()) { renderNotes(); showToast("Catatan berhasil dihapus."); }
    }
  }
  const editButton = event.target.closest("[data-edit]");
  const deleteButton = event.target.closest("[data-delete]");
  if (editButton) {
    const transaction = state.transactions.find((item) => item.id === editButton.dataset.edit);
    if (transaction) openDialog(transaction);
  }
  if (deleteButton) {
    const transaction = state.transactions.find((item) => item.id === deleteButton.dataset.delete);
    if (!transaction) return;
    if (!window.confirm(`Hapus transaksi ${transaction.category} sebesar ${money(transaction.amount)}?`)) return;
    state.transactions = state.transactions.filter((item) => item.id !== transaction.id);
    if (saveState()) {
      render();
      showToast("Transaksi berhasil dihapus.");
    }
  }
});

if ("serviceWorker" in navigator && window.isSecureContext && location.protocol !== "file:") {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js").catch((error) => {
      console.error("Gagal mendaftarkan service worker Moneywise:", error);
      showToast("Fitur offline gagal diaktifkan. Coba muat ulang aplikasi.", true);
    });
  });
}
