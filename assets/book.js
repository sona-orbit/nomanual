// 印封面：生命靈數選書腰。只在這一頁算，不送出。
const $ = s => document.querySelector(s), D = JSON.parse($('#data').textContent), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const life = s => { let n = [...s.replace(/\D/g, '')].reduce((a, c) => a + +c, 0); while (n > 9 && ![11, 22, 33].includes(n)) n = [...String(n)].reduce((a, c) => a + +c, 0); return n; };
// 中日文在逗號後才換行
const phrases = t => t.split(/(?<=[，、])/).map(x => { const i = document.createElement('i'); i.textContent = x; return i; });
// 開始打名字才載入常用字的標題字型
$('#n').addEventListener('focus', () => { if (D.names) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = D.names; document.head.append(l); D.names = ''; } });
$('#try').addEventListener('submit', ev => {
  ev.preventDefault(); const v = $('#d').value; if (!v) return;
  const name = $('#n').value.trim() || D.ph, n = life(v), b = $('#book');
  const print = () => { document.querySelectorAll('#bt span').forEach(s => { s.textContent = s.dataset.l.replace('{n}', name); }); $('#bt').setAttribute('aria-label', D.plain.replace('{n}', name)); $('#bt').classList.toggle('long', [...name].length > 5); $('#obi').replaceChildren(...phrases(D.obi[n])); $('#num').textContent = D.num.replace('{n}', n); };
  if (still) print(); else { b.classList.add('turn'); setTimeout(print, 260); setTimeout(() => b.classList.remove('turn'), 620); }
  if (innerWidth < 860) b.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' });
});
// 目次：讀到哪一段，手機換哪一張
const li = [...document.querySelectorAll('.story li')], st = [...document.querySelectorAll('.stage img')];
const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { const i = +x.target.dataset.s; li.forEach((l, k) => l.classList.toggle('on', k === i)); st.forEach((l, k) => l.classList.toggle('on', k === i)); } }), { rootMargin: '-45% 0px -45% 0px' });
li.forEach(l => io.observe(l));
// 擲筊：每片各一半機會
const J = [$('#j1'), $('#j2')], R = $('#res'), B = $('#toss');
J[1].classList.add('round');
B.addEventListener('click', () => {
  const up = [0, 1].map(() => crypto.getRandomValues(new Uint8Array(1))[0] < 128), k = up[0] !== up[1] ? 'yes' : up[0] ? 'no' : 'laugh';
  const land = () => { J.forEach((j, i) => { j.classList.remove('air'); j.classList.toggle('round', up[i]); j.style.rotate = Math.round(Math.random() * 50 - 25) + 'deg'; }); R.children[0].textContent = D.res[k][0]; R.children[1].textContent = D.res[k][1]; B.disabled = false; };
  if (still) return land();
  B.disabled = true; R.children[0].textContent = D.wait; R.children[1].textContent = '\u00a0'; J.forEach(j => j.classList.add('air')); setTimeout(land, 750);
});
