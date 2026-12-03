# Avaliação independente e evidências

Protocolo em uso; avaliações realizadas constam em project-state.json. O verificador documental não é um avaliador de produto.

1. Implementador entrega um commit e muda estado para `awaiting_evaluation`.
2. Avaliador é outro agente/sessão com contexto novo, sem histórico do implementador. Recebe apenas localização do repositório, commit, instruções AGENTS, PRD e spec/plano/contrato. Lê os artefatos por conta própria, prepara ambiente e executa verificações; não recebe uma conclusão pronta.
3. Não edita código para fazer teste passar. Registra PASS/FAIL/BLOCKED por item AC e CF, com resultados verificáveis. Evidências de UI devem incluir efeito/screenshot; HTTP deve registrar status e corpo; prazos e carga registram tempos e contagens.
4. Criar relatório novo em `docs/features/Fxx/reports/<timestamp>-<commit>.md`. Registrar data ISO com fuso, hash completo do commit avaliado, agente/sessão, ferramenta, modelo real informado pelo ambiente, comandos, pré-requisitos, resultados e limitações. Se modelo/isolamento não puder ser identificado, não inventar; resolver antes de fechar a avaliação.
5. Commitar relatório/evidências. A partir desse commit o arquivo é imutável. Reprovação volta ao implementador; correção recebe novo commit e outra avaliação em novo arquivo. Nunca substituir o relatório anterior.
6. `project-state.json`: atualizar `latestEvaluation` para caminho existente e status `completed` apenas após todos os itens aprovados. Relatórios de falha também são preservados; o estado aponta sempre para o mais recente.
7. Auditar imutabilidade com `git log --format='%h %ad' --date=iso -- caminho/do/relatorio.md`: um único commit adiciona cada relatório. Rastrear links dos PRs e rodar o fluxo final na main.

O template abaixo é estrutura, **não é relatório nem evidência**:

```text
Feature:
Data/fuso:
Commit completo avaliado:
Ferramenta/modelo:
Identificação do avaliador e isolamento do implementador:
Ambiente e comandos executados:
Item AC/CF | PASS/FAIL/BLOCKED | evidência/caminho | duração
Limitações/fixtures:
Veredito: aprovado somente se todos PASS
```

Um avaliador pode usar fixtures de dependências futuras na avaliação isolada, declarando isso. Cancelamento real, integração dos dois canais e o painel final precisam ser provados com todas as features no fluxo final.
