import { describe,it,expect } from "vitest";
import {validateSuggestions} from "./fields";
describe("voice assistant suggestion validation",()=>{
 it("accepts an explicitly supported measurement and rejects fabricated evidence",()=>{
  const text="DBP 70 mm";
  const x=validateSuggestions("exam",text,{suggestions:[{field:"biparietalDiameterMm",value:"70",evidence:"DBP 70 mm"},{field:"headCircumferenceMm",value:"260",evidence:"CC 260"}],warnings:[]});
  expect(x.suggestions).toEqual([{field:"biparietalDiameterMm",value:"70",evidence:"DBP 70 mm"}]);
 });
 it("rejects context IDs, missing dates, negative and unsupported fields",()=>{
  const text="dados falsos";
  const x=validateSuggestions("episode",text,{suggestions:[{field:"patientId",value:"1",evidence:text},{field:"datingUltrasoundGaDays",value:"7",evidence:text},{field:"lmp",value:"2026-02-31",evidence:text},{field:"parity",value:"-1",evidence:text}],warnings:[]});
  expect(x.suggestions).toEqual([]);
 });
 it("does not allow negative presence or unknown choices",()=>{
  const x=validateSuggestions("exam","movimentos ausentes",{suggestions:[{field:"bodyMovementsPresent",value:"false",evidence:"movimentos ausentes"}],warnings:[]});expect(x.suggestions).toEqual([]);
 });
 it("allows both explicitly selected transducers without replacing other fields",()=>{
  const x=validateSuggestions("exam","convexo e endocavitário",{suggestions:[{field:"transducersUsed",value:"CONVEX_MULTIFREQUENCY",evidence:"convexo"},{field:"transducersUsed",value:"ENDOCAVITARY",evidence:"endocavitário"}],warnings:[]});expect(x.suggestions).toHaveLength(2);
 });
});
