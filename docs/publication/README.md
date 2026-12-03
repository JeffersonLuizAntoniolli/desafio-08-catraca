# Publicação e validação final — desafio 8

Publicação autorizada em 03/12/2026, com autoria Jefferson Luiz Antoniolli <jefferson@localhost> por comando Git, sem configuração permanente. Repositório público: [JeffersonLuizAntoniolli/desafio-08-catraca](https://github.com/JeffersonLuizAntoniolli/desafio-08-catraca). **Envio à Full Cycle não autorizado nem realizado.**

## Integrações reais

| PR | Conteúdo | Resultado |
|---|---|---|
| [#1](https://github.com/JeffersonLuizAntoniolli/desafio-08-catraca/pull/1) | F04 — API de parceiros | Merge realizado, com histórico original preservado. |
| [#2](https://github.com/JeffersonLuizAntoniolli/desafio-08-catraca/pull/2) | F05 — check-in | Merge realizado, com histórico original preservado. |
| [#3](https://github.com/JeffersonLuizAntoniolli/desafio-08-catraca/pull/3) | F06 — cancelamento | Merge realizado; conciliação com a main sem mudar o conteúdo aprovado da F06. |
| [#4](https://github.com/JeffersonLuizAntoniolli/desafio-08-catraca/pull/4) | F07 — painel | Merge realizado; árvore resultante idêntica à F07 local aprovada funcionalmente. |
| [#5](https://github.com/JeffersonLuizAntoniolli/desafio-08-catraca/pull/5) | Verificação da publicação | Merge realizado; habilita auditoria real de main/PRs no gate completo. |

Os [dados consultados no GitHub](pull-requests.json) registram branches, hashes e datas reais. Base W3 publicada antes das features; sem squash, rebase ou datas fabricadas. PRs F04/F05 contêm os commits originais, cuja sobreposição é de **117 segundos**. O conflito na aceitação conjunta foi resolvido mantendo ambos os conjuntos; [38/38 testes F01–F05 passaram](w4-regression.log) antes do merge F04.

## Avaliação independente

Main testada: `0f07aae0a0f3074dbd3791c2669ebad17cac0059`. Um agente novo clonou o repositório público, confirmou árvore limpa e executou `bash scripts/gates.sh`, probes próprios e auditoria dos PRs/histórico.

- **46/46 testes PASS**, sem falhas.
- **18/18 passos PASS**, incluindo prazos reais, duas rodadas de 30 compras para cinco vagas e cancelamento terminal.
- Down/up preservou usuários, senhas, eventos, ingressos e migrations; três contas seed autenticaram.
- Gate padrão terminou **exit 0** após conferir a main publicada e os PRs na API pública do GitHub.
- AC07-01–04 e CF13–17 PASS. F07 concluída e estado atualizado somente após esse resultado.

[Relatório independente completo](../features/F07/reports/20261203T150602-0300-0f07aae.md). Os relatórios anteriores permanecem imutáveis; a ressalva histórica de finais de linha F03 foi auditada e os 58 hashes originais conferem.

O fechamento documental acrescenta este registro, relatório/evidências e estado, mantendo fontes, scripts e testes idênticos aos da main avaliada. O hash posterior de publicação é conferido contra essa base e submetido novamente à verificação documental e ao gate online. Não se apresenta uma execução antiga como execução funcional de outro conteúdo.

`.env` não consta do histórico publicado; somente `.env.example` contém valores públicos de demonstração. Nenhuma chave de IA, pagamento real ou credencial real é necessária para rodar. A aplicação é local; esta publicação disponibiliza o código e não faz deploy.
