"""Correções aos restos da leitura dos PDFs das Aprendizagens Essenciais (usadas por extrair_anexos.py).

1. Títulos de secção colados ao fim de uma competência ("... aprendidas. ATIVIDADES DE EXPLORAÇÃO DA NATUREZA",
   "... (tik-tak) SKATEBOARDING - Nível elementar O aluno"): cortam-se.
2. Níveis juntos numa só lista (a numeração recomeça em 1): cada recomeço passa para o nível seguinte que falte
   (Skateboarding: Introdução + Elementar + Avançado estavam todos na Introdução). Um recomeço que não tem nível
   livre é texto de outra matéria: os jogos tradicionais colados ao Campismo/Pioneirismo (2.º ciclo) passam para os
   Jogos Tradicionais Populares; outro texto sai.

Sem argumentos, aplica as correções ao ficheiro já gerado (src/js/00a-competencias-ae2026.js).
"""
import json, re, sys
from pathlib import Path

MAI = 'A-ZÁÉÍÓÚÂÊÔÃÕÇ'
TITULO = re.compile(r'([.;:)])\s+([' + MAI + r'][' + MAI + r']{3,}(?:\s|$).*)$')
MARCA = re.compile(r'\s+[' + MAI + r'][' + MAI + r'/ ()]{3,}\s+[-–]\s+N[íi]vel\s+\w+.*$')

def _titulo(t):
    t2 = MARCA.sub('', t)
    m = TITULO.search(t2)
    if m:
        resto = m.group(2)
        letras = [c for c in resto if c.isalpha()]
        # só é título se quase tudo estiver em maiúsculas (aceita o "e" de "... e JOGOS TRADICIONAIS")
        if letras and sum(c.isupper() for c in letras) / len(letras) > .85:
            t2 = t2[:m.start(2)].rstrip()
    return t2

def corrige(dados, avisos=None):
    avisos = avisos if avisos is not None else []
    for ciclo, mats in dados.items():
        niveis = ['I', 'E'] if ciclo == '2' else ['I', 'E', 'A']
        for mat, lv in list(mats.items()):
            for k in list(lv):
                its = lv[k]
                if not isinstance(its, list): continue
                for it in its:
                    novo = _titulo(it[1])
                    if novo != it[1]: avisos.append(f'{ciclo}|{mat}|{k}|{it[0]}: título cortado'); it[1] = novo
                # recomeços da numeração
                partes, vistos = [[]], set()
                for it in its:
                    if it[0] in vistos: partes.append([]); vistos = set()
                    vistos.add(it[0]); partes[-1].append(it)
                if len(partes) == 1: continue
                lv[k] = partes[0]
                livres = [n for n in niveis[niveis.index(k) + 1:] if n not in lv]
                for p in partes[1:]:
                    if livres:
                        n = livres.pop(0); lv[n] = p; avisos.append(f'{ciclo}|{mat}: {len(p)} itens passam de {k} para {n}')
                    elif re.search(r'jogos tradicionais', p[0][1], re.I) and 'Jogos Tradicionais Populares' not in mats:
                        mats['Jogos Tradicionais Populares'] = {'I': p}
                        avisos.append(f'{ciclo}|{mat}|{k}: {len(p)} itens dos Jogos Tradicionais Populares passam para essa matéria')
                    else:
                        avisos.append(f'{ciclo}|{mat}|{k}: {len(p)} itens de outra matéria retirados («{p[0][1][:50]}»)')
            # a ordem I, E, A
            for n in ['I', 'E', 'A']:
                if n in lv: lv[n] = lv.pop(n)
    return avisos

if __name__ == '__main__':
    f = Path(__file__).resolve().parent.parent / 'src/js/00a-competencias-ae2026.js'
    linhas = f.read_text(encoding='utf-8').split('\n')
    i = next(j for j, l in enumerate(linhas) if l.startswith('const AE26 = '))
    dados = json.loads(linhas[i][len('const AE26 = '):].rstrip(';'))
    av = corrige(dados)
    print('\n'.join(av) or 'nada a corrigir')
    if '--ver' not in sys.argv:
        linhas[i] = 'const AE26 = ' + json.dumps(dados, ensure_ascii=False, separators=(',', ':')) + ';'
        f.write_text('\n'.join(linhas), encoding='utf-8')
