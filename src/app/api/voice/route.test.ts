import { beforeEach,afterEach,describe,expect,it,vi } from "vitest";
const mocks=vi.hoisted(()=>({session:vi.fn(),extract:vi.fn(),transcribe:vi.fn()}));
vi.mock("@/lib/auth/session",()=>({getSession:mocks.session}));
vi.mock("@/lib/voice/gateway",()=>({extractFields:mocks.extract,transcribeAudio:mocks.transcribe}));
import {POST} from "./route";
import { MAX_AUDIO_BYTES, MAX_DICTATION_TEXT } from "@/lib/voice/limits";
import {resetExportSecurityState} from "@/lib/document/export-security";
const origin="http://localhost:3000";
const make=(body:unknown,requestOrigin=origin)=>new Request(origin+"/api/voice",{method:"POST",headers:{"content-type":"application/json",origin:requestOrigin},body:JSON.stringify(body)});
describe("voice pilot route",()=>{
 beforeEach(()=>{vi.stubEnv("BETTER_AUTH_URL",origin);vi.stubEnv("EVOLUSG_OPEN_TEST_REGISTRATION","true");vi.stubEnv("EVOLUSG_VOICE_ENABLED","true");mocks.session.mockResolvedValue({user:{id:"synthetic"}});mocks.extract.mockResolvedValue({suggestions:[],warnings:[]});mocks.transcribe.mockResolvedValue("teste fictício");resetExportSecurityState();});
 afterEach(()=>{vi.unstubAllEnvs();vi.clearAllMocks()});
 const text={mode:"text",scope:"exam",synthetic:true,text:"DBP 70 mm"};
 it("rejects anonymous requests",async()=>{mocks.session.mockResolvedValue(null);expect((await POST(make(text))).status).toBe(401);expect(mocks.extract).not.toHaveBeenCalled()});
 it("fails closed if test mode is disabled",async()=>{vi.stubEnv("EVOLUSG_OPEN_TEST_REGISTRATION","false");expect((await POST(make(text))).status).toBe(403);expect(mocks.extract).not.toHaveBeenCalled()});
 it("rejects cross-site and non-synthetic requests",async()=>{expect((await POST(make(text,"https://outside.example"))).status).toBe(403);expect((await POST(make({...text,synthetic:false}))).status).toBe(400);expect(mocks.extract).not.toHaveBeenCalled()});
 it("processes text and audio separately so the transcript can be edited",async()=>{expect((await POST(make(text))).status).toBe(200);expect(mocks.extract).toHaveBeenCalledWith("exam","DBP 70 mm");const res=await POST(make({mode:"audio",scope:"exam",synthetic:true,audio:"AAAA",mediaType:"audio/webm"}));expect(await res.json()).toEqual({transcript:"teste fictício"});expect(mocks.transcribe).toHaveBeenCalledWith("AAAA","audio/webm");expect(mocks.extract).toHaveBeenCalledTimes(1);});
 it("accepts recordings larger than the old 1 MB limit",async()=>{
  const audio=Buffer.alloc(1_500_000).toString("base64");
  expect((await POST(make({mode:"audio",scope:"exam",synthetic:true,audio,mediaType:"audio/webm"}))).status).toBe(200);
  expect(mocks.transcribe).toHaveBeenCalledWith(audio,"audio/webm");
 });
 it("keeps a bounded payload and does not call the model for oversized files",async()=>{
  const audio=Buffer.alloc(MAX_AUDIO_BYTES+1).toString("base64");
  expect((await POST(make({mode:"audio",scope:"exam",synthetic:true,audio,mediaType:"audio/webm"}))).status).toBeGreaterThanOrEqual(400);
  expect(mocks.transcribe).not.toHaveBeenCalled();
 });
 it("accepts longer edited transcripts without a second confirmation field",async()=>{
  const transcript="a".repeat(MAX_DICTATION_TEXT);
  expect((await POST(make({...text,text:transcript}))).status).toBe(200);
  expect(mocks.extract).toHaveBeenCalledWith("exam",transcript);
  expect((await POST(make({...text,text:transcript+"a"}))).status).toBe(400);
 });
});
