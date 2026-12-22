---
name: convencoes-caderno
description: Regras do código do Caderno EF (app de Educação Física em JavaScript sem framework). Usar sempre que se edita src/js, src/css, src/index.html ou tests/ deste repositório.
user-invocable: false
---

# Convenções do Caderno EF

## Como o código é montado
- `build.mjs` junta `src/index.html` + todos os `src/css/*.css` + todos os `src/js/*.js` (por ordem alfabética) num só `<script>` em `app/index.html` e `artifact/index.html`. Esses dois ficheiros são gerados: nunca se editam à mão (um hook bloqueia-o) e vão no commit, porque o CI falha se estiverem desatualizados.
- Todos os módulos partilham o mesmo âmbito global. Uma funcionalidade nova vai num módulo novo com número a seguir ao último (`61-...js`, `31-...css`).

## Substituir funções de outros módulos
- Os módulos posteriores acrescentam comportamento substituindo funções globais: `{ const _orig = vGrelha; vGrelha = function (t) { ... _orig(t) ... }; }`.
- A original tem de estar declarada com `function` ou `let`, nunca `const` (senão: «Assignment to constant variable» e a app não arranca).
- Guarde a original numa constante dentro de um bloco `{ }` para não ocupar nomes globais.
- Antes de reutilizar texto HTML de outra função com `.replace(...)`, confirme que o padrão existe mesmo no HTML atual (a grelha do Avaliar, por exemplo, mudou de estrutura e um replace silencioso deixa de funcionar).

## Nomes únicos (a causa de vários erros)
- Classes CSS, valores de `data-in` e ações `A['nome']` são globais. Antes de criar um nome, procure-o em todo o `src/`.
- Já colidiram: `.dom`, `.eq`, `.pa`, `.sem`, `disp` (data-in), `PIN`, `td`, `eqHtml`. Prefira nomes com prefixo do módulo (`rb-`, `ag-`, `go-`).
- Depois de editar, corra `node tools/verificar-colisoes.mjs` e `node tools/verificar-js.mjs`.

## Estabilidade (módulo 99)
- O módulo `99-estabilidade.js` fica sempre em último: protege os ecrãs principais (`protege(nome, fn)`), de modo que um erro numa parte mostra «Esta parte não abriu» e o resto continua. Os módulos novos devem ter números abaixo de 99.
- As contas (níveis, notas, FITescola, marcas, percentagens) têm testes rápidos em `tests/calculos.spec.js`: qualquer mudança nas contas leva um teste lá.

## Arrumar código sem mudar o que se vê
- Antes de reorganizar uma função de ecrã, guarde os instantâneos com o código antigo: `node tests/serve.mjs &` e `node tools/instantaneos.mjs guardar`; depois de mudar, `node tools/instantaneos.mjs comparar` tem de dizer que são todos iguais. Se a função não estiver coberta, acrescente o estado à ferramenta antes de guardar.
- O modo aula (46), o Início (30), a barra do Avaliar (`gToolbar`, 07) e o relatório individual (`relHtml`, 16) já não têm camadas por cima: mude-os no próprio sítio, não com `.replace(...)` noutro módulo. O relatório é uma sequência de passos com nome (`relCorpo`, `relRubricas`, `relParaPais`, `relLinhasNotas`, `relLinhasMarcas`, `relLinhasFases`).

## Dados e gravação
- Estado em `S.turmas`, `S.aulas`, `S.aval`, `S.fotos`, `S.docs`, `S.hist` e `CFG`. Gravar com `Store.save(tipo, obj)`; avaliações com `touchAval(v)`; configuração com `Store.save('cfg', CFG)`.
- A sincronização é campo a campo (módulo 53): qualquer alteração tem de passar por `Store.save`, senão não chega aos outros aparelhos.
- Registos na conta Claude têm limite de cerca de 256 KB: nada de ficheiros grandes (áudio, vídeo) dentro de `S.aval` ou `CFG`.
- Escrever HTML sempre com `esc(...)` à volta de texto vindo do professor ou de ficheiros.

## Interface
- Toda a interface em português europeu (pt-PT): «registar», «telemóvel», «ecrã», «guardar».
- Ações destrutivas usam `armed(el, 'Confirmar?')` (dois toques).
- Cores só pelas variáveis de `00-tokens.css` (funcionam no modo escuro).
- Verificar no telemóvel (Pixel 7) e no computador; a página nunca pode ficar mais larga do que o ecrã.

## Testes
- `tests/app.spec.js`, projetos «computador» e «telemovel». Cada funcionalidade nova leva um teste.
- O helper `demo(page)` espera por `CFG`. Para testar a sincronização campo a campo, espere também por `FS.on`.
- Na nuvem use `-c pw.local.config.js` (criado pelo hook de arranque) para usar o Chromium pré-instalado.
