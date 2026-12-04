/* ============================================================
   Abo Yazan invoice — web edition
   Vanilla JS, no build step, no network, no backend.
   ============================================================ */

(function () {
  'use strict';

  var STORE_KEY = 'abo_invoice_draft_v2';
  var SEQ_KEY = 'abo_invoice_seq_v2';

  /* ---------------- text ---------------- */

  var I18N = {
    ar: {
      'app.title': 'Abo Yazan',
      'app.sub': 'برنامج الفاتورة — نسخة ويب',
      'app.pill': 'يعمل بدون إنترنت',
      'form.title': 'بيانات الطلب',
      'form.badge': 'طلب جديد',
      'form.customer': 'اسم العميل',
      'form.customerPh': 'اختياري',
      'form.phone': 'رقم الهاتف',
      'form.phonePh': 'اختياري',
      'form.no': 'رقم الفاتورة',
      'form.date': 'التاريخ',
      'form.currency': 'العملة',
      'form.hint': 'Enter في آخر صنف يضيف صنف جديد · Ctrl+P للطباعة',
      'items.name': 'اسم الصنف',
      'items.qty': 'الكمية',
      'items.price': 'سعر الوحدة',
      'items.total': 'الإجمالي',
      'items.add': 'إضافة صنف',
      'items.remove': 'حذف الصنف',
      'adj.discount': 'خصم',
      'adj.tax': 'ضريبة %',
      'totals.subtotal': 'المجموع الفرعي',
      'totals.discount': 'الخصم',
      'totals.tax': 'الضريبة',
      'totals.grand': 'الإجمالي المستحق',
      'actions.print': 'طباعة الفاتورة',
      'actions.new': 'فاتورة جديدة',
      'inv.preview': 'معاينة الفاتورة',
      'inv.live': 'تتحدث مع كل تعديل',
      'inv.tagline': 'فاتورة مبيعات',
      'inv.title': 'فاتورة',
      'inv.billTo': 'السيد/السيدة',
      'inv.cash': 'عميل نقدي',
      'inv.thank': 'شكراً لتعاملكم معنا',
      'inv.made': 'صُنع بواسطة',
      'inv.note': 'الفاتورة صادرة إلكترونياً ولا تحتاج ختم.',
      'inv.empty': 'أضف أصنافاً لتظهر الفاتورة',
      'err.name': 'اكتب اسم الصنف',
      'err.qty': 'الكمية لازم تكون أكبر من صفر',
      'toast.needItems': 'أضف صنف واحد على الأقل قبل الطباعة',
      'toast.newOrder': 'بدأت فاتورة جديدة'
    },
    en: {
      'app.title': 'Abo Yazan',
      'app.sub': 'Invoice app — web edition',
      'app.pill': 'Works offline',
      'form.title': 'Order details',
      'form.badge': 'New order',
      'form.customer': 'Customer name',
      'form.customerPh': 'Optional',
      'form.phone': 'Phone',
      'form.phonePh': 'Optional',
      'form.no': 'Invoice no.',
      'form.date': 'Date',
      'form.currency': 'Currency',
      'form.hint': 'Enter in the last row adds an item · Ctrl+P to print',
      'items.name': 'Item',
      'items.qty': 'Qty',
      'items.price': 'Unit price',
      'items.total': 'Total',
      'items.add': 'Add item',
      'items.remove': 'Remove item',
      'adj.discount': 'Discount',
      'adj.tax': 'Tax %',
      'totals.subtotal': 'Subtotal',
      'totals.discount': 'Discount',
      'totals.tax': 'Tax',
      'totals.grand': 'Total due',
      'actions.print': 'Print invoice',
      'actions.new': 'New order',
      'inv.preview': 'Invoice preview',
      'inv.live': 'Updates as you type',
      'inv.tagline': 'Sales invoice',
      'inv.title': 'Invoice',
      'inv.billTo': 'Billed to',
      'inv.cash': 'Cash customer',
      'inv.thank': 'Thank you for your business',
      'inv.made': 'Made by',
      'inv.note': 'Issued electronically. No stamp needed.',
      'inv.empty': 'Add items to see the invoice',
      'err.name': 'Item name is required',
      'err.qty': 'Qty must be above zero',
      'toast.needItems': 'Add at least one item before printing',
      'toast.newOrder': 'New order started'
    }
  };

  var CURRENCIES = ['EGP', 'USD', 'SAR', 'AED', 'EUR'];
  var seq = 0;

  /* ---------------- helpers ---------------- */

  function $(sel, root) { return (root || document).querySelector(sel); }

  function t(key) {
    var table = I18N[state.lang] || I18N.ar;
    return table[key] || I18N.ar[key] || key;
  }

  function num(value) {
    if (typeof value === 'number') return isFinite(value) ? value : 0;
    var n = parseFloat(String(value == null ? '' : value).replace(',', '.'));
    return isFinite(n) ? n : 0;
  }

  function round2(n) {
    var r = Math.round((n + (n >= 0 ? 1 : -1) * Number.EPSILON) * 100) / 100;
    return r === 0 ? 0 : r;
  }

  function fmtNum(n) {
    return round2(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function money(n) {
    return fmtNum(n) + ' ' + state.currency;
  }

  function todayISO() {
    var d = new Date();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  function formatDate(iso) {
    if (!iso) return '—';
    var parts = String(iso).split('-');
    if (parts.length !== 3) return iso;
    return parts[2] + '/' + parts[1] + '/' + parts[0];
  }

  /* ---------------- the maths (pure) ---------------- */

  function calc(items, discount, taxPct) {
    var lines = [];
    var subtotal = 0;

    (items || []).forEach(function (item) {
      var name = String(item.name == null ? '' : item.name).trim();
      var qty = num(item.qty);
      var price = num(item.price);
      var lineTotal = round2(qty * price);
      var valid = name !== '' && qty > 0;

      if (valid) subtotal = round2(subtotal + lineTotal);

      lines.push({
        id: item.id,
        name: name,
        qty: qty,
        price: price,
        total: lineTotal,
        valid: valid
      });
    });

    var disc = round2(Math.min(Math.max(num(discount), 0), Math.max(subtotal, 0)));
    var taxable = round2(subtotal - disc);
    var rate = Math.min(Math.max(num(taxPct), 0), 100);
    var tax = round2(taxable * rate / 100);

    return {
      lines: lines,
      count: lines.filter(function (l) { return l.valid; }).length,
      subtotal: subtotal,
      discount: disc,
      taxable: taxable,
      taxRate: rate,
      tax: tax,
      grand: round2(taxable + tax)
    };
  }

  /* ---------------- state ---------------- */

  var state = {
    lang: 'ar',
    customer: '',
    phone: '',
    invoiceNo: '',
    date: todayISO(),
    currency: 'EGP',
    discount: 0,
    taxPct: 0,
    items: []
  };

  function blankItem() {
    seq += 1;
    return { id: 'it' + seq, name: '', qty: 1, price: 0 };
  }

  function nextInvoiceNo() {
    var year = new Date().getFullYear();
    var n = 1;
    try {
      n = parseInt(localStorage.getItem(SEQ_KEY) || '0', 10) || 0;
      n += 1;
      localStorage.setItem(SEQ_KEY, String(n));
    } catch (e) { /* private mode: keep 1 */ }
    return 'INV-' + year + '-' + String(n).padStart(4, '0');
  }

  function freshState() {
    return {
      lang: state.lang,
      customer: '',
      phone: '',
      invoiceNo: nextInvoiceNo(),
      date: todayISO(),
      currency: state.currency,
      discount: 0,
      taxPct: 0,
      items: [blankItem()]
    };
  }

  function saveDraft() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }

  var saveTimer = null;
  function queueSave() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(saveDraft, 200);
  }

  function loadDraft() {
    var raw = null;
    try { raw = localStorage.getItem(STORE_KEY); } catch (e) { raw = null; }
    if (!raw) return null;
    try {
      var parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.items)) return null;
      parsed.lang = parsed.lang === 'en' ? 'en' : 'ar';
      parsed.currency = CURRENCIES.indexOf(parsed.currency) >= 0 ? parsed.currency : 'EGP';
      parsed.items = parsed.items.map(function (it) {
        seq += 1;
        return {
          id: 'it' + seq,
          name: String(it.name || ''),
          qty: num(it.qty),
          price: num(it.price)
        };
      });
      if (!parsed.items.length) parsed.items = [blankItem()];
      return parsed;
    } catch (e) {
      return null;
    }
  }

  /* ---------------- rendering ---------------- */

  var els = {};

  function cacheEls() {
    ['items', 'addItem', 'printBtn', 'newBtn', 'langBtn', 'customer', 'phone', 'invoiceNo',
     'date', 'currency', 'discount', 'tax', 'sumSub', 'sumDiscount', 'sumTax', 'sumGrand',
     'rowDiscount', 'rowTax', 'invNo', 'invDate', 'invCustomer', 'invPhone', 'invRows',
     'invSub', 'invDiscount', 'invTax', 'invGrand', 'invRowDiscount', 'invRowTax',
     'invNote', 'toast'].forEach(function (id) { els[id] = document.getElementById(id); });
  }

  function applyLang() {
    var dict = I18N[state.lang];
    document.documentElement.lang = state.lang;
    document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';

    document.querySelectorAll('[data-i18n]').forEach(function (node) {
      var key = node.getAttribute('data-i18n');
      if (dict[key]) node.textContent = dict[key];
    });
    document.querySelectorAll('[data-i18n-ph]').forEach(function (node) {
      var key = node.getAttribute('data-i18n-ph');
      if (dict[key]) node.setAttribute('placeholder', dict[key]);
    });

    els.langBtn.textContent = state.lang === 'ar' ? 'EN' : 'ع';
    els.langBtn.setAttribute('aria-label', state.lang === 'ar' ? 'Switch to English' : 'التبديل للعربية');
    document.title = t('app.title');
  }

  function buildRow(item) {
    var row = document.createElement('div');
    row.className = 'item-row';
    row.setAttribute('data-id', item.id);

    function cell(className, captionKey, input) {
      var wrap = document.createElement('label');
      wrap.className = 'cell ' + className;
      var cap = document.createElement('span');
      cap.className = 'cap';
      cap.textContent = t(captionKey);
      wrap.appendChild(cap);
      wrap.appendChild(input);
      return wrap;
    }

    var name = document.createElement('input');
    name.type = 'text';
    name.className = 'i-name';
    name.value = item.name;
    name.autocomplete = 'off';
    name.setAttribute('aria-label', t('items.name'));
    name.setAttribute('placeholder', t('items.name'));

    var qty = document.createElement('input');
    qty.type = 'number';
    qty.className = 'i-qty';
    qty.min = '0';
    qty.step = '1';
    qty.inputMode = 'decimal';
    qty.value = String(item.qty);
    qty.setAttribute('aria-label', t('items.qty'));

    var price = document.createElement('input');
    price.type = 'number';
    price.className = 'i-price';
    price.min = '0';
    price.step = '0.01';
    price.inputMode = 'decimal';
    price.value = String(item.price);
    price.setAttribute('aria-label', t('items.price'));

    var totalCell = document.createElement('div');
    totalCell.className = 'cell c-line';
    var cap = document.createElement('span');
    cap.className = 'cap';
    cap.textContent = t('items.total');
    var total = document.createElement('div');
    total.className = 'line-total';
    total.textContent = fmtNum(round2(num(item.qty) * num(item.price)));
    totalCell.appendChild(cap);
    totalCell.appendChild(total);

    var del = document.createElement('button');
    del.type = 'button';
    del.className = 'icon-btn del';
    del.setAttribute('aria-label', t('items.remove'));
    del.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13"/></svg>';

    row.appendChild(cell('c-name', 'items.name', name));
    row.appendChild(cell('c-qty', 'items.qty', qty));
    row.appendChild(cell('c-price', 'items.price', price));
    row.appendChild(totalCell);
    row.appendChild(del);
    return row;
  }

  function renderRows(focusId) {
    els.items.textContent = '';
    state.items.forEach(function (item) {
      els.items.appendChild(buildRow(item));
    });
    if (focusId) {
      var node = els.items.querySelector('[data-id="' + focusId + '"] .i-name');
      if (node) node.focus();
    }
  }

  function renderForm() {
    els.customer.value = state.customer;
    els.phone.value = state.phone;
    els.invoiceNo.value = state.invoiceNo;
    els.date.value = state.date;
    els.currency.value = state.currency;
    els.discount.value = String(state.discount);
    els.tax.value = String(state.taxPct);
  }

  function renderTotals(result) {
    els.sumSub.textContent = money(result.subtotal);
    els.sumDiscount.textContent = '− ' + money(result.discount);
    els.sumTax.textContent = money(result.tax);
    els.sumGrand.textContent = money(result.grand);

    els.rowDiscount.hidden = result.discount <= 0;
    els.rowTax.hidden = result.tax <= 0;

    els.invSub.textContent = money(result.subtotal);
    els.invDiscount.textContent = '− ' + money(result.discount);
    els.invTax.textContent = money(result.tax);
    els.invGrand.textContent = money(result.grand);

    els.invRowDiscount.hidden = result.discount <= 0;
    els.invRowTax.hidden = result.tax <= 0;
  }

  function renderInvoice(result) {
    els.invNo.textContent = state.invoiceNo || '—';
    els.invDate.textContent = formatDate(state.date);
    els.invCustomer.textContent = state.customer.trim() || t('inv.cash');
    els.invPhone.textContent = state.phone.trim();
    els.invNote.textContent = t('inv.note');

    var rows = els.invRows;
    rows.textContent = '';

    var validLines = result.lines.filter(function (l) { return l.valid; });

    if (!validLines.length) {
      var tr = document.createElement('tr');
      var td = document.createElement('td');
      td.colSpan = 5;
      td.className = 'inv-empty';
      td.textContent = t('inv.empty');
      tr.appendChild(td);
      rows.appendChild(tr);
      return;
    }

    validLines.forEach(function (line, index) {
      var tr = document.createElement('tr');

      var idx = document.createElement('td');
      idx.className = 'c-idx';
      idx.textContent = String(index + 1);

      var name = document.createElement('td');
      name.className = 'c-name';
      name.textContent = line.name;

      var qty = document.createElement('td');
      qty.className = 'c-num';
      qty.textContent = String(line.qty);

      var price = document.createElement('td');
      price.className = 'c-num';
      price.textContent = fmtNum(line.price);

      var total = document.createElement('td');
      total.className = 'c-num total';
      total.textContent = fmtNum(line.total);

      tr.appendChild(idx);
      tr.appendChild(name);
      tr.appendChild(qty);
      tr.appendChild(price);
      tr.appendChild(total);
      rows.appendChild(tr);
    });
  }

  function render(focusId) {
    var result = calc(state.items, state.discount, state.taxPct);
    renderTotals(result);
    renderInvoice(result);
    if (focusId !== undefined) renderRows(focusId);
    return result;
  }

  /* ---------------- toast ---------------- */

  var toastTimer = null;
  function toast(message, isError) {
    els.toast.textContent = message;
    els.toast.classList.toggle('error', !!isError);
    els.toast.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { els.toast.classList.remove('show'); }, 2600);
  }

  /* ---------------- actions ---------------- */

  function addItem() {
    var item = blankItem();
    state.items.push(item);
    renderRows(item.id);
    render();
    queueSave();
  }

  function removeItem(id) {
    if (state.items.length === 1) {
      state.items[0] = Object.assign({}, state.items[0], { name: '', qty: 1, price: 0 });
    } else {
      state.items = state.items.filter(function (it) { return it.id !== id; });
    }
    renderRows();
    render();
    queueSave();
  }

  function findItem(id) {
    for (var i = 0; i < state.items.length; i++) {
      if (state.items[i].id === id) return state.items[i];
    }
    return null;
  }

  function onItemsInput(event) {
    var input = event.target;
    if (!input.matches('input')) return;

    var row = input.closest('.item-row');
    if (!row) return;

    var item = findItem(row.getAttribute('data-id'));
    if (!item) return;

    if (input.classList.contains('i-name')) {
      item.name = input.value;
      input.classList.remove('invalid');
    } else if (input.classList.contains('i-qty')) {
      item.qty = input.value === '' ? 0 : num(input.value);
      input.classList.remove('invalid');
    } else if (input.classList.contains('i-price')) {
      item.price = input.value === '' ? 0 : num(input.value);
    } else {
      return;
    }

    var totalNode = row.querySelector('.line-total');
    if (totalNode) totalNode.textContent = fmtNum(round2(num(item.qty) * num(item.price)));

    render();
    queueSave();
  }

  function onItemsKeydown(event) {
    if (event.key !== 'Enter') return;
    var input = event.target;
    if (!input.matches('input')) return;

    var row = input.closest('.item-row');
    if (!row) return;

    var rows = Array.prototype.slice.call(els.items.children);
    if (rows.indexOf(row) !== rows.length - 1) return;

    event.preventDefault();
    addItem();
  }

  function printInvoice() {
    var result = calc(state.items, state.discount, state.taxPct);

    if (!result.count) {
      toast(t('toast.needItems'), true);
      var first = els.items.querySelector('.i-name');
      if (first) {
        first.classList.add('invalid');
        first.focus();
      }
      return;
    }

    var invalid = false;
    state.items.forEach(function (item) {
      var row = els.items.querySelector('[data-id="' + item.id + '"]');
      if (!row) return;
      var nameInput = row.querySelector('.i-name');
      var qtyInput = row.querySelector('.i-qty');
      var hasData = String(item.name).trim() !== '' || num(item.price) > 0;
      var nameBad = String(item.name).trim() === '' && (num(item.price) > 0 || num(item.qty) > 1);
      var qtyBad = String(item.name).trim() !== '' && num(item.qty) <= 0;
      nameInput.classList.toggle('invalid', nameBad);
      qtyInput.classList.toggle('invalid', qtyBad);
      if (nameBad || qtyBad) invalid = true;
      if (!hasData) { /* empty spare row: ignore */ }
    });

    if (invalid) {
      toast(state.lang === 'ar' ? 'فيه أصناف ناقصة، كمّلها الأول' : 'Some rows are incomplete', true);
      return;
    }

    window.print();
  }

  function newOrder() {
    state = freshState();
    renderForm();
    renderRows();
    render();
    saveDraft();
    toast(t('toast.newOrder'));
  }

  function toggleLang() {
    state.lang = state.lang === 'ar' ? 'en' : 'ar';
    applyLang();
    renderRows();
    render();
    queueSave();
  }

  /* ---------------- boot ---------------- */

  function boot() {
    cacheEls();

    var draft = loadDraft();
    state = draft || freshState();
    if (!state.invoiceNo) state.invoiceNo = nextInvoiceNo();

    applyLang();
    renderForm();
    renderRows();
    render();

    els.items.addEventListener('input', onItemsInput);
    els.items.addEventListener('keydown', onItemsKeydown);
    els.items.addEventListener('click', function (event) {
      var btn = event.target.closest('.icon-btn.del');
      if (!btn) return;
      var row = btn.closest('.item-row');
      if (row) removeItem(row.getAttribute('data-id'));
    });

    els.addItem.addEventListener('click', addItem);
    els.printBtn.addEventListener('click', printInvoice);
    els.newBtn.addEventListener('click', newOrder);
    els.langBtn.addEventListener('click', toggleLang);

    els.customer.addEventListener('input', function () { state.customer = els.customer.value; render(); queueSave(); });
    els.phone.addEventListener('input', function () { state.phone = els.phone.value; render(); queueSave(); });
    els.invoiceNo.addEventListener('input', function () { state.invoiceNo = els.invoiceNo.value; render(); queueSave(); });
    els.date.addEventListener('input', function () { state.date = els.date.value; render(); queueSave(); });
    els.currency.addEventListener('change', function () { state.currency = els.currency.value; render(); queueSave(); });
    els.discount.addEventListener('input', function () { state.discount = num(els.discount.value); render(); queueSave(); });
    els.tax.addEventListener('input', function () { state.taxPct = num(els.tax.value); render(); queueSave(); });

    document.addEventListener('keydown', function (event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'p') {
        event.preventDefault();
        printInvoice();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  /* exposed for automated tests */
  window.InvoiceApp = {
    calc: calc,
    round2: round2,
    num: num,
    fmtNum: fmtNum,
    money: money,
    formatDate: formatDate,
    getState: function () { return state; },
    setState: function (patch) {
      Object.keys(patch || {}).forEach(function (key) { state[key] = patch[key]; });
      if (patch && patch.items) {
        state.items = patch.items.map(function (it) {
          seq += 1;
          return { id: 'it' + seq, name: String(it.name || ''), qty: num(it.qty), price: num(it.price) };
        });
      }
      renderForm();
      renderRows();
      render();
      queueSave();
    },
    addItem: addItem,
    newOrder: newOrder,
    printInvoice: printInvoice,
    toggleLang: toggleLang
  };
})();
