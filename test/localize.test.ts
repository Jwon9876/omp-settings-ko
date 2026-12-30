import { expect, test } from "bun:test";
import original from "./registry-18.4.6.json";
import { applyKoreanSettings, localizeUI, type SettingMetadata } from "../src/localize";

test("the full official registry is translated without changing stored values or defaults", () => {
 const registry = structuredClone(original) as unknown as SettingMetadata[];
 const before = structuredClone(registry);
 const counts = applyKoreanSettings(registry);
 expect(counts).toEqual({settings:393,descriptions:393,options:633,optionDescriptions:450,untranslatedOptions:0,warnings:1,missing:[],skipped:[]});
 expect(applyKoreanSettings(registry)).toEqual(counts);
 for (let i=0;i<registry.length;i++) {
  const after=registry[i], prior=before[i];
  const {ui: _a,...restA}=after, {ui: _b,...restB}=prior;
  expect(restA).toEqual(restB);
  if(Array.isArray(after.ui?.options)&&Array.isArray(prior.ui?.options)) expect(after.ui.options.map(o=>o.value)).toEqual(prior.ui.options.map(o=>o.value));
 }
 const fetch=registry.find(s=>s.id==='providers.fetch')!;
 expect(fetch.ui!.label).toBe('URL 읽기 백엔드');
});

test("live key hints and getter behavior survive repeated applications and module reloads", async () => {
 let key='Esc';
 const ui={label:'Double-Escape Action',get description(){return `What pressing ${key} twice with an empty editor does: open the transcript rewind selector, open the session tree, or nothing`;}};
 const registry=[{id:'doubleEscapeAction',ui}];
 applyKoreanSettings(registry);expect(ui.description).toContain('Esc를 두 번');
 key='⎋';
 // A cache-busted module simulates OMP replacing the extension module during reload.
 const fresh = await import(new URL('../src/localize.ts?reload-test',import.meta.url).href);
 for(let i=0;i<100;i++) fresh.applyKoreanSettings(registry);
 expect(ui.description).toContain('⎋를 두 번');
 expect(localizeUI('doubleEscapeAction',{label:'future',get description(){return 'unknown future wording';}}).description).toBe('unknown future wording');
});

test("dynamic descriptions translate both the 18.4 and 19.9 host wordings", () => {
 const describe=(id:string,text:string)=>localizeUI(id,{label:'x',get description(){return text;}}).description;
 const oldWait=describe('retry.waitForUsageReset','When a provider reports usage-limit exhaustion with a reset time (5-hour or weekly quota windows on any provider), sleep until the reset instead of failing fast past retry.maxDelayMs. Waits are abortable (Esc) but also hold subagents, so leave off for unattended runs.');
 const newWait=describe('retry.waitForUsageReset','Usage-limit waits within retry.maxDelayMs are already allowed. Enable this to also wait past that cap when the provider reports a reset time, such as a 5-hour or weekly quota window. Waits are abortable (⎋) but also hold subagents, so leave off for unattended runs.');
 expect(oldWait).toContain('Esc로 중단');expect(newWait).toContain('⎋로 중단');
 const oldMouse=describe('tui.mouse','Capture mouse clicks in the main session so live subagent cards and HUD rows focus on click, with a hover highlight on the target. Native text selection becomes Shift+drag and wheel scroll becomes Shift+wheel while on');
 const newMouse=describe('tui.mouse',"Capture mouse clicks in the main session so live subagent cards and HUD rows focus on click, with a hover highlight on the target, and clicks on extension-owned links reach their extension (the link-hint key picks them without the mouse). Native text selection becomes ⇧+drag while on, and in inline mode mouse capture stops native wheel scrolling — the terminal reports wheel ticks to omp instead — so scroll with the terminal's keyboard scrollback keys, or turn this off");
 expect(oldMouse).toContain('Shift+휠');expect(newMouse).toContain('⇧+드래그');
});

test("unknown settings and immutable metadata remain intact and are reported", () => {
 const frozen=Object.freeze({label:'Dark Theme',description:'original'});
 const unknown={label:'new setting',description:'new description'};
 const counts=applyKoreanSettings([{id:'theme.dark',ui:frozen},{id:'future.setting',ui:unknown}]);
 expect(counts.skipped).toEqual(['theme.dark']);expect(counts.missing).toEqual(['future.setting']);
 expect(frozen.label).toBe('Dark Theme');expect(unknown.description).toBe('new description');
});

test("new option values keep their original labels and descriptions", () => {
 const option={value:'future-reader',label:'Future Reader',description:'New host option'};
 const translated=localizeUI('providers.fetch',{label:'Fetch Provider',description:'original',options:[option]});
 expect(translated.label).toBe('URL 읽기 백엔드');
 expect(translated.options).toEqual([option]);
 const known={value:'jina',label:'Jina',description:'Uses r.jina.ai reader'};
 const counts=applyKoreanSettings([{id:'providers.fetch',ui:{label:'Fetch Provider',description:'original',options:[option,known]}}]);
 expect(counts).toMatchObject({options:1,optionDescriptions:1,untranslatedOptions:1});
});
