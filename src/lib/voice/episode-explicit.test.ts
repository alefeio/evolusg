import { describe, it, expect } from "vitest";
import { explicitEpisodeSuggestions } from "./episode-explicit";
import { validateSuggestions } from "./fields";

const dictated="A data da minha última menstruação é dia 20 de agosto de 2026. Eu tive duas gestações, um parto e um aborto. A data da primeira ultrassonografia, dia 18 de agosto, dia 18, perdão, de dezembro de 2026. E a idade gestacional é de 5 semanas e 3 dias. É só isso.";
const values=(text:string)=>Object.fromEntries(explicitEpisodeSuggestions(text).map(s=>[s.field,s.value]));

describe("episode dictation with explicit evidence",()=>{
 it("recovers all three missing fields from the exact reported test and preserves corrected dates",()=>{
  const resolved=validateSuggestions("episode",dictated,{suggestions:[
   {field:"lmp",value:"2026-08-20",evidence:"dia 20 de agosto de 2026"},
   {field:"gravidity",value:"2",evidence:"2 gestações"},
   {field:"parity",value:"1",evidence:"1 parto"},
   {field:"abortions",value:"1",evidence:"um aborto"},
   {field:"datingUltrasoundDate",value:"2026-12-18",evidence:"A data da primeira ultrassonografia, dia 18 de agosto, dia 18, perdão, de dezembro de 2026."},
   {field:"datingUltrasoundGaWeeks",value:"5",evidence:"cinco semanas"},
   {field:"datingUltrasoundGaDays",value:"3",evidence:"3 dias"},
  ],warnings:[]});
  expect(Object.fromEntries(resolved.suggestions.map(s=>[s.field,s.value]))).toEqual({
   lmp:"2026-08-20",gravidity:"2",parity:"1",abortions:"1",datingUltrasoundDate:"2026-12-18",datingUltrasoundGaWeeks:"5",datingUltrasoundGaDays:"3"
  });
  expect(resolved.suggestions.every(s=>dictated.includes(s.evidence))).toBe(true);
  expect(resolved.warnings).toEqual([]);
 });
 it("fills the entire explicit pair even if the model returns no values",()=>{
  expect(values("Primeira USG de cinco semanas e três dias. Três gestações, dois partos, zero abortos.")).toEqual({gravidity:"3",parity:"2",abortions:"0",datingUltrasoundGaWeeks:"5",datingUltrasoundGaDays:"3"});
 });
 it("allows explicit label-first quantities",()=>{
  expect(values("Gestações: 2. Partos 1; Abortos: zero. 1ª USG com 8 semanas, 2 dias.")).toEqual({gravidity:"2",parity:"1",abortions:"0",datingUltrasoundGaWeeks:"8",datingUltrasoundGaDays:"2"});
 });
 it("does not infer the age from DUM or assign a current age to a prior examination",()=>{
  expect(values("DUM 20 de agosto de 2026. Primeira USG 18 de dezembro de 2026.")).toEqual({});
  expect(values("Primeira USG dia 1 de agosto. Idade gestacional atual: 5 semanas e 3 dias.")).toEqual({});
  expect(values("IG de 5 semanas e 3 dias.")).toEqual({});
 });
 it("does not infer a quantity in a conflicting, negated, invalid or uncertain statement",()=>{
  expect(values("Não tive duas gestações. Talvez um parto. Dois ou três abortos.")).toEqual({});
  expect(values("Duas gestações. Três gestações.")).toEqual({});
  expect(values("Primeira USG 5 semanas e 7 dias.")).toEqual({});
  expect(values("Primeira USG com 5 semanas e 3 dias. Outra com 8 semanas e 2 dias.")).toEqual({});
  expect(values("2,5 gestações. Quarenta e cinco partos.")).toEqual({});
  expect(values("Duas gestações anteriores, um parto anterior.")).toEqual({});
  expect(values("Duas gestações. Perdão, três.")).toEqual({});
 });
});
