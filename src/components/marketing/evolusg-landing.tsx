import Image from "next/image";
import Link from "next/link";
import styles from "./evolusg-landing.module.css";
import { PwaInstallButton } from "@/components/pwa/install-provider";

const contact = "https://wa.me/5591985776798?text=Ol%C3%A1%21%20Sou%20m%C3%A9dico%28a%29%20e%20gostaria%20de%20conhecer%20o%20EvolUSG.";
const icons = {
 mic: <><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6"/></>,
 file: <><path d="M7 3h7l5 5v13H5V3h2zM14 3v5h5M8 12h8M8 16h8"/></>,
 patient: <><circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/></>,
 chart: <><path d="M3 19h18M5 15l4-5 4 3 6-8"/><circle cx="9" cy="10" r="1"/><circle cx="13" cy="13" r="1"/></>,
 check: <><path d="m5 12 4 4L19 6"/></>,
 shield: <><path d="m12 3 8 4v5c0 4-3 7-8 9-5-2-8-5-8-9V7l8-4z"/><path d="m9 12 2 2 4-4"/></>,
 clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
 layers: <><path d="m12 3 9 5-9 5-9-5 9-5zM3 12l9 5 9-5M3 16l9 5 9-5"/></>,
 arrow: <><path d="M4 12h15m-6-6 6 6-6 6"/></>,
 message: <><path d="M21 11a9 9 0 0 1-9 9 9 9 0 0 1-4-.9L3 21l1.9-5a9 9 0 1 1 16.1-5z"/><path d="M8 11h8"/></>,
 monitor: <><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/></>,
} as const;
function Icon({ name, size = 22 }: {name:keyof typeof icons;size?:number}) {
 return <svg aria-hidden="true" viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{icons[name]}</svg>;
}
function Logo({ footer = false }: {footer?:boolean}) {
 return <Link href="/conheca" aria-label="EvolUSG — página comercial" className={footer ? styles.footerLogo : styles.logo}>
   <Image src="/brand/evolusg-logo.png" alt="EvolUSG" width={132} height={132} priority={!footer} sizes="132px" />
 </Link>;
}
function Contact({label="Solicitar apresentação",secondary=false}:{label?:string;secondary?:boolean}){
 return <a href={contact} target="_blank" rel="noopener noreferrer" className={secondary?styles.whiteButton:styles.primaryButton}>{label}<Icon name="arrow" size={20}/></a>
}
const features = [
 {icon:"mic",title:"Ditado inteligente",body:"Fale ou escreva os achados. Confira a transcrição e deixe a IA preencher os campos do exame."},
 {icon:"patient",title:"Paciente e contexto gestacional",body:"Organize identificação, gestações e exames no mesmo fluxo para recuperar as informações relevantes sem redigitar tudo."},
 {icon:"chart",title:"Biometria e Doppler",body:"Medidas estruturadas, cálculos determinísticos e referências rastreáveis, com atenção às unidades e ao contexto de cada exame."},
 {icon:"layers",title:"Fluxo obstétrico organizado",body:"Vitalidade, situação fetal, placenta, líquido amniótico e Doppler em seções intuitivas, adaptadas ao preenchimento médico."},
 {icon:"file",title:"Laudos com sua identidade",body:"Uma experiência de revisão e documentação voltada a relatórios consistentes, personalizados com sua identidade profissional, em PDF e Word."},
 {icon:"shield",title:"Controle nas mãos do médico",body:"Conferência, revisão e aprovação profissional dos achados e do documento. A tecnologia apoia seu trabalho sem substituir seu julgamento clínico."},
] as const;
const steps=[
 {title:"Identifique a paciente",detail:"Abra o cadastro e selecione o contexto gestacional."},
 {title:"Realize o exame",detail:"Registre os achados por voz ou teclado, no ritmo da consulta."},
 {title:"Confira as informações",detail:"Confira a transcrição e revise as medidas no formulário preenchido."},
 {title:"Revise o documento",detail:"Organize os achados no laudo, com a palavra final sempre do médico."},
];
const faqs=[
 {q:"Para quem foi pensado o EvolUSG?",a:"Para médicos ultrassonografistas e profissionais que buscam organizar a elaboração de laudos, com foco especial na rotina de ultrassonografia obstétrica."},
 {q:"Como a inteligência artificial ajuda?",a:"O assistente de voz e texto transcreve o ditado. Depois de conferir o texto, você preenche os campos com um clique. O processamento não substitui a avaliação médica."},
 {q:"A inteligência artificial decide o diagnóstico?",a:"Não. O EvolUSG é uma ferramenta de apoio à documentação. A avaliação, a interpretação clínica, a revisão e a aprovação do documento são responsabilidade do médico."},
 {q:"Como posso conhecer as funcionalidades e condições comerciais?",a:"Solicite uma apresentação pelo WhatsApp. Vamos conversar sobre seu fluxo de trabalho e a solução mais adequada à sua rotina profissional."},
];
function WorkflowGraphic(){
 const wave = [12,20,34,48,26,58,42,70,29,52,76,38,57,26,46,64,32,20,40,27,12,24,15];
 return <div className={styles.productVisual} aria-label="Ilustração do fluxo de trabalho do EvolUSG, sem dados de paciente">
   <div className={styles.visualGlow} aria-hidden="true"/>
   <div className={styles.mockWindow}>
     <div className={styles.mockTop}><div className={styles.mockTitle}><span className={styles.mockMark}><Icon name="monitor" size={16}/></span><strong>evolUSG</strong></div><span className={styles.mockPill}><span/> Fluxo de exame</span></div>
     <div className={styles.mockBody}>
       <aside className={styles.mockNav} aria-hidden="true">
         <span className={styles.mockNavHeading}>ÁREA MÉDICA</span>
         <span><Icon name="patient" size={16}/> Pacientes</span>
         <span className={styles.activeNav}><Icon name="file" size={16}/> Exames</span>
         <span><Icon name="layers" size={16}/> Laudos</span>
         <span><Icon name="shield" size={16}/> Minha conta</span>
         <div className={styles.mockNavFooter}><i/> Perfil médico</div>
       </aside>
       <div className={styles.mockContent}>
         <div className={styles.mockHeading}><div><small>OBSTETRÍCIA</small><h3>Exame com Doppler</h3></div><span className={styles.mockStatus}>Em preenchimento</span></div>
         <div className={styles.mockSteps}><span className={styles.currentStep}>1. Dados</span><span>2. Achados</span><span>3. Revisão</span></div>
         <div className={styles.mockCard}><div className={styles.mockCardTitle}><Icon name="chart" size={17}/> Biometria fetal</div><div className={styles.measureGrid}>{["DBP","CC","CA","CF"].map(label=><div key={label}><small>{label}</small><strong>— <span>mm</span></strong></div>)}</div></div>
         <div className={styles.mockDoc}><div className={styles.docIcon}><Icon name="file" size={20}/></div><div><b>Documento profissional</b><span>Achados organizados para revisão</span></div><Icon name="arrow" size={17}/></div>
       </div>
     </div>
   </div>
   <div className={styles.voiceFloat}><div className={styles.voiceIcon}><Icon name="mic" size={24}/></div><div className={styles.voiceContent}><b>Assistente de voz</b><span>Fale. Confira. Preencha.</span><div className={styles.wave} aria-hidden="true">{wave.map((h,i)=><i style={{height: h+"%"}} key={i}/>)}</div></div><div className={styles.voiceCheck}><Icon name="check" size={17}/></div></div>
   <span className={styles.visualCaption}><Icon name="check" size={15}/> Revisão médica em cada etapa</span>
 </div>
}
export function EvolusgLanding(){
 return <main className={styles.page}>
   <header className={styles.header}><div className={styles.navWrap}><Logo/><nav className={styles.nav} aria-label="Navegação principal"><a href="#recursos">Recursos</a><a href="#como-funciona">Como funciona</a><a href="#perguntas">Dúvidas</a></nav><div className={styles.navActions}><Link href="/entrar" className={styles.login}>Entrar</Link><a href={contact} className={styles.navCta} target="_blank" rel="noopener noreferrer">Fale conosco <Icon name="arrow" size={16}/></a></div></div></header>
   <section className={styles.hero}><div className={styles.container+" "+styles.heroGrid}>
     <div className={styles.heroCopy}><div className={styles.eyebrow}><span/> TECNOLOGIA PARA ULTRASSONOGRAFISTAS</div>
       <h1>Mais tempo para examinar.<br/><span>Menos tempo para digitar.</span></h1>
       <p className={styles.lead}>Conheça uma nova experiência de elaboração de laudos de ultrassonografia: voz, inteligência artificial, dados organizados e revisão médica em um único fluxo.</p>
       <div className={styles.heroActions}><Contact label="Quero conhecer o EvolUSG"/><a href="#como-funciona" className={styles.secondaryButton}>Veja como funciona <span aria-hidden="true">↓</span></a></div><PwaInstallButton className="mt-3 max-w-sm"/>
       <div className={styles.heroNote}><Icon name="check" size={17}/> Idealizado para a rotina de quem realiza exames.</div>
     </div><WorkflowGraphic/>
   </div></section>
   <section className={styles.trustBar} aria-label="Princípios do produto"><div className={styles.container+" "+styles.trustGrid}><div><Icon name="mic"/><span>Voz e texto<br/><b>como ponto de partida</b></span></div><div><Icon name="layers"/><span>Dados clínicos<br/><b>em um fluxo estruturado</b></span></div><div><Icon name="file"/><span>Documentação<br/><b>com identidade profissional</b></span></div><div><Icon name="shield"/><span>Decisão clínica<br/><b>sempre com o médico</b></span></div></div></section>
   <section className={styles.section} id="recursos"><div className={styles.container}><div className={styles.sectionIntro}><span className={styles.kicker}>RECURSOS</span><h2>Feito para a realidade da sua rotina.</h2><p>Da identificação da paciente à revisão do documento, o EvolUSG propõe simplificar o trabalho repetitivo sem retirar do médico o controle do exame.</p></div><div className={styles.features}>{features.map((f)=><article className={styles.featureCard} key={f.title}><span className={styles.featureIcon}><Icon name={f.icon}/></span><h3>{f.title}</h3><p>{f.body}</p></article>)}</div></div></section>
   <section className={styles.voiceSection}><div className={styles.container+" "+styles.voiceGrid}><div><span className={styles.lightKicker}>INTELIGÊNCIA QUE ESCUTA</span><h2>Não interrompa o exame para digitar cada informação.</h2><p>Imagine ditar uma medida, registrar os achados e conferir a transcrição sem perder o ritmo do atendimento. O assistente organiza sua fala em campos estruturados com um clique após a revisão do texto.</p><ul className={styles.voiceList}><li><Icon name="check"/> Ditado com microfone ou texto</li><li><Icon name="check"/> Identificação de campos e medidas</li><li><Icon name="check"/> Revisão da transcrição e preenchimento direto</li></ul><Contact label="Conversar sobre a solução" secondary/></div><div className={styles.voiceDemo} aria-label="Exemplo ilustrativo de uso do assistente"><div className={styles.voiceDemoHead}><span><Icon name="mic" size={24}/></span><div><b>Assistente EvolUSG</b><small>Organize seu ditado</small></div></div><div className={styles.chatBubble}>“Registre as medidas de biometria e a localização da placenta.”</div><div className={styles.voiceDemoResponse}><b>Ditado ou texto transcrito</b><div><Icon name="check" size={18}/> Biometria fetal <span>Identificada</span></div><div><Icon name="check" size={18}/> Placenta <span>Identificada</span></div><p>Confira o texto e preencha o formulário com um clique.</p></div><div className={styles.demoAction}><Icon name="check" size={18}/> Você mantém a palavra final.</div></div></div></section>
   <section className={styles.section} id="como-funciona"><div className={styles.container}><div className={styles.sectionIntro}><span className={styles.kicker}>COMO FUNCIONA</span><h2>Um caminho claro, do exame ao laudo.</h2><p>Um fluxo desenhado para reduzir trocas de telas, digitação repetitiva e retrabalho.</p></div><div className={styles.steps}>{steps.map((step,i)=><article key={step.title}><span className={styles.stepNumber}>0{i+1}</span><h3>{step.title}</h3><p>{step.detail}</p></article>)}</div></div></section>
   <section className={styles.benefits}><div className={styles.container+" "+styles.benefitGrid}><div><span className={styles.kicker}>MAIS DO QUE SOFTWARE</span><h2>Seu conhecimento médico em primeiro lugar.</h2><p>O EvolUSG é pensado para respeitar a decisão do profissional. A organização dos dados e a automação de etapas repetitivas servem a um objetivo: dar mais espaço para a atenção à paciente.</p></div><div className={styles.benefitSide}><article><Icon name="clock"/><div><h3>Fluxo mais fluido</h3><p>Reduza a necessidade de alternar entre ferramentas e registros.</p></div></article><article><Icon name="layers"/><div><h3>Informações mais organizadas</h3><p>Mantenha achados e contexto em uma estrutura fácil de conferir.</p></div></article><article><Icon name="shield"/><div><h3>Autonomia profissional</h3><p>Revise, corrija e confirme os dados, sem delegar decisões clínicas à IA.</p></div></article></div></div></section>
   <section className={styles.section} id="perguntas"><div className={styles.container+" "+styles.faqGrid}><div><span className={styles.kicker}>DÚVIDAS FREQUENTES</span><h2>Vamos conversar sobre a sua rotina?</h2><p>Conheça a proposta e veja como ela se encaixa na maneira como você trabalha.</p><Contact label="Tirar dúvidas pelo WhatsApp"/></div><div className={styles.faqList}>{faqs.map(f=><details key={f.q}><summary>{f.q}<span aria-hidden="true">+</span></summary><p>{f.a}</p></details>)}</div></div></section>
   <section className={styles.ctaSection}><div className={styles.container+" "+styles.ctaInner}><div><span className={styles.lightKicker}>CONHEÇA O EVOLUSG</span><h2>Uma nova forma de elaborar laudos.</h2><p>Vamos entender sua rotina e apresentar a solução para o seu trabalho.</p></div><Contact label="Solicitar apresentação" secondary/></div></section>
   <footer className={styles.footer}><div className={styles.container+" "+styles.footerInner}><Logo footer/><div><p>Inteligência e organização para a prática ultrassonográfica.</p><small>Ferramenta de apoio à documentação médica. Não substitui a avaliação ou a decisão clínica do profissional.</small></div><div><a href={contact} target="_blank" rel="noopener noreferrer"><Icon name="message" size={20}/> Contato comercial</a><Link href="/entrar">Acessar minha conta</Link></div></div><div className={styles.footerBottom}>© {new Date().getFullYear()} EvolUSG. Todos os direitos reservados.</div></footer>
 </main>;
}
