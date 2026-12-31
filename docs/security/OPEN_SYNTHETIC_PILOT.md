# Cadastro aberto — homologação exclusivamente fictícia
O proprietário autorizou temporariamente cadastro aberto e login por senha sem confirmação de e-mail durante os testes (30/12/2026). Ativação explícita: `EVOLUSG_OPEN_TEST_REGISTRATION=true`. Sem a flag, mantemos a allowlist e confirmação de e-mail atuais. 
- Login, isolamento por proprietário, senha, rate limit e confirmação de recuperação/troca de e-mail continuam protegidos.
- A verificação de e-mail não é forjada e nenhuma conta tem e-mail marcado como verificado automaticamente.
- O domínio é público: não se deve presumir que ninguém mais o conhece. Não inserir dados reais e não emitir laudos clínicos.
- Antes de operar com dados reais: desativar flag, separar banco de homologação, revogar sessões de teste, exigir verificação e validar acesso/isolamento. Não transportar contas nem dados fictícios para o ambiente clínico.
