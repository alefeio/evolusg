# TECH-03 — prévia e exportação vinculadas ao exame de teste

Disponível somente com `EVOLUSG_OPEN_TEST_REGISTRATION=true`. Não habilita
emissão clínica nem altera o banco. Não utilize pacientes reais.

## Percurso de homologação

1. Criar paciente fictícia, contexto gestacional e um exame singleton.
2. Preencher medidas e campos, por voz ou teclado; conferir os valores.
3. Clicar em **Salvar e revisar laudo de teste**: salvamento normal e redirecionamento
   à prévia de oito seções, na ordem do protocolo candidato.
4. Conferir o documento A4 com os dados persistidos (não o modelo genérico).
   Se desejar, digitar uma observação de conclusão fictícia, exclusiva do arquivo.
5. Baixar PDF e Word. Comparar identificação, datas, medidas, resultados quantitativos
   e conclusão de teste. Voltar ao exame, corrigir e repetir.
6. Testar campos ausentes, dois transdutores, ducto incluído/excluído, datas
   inconsistentes. Ausência de registro nunca significa ausência de achado.
   O arquivo fica marcado permanentemente como demonstrativo sem validade clínica.

Prévia e exportação consultam exclusivamente o exame do usuário autenticado,
verificam associações de paciente/gestação/feto; origem e revisão são verificadas
na exportação. Uma alteração após a prévia exige recarregar antes de exportar.
Sem IA no motor documental, sem diagnóstico automático, sem assinatura,
nem versão de laudo persistida. Nenhuma migração nova.

## Pendências antes de uso clínico real

- Homologação do texto e das regras clínicas com a Dra. Karen; confronto de
  biometria/cálculos e referências Doppler, líquido, vitalidade, placenta etc.
  Nenhuma classificação ou conclusão clínica é presumida.
- Perfil profissional persistente (nome, CRM/UF, RQE quando aplicável,
  identidade visual), revisão clínica e geração de documento final.
- Versionamento imutável, vínculo com protocolo e trilha de emissão/retificação;
  separar claramente exame em preenchimento, revisão e laudo emitido.
- Isolamento de ambientes, desativação do cadastro de teste, controles de acesso,
  privacidade/LGPD e validação do processamento de voz/IA antes de dados reais.

## Fluxo obstétrico sem contexto e assistente de encerramento (31/12/2026)

A paciente não precisa ter episódio de gestação para acessar "Ultrassonografia sem contexto" na ficha. Durante a homologação fictícia, o formulário avulso permite registrar tipo/data, indicação, técnica, vitalidade e posição fetal, biometria, Doppler, placenta, líquido, achados expressamente descritos e conclusão do médico, sem histórico gestacional cadastrado. A IG é opcional: informe semanas/dias pelo exame atual ou pela primeira USG (data e IG completa); a última opção soma os dias civis decorridos, sem DUM, sem estimar IG pelas medidas e sem preencher dias omitidos. É possível ditar por voz ou texto; a IA só sugere narrativa que seja trecho literal da transcrição. O assistente de etapas usa estados reais da interface (preencher, revisar, gerar e encerrar), sem inferência clínica. O fluxo obstétrico com contexto permanece vinculado ao episódio e agora também permite ditar a conclusão.

A exportação sem contexto gestacional revalida sessão, propriedade da paciente, origem, revisão humana e esquema; o documento sempre mantém a marca sem validade clínica e sem assinatura. Não cria um contexto gestacional artificial, não altera o banco compartilhado nem presume achados. O exame avulso existe apenas durante a página de teste e o arquivo baixado; não há persistência no histórico nem emissão clínica. A persistência e o encerramento definitivo versionado exigem migração no banco apropriado, isolamento validado e aprovação clínica das regras e modelos. Não usar dados reais.
