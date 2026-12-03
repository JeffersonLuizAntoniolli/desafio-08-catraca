# W4 — coordenação local de F04 e F05

Autorização: 03/12/2026, America/Sao_Paulo. O usuário confirmou implementação de F04/F05 em paralelo, avaliações e commits locais com Jefferson Luiz Antoniolli <jefferson@localhost>, sem autoria persistente. Nenhuma publicação, PR ou submissão autorizada. Parar antes da F06.

## Base e isolamento

Base comum das duas branches: `08145fa720091b279159dcfee21bd9dcff0e6bfa` (W3/F03 aprovada). A main permanece nessa base. A união será validada em `integration/w4`; não antecipar merge na main para preservar mudanças reais dos PRs futuros.

| Feature | Agente implementador | Branch | Worktree local |
|---|---|---|---|
| F04 | `/root/implementar_f04_w4` | `feature/f04` | Pasta irmã `desafio-08-catraca-w4-f04` |
| F05 | `/root/implementar_f05_w4` | `feature/f05` | Pasta irmã `desafio-08-catraca-w4-f05` |

Os agentes começaram em paralelo antes de qualquer commit de implementação. Cada branch registrou progresso inicial real e implementação verificada, com datas originais do Git. A avaliação independente permanece separada destes resultados do implementador.

| Branch | Primeiro commit real | Horário local inicial | Commit de implementação | Horário local final |
|---|---|---|---|---|
| feature/f04 | `3cfc8548b175aff030c6702438ddc11335702307` | 03/12/2026 13:45:05−03:00 | `d90bbcbee0fb635d7693a7276f8ee7ba434a42b6` | 03/12/2026 13:48:58−03:00 |
| feature/f05 | `c2d24dc982c7be447c8447e8f82afa9dea297b85` | 03/12/2026 13:44:21−03:00 | `04b92b5aad3e7d524ba740c398b731789c6a91c7` | 03/12/2026 13:47:02−03:00 |

Sobreposição demonstrável: **13:45:05–13:47:02−03:00**, 1 minuto e 57 segundos. Primeiro F04 anterior ao último F05; primeiro F05 anterior ao último F04. Os primeiros commits contêm testes/contratos, não commits vazios. Nenhuma data foi ajustada. Reproduzir com `git log --format='%H %cI %s' 08145fa..feature/f04` e o mesmo comando para `feature/f05`. Esta evidência local ainda não substitui PRs reais mergeados.

## Responsabilidade por arquivos

- F04: adaptador HTTP de parceiros, montagem em `src/http/app.mjs`, testes F04, adaptação da asserção F02 da API antes ausente, documentos F04.
- F05: serviço de check-in, formulário/rota em `src/http/events.mjs`, testes F05, documentos F05.
- Domínio de compra, pagamentos, schema e migrations F03 ficam compartilhados sem mudanças previstas. Toda escrita segue lock evento -> ingresso -> job. API reutiliza a mesma compra da UI; check-in usa `checked_in_at` existente e preserva status.
- Ambos ampliam `scripts/acceptance.sh` e o estado nas próprias branches. O coordenador integra essas alterações de forma sequencial, preservando os testes e os estados de ambas.
- README, AGENTS, documentação global e registro final da wave ficam com o coordenador. Cada avaliação ocorre em contexto novo sobre hash identificado, sem o avaliador modificar a implementação.

## Contratos congelados

[API](api-contract.md), [F04](features/F04/contract.md) e [F05](features/F05/contract.md). Chave validada antes do parser e erros API na ordem 401/422/404/409. Compra API não vincula conta por e-mail. Check-in obedece mensagens e ordem R10, dono do evento e uma única entrada por código, mesmo com chamadas concorrentes. Nenhum requisito opcional é acrescentado.

## Validação prevista

Cada branch executa testes da feature e regressão F01–F03 em stack descartável exclusiva. F04 inclui duas rodadas de 30 compras para cinco vagas, confirmação em até dez segundos, ambos os canais e erros combinados. F05 inclui códigos inválidos/de outro evento, estados, concorrência, autorização e CSRF. Após avaliações PASS, a integração local executa o conjunto e prova que API observa `checkedIn` após check-in de ingresso de parceiro. Cancelamento continua somente fixture explícita, pois F06 não está autorizada.

PRs e links permanecem ausentes por decisão do usuário. A entrega integral continuará bloqueada por F06/F07, fluxo completo e PRs reais, mesmo que esta wave seja aprovada localmente.
