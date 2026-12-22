/* ---------- eficiência: menos trabalho repetido ao desenhar os ecrãs ---------- */
// Medido num telemóvel lento simulado: no Início, as idades e o cálculo das notas (o mesmo aluno calculado várias vezes
// no mesmo desenho) estavam entre o que mais pesava. (As datas ficaram mais leves em 01-utils.js.)

/* idades: a mesma data de nascimento e a mesma data de referência dão sempre a mesma idade */
{ const _a = ageAt, M = new Map(); ageAt = function (nasc, ref) { const k = nasc + '|' + ref; if (M.has(k)) return M.get(k); const r = _a(nasc, ref); if (M.size > 5000) M.clear(); M.set(k, r); return r; }; }
/* notas: durante um desenho os dados não mudam, por isso cada aluno calcula-se uma só vez por desenho */
let CALCM = null;
{ const _c = calc; calc = function (t, p, al) {
  if (!CALCM || !t || !al) return _c.apply(this, arguments);
  const k = t.id + '|' + p + '|' + al.id; let r = CALCM.get(k); if (!r) { r = _c.apply(this, arguments); CALCM.set(k, r); } return r;
}; }
{ const _r = render; render = function () { CALCM = new Map(); try { return _r.apply(this, arguments); } finally { CALCM = null; } }; }
