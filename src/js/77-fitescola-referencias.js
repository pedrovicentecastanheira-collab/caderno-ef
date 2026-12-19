/* ---------- FITescola: valores de referência oficiais em todos os testes ---------- */
// Quem já tinha o caderno guardou as tabelas antigas (velocidade, agilidade e impulsão vazias, senta e alcança arredondado).
// Passam para os valores oficiais, exceto o que o professor tiver alterado à mão.
const FIT_SRC_ANTIGA = ['Por preencher', 'Provisório (FITNESSGRAM) — confirmar'];
function fitAtualizar(fit) {
  if (!fit) return false; let mudou = false;
  Object.entries(FITREF).forEach(([k, def]) => {
    const st = fit[k]; if (!st) return;
    ['M', 'F'].forEach(sx => {
      const a = st[sx] = st[sx] || {zs:N9(), za:N9()}, d = def[sx];
      ['zs', 'za'].forEach(z => {
        const arr = a[z], vazio = !Array.isArray(arr) || arr.every(x => x == null || x === ''), ant = ((FITREF_ANTIGO[k] || {})[sx] || {})[z], antigo = !!ant && JSON.stringify(arr) === JSON.stringify(ant);
        if ((vazio || antigo) && d[z].some(x => x != null)) { a[z] = clone(d[z]); mudou = true; }
      });
      if (d.n9 && (!Array.isArray(a.n9) || a.n9.every(x => x == null || x === ''))) { a.n9 = clone(d.n9); mudou = true; }
    });
    if (FIT_SRC_ANTIGA.includes(st.src) || (st.src === 'FITescola (DGE)' && def.src !== st.src)) { st.src = def.src; mudou = true; }
  });
  return mudou;
}
{ const _mg = migrate; migrate = function (D, persist) {
  const r = _mg(D, persist), cfg = D && D.cfg && D.cfg.geral;
  if (cfg && fitAtualizar(cfg.fit) && persist) Store.save('cfg', cfg, true);
  return r; }; }
