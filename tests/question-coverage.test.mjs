import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const btn={addEventListener(){}};
let key='',calls=0;
const ctx=vm.createContext({
  startSpread(){throw Error('No draw before confirmation')},promptString(){},
  document:{readyState:'complete',querySelector:()=>null,querySelectorAll:()=>[],getElementById:()=>btn},
  console:{info(){},warn:console.warn},state:{isAi:true},setTimeout,clearTimeout,setInterval,clearInterval,AbortController,
  localStorage:{getItem:k=>k==='LUNEA_API_KEY'?key:null,setItem(){}},
  fetch:async()=>{calls++;return {ok:true,json:async()=>({candidates:[{content:{parts:[{text:JSON.stringify({
    positions:['현재 상황','핵심 조언'],requestedAxes:['생각'],keepBaseline:false
  })}]}}]})}}
});
ctx.window=ctx;
for(const f of ['spread-engine-v7.4.js','lunea-structural-routing-v4-base.js','lunea-ai-spread-preflight-v2.js'])
  vm.runInContext(fs.readFileSync(new URL('../'+f,import.meta.url),'utf8'),ctx);
await new Promise(r=>setTimeout(r,100));
const design=async q=>(await ctx.designSpread(q)).positions;
const pair='A와 B 두 사람이 나를 어떻게 생각하고 무슨 감정을 느끼고 앞으로 어떻게 행동할까?';
for(const k of ['', 'mock']){
  key=k;
  const p=await design(pair);
  assert.equal(p.length,6);
  for(let i=0;i<6;i++){
    assert.match(p[i],i<3?/A ·/:/B ·/);
    assert.match(p[i],[/생각/,/감정/,/행동/][i%3]);
  }
  const timeline=await design('1월부터 4월까지 구독자 수를 월별로 보고 싶어');
  assert.equal(timeline.length,4);
  assert.match(timeline[3],/4월.*구독자/);
  const check=await design('그가 내 스토리를 봤을까? 봤다면 무슨 생각이 들었고 기분은 어땠을까?');
  assert.equal(check.length,4);assert.match(check[3],/확인했다면.*감정/);
  const follow=await design('그가 연락할까? 언제? 왜?');
  assert.match(follow[1],/시기/);assert.match(follow[2],/이유/);
  const meet=await ctx.designSpread('내가 먼저 제안하지 않는 상황에서, 친구는 금요일까지 업무와 무관하게 단둘이 만나자고 제안할까?');
  assert.match(meet._luneaPreflight.intentSummary,/제안하지 않는/);
  assert.match(meet.positions.join(' '),/금요일까지/);
  const compare=await design('지금 답장할 때와 내일 답장할 때 상대 반응이 다를까?');
  assert.match(compare[0],/지금/);assert.match(compare[1],/내일/);
  const list=await design('1. 준비 방법은?\n2. 예상되는 어려움은?\n3. 대안은?');
  assert.equal(list.length,3);
}
assert.equal(calls,7);

key='';
assert.equal((await design('두 사람이 각각 나를 어떻게 생각하고 얼마나 좋아하는지 궁금해')).length,4);
assert.equal((await design('A와 B 중 누가 내 프사를 봤을까?')).length,4);
assert.equal((await design('A가 나를 어떻게 생각하고 앞으로 어떻게 행동할까?')).length,2);
assert.equal((await design('연락 여부, 시기, 이유, 연락 방법을 각각 알고 싶어')).length,4);
assert.match((await design('내가 먼저 연락하지 않으면 상대가 먼저 연락할까?'))[1],/않을/);
