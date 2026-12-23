// Revisão de acessibilidade do Caderno EF (sem dependências): percorre os ecrãs principais no telemóvel, em modo claro e escuro,
// e regista botões e campos sem nome para leitores de ecrã, imagens sem alt, toques pequenos (< 40 px) e texto com pouco contraste (< 4,5:1; < 3:1 em letra grande).
// Uso: node tests/serve.mjs & node tools/acessibilidade.mjs [relatorio.json]
import {chromium, devices} from '@playwright/test';
import {existsSync, writeFileSync} from 'node:fs';
const exe = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined;
const URL = process.env.CADERNO_URL || 'http://localhost:8770/';
const b = await chromium.launch(exe ? {executablePath: exe} : {});
const out = {};
for (const [modo, cs] of [['claro', 'light'], ['escuro', 'dark']]) {
  const c = await b.newContext({...devices['Pixel 7'], colorScheme: cs}), p = await c.newPage();
  await p.route(/fonts\.(googleapis|gstatic)\.com|cdnjs|googleapis\.com|google\.com/, r => r.abort());
  await p.goto(URL); await p.waitForFunction(() => typeof CFG !== 'undefined' && CFG);
  await p.evaluate(() => (makeDemo(), CFG.simples = false, render()));
  const telas = [{tab:'inicio'}, {tab:'turma', tsub:'aulas'}, {tab:'turma', tsub:'alunos'}, {tab:'turma', tsub:'planear'}, {tab:'avaliar'}, {tab:'relatorios', pview:'pauta'}, {tab:'relatorios', pview:'graf'}, {tab:'relatorios', pview:'rel'}, {tab:'defs', dsec:'turmas'}, {tab:'defs', dsec:'sync'}, {tab:'defs', dsec:'ver'}, {tab:'turma', tsub:'alunos', aluno:1}];
  for (const T of telas) {
    const r = await p.evaluate(T => {
      UI.tab = T.tab; if (T.tsub) UI.tsub = T.tsub; if (T.pview) UI.pview = T.pview; if (T.dsec) UI.dsec = T.dsec; UI.aluno = T.aluno ? turma().alunos[T.aluno].id : null; render();
      const lum = c => { const m = c.match(/[\d.]+/g); if (!m) return null; let [r, g, b, a] = m.map(Number); if (/^color\(srgb/.test(c)) { r *= 255; g *= 255; b *= 255; } /* cores escritas como color(srgb 0–1) */ if (a === 0) return null; return [r, g, b].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0); };
      const fundo = el => { for (let e = el; e; e = e.parentElement) { const bg = getComputedStyle(e).backgroundColor, l = lum(bg); if (l != null && !/rgba\(.*, 0\)$/.test(bg)) return l; } return lum(getComputedStyle(document.body).backgroundColor); };
      const vis = e => e.offsetParent !== null && e.getBoundingClientRect().width > 0;
      const desc = e => (e.id ? '#' + e.id : e.tagName.toLowerCase()) + (e.dataset.a ? `[data-a=${e.dataset.a}]` : '') + (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : '') + ' «' + (e.textContent || '').trim().slice(0, 30) + '»';
      const R = {semNome:[], semAlt:[], pequenos:[], contraste:[]};
      document.querySelectorAll('#main button, #top button, #nav button, #main a, #main input, #main select, #main textarea, #top select').forEach(e => { if (!vis(e)) return;
        const nome = (e.getAttribute('aria-label') || e.title || e.textContent || '').trim() || (e.id && document.querySelector(`label[for="${e.id}"]`)) || e.closest('label') || e.placeholder;
        if (!nome) R.semNome.push(desc(e));
        const bx = e.getBoundingClientRect(); if (e.type !== 'checkbox' && e.type !== 'radio' && !e.closest('table') && (bx.height < 40 && bx.width < 40 || bx.height < 32)) R.pequenos.push(desc(e) + ` ${Math.round(bx.width)}×${Math.round(bx.height)}`); });
      document.querySelectorAll('#main img').forEach(e => { if (!e.hasAttribute('alt')) R.semAlt.push(desc(e)); });
      const vistos = new Set();
      document.querySelectorAll('#main *, #top *, #nav *').forEach(e => { if (!vis(e) || ![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return;
        const cs = getComputedStyle(e), lf = lum(cs.color), lb = fundo(e); if (lf == null || lb == null || +cs.opacity < 1 && e.closest('[disabled]')) return;
        const cr = (Math.max(lf, lb) + .05) / (Math.min(lf, lb) + .05), grande = parseFloat(cs.fontSize) >= 24 || parseFloat(cs.fontSize) >= 18.6 && +cs.fontWeight >= 700;
        if (cr < (grande ? 3 : 4.5)) { const k = (e.className || e.tagName) + cs.color; if (!vistos.has(k)) { vistos.add(k); R.contraste.push(desc(e) + ` ${cr.toFixed(2)}:1 ${cs.color}`); } } });
      return R; }, T);
    out[modo + ' ' + JSON.stringify(T)] = r;
  }
  await c.close();
}
await b.close();
const tot = k => Object.values(out).reduce((s, r) => s + r[k].length, 0);
console.log(`Sem nome: ${tot('semNome')} · imagens sem alt: ${tot('semAlt')} · toques pequenos: ${tot('pequenos')} · pouco contraste: ${tot('contraste')}`);
writeFileSync(process.argv[2] || 'test-results/acessibilidade.json', JSON.stringify(out, null, 1));
// qualquer problema faz falhar a verificação (no GitHub, impede juntar a alteração)
process.exit(['semNome', 'semAlt', 'pequenos', 'contraste'].some(k => tot(k)) ? 1 : 0);
