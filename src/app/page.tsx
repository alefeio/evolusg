import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { EvolusgLanding } from "@/components/marketing/evolusg-landing";
import type { Metadata } from "next";
export const metadata:Metadata={
 title:"EvolUSG | Tecnologia para laudos de ultrassonografia",
 description:"Mais tempo para examinar, menos tempo para digitar. Conheça o EvolUSG, pensado para apoiar médicos ultrassonografistas.",
 alternates:{canonical:"https://evolusg.com.br"},
 openGraph:{title:"EvolUSG | Mais tempo para examinar. Menos tempo para digitar.",description:"Conheça uma nova experiência de elaboração de laudos de ultrassonografia.",url:"https://evolusg.com.br",siteName:"EvolUSG",locale:"pt_BR",type:"website",images:[{url:"https://evolusg.com.br/brand/evolusg-logo.png",width:1254,height:1254,alt:"EvolUSG"}]},
};
export const dynamic = "force-dynamic";
export default async function HomePage(){
 const session=await getSession();
 if(session)redirect("/app");
 return <EvolusgLanding/>;
}
