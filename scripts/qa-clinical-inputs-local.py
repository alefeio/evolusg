# QA local only. Fresh isolated PostgreSQL, EVOLUSG_OPEN_TEST_REGISTRATION=true, port 3051.
# Usage: python scripts/qa-clinical-inputs-local.py /path/to/chromium
import sys, re, json
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
BASE="http://127.0.0.1:3051"
passed=[]
def ok(msg):
 passed.append(msg)
 print("PASS",msg,flush=True)
def assert_value(loc, val):
 expect(loc).to_have_value(val,timeout=10000)
def width(page,w):
 page.set_viewport_size({"width":w,"height":850})
 assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth"), f"overflow at {w}"
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=sys.argv[1],headless=True,args=["--no-sandbox","--disable-dev-shm-usage","--single-process","--no-zygote","--disable-gpu","--disable-font-subpixel-positioning"])
 context=browser.new_context(viewport={"width":1440,"height":900},accept_downloads=True)
 page=context.new_page(); page.set_default_timeout(15000)
 errors=[]; page.on("pageerror",lambda e:errors.append(str(e)[:180]))
 page.goto(BASE+"/cadastro")
 page.locator("#name").fill("Profissional Fictício QA")
 page.locator("#email").fill("evolusg-qa@example.test")
 page.locator("#password").fill("SyntheticQA-123456")
 page.locator("#confirmPassword").fill("SyntheticQA-123456")
 page.get_by_role("button",name="Criar conta",exact=True).click()
 page.wait_for_url(re.compile(r"/(?:app|entrar)"))
 if "/entrar" in page.url:
  page.locator("#email").fill("evolusg-qa@example.test");page.locator("#password").fill("SyntheticQA-123456");page.get_by_role("button",name="Entrar",exact=True).click(); page.wait_for_url(re.compile(r"/app"))
 ok("cadastro e autenticação fictícios")
 page.goto(BASE+"/app/pacientes/novo")
 page.locator("#fullName").fill("A");page.locator("#birthDate").fill("1995-03-15");page.locator("#notes").fill("Observação fictícia preservada")
 page.get_by_role("button",name="Salvar paciente").click()
 expect(page.get_by_text("Revise os campos da paciente.",exact=False)).to_be_visible()
 assert_value(page.locator("#fullName"),"A");assert_value(page.locator("#birthDate"),"1995-03-15");assert_value(page.locator("#notes"),"Observação fictícia preservada")
 ok("erro de validação paciente mantém nome, data e observações")
 page.locator("#fullName").fill("Paciente Fictícia QA");page.get_by_role("button",name="Salvar paciente").click()
 page.wait_for_url(re.compile(r"/app/pacientes/(?!novo$)[^/]+$")); patient_url=page.url
 expect(page.get_by_text("Nenhum contexto cadastrado.")).to_be_visible()
 ok("paciente registrada sem gestação")
 for w in [1440,390,320]: width(page,w)
 ok("ficha sem overflow 1440/390/320 px")
 page.set_viewport_size({"width":1440,"height":900})
 page.get_by_role("link",name=re.compile("Ultrassonografia sem contexto")).click()
 page.wait_for_url("**/exame-sem-contexto")
 expect(page.get_by_role("heading",name="Ultrassonografia sem contexto")).to_be_visible()
 assert page.locator("#lmp, #gravidity, #parity, #abortions").count()==0
 ok("exame obstétrico sem contexto não exige histórico")
 page.locator("#examType").fill("A")
 page.locator("#examDate").fill("2026-12-31")
 page.locator("#findings").fill("Achados fictícios para testar o formulário.")
 page.locator("#conclusion").fill("Conclusão fictícia do profissional.")
 page.get_by_role("button",name="Revisar laudo de teste").click()
 expect(page.get_by_text("Informe um nome com pelo menos dois caracteres.")).to_be_visible()
 assert_value(page.locator("#findings"),"Achados fictícios para testar o formulário.")
 ok("erro de exame sem contexto específico e dados preservados")
 page.locator("#examType").fill("Ultrassonografia obstétrica com Doppler")
 page.locator("#heartRateBpm").fill("140")
 page.locator("#biparietalDiameterMm").fill("70")
 page.locator("#placentaLocation").select_option("ANTERIOR")
 page.locator("#umbilicalArteryPi").fill("1.2")
 dialogs=[]
 def decline(dialog):
  dialogs.append(dialog.message);dialog.dismiss()
 page.once("dialog",decline)
 page.get_by_role("link",name=re.compile("Voltar para a paciente")).click()
 expect(page.locator("#examType")).to_be_visible()
 assert dialogs and "não foi exportado" in dialogs[0]
 ok("saída acidental cancela e mantém exame avulso")
 # The optional IG references are separate and choosing one does not require an episode.
 page.locator("#gaReference").select_option("CURRENT_EXAM")
 page.locator("#currentGaWeeks").fill("28");page.locator("#currentGaDays").fill("2")
 expect(page.get_by_text("IG informada: 28 semanas e 2 dias.",exact=True)).to_be_visible()
 ok("IG pelo exame atual apenas informada pelo médico")
 page.locator("#gaReference").select_option("FIRST_ULTRASOUND")
 assert page.locator("#currentGaWeeks").count()==0
 page.locator("#datingUltrasoundDate").fill("2026-12-18")
 page.locator("#datingUltrasoundGaWeeks").fill("5")
 expect(page.get_by_text("Aguardando informações completas e datas consistentes. Nenhuma IG calculada.")).to_be_visible()
 page.get_by_role("button",name="Revisar laudo de teste").click()
 expect(page.get_by_text("Informe a data e a idade gestacional completa da primeira USG.")).to_be_visible()
 assert_value(page.locator("#heartRateBpm"),"140")
 page.locator("#datingUltrasoundGaDays").fill("3")
 expect(page.get_by_text("IG calculada pela datação informada: 7 semanas e 2 dias.")).to_be_visible()
 expect(page.get_by_text("Exame atual: 31/12/2026 · 13 dias decorridos.")).to_be_visible()
 ok("primeira USG exige datação completa e soma 13 dias civis")
 page.locator("#gaReference").select_option("NONE")
 assert page.locator("#datingUltrasoundDate").count()==0
 page.get_by_role("button",name="Revisar laudo de teste").click()
 expect(page.get_by_text("DBP: 70 mm",exact=True).first).to_be_visible()
 expect(page.get_by_text("BCF: 140 bpm",exact=True).first).to_be_visible()
 expect(page.get_by_text("IP umbilical: 1,2",exact=True).first).to_be_visible()
 assert page.get_by_text("IG calculada pela datação informada:",exact=False).count()==0
 ok("prévia sem IG exibe as medidas registradas, sem cálculo inventado")
 page.get_by_text("Conferi o texto e confirmo que os dados são fictícios.").click()
 for format,button,magic in [("pdf","Gerar PDF de teste",b"%PDF"),("docx","Gerar Word de teste",b"PK")]:
  with page.expect_download(timeout=30000) as download:
   page.get_by_role("button",name=button).click()
  actual=download.value.path(); assert Path(actual).read_bytes().startswith(magic)
  ok("download "+format+" sem contexto válido")
 page.get_by_role("button",name="Corrigir dados").click()
 page.locator("#gaReference").select_option("CURRENT_EXAM")
 page.locator("#currentGaWeeks").fill("28");page.locator("#currentGaDays").fill("2")
 page.get_by_role("button",name="Revisar laudo de teste").click()
 expect(page.get_by_text("IG informada: 28 semanas e 2 dias.",exact=True).first).to_be_visible()
 assert page.get_by_text("Referência: primeira ultrassonografia de datação",exact=False).count()==0
 page.get_by_text("Conferi o texto e confirmo que os dados são fictícios.").click()
 with page.expect_download(timeout=30000) as download:
  page.get_by_role("button",name="Gerar PDF de teste").click()
 assert Path(download.value.path()).read_bytes().startswith(b"%PDF")
 ok("laudo pelo exame atual inclui somente referência informada")
 page.get_by_role("button",name="Corrigir dados").click()
 page.locator("#gaReference").select_option("FIRST_ULTRASOUND")
 page.locator("#datingUltrasoundDate").fill("2026-12-18")
 page.locator("#datingUltrasoundGaWeeks").fill("5");page.locator("#datingUltrasoundGaDays").fill("3")
 page.get_by_role("button",name="Revisar laudo de teste").click()
 expect(page.get_by_text("IG calculada pela datação informada: 7 semanas e 2 dias.",exact=True).first).to_be_visible()
 assert page.get_by_text("IG informada: 28 semanas e 2 dias.",exact=True).count()==0
 page.get_by_text("Conferi o texto e confirmo que os dados são fictícios.").click()
 with page.expect_download(timeout=30000) as download:
  page.get_by_role("button",name="Gerar Word de teste").click()
 assert Path(download.value.path()).read_bytes().startswith(b"PK")
 ok("laudo pela primeira USG inclui somente datação escolhida")
 page.get_by_role("link",name="Encerrar teste e voltar à paciente").click();page.wait_for_url(patient_url)
 expect(page.get_by_text("Nenhum contexto cadastrado.")).to_be_visible()
 ok("encerramento sem aviso e sem criar história gestacional após exportação")
 # Dictation UI contract using a deterministic local API fixture, not a live AI request.
 def voice_reply(route):
  body=route.request.post_data_json
  if body.get("scope")=="episode":
   suggestions=[{"field":k,"value":v,"evidence":"fictício"} for k,v in [("lmp","2026-08-20"),("datingUltrasoundDate","2026-12-18"),("gravidity","2"),("parity","1"),("abortions","1"),("datingUltrasoundGaWeeks","5"),("datingUltrasoundGaDays","3")]]
  else:
   suggestions=[]
  route.fulfill(status=200,content_type="application/json",body=json.dumps({"suggestions":suggestions,"warnings":[]}))
 page.route("**/api/voice",voice_reply)
 form=page.locator("form").filter(has=page.locator("#lmp"))
 form.get_by_role("button",name=re.compile("Assistente de exame por voz e texto")).click()
 form.get_by_text("Confirmo que os dados são fictícios.").click()
 form.get_by_label("Ditado ou texto transcrito").fill("Dados fictícios: DUM 20/08/2026; duas gestações, um parto, um aborto; primeira ultrassonografia 18/12/2026; IG 5 semanas e 3 dias.")
 form.get_by_role("button",name="Preencher formulário").click()
 for field,value in [("lmp","2026-08-20"),("datingUltrasoundDate","2026-12-18"),("gravidity","2"),("parity","1"),("abortions","1"),("datingUltrasoundGaWeeks","5"),("datingUltrasoundGaDays","3")]:
  assert_value(form.locator("#"+field),value)
 ok("sete campos de contexto recebidos por voz através de fixture local; valores preservados")
 # bypass browser min/max only to exercise server validation.
 form.locator("#datingUltrasoundGaDays").evaluate("(el)=>el.removeAttribute('max')")
 form.locator("#datingUltrasoundGaDays").fill("7")
 form.get_by_role("button",name="Salvar contexto gestacional").click()
 expect(page.get_by_text("Revise o contexto gestacional.",exact=False)).to_be_visible()
 assert_value(form.locator("#gravidity"),"2");assert_value(form.locator("#parity"),"1");assert_value(form.locator("#datingUltrasoundDate"),"2026-12-18");assert_value(form.locator("#datingUltrasoundGaDays"),"7")
 ok("contexto retorna erro por campo e preserva ditado íntegro")
 form.locator("#datingUltrasoundGaDays").fill("3")
 form.get_by_role("button",name="Salvar contexto gestacional").click()
 expect(page.get_by_text("Contexto cadastrado.",exact=False)).to_be_visible(timeout=15000)
 assert_value(form.locator("#gravidity"),"")
 expect(page.locator("select[name=pregnancyEpisodeId]")).to_be_visible()
 ok("contexto salvo e formulário reiniciado somente após sucesso")
 page.locator("form").filter(has=page.locator("select[name=pregnancyEpisodeId]")).locator("#examDate").fill("2026-12-31")
 page.get_by_role("button",name="Novo exame",exact=True).click();page.wait_for_url(re.compile(r"/app/exames/[^/]+$"));exam_url=page.url
 page.locator("#comorbidities").fill("Dados fictícios QA conservados")
 page.locator("#heartRateBpm").fill("301") # invalid technical bound, not a clinical decision
 page.locator("#placentaLocation").select_option("ANTERIOR")
 page.locator("input[name=transducersUsed][value=CONVEX_MULTIFREQUENCY]").check()
 page.locator("input[name=transducersUsed][value=ENDOCAVITARY]").check()
 page.locator("#biparietalDiameterMm").fill("70")
 page.get_by_role("button",name="Salvar exame",exact=True).click()
 expect(page.get_by_text("Não foi possível salvar. Revise os campos.",exact=False)).to_be_visible()
 assert_value(page.locator("#comorbidities"),"Dados fictícios QA conservados")
 assert_value(page.locator("#heartRateBpm"),"301")
 assert_value(page.locator("#placentaLocation"),"ANTERIOR")
 assert_value(page.locator("#biparietalDiameterMm"),"70")
 expect(page.locator("input[name=transducersUsed][value=CONVEX_MULTIFREQUENCY]")).to_be_checked()
 expect(page.locator("input[name=transducersUsed][value=ENDOCAVITARY]")).to_be_checked()
 ok("erro de exame obstétrico preserva todos os campos e dois transdutores")
 page.locator("#heartRateBpm").fill("140")
 page.get_by_role("button",name="Salvar exame",exact=True).click()
 expect(page.get_by_text("Exame salvo. Status: em preenchimento.")).to_be_visible()
 assert_value(page.locator("#comorbidities"),"Dados fictícios QA conservados")
 ok("salvamento obstétrico normal mantém snapshot correto")
 for w in [1440,390,320]: width(page,w)
 ok("exame obstétrico sem overflow 1440/390/320 px")
 page.set_viewport_size({"width":1440,"height":900})
 page.get_by_role("button",name="Salvar e revisar laudo de teste").click()
 page.wait_for_url(re.compile(r"/app/exames/[^/]+/laudo$"),timeout=20000)
 expect(page.get_by_text("Dados fictícios QA conservados",exact=False).first).to_be_visible()
 page.locator("textarea[name=conclusion]").fill("Conclusão fictícia para validação de PDF")
 page.get_by_text("Conferi o laudo e confirmo que os dados são fictícios.").click()
 with page.expect_download(timeout=30000) as download:
  page.get_by_role("button",name="Gerar PDF de teste").click()
 assert Path(download.value.path()).read_bytes().startswith(b"%PDF")
 ok("laudo obstétrico reflete exame persistido e PDF válido")
 page.get_by_role("link",name="Encerrar teste e voltar à paciente").click();page.wait_for_url(patient_url)
 ok("finalização retorna à ficha correta")
 assert not errors,errors
 ok("nenhum erro JavaScript no fluxo")
 print("TOTAL",len(passed),"checks",flush=True)
 browser.close()
