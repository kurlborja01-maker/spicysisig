// Mang Sisig Spicy — 4-Page Interactive App (Home, Menu, About, Visit Us)
const $ = id => document.getElementById(id);

// Fallback handler for food photos
document.querySelectorAll('.food-photo').forEach(img => {
  const useFallback = () => {
    if (img.dataset.fallbackUsed) {
      img.hidden = true;
      return;
    }
    img.dataset.fallbackUsed = 'true';
    img.src = img.dataset.fallback;
  };
  img.addEventListener('error', useFallback);
  if (img.complete && !img.naturalWidth) useFallback();
});

// Page-by-Page Navigation System (4 Pages — No Vertical Scrolling)
const PAGES = ['home', 'menu', 'about', 'visit'];
let currentPageIndex = 0;

function showPage(pageName, updateHash = true) {
  const idx = PAGES.indexOf(pageName);
  if (idx === -1) return;
  currentPageIndex = idx;

  document.querySelectorAll('.page').forEach(sec => {
    const isTarget = sec.dataset.page === pageName;
    sec.hidden = !isTarget;
    sec.classList.toggle('active', isTarget);
  });

  document.querySelectorAll('.nav-btn').forEach(btn => {
    const active = btn.dataset.pageLink === pageName;
    btn.classList.toggle('active', active);
    if (active) btn.setAttribute('aria-current', 'page');
    else btn.removeAttribute('aria-current');
  });

  document.querySelectorAll('.dot').forEach(dot => {
    const active = dot.dataset.pageLink === pageName;
    dot.classList.toggle('active', active);
    if (active) dot.setAttribute('aria-current', 'page');
    else dot.removeAttribute('aria-current');
  });

  $('stage').scrollTop = 0;
  $('prevPage').disabled = currentPageIndex === 0;
  $('nextPage').disabled = currentPageIndex === PAGES.length - 1;

  if (updateHash) {
    try { history.replaceState(null, '', '#' + pageName); }
    catch { location.hash = pageName; }
  }
}

document.querySelectorAll('[data-page-link]').forEach(el => {
  el.addEventListener('click', e => {
    e.preventDefault();
    showPage(el.dataset.pageLink);
  });
  if (el.getAttribute('role') === 'button') {
    el.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        showPage(el.dataset.pageLink);
      }
    });
  }
});

$('prevPage').onclick = () => {
  if (currentPageIndex > 0) showPage(PAGES[currentPageIndex - 1]);
};

$('nextPage').onclick = () => {
  if (currentPageIndex < PAGES.length - 1) showPage(PAGES[currentPageIndex + 1]);
};

// Keyboard Left/Right Arrow Navigation between pages
document.addEventListener('keydown', e => {
  if ($('bag').open) return;
  if (e.key === 'ArrowRight' && currentPageIndex < PAGES.length - 1) {
    showPage(PAGES[currentPageIndex + 1]);
  } else if (e.key === 'ArrowLeft' && currentPageIndex > 0) {
    showPage(PAGES[currentPageIndex - 1]);
  }
});

// Horizontal swipes switch pages; vertical gestures scroll the current page.
let touchStart = null;
$('stage').addEventListener('touchstart', e => {
  if (e.touches.length !== 1 || e.target.closest('button, a, input, textarea, [role="button"]')) {
    touchStart = null;
    return;
  }
  touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
}, { passive: true });
$('stage').addEventListener('touchcancel', () => { touchStart = null; }, { passive: true });
$('stage').addEventListener('touchend', e => {
  if (!touchStart) return;
  const dx = e.changedTouches[0].clientX - touchStart.x;
  const dy = e.changedTouches[0].clientY - touchStart.y;
  touchStart = null;
  if (Math.abs(dx) < 65 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
  const next = currentPageIndex + (dx < 0 ? 1 : -1);
  if (PAGES[next]) showPage(PAGES[next]);
}, { passive: true });

// Orders, Spice, Add-ons & Ordering State
const BASE_PRICE = 50;
let qty = 1;
let spice = 'Spicy';
let selectedAddons = new Set();
let items = {};
let timer;

function getUnitPrice() {
  return BASE_PRICE + selectedAddons.size * 10;
}

function updateOrderButton() {
  $('quantity').textContent = qty;
  $('add').textContent = 'ADD ORDER · ₱' + (qty * getUnitPrice());
}

function notify(message) {
  $('toast').textContent = message;
  $('toast').hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => {
    $('toast').hidden = true;
  }, 2200);
}

$('minus').onclick = () => {
  qty = Math.max(1, qty - 1);
  updateOrderButton();
};

$('plus').onclick = () => {
  qty = Math.min(99, qty + 1);
  updateOrderButton();
};

document.querySelectorAll('[data-spice]').forEach(btn => {
  btn.onclick = () => {
    spice = btn.dataset.spice;
    document.querySelectorAll('[data-spice]').forEach(x => {
      const isSelected = x === btn;
      x.classList.toggle('active', isSelected);
      x.setAttribute('aria-pressed', String(isSelected));
    });
    const labels = {
      'Mild': 'MILD (SAKTO LANG)',
      'Spicy': '🌶 SPICY (MAY SIPA)',
      'Extra Hot': '🌶🌶 EXTRA HOT (NAGBABAGA)'
    };
    if ($('heatMeterText')) {
      $('heatMeterText').textContent = labels[spice] || spice.toUpperCase();
    }
    if ($('photoFrame')) {
      $('photoFrame').dataset.heat = spice;
    }
  };
});

document.querySelectorAll('.addon-chip').forEach(chip => {
  chip.onclick = () => {
    const name = chip.dataset.addon;
    if (selectedAddons.has(name)) {
      selectedAddons.delete(name);
      chip.classList.remove('active');
      chip.setAttribute('aria-pressed', 'false');
    } else {
      selectedAddons.add(name);
      chip.classList.add('active');
      chip.setAttribute('aria-pressed', 'true');
    }
    updateOrderButton();
  };
});

function renderCart() {
  const entries = Object.entries(items);
  const count = entries.reduce((sum, [, item]) => sum + item.qty, 0);
  const totalAmount = entries.reduce((sum, [, item]) => sum + item.qty * item.unitPrice, 0);

  $('count').textContent = count;
  $('total').textContent = '₱' + totalAmount;
  $('checkout').disabled = !count;
  $('lines').replaceChildren();

  if (!count) {
    const p = document.createElement('p');
    p.className = 'note';
    p.textContent = 'Wala pang nakalagay na order.';
    $('lines').append(p);
  }

  entries.forEach(([key, item]) => {
    const row = document.createElement('div');
    row.className = 'cartline';

    const label = document.createElement('div');
    label.textContent = item.qty + ' × Sisig with Rice';
    const br = document.createElement('br');
    const small = document.createElement('small');
    small.textContent = item.meta;
    label.append(br, small);

    const price = document.createElement('div');
    price.textContent = '₱' + (item.qty * item.unitPrice);

    const remove = document.createElement('button');
    remove.className = 'remove';
    remove.textContent = 'Remove';
    remove.onclick = () => {
      delete items[key];
      renderCart();
    };

    row.append(label, price, remove);
    $('lines').append(row);
  });
}

$('add').onclick = () => {
  const addonList = Array.from(selectedAddons).sort();
  const meta = addonList.length ? `${spice} • ${addonList.join(', ')}` : spice;
  const key = meta;
  const unitPrice = getUnitPrice();

  if (!items[key]) {
    items[key] = { meta, unitPrice, qty: 0 };
  }
  items[key].qty += qty;

  renderCart();
  $('count').classList.remove('bump');
  void $('count').offsetWidth;
  $('count').classList.add('bump');
  notify(qty + ' order' + (qty > 1 ? 's' : '') + ' (' + spice + ') naidagdag na!');
};

$('openCart').onclick = () => $('bag').showModal();
if ($('visitOpenBag')) {
  $('visitOpenBag').onclick = () => $('bag').showModal();
}
$('closeCart').onclick = () => $('bag').close();

$('checkout').onclick = async () => {
  const summary =
    'MANG SISIG SPICY\n' +
    Object.values(items)
      .map(it => `${it.qty} × Sisig with Rice (${it.meta}) — ₱${it.qty * it.unitPrice}`)
      .join('\n') +
    '\nTotal: ' +
    $('total').textContent;

  try {
    await navigator.clipboard.writeText(summary);
    notify('Nakopya na ang order summary!');
    $('bag').close();
  } catch {
    let t = $('manualSummary');
    if (!t) {
      t = document.createElement('textarea');
      t.id = 'manualSummary';
      t.readOnly = true;
      t.setAttribute('aria-label', 'Order summary: select and copy');
      $('lines').append(t);
    }
    t.value = summary;
    t.focus();
    t.select();
    t.setSelectionRange(0, t.value.length);
    let copied = false;
    try { copied = document.execCommand('copy'); } catch {}
    if (copied) { t.remove(); $('bag').close(); notify('Nakopya na ang order summary!'); }
    else { notify('Piliin at kopyahin ang order summary.'); }
  }
};

// Initialize page from URL hash or default to 'home'
const initialHash = location.hash.replace('#', '');
showPage(PAGES.includes(initialHash) ? initialHash : 'home', false);
updateOrderButton();
renderCart();
