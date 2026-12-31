import type { Metadata } from "next";
import { EvolusgLanding } from "@/components/marketing/evolusg-landing";
export const metadata: Metadata = {
 title:"EvolUSG | Tecnologia para laudos de ultrassonografia",
 description:"Conheça o EvolUSG: uma experiência de documentação com ditado inteligente, dados estruturados e revisão médica, pensada para a rotina ultrassonográfica.",
 alternates:{canonical:"https://evolusg.com.br"},
 openGraph:{title:"EvolUSG | Mais tempo para examinar. Menos tempo para digitar.",description:"Conheça uma nova experiência de elaboração de laudos de ultrassonografia.",url:"https://evolusg.com.br/conheca",siteName:"EvolUSG",type:"website",locale:"pt_BR",images:[{url:"https://evolusg.com.br/brand/evolusg-logo.png",width:1254,height:1254,alt:"EvolUSG"}]},
 twitter:{card:"summary",title:"EvolUSG — Tecnologia para ultrassonografistas",description:"Voz, organização de dados e documentação médica.",images:["https://evolusg.com.br/brand/evolusg-logo.png"]},
};
export default function ConhecaPage(){return <EvolusgLanding/>;}
