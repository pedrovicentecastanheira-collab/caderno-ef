/* ---------- aspeto: colunas em botões na vista «Uma coluna» ---------- */
A['gcol-ir'] = el => { UI.gcol = el.dataset.k; if (SEL) SEL.k = el.dataset.k; gRefresh(); requestAnimationFrame(() => { const b = $('.gc-chips .chip.on'); if (b && b.scrollIntoView) b.scrollIntoView({block:'nearest', inline:'center'}); }); };
