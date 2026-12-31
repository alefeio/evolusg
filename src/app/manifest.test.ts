import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import manifest from "./manifest";

describe("EvolUSG install manifest",()=>{
 it("has a stable name, start URL and standalone same-origin scope",()=>{
  expect(manifest()).toMatchObject({id:"/",name:"EvolUSG",short_name:"EvolUSG",start_url:"/app",scope:"/",display:"standalone",lang:"pt-BR"});
 });
 it("defines actual square 192/512 PNG assets and a separate maskable icon",()=>{
  const icons=manifest().icons??[];
  expect(icons).toEqual(expect.arrayContaining([expect.objectContaining({sizes:"192x192",purpose:"any"}),expect.objectContaining({sizes:"512x512",purpose:"any"}),expect.objectContaining({sizes:"512x512",purpose:"maskable"})]));
  for(const icon of icons){
   const bytes=readFileSync(join(process.cwd(),"public",icon.src));
   expect(bytes.subarray(0,8).toString("hex")).toBe("89504e470d0a1a0a");
   const [width,height]=icon.sizes!.split("x").map(Number);
   expect(bytes.readUInt32BE(16)).toBe(width);expect(bytes.readUInt32BE(20)).toBe(height);
  }
  const apple=readFileSync(join(process.cwd(),"public/pwa/apple-touch-icon.png"));expect(apple.readUInt32BE(16)).toBe(180);expect(apple.readUInt32BE(20)).toBe(180);
 });
});
