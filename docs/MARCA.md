# Marca Monixing: "bolso furado tem conserto"

A ideia nasce do lema do site, "Fix your pocket!". Dinheiro escapa por furos (inflação, imposto, juros, pressa) e se
conserta com método. O site fala a língua da costura: **linha** é o fio e a linha do gráfico, **ponto** é o ponto
de costura e o passo da conta, e a agulha é o FinAgent.

## Símbolo

Quatro pontos de costura formam um M e fecham um rasgo horizontal, que só aparece nos vãos.

- Código: `components/brand/MonixingLogo.tsx` (`Marca` e `MonixingLogo`). Ícone do navegador: `app/icon.svg`, com
  traço mais grosso para 16 px. Ícone do celular: `app/apple-icon.png`, tirado do render 3D.
- Não ligue os quatro pontos entre si, não incline o conjunto e não troque a cor da linha.

## Cores (variáveis em `app/globals.css`)

| Nome | Variável | Uso |
|---|---|---|
| Camisa `#c9d8ee` | `--camisa` | Tecido, abertura, fundo do ícone |
| Vinho `#4a0e1f` | `--vinho` | Texto da marca, rodapé, seção do FinAgent |
| Linha `#ff4a1c` | `--linha` | Botão principal e o que é costura. Texto sobre ela é sempre escuro |
| Fita `#f6c945` | `--fita` | Fita métrica das cotações, controles deslizantes, aviso da lei |

Links e textos pequenos usam `--accent` (`#c02c06`), que tem contraste suficiente sobre o fundo claro.

## Tipografia

Zalando Sans variável (SIL OFL 1.1), hospedada pelo pacote `@fontsource-variable/zalando-sans`. Títulos usam a largura
expandida; o corpo usa a normal. Sem itálico em título, sem caixa alta em rótulo e sem fonte monoespaçada.

## Voz

Frases curtas, verbo direto, ditado popular só em título. A imagem de costura nunca substitui a informação: todo
número leva fonte e data, e simulação é chamada de simulação.

## Como refazer os renders

As cenas são geradas por código em `arte/blender` (Blender 5.3, Cycles):

```bash
blender -b -P arte/blender/cenas.py -- heroi saida/heroi.png w=2200 h=1238 v=1
blender -b -P arte/blender/cenas.py -- rasgo "saida/rg-%.png" w=1400 h=788 v=0:27:27
```

As cenas são `heroi`, `rasgo`, `agulha`, `no`, `etiqueta`, `icone`, `trama` e `amostra` (`v=` escolhe o quadro ou o
bordado). As imagens vão para `public/marca` em WebP e os vídeos em H.264, sem áudio. A imagem de
compartilhamento sai de `arte/web/og.html`, fotografada em 1200 × 630.
