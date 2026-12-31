import { beforeEach,afterEach,describe,expect,it,vi } from "vitest";
const mocks=vi.hoisted(()=>({session:vi.fn(),extract:vi.fn(),transcribe:vi.fn()}));
vi.mock("@/lib/auth/session",()=>({getSession:mocks.session}));
vi.mock("@/lib/voice/gateway",()=>({extractFields:mocks.extract,transcribeAudio:mocks.transcribe}));
import {POST} from "./route";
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
 it("processes text and audio in two distinct review steps",async()=>{expect((await POST(make(text))).status).toBe(200);expect(mocks.extract).toHaveBeenCalledWith("exam","DBP 70 mm");const res=await POST(make({mode:"audio",scope:"exam",synthetic:true,audio:"AAAA",mediaType:"audio/webm"}));expect(await res.json()).toEqual({transcript:"teste fictício"});expect(mocks.transcribe).toHaveBeenCalledWith("AAAA","audio/webm");expect(mocks.extract).toHaveBeenCalledTimes(1);});
});
