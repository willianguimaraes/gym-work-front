# Changelog — Gym Work (app)

Versões publicadas na `main` (produção no Vercel). Formato baseado em
[Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/).

## [1.1.0] — 2026-12-01

### Adicionado
- **Guia de medição**: em cada medida da avaliação, silhueta com o ponto da fita, onde e como
  medir, setas para passar pelas 12 medidas e dicas gerais.
- **Minha referência**: ponto pessoal de cada medida, salvo na conta e mostrado embaixo do campo.
- Formulário de avaliação com as medidas sempre visíveis, a **última medida** de cada uma e um
  aviso quando o valor difere mais de 10% da anterior.

### Corrigido
- **Tela preta ao abrir o app** com a API dormindo: a renovação da sessão espera a API acordar
  (até 3 min) em vez de desistir em 15 s e perder o cookie trocado. A abertura mostra uma tela de
  espera e o botão "Abrir sem esperar" (modo sem conexão).

> Requer a API 1.1.0 (endpoints de referência de medida). Publique o back antes.

## [1.0.0] — 2026-12-01

Primeira versão em produção (Etapas 1 a 9).

[1.1.0]: https://github.com/willianguimaraes/gym-work-front/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/willianguimaraes/gym-work-front/releases/tag/v1.0.0
