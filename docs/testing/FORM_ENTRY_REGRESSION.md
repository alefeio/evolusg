# TECH-03.1 — regressão de preenchimento (31/12/2026)

Candidato sem alteração de schema, migração, classificação médica ou persistência de laudo. Validado exclusivamente com dados inventados e banco local isolado.

## Motivos para a correção

- React pode redefinir controles depois que uma ação do formulário devolve um erro. A proteção de preenchimento precisa abranger texto, seleção, checkbox e ditado. O teste intermediário confirmou que o seletor de placenta ainda era apagado quando o exame retornava erro; a ação manual em transição impede esse reset involuntário.
- Nascimento, DUM e primeira ultrassonografia são datas civis. Validação estrita impede data inválida (como 30/02) ser normalizada para outro dia e mantém armazenamento UTC.
- O exame obstétrico sem contexto ainda é avulso. Durante o preenchimento, antes da primeira exportação, navegar por um link ou recarregar pode perder o formulário. A interface alerta antes dessas ações, sem guardar dados no localStorage/sessionStorage. O navegador pode limitar avisos de fechamento ou navegação por histórico; a recomendação permanece baixar antes de sair.
- Campos inválidos são destacados quando a validação retorna; a confirmação clínica dos valores continua exclusiva do profissional.

## Regressão verificada

O teste local iniciou PostgreSQL vazio, aplicou as cinco migrations existentes e executou o build. Resultado: 230 testes unitários; typecheck, lint dos arquivos alterados e build aprovados. Chromium real: 18 verificações com conta e pacientes fictícios, entre elas:

1. cadastro/autenticação; nome inválido não apaga data/observações; criação sem gestação;
2. erro em nome do exame avulso preserva o preenchimento; cancelar saída mantém dados; PDF e Word válidos; encerrar após exportação;
3. sete campos de contexto por voz (resposta de IA **simulada apenas no navegador local**, sem envio externo); erro de dias fora do limite preserva o restante e informa o problema; reiniciar somente após salvar;
4. exame obstétrico com dois transdutores, texto, placenta e biometria: rejeição de um campo não apaga os demais; corrigir e salvar mantém o snapshot; salvar e revisar abre a prévia com os dados persistidos; PDF válido e retorno à ficha;
5. largura 1440/390/320 px sem overflow horizontal na ficha/exame obstétrico; nenhum erro JavaScript não tratado.

Script: `scripts/qa-clinical-inputs-local.py`, que exige Python + Playwright e caminho de um Chromium. O destino está fixo em `127.0.0.1:3051`; **use somente em servidor local de teste com banco novo vazio e cadastro fictício aberto**. Não rode este script no domínio público ou com banco clínico. A voz é simulada para testar a aplicação dos campos no formulário, não a acurácia do serviço de IA. A validação do serviço remoto continua separada.

## Limites mantidos

Laudo de teste sem validade clínica, sem assinatura, sem versão persistida. O exame obstétrico sem contexto não é salvo no histórico. Cumprir os gates de isolamento e aprovação clínica antes de armazenar pacientes reais; não migrar nem modificar o banco do piloto em andamento.

## Revisão do exame obstétrico sem contexto gestacional (31/12/2026)

O título e o caminho canônico agora são “Ultrassonografia sem contexto”. É um exame obstétrico sem necessidade de DUM, G/P/A ou vínculo com um episódio registrado. Campos de técnica, vitalidade/posição, biometria, Doppler, placenta/líquido e conclusão descrevem apenas o exame atual. Campos vazios não viram resultados negativos. O modelo não calcula PFE, percentis nem classificação clínica desse exame avulso.

O médico pode deixar a IG sem informação, informá-la no exame atual (semanas e dias) ou escolher a primeira USG com data e idade completas. Somente esta última opção soma os dias civis transcorridos até a data atual. Dias omitidos não são convertidos em zero; datas invertidas e valores incompletos são rejeitados. O laudo só inclui a referência escolhida. A IA aceita observações explícitas com evidência textual e não escolhe a referência pelo profissional.

Resultado desta revisão: 234 testes unitários + 5 de integração em PostgreSQL local isolado; typecheck, lint e build PASS. 24 verificações Chromium com paciente inventada e sem histórico: medidas explícitas no laudo, IG sem informação, referência pelo exame atual, primeira USG de 18/12/2026 com 5s3d até 31/12/2026 (13 dias → 7s2d), bloqueio de dia omitido, exportações PDF e Word, ausência de criação de contexto, além das regressões de preenchimento e fluxo estruturado com contexto. O cadastro fictício e as cinco migrations só foram executados no banco temporário local. Nenhuma migração ou alteração no banco compartilhado; não emitir laudo clínico real.
