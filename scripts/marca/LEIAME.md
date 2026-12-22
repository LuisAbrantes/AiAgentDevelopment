# Objetos 3D da marca

As imagens de `public/marca/` nascem aqui. Precisa do Blender 5 (`brew install --cask blender`).

```bash
blender -b -noaudio -P scripts/marca/objetos.py -- gestao,carteira,investimentos,estudos,ferramentas,daily 24 560 64
blender -b -noaudio -P scripts/marca/objetos.py -- marca 24 560 48
npm i --no-save sharp && node scripts/marca/folhas.mjs
```

- `kit.py`: geometria da moeda, metais, luz e render. `objetos.py`: um objeto por função. `folhas.mjs`: 16 dos 24 quadros viram uma folha 4 × 4.
- `relevo/`: mapas de altura das gravações, desenhados por `lib/coin/relief.ts`.
- `quadros/` é gerado e fica fora do git.
- A moeda da abertura não vem daqui: ela é desenhada ao vivo por `lib/coin/scene.ts`.
