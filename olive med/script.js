// OliveMed behaviour. All page markup lives in the .html files; this file only adds interactivity.
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const money = n => '₦' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safe = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d } catch { return d } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { } };
let cart = safe('om_cart', {}), wish = safe('om_wish', {});
const page = document.body.dataset.page;

// ---------- shared UI ----------
const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(t._); t._ = setTimeout(() => t.classList.remove('show'), 2200) };
const openM = node => { $('#mbody').replaceChildren(node); $('#mod').classList.add('open') };
const closeM = () => $('#mod').classList.remove('open');
$('#mod').onclick = e => { if (e.target.id == 'mod' || e.target.classList.contains('x')) closeM() };
addEventListener('keydown', e => { if (e.key == 'Escape') { closeM(); $('#drawer').classList.remove('open') } });
$('#tg').onclick = () => { const o = $('#menu').classList.toggle('open'); $('#tg').setAttribute('aria-expanded', o) };

// ---------- validation ----------
function valid(f) {
  let ok = true; f.querySelectorAll('input[name],textarea[name]').forEach(i => {
    const e = i.parentElement.querySelector('.err'); if (!e) return; const v = i.value.trim(); let m = '';
    if (!v) m = 'Required.'; else if (i.type == 'email' && !/^\S+@\S+\.\S+$/.test(v)) m = 'Enter a valid email.'; else if (i.type == 'tel' && v.replace(/\D/g, '').length < 7) m = 'Enter a valid phone number.';
    e.textContent = m; if (m) ok = false
  }); return ok
}

// ---------- cart & orders ----------
function add(card, q = 1) {
  const id = card.dataset.id; const c = cart[id] || (cart[id] = { name: card.dataset.name, price: +card.dataset.price, svg: card.querySelector('.pic svg').outerHTML, q: 0 });
  c.q += q; save('om_cart', cart); renderCart(); toast(c.name + ' added to order')
}
function renderCart() {
  const ids = Object.keys(cart); let tot = 0, n = 0;
  $('#items').innerHTML = ids.length ? ids.map(i => { const c = cart[i]; tot += c.price * c.q; n += c.q; return `<div class="item">${c.svg}<div><b>${esc(c.name)}</b><br><span class="muted">${money(c.price)}</span><br><span class="qty"><button data-m="${i}" aria-label="Less">−</button><span>${c.q}</span><button data-p="${i}" aria-label="More">+</button></span> <button data-r="${i}" class="chip" style="padding:2px 10px">Remove</button></div></div>` }).join('') : '<p class="muted">Your order is empty. Browse the catalogue and add equipment.</p>';
  $('#cc').textContent = n;
  $('#cfoot').innerHTML = ids.length ? `<p style="display:flex;justify-content:space-between"><b>Estimated total</b><b class="price">${money(tot)}</b></p><button class="btn" style="width:100%" id="co">Place order</button>` : '';
  if (ids.length) $('#co').onclick = checkout
}
$('#items').onclick = e => { const d = e.target.dataset; if (d.p) cart[d.p].q++; if (d.m && --cart[d.m].q < 1) delete cart[d.m]; if (d.r) delete cart[d.r]; save('om_cart', cart); renderCart() };
$('#cartbtn').onclick = () => { $('#drawer').classList.add('open'); renderCart() };
$('#dx').onclick = () => $('#drawer').classList.remove('open');
function checkout() {
  openM($('#tpl-order').content.cloneNode(true)); const f = $('#mbody form');
  f.onsubmit = e => {
    e.preventDefault(); if (!valid(f)) return; const no = 'OM-' + Date.now().toString(36).toUpperCase().slice(-6), ord = safe('om_orders', []);
    ord.push({ no, items: cart, at: new Date().toISOString() }); save('om_orders', ord); cart = {}; save('om_cart', cart); renderCart(); $('#drawer').classList.remove('open');
    $('#mbody').innerHTML = `<div class="ok"><h2>Order received</h2><p>Your reference is <b>${no}</b>. Our sales team will confirm availability and final pricing shortly.</p></div>`
  }
}

// ---------- product cards (home + products) ----------
function quick(card) {
  const d = card.dataset; openM($('#tpl-quick').content.cloneNode(true)); const f = k => $('#mbody [data-f=' + k + ']');
  f('pic').innerHTML = card.querySelector('.pic svg').outerHTML; f('meta').textContent = d.cat + ' · ' + d.brand; f('name').textContent = d.name; f('desc').textContent = d.desc; f('price').textContent = money(+d.price); f('stock').textContent = d.stock;
  let q = 1; $('#qm').onclick = () => $('#qn').textContent = q = Math.max(1, q - 1); $('#qp').onclick = () => $('#qn').textContent = ++q; $('#qa').onclick = () => { add(card, q); closeM() }
}
$$('.heart').forEach(h => { if (wish[h.dataset.h]) { h.textContent = '♥'; h.classList.add('on') } });
document.addEventListener('click', e => {
  const el = e.target.closest('.card [data-a],.card [data-q],.card [data-h]'); if (!el) return; const card = el.closest('.card');
  if ('a' in el.dataset) add(card); else if ('q' in el.dataset) quick(card); else { const id = el.dataset.h; wish[id] = !wish[id]; save('om_wish', wish); el.textContent = wish[id] ? '♥' : '♡'; el.classList.toggle('on', !!wish[id]) }
});

// ---------- per-page behaviour ----------
const pages = {
  index() {
    $$('[data-n]').forEach(el => { const n = +el.dataset.n; let c = 0; const id = setInterval(() => { c += Math.ceil(n / 40); if (c >= n) { c = n; clearInterval(id) } el.textContent = c + '+' }, 30) });
    $('#tm').onclick = e => { const k = e.target.dataset.k; if (k == null) return; $$('#tm .slide').forEach((s, i) => s.hidden = i != k); $$('#tm .chip').forEach((c, i) => c.classList.toggle('on', i == k)) }
  },
  products() {
    const cards = $$('#pg .card'), st = { q: '', cat: 'All', sort: 'name', stock: false };
    const draw = () => {
      let n = 0; cards.forEach(c => { const d = c.dataset; c.hidden = !((st.cat == 'All' || d.cat == st.cat) && (!st.stock || d.stock == 'In stock') && (d.name + d.brand + d.desc + d.cat).toLowerCase().includes(st.q)); if (!c.hidden) n++ });
      [...cards].sort((a, b) => st.sort == 'lo' ? a.dataset.price - b.dataset.price : st.sort == 'hi' ? b.dataset.price - a.dataset.price : a.dataset.name.localeCompare(b.dataset.name)).forEach(c => $('#pg').appendChild(c));
      $('#rc').textContent = n + ' products'; $('#empty').hidden = n > 0
    };
    $('#q').oninput = e => { st.q = e.target.value.toLowerCase(); draw() }; $('#so').onchange = e => { st.sort = e.target.value; draw() }; $('#st').onchange = e => { st.stock = e.target.checked; draw() };
    $('#cf').onclick = e => { const c = e.target.dataset.c; if (!c) return; st.cat = c; $$('#cf .chip').forEach(b => b.classList.toggle('on', b.dataset.c == c)); draw() }
  },
  services() {
    $('#sl').onclick = e => { const s = e.target.dataset.s; if (s == null) return; $$('.tab').forEach(t => t.classList.toggle('on', t.dataset.s == s)); $$('.panel[data-i]').forEach(p => p.hidden = p.dataset.i != s) };
    $$('.steps').forEach(ul => ul.onclick = e => {
      const li = e.target.closest('li'); if (!li) return; li.classList.toggle('done'); const items = [...ul.children], i = items.indexOf(li); li.firstChild.textContent = li.classList.contains('done') ? '✓' : i + 1;
      ul.parentElement.querySelector('.bar2 i').style.width = items.filter(x => x.classList.contains('done')).length / items.length * 100 + '%'
    })
  },
  projects() {
    $('#pf').onclick = e => { const f = e.target.dataset.f; if (!f) return; $$('#pf .chip').forEach(c => c.classList.toggle('on', c.dataset.f == f)); $$('#pj .card').forEach(c => c.hidden = f != 'All' && c.dataset.f != f) };
    $('#pj').onclick = e => { const c = e.target.closest('[data-j]'); if (c) openM($('#pj-' + c.dataset.j).content.cloneNode(true)) }
  },
  contact() {
    let topic = new URLSearchParams(location.search).get('topic') || ''; const mark = () => $$('#tp .chip').forEach(c => c.classList.toggle('on', c.dataset.t == topic)); mark();
    $('#tp').onclick = e => { if (e.target.dataset.t) { topic = e.target.dataset.t; mark() } };
    $('.faq').onclick = e => { if (e.target.tagName == 'BUTTON') e.target.classList.toggle('open') };
    $('#cf2').onsubmit = e => { e.preventDefault(); if (!valid(e.target)) return; $('#cres').innerHTML = `<div class="ok"><b>Thank you.</b> Your ${esc(topic || 'general')} enquiry has been noted. We reply within one working day. (Demo: connect this form to your backend or email service.)</div>`; e.target.reset() }
  }
};
(pages[page] || (() => { }))(); renderCart();
