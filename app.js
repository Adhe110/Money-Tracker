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
    if (!saved) return { transactions: [] };
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed.transactions)) {
      throw new Error("Format data tidak sesuai.");
    }
    return { transactions: parsed.transactions };
  } catch (error) {
    console.error("Gagal membaca data Moneywise:", error);
    window.setTimeout(() => showToast("Data lokal tidak dapat dibaca. Coba muat ulang browser.", true), 0);
    return { transactions: [] };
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
function render() {
  renderDashboard();
  renderAllTransactions();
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
  byId("page-title").textContent = ({ dashboard: "Ringkasan", transactions: "Transaksi" })[view];
  if (view === "transactions") renderAllTransactions();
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
