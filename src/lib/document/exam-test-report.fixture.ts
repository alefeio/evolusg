import type { OwnedReportExam } from "./exam-test-report";
/** Fully synthetic, no patient data. Shared only by tests. */
export function syntheticReportExam():OwnedReportExam {
 const t=new Date("2026-07-01T00:00:00Z");
 return {
  id:"exam-test",ownerUserId:"test-owner",patientId:"patient-test",pregnancyEpisodeId:"episode-test",
  protocol:"OBSTETRIC_DOPPLER",status:"DRAFT",createdAt:t,updatedAt:t,examDate:new Date("2026-07-01"),
  transducersUsed:["CONVEX_MULTIFREQUENCY","ENDOCAVITARY"],comorbidities:"Observação fictícia",continuousMedications:null,
  placentaLocation:"ANTERIOR",placentaGrade:"GRADE_0",amnioticMethod:"MBV",amnioticValue:5,
  uterineArteryRightPi:1,uterineArteryLeftPi:1.2,uterineArteryRightNotch:true,uterineArteryLeftNotch:null,
  patient:{id:"patient-test",ownerUserId:"test-owner",fullName:"Paciente de teste 42",birthDate:new Date("1995-01-01"),notes:"privado fora do laudo",createdAt:t,updatedAt:t},
  pregnancyEpisode:{id:"episode-test",ownerUserId:"test-owner",patientId:"patient-test",lmp:new Date("2026-01-01"),gravidity:2,parity:1,abortions:0,datingUltrasoundDate:new Date("2026-02-01"),datingUltrasoundGaWeeks:8,datingUltrasoundGaDays:2,createdAt:t,updatedAt:t},
  fetuses:[{
   id:"fetus-test",examId:"exam-test",ordinal:0,createdAt:t,updatedAt:t,lie:"LONGITUDINAL",presentation:"CEPHALIC",spineSide:"RIGHT",cephalicPoleSide:null,
   heartRateBpm:140,bodyMovementsPresent:true,swallowingPresent:null,biparietalDiameterMm:70,headCircumferenceMm:260,abdominalCircumferenceMm:240,femurLengthMm:52,
   umbilicalArteryPi:1.1,middleCerebralArteryPi:1.4,ductusVenosusAssessed:false,ductusVenosusPi:0.5
  }]
 };
}
