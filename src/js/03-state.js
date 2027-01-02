/* ---------- state ---------- */
let S = emptyData();
let CFG = null;
const UI = {turma:null, tab:'inicio', p:1, avTab:'mat', avMode:'grelha', glay:null, gcol:null, hide:{mat:false, fit:false, con:false, av:false}, todo:false, sort:null, mat:null, fit:'vaivem', fitref:'vaivem', draft:null};
let IMP = null, FOTOS = null, DFOTO, UNDO = null;
function loadUI() { try { Object.assign(UI, JSON.parse(localStorage.getItem('ef:ui') || '{}'), {draft:null}); } catch (e) {} }
function saveUI() { try { const {draft, ...rest} = UI; localStorage.setItem('ef:ui', JSON.stringify(rest)); } catch (e) {} }

function defaultCfg() {
  return {id:'geral', ano:'2026/2027', nper:3,
    per:clone(CAL2627.per), semAulas:CAL2627.sem.map(x => x.slice()), fimAno:clone(CAL2627.fimAno), cal2627:true, // calendário oficial 2026/27, editável
    fit: clone(FITREF)};
}
function perLabel(p, long) { const s = CFG.nper === 2 ? 'semestre' : 'período'; return long ? p + '.º ' + s : p + '.º ' + (CFG.nper === 2 ? 'S' : 'P'); }
function periodOf(d) { for (let i = 0; i < CFG.nper; i++) { if (d <= CFG.per[i].fim) return i + 1; } return CFG.nper; }
// Período em que a app abre: nas interrupções entre períodos, fica no que acabou (o seguinte ainda não começou).
function periodoAberto(d) { const p = periodOf(d), P = CFG.per[p - 1] || {}; return p > 1 && P.ini && d < P.ini ? p - 1 : p; }
function refDate(p) { const f = CFG.per[p - 1].fim, t = today(); return t < f ? t : f; }
const turma = () => S.turmas[UI.turma] || null;
const alunosOf = t => (t.alunos || []).slice().sort((a, b) => (a.num || 999) - (b.num || 999) || a.nome.localeCompare(b.nome, 'pt'));
// Aulas de uma turma por data. Com memória: limpa-se quando muda o conjunto de aulas ou uma aula é gravada ou apagada.
const AULAS_MEM = {src:null, n:-1, v:-1, m:{}}; let AULAS_V = 0;
// O número de aulas conta-se uma vez por tarefa (e não a cada chamada de aulasOf).
let _aulasN = null, _aulasNv = -1;
function aulasN() { if (_aulasN === null || _aulasNv !== AULAS_V) { _aulasN = Object.keys(S.aulas).length; _aulasNv = AULAS_V; queueMicrotask(() => { _aulasN = null; }); } return _aulasN; }
function aulasOf(tid) {
  const M = AULAS_MEM, n = aulasN();
  if (M.src !== S.aulas || M.n !== n || M.v !== AULAS_V) { M.src = S.aulas; M.n = n; M.v = AULAS_V; M.m = {}; M.cnt = {}; }
  return (M.m[tid] = M.m[tid] || Object.values(S.aulas).filter(a => a.turmaId === tid).sort((a, b) => a.data.localeCompare(b.data) || (a.c || 0) - (b.c || 0))).slice();
}
function avalOf(tid, p) { const id = tid + '_' + p; return S.aval[id] || {id, turmaId:tid, p, materias:[], af:{}, fit:{}, con:{}, av:{}}; }
function touchAval(v) { histRecord(v); S.aval[v.id] = v; Store.save('aval', v); }
function matsOf(t, p) {
  // Matérias do período: as escolhidas, as do plano do período, as das aulas e as que já têm níveis; menos as retiradas.
  const v = avalOf(t.id, p), off = new Set(v.matsOff || []), set = new Set(v.materias || []);
  (typeof planOf === 'function' ? planOf(t, p) : []).forEach(u => set.add(u.m));
  aulasOf(t.id).forEach(a => { if (periodOf(a.data) === p) (a.materias || []).forEach(m => set.add(m)); });
  off.forEach(m => set.delete(m));
  Object.values(v.af || {}).forEach(o => Object.keys(o).forEach(m => set.add(m)));
  const order = MATS[t.ciclo] || GR, ix = m => { const i = order.indexOf(m); return i < 0 ? 999 : i; }; return [...set].sort((a, b) => ix(a) - ix(b));
}
function counts(t, p, aid) {
  const c = {P:0, F:0, A:0, M:0, D:0, n:0};
  aulasOf(t.id).forEach(a => { if (periodOf(a.data) !== p) return; const s = (a.presencas || {})[aid]; if (s) { c[s]++; c.n++; } });
  return c;
}
const idxFromCount = n => n >= 4 ? 0 : n >= 2 ? 1 : n === 1 ? 2 : 3;

function fitRef(k, sexo, age) {
  const r = CFG.fit[k] && CFG.fit[k][sexo]; if (!r || age == null || age < 9) return null;
  const i = Math.min(age, 18) - 10, n9 = r.n9 || [], zs = age === 9 ? n9[0] : r.zs[i], za = age === 9 ? n9[1] : r.za[i];
  if (zs == null || zs === '') return null;
  return {zs:+zs, za:(za == null || za === '') ? null : +za};
}
function autoZone(f, al, age, val) {
  if (val == null || val === '') return null;
  if (f.bool) return val === 'S' ? 1 : val === 'N' ? 0 : null;
  const r = fitRef(f.k, al.sexo, age); if (!r) return null;
  const v = +val;
  if (f.dir > 0) { if (r.za != null && v >= r.za) return 2; return v >= r.zs ? 1 : 0; }
  if (r.za != null && v <= r.za) return 2; return v <= r.zs ? 1 : 0;
}
function hasAuto(f, al, age) { return f.bool || !!fitRef(f.k, al.sexo, age); }
// Testes com dois lados (ombros, senta e alcança): guarda-se k_d e k_e; o valor do teste (k) é o do lado mais fraco.
const LADOS = {d:'direito', e:'esquerdo'};
function fitPior(f, a, b) { const xs = [a, b].filter(x => x != null && x !== ''); if (!xs.length) return null; if (f.bool) return xs.includes('N') ? 'N' : 'S'; return f.dir > 0 ? Math.min(...xs.map(Number)) : Math.max(...xs.map(Number)); }
function fitLado(o, f, s) { const x = o[f.k + '_' + s]; return x !== undefined ? x : (o[f.k + '_d'] === undefined && o[f.k + '_e'] === undefined ? o[f.k] : undefined); }
function fitSetLado(o, f, s, val) {
  if (o[f.k + '_d'] === undefined && o[f.k + '_e'] === undefined && o[f.k] != null && o[f.k] !== '') { o[f.k + '_d'] = o[f.k]; o[f.k + '_e'] = o[f.k]; }
  if (val == null || val === '') delete o[f.k + '_' + s]; else o[f.k + '_' + s] = val;
  const p = fitPior(f, o[f.k + '_d'], o[f.k + '_e']); if (p == null) delete o[f.k]; else o[f.k] = p;
}
// Texto do resultado: nos testes com dois lados, "D 24 · E 20 cm".
function fitTxt(f, o) {
  const one = x => f.bool ? (x === 'S' ? 'Sim' : x === 'N' ? 'Não' : '—') : x == null || x === '' ? '—' : String(x).replace('.', ',');
  if (f.bi) { const d = fitLado(o, f, 'd'), e = fitLado(o, f, 'e'); if ((d == null || d === '') && (e == null || e === '')) return '—'; return `D ${one(d)} · E ${one(e)}${f.bool ? '' : ' ' + f.u}`; }
  const x = o[f.k]; return f.bool || x == null || x === '' ? one(x) : one(x) + ' ' + f.u;
}
// No último período, a aptidão física do período anterior transita; se o aluno repetir o teste e melhorar, conta o melhor.
const fitTrans = v => CFG.fitTransita !== false && v && v.p > 1 && v.p === CFG.nper && v.turmaId;
function zoneOf(f, al, age, v) {
  const z = zoneRaw(f, al, age, v); if (!fitTrans(v)) return z;
  const pv = avalOf(v.turmaId, v.p - 1), zp = zoneRaw(f, al, idadeDe(al), pv);
  return zp != null && (z == null || zp > z) ? zp : z;
}
function zoneRaw(f, al, age, v) {
  const r = (v.fit || {})[al.id] || {};
  const a = hasAuto(f, al, age) ? autoZone(f, al, age, r[f.k]) : null;
  if (a != null) return a;
  const m = r[f.k + '_z']; return (m == null || m === '') ? null : +m;
}

function calc(t, p, al) {
  const v = avalOf(t.id, p); const R = REG[regAt(al, p)] || REG.Normal; const afOn = R.af > 0, apfOn = R.apf > 0;
  const lv = {}; new Set([...Object.keys((v.af || {})[al.id] || {}), ...Object.keys(v.ind || {})]).forEach(m => { const x = lvOf(v, al.id, m); if (x) lv[m] = x.l; });
  const ls = Object.values(lv).filter(x => x in LVP);
  const AF = ls.length ? ls.reduce((s, x) => s + LVP[x], 0) / ls.length : null;
  const age = idadeDe(al); let pts = 0, any = false; const zones = {};
  FIT.forEach(f => { const z = zoneOf(f, al, age, v); zones[f.k] = z; if (z != null) { any = true; pts += f.pts[z] || 0; } });
  const APF = any ? Math.max(0, Math.min(20, pts + 5)) : null;
  const cr = (v.con || {})[al.id]; const CON = (cr == null || cr === '' || isNaN(cr)) ? null : (t.escala === '1-5' ? cr * 4 : +cr);
  const c = counts(t, p, al.id); const o = (v.av || {})[al.id] || {};
  const ix = {pont: o.pont ?? idxFromCount(c.F + c.A), mat: o.mat ?? idxFromCount(c.M), resp: o.resp ?? null, emp: o.emp ?? null, lid: o.lid ?? null};
  const AV = Object.keys(AVW).every(k => ix[k] != null) ? Object.keys(AVW).reduce((s, k) => s + AVW[k] * AVS[ix[k]], 0) : null;
  return notaFinal({AF, APF, CON, AV, zones, ix, c, lv, age, afOn, apfOn}, R);
}
// Nota de 0 a 20 de uma matéria (a que entra na média), para mostrar entre parênteses junto ao nível.
function notaMatDe(t, p, al, m) { try { const n = (calc(t, p, al).notaM || {})[m]; return n == null ? null : n; } catch (e) { return null; } }
const n20 = n => n == null ? '' : ` (${String(Math.round(n * 10) / 10).replace('.', ',')})`;
// Média final em décimas (ecrãs do professor); a pauta e os documentos usam a nota inteira r.FIN.
const finDec = r => r.FIN == null ? '—' : (r.FIN1 ?? r.FIN).toFixed(1).replace('.', ',');
// A regra da nota final (um só sítio): média ponderada pelo regime; um domínio abaixo de 10 dá Não apto e no máximo 9.
function notaFinal(r, R) {
  const {AF, APF, CON, AV, afOn, apfOn} = r; r.FIN = null; r.FIN1 = null; r.EST = 'Incompleto';
  if ((!afOn || AF != null) && (!apfOn || APF != null) && CON != null && AV != null) {
    const raw = (afOn ? AF * R.af : 0) + (apfOn ? APF * R.apf : 0) + CON * R.con + AV * R.av;
    const fail = (afOn && AF < 10) || (apfOn && APF < 10) || CON < 10 || AV < 10;
    r.FIN = fail ? Math.min(Math.round(raw), 9) : Math.round(raw); r.EST = fail ? 'Não apto' : 'Apto';
    r.FIN1 = Math.round((fail ? Math.min(raw, 9) : raw) * 10) / 10;   // a média em décimas, para o professor ver como o aluno está (a nota oficial é r.FIN)
  }
  r.missing = [afOn && AF == null && 'AF', apfOn && APF == null && 'Apt. Física', CON == null && 'Conhecimentos', AV == null && 'Atitudes'].filter(Boolean);
  return r;
}

