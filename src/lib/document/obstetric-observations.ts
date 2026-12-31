/** Explicit observations for an obstetric exam without a longitudinal gestational context.
 * Values are entered by the physician. These are technical input bounds, not medical classifications.
 */
export type ObservationDefinition = {label:string; group:string; kind:"number"|"choice"; unit?:string; min?:number; max?:number; integer?:boolean; choices?:Record<string,string>};
export const observationDefinitions = {
 lie:{label:"Situação fetal",group:"Vitalidade e posição fetal",kind:"choice",choices:{LONGITUDINAL:"Longitudinal",TRANSVERSE:"Transversa"}},
 presentation:{label:"Apresentação fetal",group:"Vitalidade e posição fetal",kind:"choice",choices:{CEPHALIC:"Cefálica",PELVIC:"Pélvica",CORMIC:"Córmica"}},
 spineSide:{label:"Dorso",group:"Vitalidade e posição fetal",kind:"choice",choices:{RIGHT:"Direita",LEFT:"Esquerda",VARIABLE:"Variável"}},
 cephalicPoleSide:{label:"Polo cefálico",group:"Vitalidade e posição fetal",kind:"choice",choices:{RIGHT:"Direita",LEFT:"Esquerda"}},
 heartRateBpm:{label:"BCF",group:"Vitalidade e posição fetal",kind:"number",unit:"bpm",min:1,max:300,integer:true},
 bodyMovementsPresent:{label:"Movimentos fetais",group:"Vitalidade e posição fetal",kind:"choice",choices:{true:"Presente"}},
 swallowingPresent:{label:"Deglutição",group:"Vitalidade e posição fetal",kind:"choice",choices:{true:"Presente"}},
 biparietalDiameterMm:{label:"DBP",group:"Biometria fetal",kind:"number",unit:"mm"},
 headCircumferenceMm:{label:"CC",group:"Biometria fetal",kind:"number",unit:"mm"},
 abdominalCircumferenceMm:{label:"CA",group:"Biometria fetal",kind:"number",unit:"mm"},
 femurLengthMm:{label:"CF",group:"Biometria fetal",kind:"number",unit:"mm"},
 uterineArteryRightPi:{label:"IP uterina direita",group:"Doppler",kind:"number"},
 uterineArteryLeftPi:{label:"IP uterina esquerda",group:"Doppler",kind:"number"},
 uterineArteryRightNotch:{label:"Incisura direita",group:"Doppler",kind:"choice",choices:{true:"Presente"}},
 uterineArteryLeftNotch:{label:"Incisura esquerda",group:"Doppler",kind:"choice",choices:{true:"Presente"}},
 umbilicalArteryPi:{label:"IP umbilical",group:"Doppler",kind:"number"},
 middleCerebralArteryPi:{label:"IP ACM",group:"Doppler",kind:"number"},
 ductusVenosusPi:{label:"IP ducto venoso",group:"Doppler",kind:"number"},
 placentaLocation:{label:"Localização da placenta",group:"Placenta e líquido amniótico",kind:"choice",choices:{ANTERIOR:"Anterior",POSTERIOR:"Posterior",FUNDAL:"Fúndica",LATERAL:"Lateral"}},
 placentaGrade:{label:"Grau da placenta",group:"Placenta e líquido amniótico",kind:"choice",choices:{GRADE_0:"0",I:"I",II:"II",III:"III"}},
 amnioticMethod:{label:"Método de líquido amniótico",group:"Placenta e líquido amniótico",kind:"choice",choices:{MBV:"MBV",ILA:"ILA"}},
 amnioticValue:{label:"Valor do método de líquido",group:"Placenta e líquido amniótico",kind:"number"},
} as const satisfies Record<string,ObservationDefinition>;
export type ObservationKey=keyof typeof observationDefinitions;
export const observationEntries=Object.entries(observationDefinitions) as [ObservationKey,ObservationDefinition][];
export const observationGroups=[...new Set(observationEntries.map(([,field])=>field.group))];
export const emptyObservations=Object.fromEntries(observationEntries.map(([key])=>[key,""])) as Record<ObservationKey,string>;
