import type { Suggestion } from "./fields";

// Deterministic extraction only of explicit, unambiguous quantities. No age
// calculation from dates, no inferred zero, and no patient/context association.
const units = ["zero","um","dois","três","quatro","cinco","seis","sete","oito","nove","dez","onze","doze","treze","quatorze","quinze","dezesseis","dezessete","dezoito","dezenove"];
const numberWords: Record<string,number> = Object.fromEntries(units.map((word,i)=>[word,i]));
Object.assign(numberWords,{uma:1,duas:2,tres:3,catorze:14,vinte:20,trinta:30,quarenta:40});
for(const [prefix,base] of [["vinte",20],["trinta",30]] as const){
 for(const word of ["um","uma","dois","duas","três","tres","quatro","cinco","seis","sete","oito","nove"]){
  numberWords[prefix+" e "+word]=base+numberWords[word];
 }
}
const numberPattern="(?:\\d{1,2}|"+Object.keys(numberWords).sort((a,b)=>b.length-a.length).map(word=>word.replace(/ /g,"\\s+")).join("|")+")";
function numberValue(raw:string){
 const word=raw.toLocaleLowerCase("pt-BR").replace(/\s+/g," ");
 return /^\d+$/.test(word)?Number(word):numberWords[word];
}
// Ignore nearby negated, hypothetical or range expressions rather than
// inventing a value when a dictated count is not a positive assertion.
function ambiguousPrefix(text:string,index:number){
 const prefix=text.slice(Math.max(0,index-64),index);
 const clause=prefix.split(/[.,;!?\n]/).at(-1)??"";
 return /\b(?:não|nao|sem|negou|nega|talvez|aproximadamente|entre|ou|cerca\s+de|mais\s+ou\s+menos)\b/i.test(clause)
   || /\d+\s*(?:a|até|-)\s*$/i.test(clause)
   || /\d[.,/]$/.test(prefix)
   || /\b(?:vinte|trinta|quarenta|cinquenta|sessenta|setenta|oitenta|noventa|cem|cento)\s+e\s*$/i.test(prefix);
}
const countFields=[
 ["gravidity","gesta(?:ção|ções)"],
 ["parity","partos?"],
 ["abortions","abortos?"],
] as const;
const firstScan="(?:primeir[ao]\\s+(?:ultrassonografia|ultrassom|usg)|1[ªºao]\\.?\\s*(?:ultrassonografia|ultrassom|usg))";
export function explicitEpisodeSuggestions(text:string):Suggestion[]{
 const output:Suggestion[]=[];
 for(const [field,label] of countFields){
  const matches:Suggestion[]=[];
  for(const re of [
   new RegExp("\\b("+numberPattern+")\\s+"+label+"\\b","giu"),
   // Label-first quantities only when punctuation/end clearly delimit them.
   new RegExp("\\b"+label+"\\s*[:=]?\\s+("+numberPattern+")\\b(?=\\s*(?:[,.;!?]|$))","giu"),
  ]){
   for(const match of text.matchAll(re)){
    const value=numberValue(match[1]);
    const suffix=text.slice(match.index+match[0].length,match.index+match[0].length+64);
    const complete= /^\s*(?:[,.;!?]|$)/.test(suffix)||new RegExp("^\\s+(?:e)\\s+"+numberPattern+"\\s+(?:gesta(?:ção|ções)|partos?|abortos?)\\b","iu").test(suffix);
    const correction=/^\s*[,.;]?\s*(?:ou|mas|porém|perdão|corrigindo|na verdade|quer dizer|até)\b/i.test(suffix);
    if(value>=0&&value<=40&&complete&&!correction&&!ambiguousPrefix(text,match.index)){
     matches.push({field,value:String(value),evidence:match[0]});
    }
   }
  }
  const values=new Set(matches.map(m=>m.value));
  if(values.size===1)output.push(matches[0]);
 }
 // A weeks+days pair is only filled if one clearly stated age exists and
 // the first ultrasound is explicitly referenced, not a current age.
 const pairs=[...text.matchAll(new RegExp("\\b("+numberPattern+")\\s+semanas?\\b\\s*(?:,?\\s*e\\s*|,\\s*|\\s+)("+numberPattern+")\\s+dias?\\b","giu"))];
 const weekMentions=[...text.matchAll(new RegExp("\\b"+numberPattern+"\\s+semanas?\\b","giu"))];
 if(pairs.length===1&&weekMentions.length===1){
  const m=pairs[0];const weeks=numberValue(m[1]),days=numberValue(m[2]);
  const before=text.slice(Math.max(0,m.index-220),m.index);
  const after=text.slice(m.index+m[0].length,m.index+m[0].length+65);
  const linked=new RegExp(firstScan,"iu").test(before)||new RegExp("^\\s*(?:na|no|da|do|pela|pelo)\\s+"+firstScan,"iu").test(after);
  const current=/\b(?:atual|hoje|agora|atualmente)\b|(?:segund[ao]|últim[ao]|outr[ao])\s+(?:ultrassonografia|ultrassom|usg)|(?:neste|nesse|deste|desse)\s+exame/i.test(before.slice(-100)+after.slice(0,35));
  if(linked&&!current&&!ambiguousPrefix(text,m.index)&&weeks>=0&&weeks<=40&&days>=0&&days<=6){
   output.push({field:"datingUltrasoundGaWeeks",value:String(weeks),evidence:m[0]},{field:"datingUltrasoundGaDays",value:String(days),evidence:m[0]});
  }
 }
 return output;
}
