# PWA QA, local development only; start isolated synthetic DB/server at 127.0.0.1:3051.
import sys,json,struct,re
from playwright.sync_api import sync_playwright,expect
BASE="http://127.0.0.1:3051"
passed=[]
def ok(msg):
 passed.append(msg); print("PASS",msg,flush=True)
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=sys.argv[1],headless=True,args=["--no-sandbox","--disable-dev-shm-usage","--single-process","--no-zygote","--disable-gpu"])
 ctx=browser.new_context(viewport={"width":1440,"height":900},accept_downloads=True,service_workers="allow")
 page=ctx.new_page(); page.set_default_timeout(20000); errors=[]; page.on("pageerror",lambda e:errors.append(str(e)[:160]))
 page.goto(BASE+"/conheca")
 expect(page.get_by_role("button",name="Instalar EvolUSG",exact=True)).to_be_visible()
 page.set_viewport_size({"width":320,"height":844})
 assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
 ok("landing pública com opção de instalação e sem overflow em 320px")
 page.set_viewport_size({"width":1440,"height":900})
 page.goto(BASE+"/entrar")
 expect(page.get_by_role("button",name="Instalar EvolUSG",exact=True)).to_be_visible()
 manifest_href=page.locator("link[rel=manifest]").first.get_attribute("href")
 assert manifest_href=="/manifest.webmanifest",manifest_href
 response=ctx.request.get(BASE+manifest_href);assert response.ok
 manifest=response.json();assert manifest["name"]==manifest["short_name"]=="EvolUSG"
 assert manifest["start_url"]=="/app" and manifest["display"]=="standalone" and manifest["scope"]=="/"
 for icon in manifest["icons"]:
  r=ctx.request.get(BASE+icon["src"]); assert r.ok and r.headers["content-type"].startswith("image/png")
  b=r.body();assert b[:8]==bytes.fromhex("89504e470d0a1a0a")
  w,h=struct.unpack(">II",b[16:24]);assert f"{w}x{h}"==icon["sizes"]
 assert any(i["purpose"]=="maskable" for i in manifest["icons"])
 assert page.locator("link[rel=apple-touch-icon]").count()>=1
 ok("manifesto standalone, ícones 192/512 e maskable válidos no navegador")
 page.evaluate("navigator.serviceWorker.ready.then(reg=>reg.scope)")
 page.reload()
 expect(page.get_by_role("button",name="Instalar EvolUSG",exact=True)).to_be_visible()
 # Chromium DevTools checks installability when supported in this headless build.
 try:
  cdp=ctx.new_cdp_session(page)
  info=cdp.send("Page.getInstallabilityErrors")
  print("Chromium installability:",json.dumps(info),flush=True)
 except Exception as e: print("Chromium installability API unavailable:",str(e)[:120],flush=True)
 worker=ctx.request.get(BASE+"/sw.js"); assert worker.ok and "no-store" in worker.headers["cache-control"]
 assert page.evaluate("caches.keys()")==[]
 ok("service worker registrado sem cache e com revalidação")
 # Headless may not expose OS install UI. Force a known synthetic notice only to exercise the component.
 page.evaluate("""()=>{const event=new Event('beforeinstallprompt',{cancelable:true});window.__promptCalls=0;event.prompt=async()=>{window.__promptCalls++};event.userChoice=Promise.resolve({outcome:'dismissed',platform:'local-test'});window.dispatchEvent(event)}""")
 page.get_by_role("button",name="Instalar EvolUSG",exact=True).click()
 assert page.evaluate("window.__promptCalls") == 1
 expect(page.get_by_role("region",name="Como instalar o EvolUSG")).to_be_visible()
 expect(page.get_by_text("Android (Chrome):",exact=False)).to_be_visible()
 expect(page.get_by_text("Computador (Chrome/Edge):",exact=False)).to_be_visible()
 expect(page.get_by_text("iPhone/iPad (Safari):",exact=False)).to_be_visible()
 ok("botão dispara prompt e orienta fallback Android/desktop/iOS após cancelamento (fixture)")
 page.set_viewport_size({"width":390,"height":844})
 assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
 ok("instalação e instruções acessíveis em tela móvel")
 page.goto(BASE+"/cadastro")
 page.locator("#name").fill("Profissional Fictício PWA")
 page.locator("#email").fill("pwa-qa@example.test")
 page.locator("#password").fill("SyntheticPWA-123456")
 page.locator("#confirmPassword").fill("SyntheticPWA-123456")
 page.get_by_role("button",name="Criar conta",exact=True).click()
 page.wait_for_url(re.compile(r"/(?:app|entrar)"))
 if "/entrar" in page.url:
  page.locator("#email").fill("pwa-qa@example.test");page.locator("#password").fill("SyntheticPWA-123456");page.get_by_role("button",name="Entrar",exact=True).click()
  page.wait_for_url(re.compile(r"/app"))
 expect(page.get_by_role("button",name="Instalar EvolUSG",exact=True).last).to_be_visible()
 page.get_by_role("button",name="Abrir menu").click()
 expect(page.get_by_role("button",name="Instalar EvolUSG",exact=True).nth(1)).to_be_visible()
 page.keyboard.press("Escape")
 page.set_viewport_size({"width":1440,"height":900})
 expect(page.get_by_role("button",name="Instalar EvolUSG",exact=True).first).to_be_visible()
 ok("opção de instalar também disponível na sessão autenticada mobile/desktop")
 page.goto(BASE+"/app/pacientes/novo")
 page.locator("#fullName").fill("SYNTHETIC PRIVATE PATIENT PWA")
 page.locator("#birthDate").fill("1995-03-15")
 page.locator("#notes").fill("SYNTHETIC PRIVATE NOTES ONLY")
 page.get_by_role("button",name="Salvar paciente").click()
 page.wait_for_url(re.compile(r"/app/pacientes/(?!novo$)[^/]+$"))
 patient_url=page.url
 # Open as a document after service worker activated; HTTP and browser response no-store.
 response=page.goto(patient_url); assert response and response.ok
 expect(page.get_by_text("SYNTHETIC PRIVATE PATIENT PWA",exact=True)).to_be_visible()
 assert "no-store" in response.headers.get("cache-control",""),response.headers
 session_response=ctx.request.get(BASE+"/api/auth/get-session")
 assert "no-store" in session_response.headers.get("cache-control",""),session_response.headers
 assert "no-store" in ctx.request.get(BASE+"/api/voice").headers.get("cache-control","")
 assert page.evaluate("Boolean(navigator.serviceWorker.controller)")
 assert page.evaluate("caches.keys()")==[]
 ok("ficha clínica fictícia obtida pela rede, no-store e sem CacheStorage")
 # Existing client code may keep in-memory form values until navigation; no forced reload.
 page.get_by_role("link",name=re.compile("Ultrassonografia sem contexto")).click()
 page.wait_for_url("**/exame-sem-contexto")
 page.locator("#findings").fill("SYNTHETIC UNSAVED FINDING")
 form_url=page.url
 # Browser prompt dismissal in a dirty exam should not erase the form.
 page.once("dialog",lambda d:d.dismiss())
 page.get_by_role("link",name=re.compile("Voltar para a paciente")).click()
 expect(page.locator("#findings")).to_have_value("SYNTHETIC UNSAVED FINDING")
 ok("formulário em andamento continua intacto sem recarregamento")
 # Deliberate navigation to the protected document while offline in a separate tab.
 offline=ctx.new_page(); ctx.set_offline(True)
 response=offline.goto(patient_url,wait_until="domcontentloaded")
 assert response and response.status==503
 expect(offline.get_by_role("heading",name="Sem conexão com a internet")).to_be_visible()
 body=offline.locator("body").inner_text()
 assert "SYNTHETIC PRIVATE" not in body and "SYNTHETIC UNSAVED" not in body
 assert offline.evaluate("caches.keys()")==[]
 api_failed=offline.evaluate("""async()=>{try{await fetch('/api/voice',{method:'GET'});return false;}catch{return true;}}""")
 assert api_failed
 ok("offline: tela neutra 503, sem dados clínicos, sem resposta de API em cache")
 ctx.set_offline(False);offline.goto(patient_url)
 expect(offline.get_by_text("SYNTHETIC PRIVATE PATIENT PWA",exact=True)).to_be_visible()
 assert offline.evaluate("caches.keys()")==[]
 ok("rede restaurada: ficha atual obtida novamente sem cache")
 assert not errors,errors
 ok("nenhum erro JavaScript na sessão PWA")
 print("TOTAL PWA",len(passed),"checks",flush=True)
 browser.close()
