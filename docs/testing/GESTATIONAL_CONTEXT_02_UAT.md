# GESTATIONAL-CONTEXT-02 — roteiro de homologação

**Candidato de interface; somente dados fictícios.** Não é validação clínica, não é emissão de laudo, e não autoriza a entrada de dados reais. Não executar em bases que contenham dados de pacientes sem autorização e isolamento comprovados.

## Objetivos
- Exibir contextos cadastrados e destacar a confirmação do salvamento.
- Mostrar as datas civis exatamente como informadas, inclusive em America/Belem.
- Facilitar a seleção explícita do contexto quando existem vários.
- Preservar a associação original de cada rascunho. Não há edição, exclusão ou transferência de contextos nesta etapa.
- Não alterar fórmulas, protocolos, schema, permissões ou condições de liberação clínica.

## Cenário fictício de software

| Ordem | Ação | Resultado esperado |
|---|---|---|
| 1 | Entrar com conta de homologação e cadastrar paciente "Paciente Contexto QA" | Nenhuma gestação cadastrada; formulário disponível |
| 2 | Criar contexto A sem datação e um novo rascunho vinculado a A | A aparece; 1 exame vinculado |
| 3 | Criar contexto B com DUM 01/02/2026, primeira USG 01/03/2026, IG 8 semanas e 0 dias | Confirmação de cadastro; duas gestações visíveis; datas iguais, sem deslocar um dia |
| 4 | Criar novo exame e escolher explicitamente B | O sistema não escolhe sozinho quando há mais de uma gestação; A segue associado ao exame antigo |
| 5 | Reabrir A e B, salvar um rascunho fictício e retornar | O vínculo de cada exame é preservado; campos salvos permanecem |
| 6 | Conferir a tela pequena e uso do teclado | Lista e rótulos legíveis; sem seleção acidental; sem exigir edição de contexto existente |

Os valores são exemplos de manipulação de campos, não referências de interpretação médica. Para validar percentis, IP e outros cálculos, usar exclusivamente casos de teste escolhidos e aprovados pela médica.

## Limites e release
- O candidato deve permanecer em branch separada, sem merge até revisão e homologação.
- Manter TECH-02 PR #18 independente e sem merge.
- Não executar migrations hospedadas ou cutover; banco real não autorizado.
- Se houver contexto antigo sem datação, apresentar o estado sem preencher dados automaticamente.
