# Filmes da Travessia

Cada carta com filme tem `public/gravuras/NN/filme.mp4` e `film: true` em `src/living/scenes.ts`.
As outras mostram a gravura com luz, água e vento (`mapa.webp`).

1. Gerar um vídeo de 5 s a partir da gravura, com câmara fixa e o fim junto da pose inicial. As cenas estão em `cenas.json` (só entram na lista as cartas que em dezembro de 2026 ainda não tinham filme).
2. `python3 ferramentas/travessia/filme.py <carta> <video.mp4>` alinha, fecha o ciclo e grava.
3. Rever os fotogramas, pôr `film: true` na carta e apagar o `mapa.webp` dela, que deixa de ser usado.
