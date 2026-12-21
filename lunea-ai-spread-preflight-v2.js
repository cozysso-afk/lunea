'use strict';

/*
  LUNEA AI SPREAD PREFLIGHT V2
  ============================
  Casebook-grounded question understanding + pre-draw editable preview.

  - Reads LUNEA_QUESTION_CASEBOOK_V1 and retrieves only the most relevant cases.
  - One semantic AI pass audits the existing LUNEA spread.
  - Distinguishes person count from scenario count.
  - Preserves explicit user axes and manual/fixed spreads.
  - RNG cards are never drawn before user confirmation.
  - User preview corrections are committed to learning only after the spread actually starts successfully.
*/
(() => {
  const W = window;
  if (W.__LUNEA_AI_SPREAD_PREFLIGHT_V2__) return;
  W.__LUNEA_AI_SPREAD_PREFLIGHT_V2__ = true;

  const $ = id => document.getElementById(id);
  let installed = false;
  let baseDesign = null;
  let baseDraw = null;

  function getState(){ try{return state}catch{return null} }
  function activeCategory(){const c=String(getState()?.category||'GENERAL').trim().toUpperCase();return ['GENERAL','LOVE','INTIMACY','CAREER','STOCK'].includes(c)?c:'GENERAL'}
  function clean(v){return String(v||'').normalize('NFKC').replace(/\s+/g,' ').trim()}
  function stripNum(v){return String(v||'').replace(/^\s*\d{1,2}\s*[.)]\s*/,'').trim()}
  function plainPositions(items){return (Array.isArray(items)?items:[]).map(stripNum).filter(Boolean).slice(0,20)}
  function samePlainPositions(a,b){const A=plainPositions(a),B=plainPositions(b);return A.length===B.length&&A.every((x,i)=>x===B[i])}
  function normalizePositions(items,max=20){
    const out=[];
    for(const x of Array.isArray(items)?items:[]){
      const t=stripNum(x); if(!t||out.includes(t))continue; out.push(t);
    }
    const cap=Math.max(2,Math.min(20,Number(max)||20));
    return out.slice(0,cap).map((x,i)=>`${i+1}. ${x}`);
  }
  function safeBaseline(sp){
    return {
      spreadTitle:String(sp?.spreadTitle||''),
      designRationale:String(sp?.designRationale||''),
      layoutType:String(sp?.layoutType||''),
      positions:(sp?.positions||[]).map(String).slice(0,20)
    };
  }
  function isStructural(sp){
    if(!sp||typeof sp!=='object')return false;
    if(sp._luneaStructuralV4||sp.routerV8)return true;
    return /STRUCTURAL ROUTING|A\/B same axes|대칭 비교|parallel_comparison|target_count=2/i.test(String(sp.designRationale||''));
  }
  function questionSegments(question){
    const q=clean(question);
    if(!q)return[];
    // keep line breaks: users often list questions one per line
    let prepared=String(question||'').normalize('NFKC').replace(/[ \t\u00a0]+/g,' ').trim()
      .replace(/\r?\n+/g,'\n')
      .replace(/\s+(?:그리고|또한|추가로|마지막으로|그다음(?:으로)?|한편)\s+/g,'\n')
      .replace(/(?:^|\s)(?=\d{1,2}\s*[.)]\s+\S)/g,'\n')
      .replace(/([?？])(?=\S)/g,'$1\n');
    let chunks=prepared.split(/\n+|[?？!！;；]+/).map(clean).filter(Boolean);
    const expanded=[];
    for(const chunk of chunks){
      if(chunk.length>120&&chunk.includes(','))expanded.push(...chunk.split(/,\s*/).map(clean).filter(Boolean));
      else expanded.push(chunk);
    }
    if(expanded.length<2&&q.length>=90){
      chunks=q.split(/,\s*|\s+(?:그리고|또한|추가로|마지막으로|그다음(?:으로)?|반면|반대로)\s+/).map(clean).filter(Boolean);
    }else chunks=expanded;
    const out=[],seen=new Set();
    for(let item of chunks){
      item=clean(item.replace(/^[-*•·\s]+/,'').replace(/^\d{1,2}\s*[.)]\s+/,'').replace(/^(?:그리고|또한|추가로|마지막으로|그다음(?:으로)?|그럼|근데|그런데)\s*/,''));
      item=item.replace(/[?？]+$/,'').trim();
      if(item.length<4&&!/^(언제|왜|누가|어디|어디서|어떻게|몇 번|이유|시기|방법|속마음|감정|행동|결과|가능성|조언|반응|의도|생각|누구|뭐야|어때)$/.test(item))continue;
      const key=item.toLowerCase().replace(/[^0-9a-z가-힣]+/g,'');
      if(!key||seen.has(key))continue;
      seen.add(key);out.push(item.slice(0,120));
      if(out.length>=20)break;
    }
    return out;
  }
  function baselineLooksGeneric(sp){
    const pos=plainPositions(sp?.positions||[]);
    if(!pos.length)return true;
    const generic=/^(현재\s*(?:상황|흐름)|숨은\s*변수|핵심\s*조언|미래\s*(?:결과|흐름)|전체\s*흐름|과거|현재|미래)$/;
    return pos.filter(x=>generic.test(clean(x))).length>=Math.min(2,pos.length);
  }
  function detailedFallback(question,baseline=null,reason='fallback'){
    const segments=questionSegments(question);
    if(segments.length<2)return baseline;
    const basePos=plainPositions(baseline?.positions||[]);
    const needsFallback=!basePos.length||(segments.length>=4&&(basePos.length<Math.min(segments.length,4)||baselineLooksGeneric(baseline)));
    if(!needsFallback)return baseline;
    const positions=segments.slice(0,20).map((x,i)=>`${i+1}. ${x}`);
    return {
      ...(baseline||{}),
      spreadTitle:String(baseline?.spreadTitle||'질문 분해 맞춤 배열'),
      designRationale:`[QUESTION SEGMENT FALLBACK V6] · 상세 질문 요구축 ${positions.length}개 보존 · reason=${reason}`,
      layoutType:'question-segment-fallback-v6',
      positions,
      _luneaPreflight:{
        version:2,category:activeCategory(),intentSummary:'상세 질문을 의미 단위로 분해해 누락 없이 배열화',primaryIntent:'질문 원문의 명시 요구축 보존',targetStructure:'질문 분해 fallback',requestedAxes:segments.slice(0,20),timeScope:'미지정',usedBaseline:false,usedQuestionSegments:true,casebookMatches:[],learnedMatches:[],casebookStats:{}
      }
    };
  }

  function caseContext(question){
    try{
      const book=W.LUNEA_QUESTION_CASEBOOK_V1;
      const learning=W.LUNEA_SPREAD_LEARNING_V1;
      const learned=learning&&typeof learning.find==='function'?learning.find(question,3,{category:activeCategory()}):[];
      const learnedMatches=learned.map(x=>{
        const profile=x.rowProfile||x.row?.structureProfile||{};
        const axes=typeof learning?.guidanceAxes==='function'?learning.guidanceAxes(x.row,profile):[];
        return {id:x.row?.id||'',score:Number(x.score||0),exact:!!x.exact,category:String(x.row?.category||activeCategory()),source:String(x.row?.source||''),targetStructure:String(x.row?.targetStructure||''),guidanceAxes:axes.slice(0,10),profile};
      });
      const learnedText=learnedMatches.length?learnedMatches.map((x,i)=>{
        const p=x.profile||{};
        const structure=[p.domain,p.target,...(Array.isArray(p.modes)?p.modes:[]),p.stage].filter(Boolean).join(' · ');
        return `[사용자 학습 구조 참고 ${i+1} · 유사도 ${x.score.toFixed(2)} · ${x.category}]\n구조 프로필: ${structure||'미분류'}\n대상 구조 메모: ${x.targetStructure||'미지정'}\n참고 가능한 요구축: ${x.guidanceAxes.join(' / ')||'핵심 요구'}`;
      }).join('\n\n'):'사용자 학습 사례 없음';
      const text=book&&typeof book.formatForPrompt==='function'?book.formatForPrompt(question,4):'관련 사례 없음';
      const matches=book&&typeof book.find==='function'?book.find(question,4):[];
      return {text,matches,learnedText,learnedMatches,stats:{families:book?.familyCount||0,utterances:book?.utteranceCount||0,learned:learned.length,totalLearned:typeof learning?.count==='function'?learning.count():0}};
    }catch(e){console.warn('[LUNEA Preflight V2] casebook lookup failed',e)}
    return {text:'관련 사례 없음',learnedText:'사용자 학습 사례 없음',matches:[],learnedMatches:[],stats:{families:0,utterances:0,learned:0,totalLearned:0}};
  }
  // Preserve the wording. A condition, a deadline and a requested time
  // breakdown are different things even when all contain time words.
  function questionPlan(raw){
    const q=clean(raw);
    const deadline=q.match(/(?:(?:20\d\d년\s*)?(?:\d{1,2}월\s*)?\d{1,2}일|(?:이번|다음)\s*(?:주|달|주말)|[월화수목금토일]요일|올해|연말|오늘|내일|\d+월\s*말)\s*(?:까지|이내|안에|전까지)/)?.[0]||'';
    const context=q.match(/^([^?？!]{1,180}?(?:상황에서|조건에서|전제하에|않는다면|않으면|않을 경우|없다면|보낸다면|보내면|말한다면|한다면|했을 때))[, ]*/);
    const ask=context?q.slice(context[0].length):q;
    const focus=ask.split(/(?:말고|제외하고|빼고)\s*/).pop();
    const conditions=[context?.[1],deadline].filter(Boolean);
    const entries=[];
    const add=(label,re)=>entries.push({label,re});
    let title='',intent='',targets=[];
    const reactionAxes=[
      [/생각|인식|인상|평가|어떻게\s*보/, '나를 보는 시선과 생각',/생각|인식|인상|평가|시선/],
      [/감정|기분|마음|호감|느끼|좋아하/, '나에게 느끼는 감정',/감정|마음|기분|호감/],
      [/의향|의도|하고\s*싶/, '행동에 옮길 의향',/의향|의도|하고\s*싶/],
      [/행동(?!\s*의도)|움직임|어떻게\s*할/, '앞으로 내게 보일 행동',/행동|움직임|실행/],
      [/연락(?:을|이)?\s*(?:할(?!\s*(?:의향|의도|마음))|올|가능|여부|해올)|먼저\s*연락(?!할\s*의향)/, /먼저/.test(focus)?'먼저 연락할 가능성':'실제 연락 가능성',/연락/],
      [/연락\s*(?:방식|방법|경로)|어떤\s*방식/, '연락 방식',/방식|방법|경로/],
      [/답할|답장할|답장\s*반응|반응할/, '예상되는 응답',/응답|답장|반응/],
      [/무슨\s*말|내용|뭐라고/, '전하려는 내용',/내용|할 말/],
      [/언제|시기|몇\s*월/, '행동이 나타날 시기',/시기|언제|시점/],
      [/이유|왜|동기/, '그렇게 하는 이유',/이유|동기|원인/]
    ].map(([pat,label,re])=>({at:focus.search(pat),label,re})).filter(x=>x.at>=0)
     .sort((a,b)=>a.at-b.at);
    const pair=focus.match(/(?:^|\s)([A-Z])\s*(?:와|과|랑|하고|\/|·)\s*([A-Z])/i)||(/두\s*(?:사람|명|상대)/.test(focus)?[null,"A","B"]:null)||focus.match(/(?:^|\s)([A-Z]|[가-힣]{1,5})\s*(?:와|과|랑|하고|\/|·)\s*([A-Z]|[가-힣]{1,5}?)(?=가|이|는|은|를|을|\s|,)/);
    const times=[...new Set(focus.match(/지금|오늘|내일|모레|몇\s*시간\s*뒤|\d+\s*시간\s*(?:후|뒤)|다음\s*주/g)||[])];
    const seen=focus.match(/프사|프로필\s*사진|스토리|게시물|메시지|카톡|문자/);
    const metric=focus.match(/지지율|매출(?:액)?|조회수|구독자\s*수|합격률|성적|점수|수익률|인기도|인기|판매량/);
    const trend=focus.match(/시기별|기간별|단계별|월별|주별|분기별/);
    const contact=focus.match(/연락|답장|전화|답변/);
    const actor=focus.match(/(?:^|[,\s])([가-힣A-Za-z]{1,8}?)(?:은|는|이|가)\s+(?=.{0,70}(?:제안|만나|연락|전화|답장))/)?.[1];
    const who=actor==='그'?'그 사람':actor&& !/^(이번|오늘|내일|언제|먼저|어떻|나|내)$/.test(actor)?actor:'상대';
    const isPair=pair&&pair[1]!==pair[2]&&!/^(나|내|저|생각|감정|기분|현재|지금|오늘|내일|연락|의향|의도|결과|이유|시기|문제점)$/.test(pair[1])&&
      (/^[A-Z]$/.test(pair[1])||/두\s*사람|각각|두\s*명/.test(focus))&&
      /나를|나에|내게|나한테|두\s*사람|각각|상대|누가|내\s*(?:프사|스토리)|연락/.test(focus);
    const observed=seen&&/봤|보았|읽었|확인했/.test(focus);
    if(/24\s*장|각\s*12\s*장/.test(focus))return null;
    if(/(?:내가|제가)\s*(?:먼저\s*)?(?:연락|답장|전화)/.test(focus)&&times.length<2)return null;
    if(times.length>=2 && /반응|느낌|받아들/.test(focus) && /답장|연락|보내|말하|제안/.test(focus) && /때|경우|다면|하면|비교|vs/i.test(focus)){
      title='선택 시점별 상대 반응'; targets=times;
      const action=contact?.[0]||'제안';
      for(const time of times)add(time+' '+action+' · 상대의 반응',/반응|받아들|느낌/);
    }else if(isPair&&observed){
      targets=[pair[1],pair[2]];title=targets.join(' · ')+' '+seen[0]+' 확인 여부';
      for(const t of targets){
        add(t+' · '+seen[0]+' 확인을 지지하는 단서',/지지|뒷받침/);
        add(t+' · '+seen[0]+' 미확인 가능성',/미확인|반대|않았/);
        for(const axis of reactionAxes)add(t+' · 확인했다면 '+axis.label,axis.re);
      }
    }else if(isPair&&reactionAxes.length){
      targets=[pair[1],pair[2]];title=targets.join(' · ')+' 동일 항목 비교';
      for(const t of targets)for(const axis of reactionAxes){
        const label=contact&&axis.label.includes('시기')?contact[0]+' 시기':
          contact&&axis.label.includes('의향')?contact[0]+' 의향':axis.label;
        add(t+' · '+label,axis.re);
      }
    }else if(metric&&trend){
      const subject=metric[0];title=subject+' '+trend[0]+' 흐름';
      const given=[...new Set(focus.match(/\d{1,2}월|\d분기|\d주차/g)||[])];
      const span=focus.match(/(\d{1,2})월\s*(?:~|부터|에서|-)\s*(\d{1,2})월/);
      const periods=span&&+span[2]>+span[1]&&+span[2]<=12?Array.from({length:+span[2]-span[1]+1},(_,i)=>(+span[1]+i)+'월'):given;
      const length=Number(focus.match(/(\d+)\s*(?:개월|주간|주 동안|달간)/)?.[1]);
      const units=periods.length>=2?periods:length>=2&&length<=20&&/월별|주별/.test(focus)?Array.from({length},(_,i)=>(i+1)+(trend[0]==='주별'?'주차':'개월차')):trend[0]==='분기별'?['1분기','2분기','3분기','4분기']:
        trend[0]==='월별'&&/올해|내년|연간/.test(focus)?Array.from({length:12},(_,i)=>(i+1)+'월'):['초반','중반','후반'];
      targets=units;
      for(const u of units)add(u+' · '+subject+' 변화 방향',new RegExp(subject));
      intent=subject+'의 변화 방향을 '+units.join(' → ')+' 순서로 비교';
    }else if(/제안|약속을?\s*잡|만나자|보자고/.test(focus)&&/할까|할지|올까|가능성|여부|하나|하겠/.test(focus)&&
         /만나|만남|약속|보자고|식사|데이트/.test(focus)&&!/(내가|제가|나는)\s+.{0,15}제안/.test(focus)){
      const alone=/단둘|둘이|둘만/.test(focus)?'단둘이 ':'';
      const personal=/사적|개인적|업무.{0,8}(?:무관|상관없|별개)|일과 무관/.test(ask);
      title=who+'의 '+alone+'만남 제안 여부';
      if(personal)add('업무 목적과 사적인 만남을 구분할 단서',/업무|사적/);
      add(who+' · 먼저 '+alone+'만나자고 할 가능성',/먼저|주도/);
      add(/연락만/.test(focus)?'연락만 하고 약속을 잡지 않을 가능성':'막연한 말에 그칠 가능성',/그칠|반대|불발|소극|장애/);
      add([deadline,'날짜나 장소를 정하는 구체적 제안 여부'].filter(Boolean).join(' '),/구체|날짜|장소/);
    }else if(seen&&/봤|보았|읽었|확인했/.test(focus)&&/봤다면|보았다면|읽었다면|확인했다면|봤으면|읽었으면/.test(focus)){
      title=seen[0]+' 확인 여부와 확인했을 때의 반응';
      add(seen[0]+' 확인을 뒷받침하는 단서',/지지|뒷받침/);
      add(seen[0]+' 미확인 가능성을 뒷받침하는 단서',/미확인|않았|반대/);
      for(const axis of reactionAxes)add('확인했다면 · '+axis.label.replace('나를 보는 시선과 생각','처음 든 생각').replace('나에게 느끼는 감정','그때의 감정'),axis.re);
    }else if(contact&&/(?:연락|전화|답장|답변)(?:을|를)?\s*(?:했|한|해온|해준|왔|온)/.test(focus)&&/왜|이유|동기/.test(focus)&&!/(앞으로|또|다시|언제|할까)/.test(focus)){
      title='이미 있었던 '+contact[0]+'의 이유';
      add('그때 '+contact[0]+'하게 된 직접적인 계기',/계기|원인/);
      add('그 '+contact[0]+'으로 기대한 것',/기대|의도|목적|동기/);
    }else if(contact&&/할까|올까|올지|할지|올까요|올\s*가능성|여부/.test(focus)&&(/언제|왜|시기|이유|방법|방식/.test(focus)||conditions.length)&&!/(내가|제가)\s/.test(focus)){
      const act=contact[0];title=who+'의 '+act+' 여부';
      add([deadline,who+'의',/먼저/.test(focus)?'선제':'',act+' 가능성'].filter(Boolean).join(' '),/가능성|여부/);
      for(const axis of reactionAxes){
        if(/시기|이유/.test(axis.label))add(act+'한다면 · '+(axis.label.includes('시기')?'예상 시기':'그 이유'),axis.re);
        else if(!/연락(?:할)? 가능성/.test(axis.label))add(axis.label,axis.re);
      }
      if(entries.length===1)add(act+'으로 이어지지 않을 요인',/않을|반대|제약/);
    }else if(!isPair&&reactionAxes.length>=2&&/나를|나에|내게|나한테|상대|그가|그는/.test(focus)&&
       !/추측|짐작|오해|생각한다고|나의 감정|내 마음|내가|내 생각|조언|대응|어떻게 해야/.test(focus)){
      title='상대의 관점과 반응';
      for(const axis of reactionAxes)add(axis.label,axis.re);
    }else if(/문제점|병목|어려움|원인/.test(focus)&&/해결|개선|보완/.test(focus)){
      const topic=focus.split(/(?:에서|의 |문제점|병목|어려움|원인)/)[0].trim().slice(-28);
      if(topic){title=topic+' 진단과 개선';add(topic+'의 가장 큰 걸림돌',/걸림돌|원인|문제/);add(topic+'에서 먼저 바꿀 방법',/방법|개선|바꿀/)}
    }
    // A second independent question must survive a narrow classifier.
    const list=String(raw).split(/\n+|(?:^|\s)\d{1,2}[.)]\s+/).map(clean).filter(Boolean);
    if((!title||/^\d/.test(q)||list.some(s=>/다른|추가로|별개로/.test(s)))&&list.length>=2&&list.length<=20&&list.every(x=>x.length>1&&/(까|나요|어때|언제|왜|무엇|어떻게|방법|이유|여부|시기|계기|감정|행동|생각|가능성|전망|[?？])$/.test(x))){
      return {title:'항목별 질문',intent:'원문 순서대로 '+list.length+'가지 질문',conditions,targets:[],entries:list.map(x=>({label:x.replace(/[?？]$/,''),re:null}))};
    }
    if(entries.length<2||entries.length>20)return null;
    return {title,intent:intent||title,conditions,targets,entries};
  }

  function reconcilePlan(plan,base,result,ai){
    if(!plan)return result;
    const {entries,conditions,title,intent,targets}=plan;
    const labels=entries.map(e=>e.label);
    const positions=plainPositions(result?.positions);
    const match=positions.length===entries.length && entries.every(({label,re},i)=>{
      const target=targets.find(t=>label.startsWith(t+' '));
      return (!target||positions[i].startsWith(target+' ')) && (!re||re.test(positions[i]));
    });
    // Preserve distinct additional requests discovered by the semantic pass.
    const expanded=Array.isArray(ai?.requestedAxes)&&ai.requestedAxes.length>entries.length&&
      positions.length>=ai.requestedAxes.length && !targets.length &&
      entries.every(e=>e.re&&positions.some(p=>e.re.test(p)));
    const useAI=ai&&!ai.keepBaseline&&(match||expanded)&&!baselineLooksGeneric(result)&&
      conditions.every(c=>c.length>18||positions.join(' ').includes(c))&&
      (!/확인했다면/.test(labels.join(' '))||positions.slice(2).every(x=>/다면|경우|으면/.test(x)));
    const summary=[...conditions,intent].join(' · ');
    const meta={...result?._luneaPreflight,intentSummary:summary,requestedAxes:labels,
      targetStructure:targets.join(' / '),primaryIntent:title,timeScope:'',usedBaseline:!useAI};
    if(useAI)return {...result,_luneaPreflight:{...meta,requestedAxes:expanded?ai.requestedAxes:labels,
      intentSummary:ai.intentSummary?[...conditions,ai.intentSummary].join(' · '):summary}};
    return {...base,spreadTitle:title,layoutType:'intent-coverage',positions:normalizePositions(labels),
      designRationale:summary+' · 질문 항목별 검수',_luneaPreflight:{...meta,coverageRepair:!!ai}};
  }
  function schema(){
    return {
      type:'OBJECT',
      properties:{
        situation:{type:'STRING'},
        constraints:{type:'ARRAY',items:{type:'STRING'}},
        excludedTopics:{type:'ARRAY',items:{type:'STRING'}},
        intentSummary:{type:'STRING'},
        primaryIntent:{type:'STRING'},
        targetStructure:{type:'STRING'},
        requestedAxes:{type:'ARRAY',items:{type:'STRING'}},
        timeScope:{type:'STRING'},
        keepBaseline:{type:'BOOLEAN'},
        spreadTitle:{type:'STRING'},
        designRationale:{type:'STRING'},
        layoutType:{type:'STRING'},
        positions:{type:'ARRAY',items:{type:'STRING'}}
      },
      required:['situation','constraints','excludedTopics','intentSummary','primaryIntent','targetStructure','requestedAxes','timeScope','keepBaseline','spreadTitle','designRationale','layoutType','positions']
    };
  }

  async function askEditor(question, baseline, options={}){
    const key=localStorage.getItem('LUNEA_API_KEY');
    if(!key)return null;
    const model=localStorage.getItem('LUNEA_MODEL')||'gemini-3.8-flash';
    const cases=caseContext(question);
    const structural=isStructural(baseline);
    const avoid=Array.isArray(options.avoid)?options.avoid.join(' / '):'';
    const prompt=`너는 LUNEA의 타로 해석자가 아니라 '질문 분류기 + 스프레드 편집장'이다.\n\n[질문 원문 — 문장을 예쁘게 고치는 것이 목적이 아니다. 의미와 요구축만 정확히 이해할 것]\n${question}\n\n[의미 분석 우선]
원문 속 사실과 배경은 situation, 유지해야 할 조건(부정·기한·행동 주체)은 constraints, 묻지 말라고 한 내용은 excludedTopics에 분리한다. 배경 자체로 카드를 만들지 않는다.
각 requestedAxes 항목은 '누가 → 누구에게 / 무엇을 / 어떤 경우에 / 무엇을 묻는지'를 원문에 맞게 구체화한다. 단답형 후속 질문의 생략된 주어와 동사를 앞 문장에서 복원한다. 원문 순서를 지키고 항목별로 별도 카드를 배정한다.
예: 상대가 내 마음을 어떻게 짐작하는지 ≠ 상대가 나를 좋아하는지. 상대가 한 말을 해석하는 질문 ≠ 그 말대로 행동할지. 만나자고 할지 ≠ 실제 만날지. 기한 안의 발생 여부 ≠ 정확한 시기. 부정 조건을 긍정으로 뒤집지 않는다.
여러 시점의 변화는 동일 지표를 시점마다 비교한다. 기간 미지정 시 초반·중반·후반처럼 상대적으로 나누고 임의 날짜나 개월 수를 만들지 않는다. 조건부 후속 질문은 '봤다면', '합격한다면'처럼 조건을 명시한다.
최종 검사: 모든 항목이 카드에 있는가? 조건·주체가 바뀌거나 근거 없는 조언이 들어갔다면 고친다. intentSummary는 사용자가 검수할 수 있는 한 문장으로 쓴다.
[현재 LUNEA 후보 — 원문과 다르면 무시]\n${JSON.stringify(safeBaseline(baseline),null,2)}\n\n[이 질문과 가까운 LUNEA 내부 사례집]\n${cases.text}\n\n[사용자가 과거에 확정한 학습 사례 — 복사 금지]\n${cases.learnedText}\n\n사례는 정답 템플릿이 아니다. 먼저 현재 질문을 독립적으로 분류하고, 과거 사례에서는 현재 질문과 실제로 겹치는 '대상 구조 / 필요한 축 / 대칭 방식 / 복잡도'만 취사선택한다. 과거 포지션 문구나 카드 수를 통째로 따라 하지 않는다.\n\n[판정 순서]\n1. 사건 단계: 아직 기회 전 / 이미 예정 / 이미 발생 후 / 현재 진행 중을 먼저 구분한다.\n2. 대상 구조: 한 사람 / 두 사람 / 대상 수 미정 / 선택지 / 한 사람에 대한 여러 시나리오를 구분한다.\n3. 질문 기능: 사실·관찰 / 인식 / 감정 / 행동 / 원인 / 시기 / 결과 / 조언 / 비교 / 선택 / 복합을 구분한다.\n4. 사용자가 직접 요구한 정보축을 requestedAxes에 빠짐없이 적는다.\n5. 현재 후보가 그 구조를 정확히 덮으면 keepBaseline=true. 아니면 false로 하고 더 좋은 배열을 작성한다.\n\n[강제 규칙]\n- 오타, 반말, 줄임말, 문장 파편을 허용한다. 문법이 나빠도 핵심 의도를 버리지 않는다.\n- '각각'만으로 두 사람이라 판정하지 않는다.\n- A라는 한 사람 + 지금/몇 시간 뒤/내일/더 늦게 = 한 사람에 대한 시간 시나리오 비교다.\n- 답장 길게/짧게/이모티콘, 카톡/DM/전화처럼 방식이 여러 개여도 사람이 한 명이면 다중 인물이 아니다.\n- A/B 두 사람이 명시된 비교는 선택을 요구하지 않는 한 '누가 더 낫나'로 바꾸지 않는다. 동일 축 대칭을 지킨다.\n- 감정, 생각, 행동 의도, 실제 행동은 서로 다른 축이다.
- 주어 없이 '~할까/보낼까/신청할까/말할까'로 끝나는 질문은 기본적으로 사용자 본인('나')의 행동 결정이다. 상대가 할지를 묻는 것으로 바꾸지 않는다.
- 번호(1. 2. 3.)나 줄바꿈으로 나열된 질문은 항목마다 최소 한 포지션을 두고 순서를 지킨다.\n- '봤나/읽었나/들었나/그 계정이 그 사람인가' 같은 사실 불확실 질문은 지지 신호와 반대 신호를 모두 둔다.\n- 사용자가 직접 나열한 항목은 최소 한 포지션씩 보존한다.\n- 질문에 없는 재회, 제3자, 연락, 조언, 운명, 미래를 자동 추가하지 않는다.\n- '현재 상황 / 숨은 변수 / 핵심 조언 / 미래 결과' 같은 범용 자리를 원문 요구축 대신 쓰지 않는다.\n- 시기 질문은 날짜를 창작하지 않는다. 사용자가 준 기간·시나리오는 그대로 보존한다.\n- 사건이 이미 끝났다면 사전 조언 배열로 되돌리지 않는다. 아직 일정도 없다면 사후 평가 배열을 쓰지 않는다.\n- 건강은 진단·예후가 아니라 체감 부담, 생활 리듬, 회복 자원, 객관적 확인 기준만 다룬다.\n- 투자 질문은 가격 예언보다 근거·반증·리스크·판단 기준을 다룬다.\n- 과거 학습 배열은 '정답 복사본'이 아니다. 현재 질문에 필요한 축만 선택하고 불필요한 축은 버린다.\n- 과거 학습의 질문 원문·포지션 원문·배열명·카드 수는 현재 배열 설계 근거로 사용하지 않는다. 카드 수는 오직 현재 질문의 requestedAxes와 구조 복잡도로 결정한다.\n- 질문이 길고 여러 요구를 포함하면 먼저 의미 단위로 쪼개 requestedAxes를 만든 뒤 포지션에 배치한다. 명시된 요구를 카드 수 제한 때문에 임의 삭제하지 않는다.\n- 기본은 2~12장. 다만 현재 질문 자체에 서로 다른 명시 요구축이 13개 이상 분명한 경우에만 최대 20장까지 허용한다. 과거에 15장/20장을 썼다는 이유만으로 긴 배열을 재사용하지 않는다.\n${structural?`- 현재 후보는 LUNEA 구조 강제 결과다. 대상 수와 대칭 접두(예: 'A ·', 'B ·')는 그대로 유지한다. 다만 후보의 축이 질문에 없는 내용(과거 관계, 이별 이유 등)이거나 지나치게 많으면, 카드 수를 질문의 requestedAxes에 맞게 줄이거나 바꿔도 된다.`:''}\n${avoid?`\n[이번 재생성에서 피할 직전 포지션]\n${avoid}\n말만 바꾼 반복 배열을 만들지 않는다.`:''}\n\n[포지션 문구 규칙]
- 포지션 하나는 카드 위에 붙는 이름표다. 한 가지 축만 담은 짧은 명사구로, 보통 10~28자 안에서 쓴다.
- 사용자는 '나', 상대는 '상대'(또는 사용자가 쓴 호칭·이름)로 쓴다. '질문자'라는 말은 쓰지 않는다.
- 'A · 속마음', '오늘 연락 · 상대 반응'처럼 비교·대칭 배열은 같은 접두와 같은 축 이름을 반복해 한눈에 대칭이 보이게 한다.
- '~에 대한', '~적인', '실제/현실적/핵심' 같은 수식어를 겹쳐 쓰지 않는다. 괄호 설명은 쓰지 않는다.

최종 positions는 번호 없는 한국어 문자열 배열로 반환한다. JSON만 출력한다.`;
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),38000);
    try{
      const res=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,{
        method:'POST',signal:controller.signal,headers:{'Content-Type':'application/json'},
        body:JSON.stringify({
          contents:[{parts:[{text:prompt}]}],
          generationConfig:{
            temperature:options.regenerate?.62:.28,
            topP:.88,
            responseMimeType:'application/json',
            responseSchema:schema()
          }
        })
      });
      if(!res.ok)throw new Error(
        [401,403].includes(res.status)?'API 키 권한 확인':
        res.status===429?'호출 한도 초과 · 잠시 후 재시도':
        res.status===404?'선택 모델 사용 불가':`Gemini HTTP ${res.status}`);
      const data=await res.json();
      const parts=data?.candidates?.[0]?.content?.parts;
      const raw=(Array.isArray(parts)?parts:[]).filter(p=>!p?.thought && typeof p?.text==='string')
        .map(p=>p.text).join('').trim().replace(/^\x60{3}(?:json)?\s*|\s*\x60{3}$/gi,'');
      if(!raw)throw new Error('AI 응답 없음');
      const ai=JSON.parse(raw);
      if(!Array.isArray(ai?.positions)||ai.positions.some(x=>typeof x!=='string')||
         (!ai.keepBaseline&&normalizePositions(ai.positions).length<2))throw new Error('AI 배열 형식 오류');
      W.LUNEA_AI_SPREAD_PREFLIGHT_ERROR=null;
      ai.__casebookMatches=cases.matches.map(x=>({id:x.case?.id||'',score:x.score||0,sample:x.sample||''}));
      ai.__learnedMatches=cases.learnedMatches||[];
      ai.__casebookStats=cases.stats;
      return ai;
    }catch(err){
      const message=controller.signal.aborted?'응답 시간 초과':err instanceof SyntaxError?'AI 배열 형식 오류':
        /^(API 키 권한|호출 한도|선택 모델|Gemini HTTP|AI 응답|AI 배열|개인정보 보호)/.test(err?.message||'')?err.message:'연결 실패';
      W.LUNEA_AI_SPREAD_PREFLIGHT_ERROR={at:Date.now(),model,message};
      return null;
    }finally{clearTimeout(timer)}
  }

  function targetPrefixes(positions){
    const set=new Set();
    for(const x of plainPositions(positions)){
      const m=x.match(/^([^·:]{1,12}?)\s*[·:]\s*/);
      if(m&&!/^(?:축|선택|기준|공통|종합|결론)/.test(m[1].trim()))set.add(m[1].trim());
    }
    return [...set];
  }
  function keepsTargets(basePositions,aiPositions){
    const targets=targetPrefixes(basePositions);
    if(targets.length<2)return true;
    const ai=plainPositions(aiPositions);
    return targets.every(t=>ai.some(x=>x.startsWith(t)||x.includes(`${t} ·`)));
  }
  function readerVoice(text){
    return String(text||'')
      .replace(/질문자(?:님)?(에게|한테)/g,'나$1').replace(/질문자(?:님)?가/g,'내가').replace(/질문자(?:님)?는/g,'나는')
      .replace(/질문자(?:님)?를/g,'나를').replace(/질문자(?:님)?의/g,'나의').replace(/질문자(?:님)?와/g,'나와')
      .replace(/질문자(?:님)?도/g,'나도').replace(/질문자(?:님)?/g,'나')
      .replace(/\s*\((?:[^()]{0,24})\)\s*$/,'').replace(/\s{2,}/g,' ').trim();
  }
  function merge(baseline,ai){
    if(!ai)return baseline;
    const bp=normalizePositions(baseline?.positions||[]);
    const ap=normalizePositions((ai.positions||[]).map(readerVoice));
    const structural=isStructural(baseline);
    let keep=!!ai.keepBaseline;
    if(!bp.length)keep=false;
    if(!ap.length)keep=true;
    // Structural (multi-target) candidates: the AI may change the card count, but it must keep
    // every target the router found (e.g. "A ·" / "B ·" prefixes). Otherwise fall back to baseline.
    if(structural&&ap.length&&!keepsTargets(bp,ap))keep=true;
    if(!structural&&ap.length>=2&&Array.isArray(ai.requestedAxes)&&bp.length<ai.requestedAxes.length&&ap.length>=ai.requestedAxes.length)keep=false;
    const positions=keep?bp:ap;
    const out={
      ...(baseline||{}),
      spreadTitle:keep?String(baseline?.spreadTitle||ai.spreadTitle||'질문 맞춤 배열'):String(ai.spreadTitle||baseline?.spreadTitle||'질문 맞춤 배열'),
      designRationale:keep?String(baseline?.designRationale||'질문 구조 기반 설계'):String(ai.designRationale||'사례집 기반 질문 분류 후 설계'),
      layoutType:keep?String(baseline?.layoutType||'custom'):String(ai.layoutType||'casebook-preflight'),
      positions
    };
    out._luneaPreflight={
      version:2,
      category:activeCategory(),
      intentSummary:String(ai.intentSummary||''),
      primaryIntent:String(ai.primaryIntent||''),
      targetStructure:String(ai.targetStructure||''),
      requestedAxes:Array.isArray(ai.requestedAxes)?ai.requestedAxes.map(String):[],
      timeScope:String(ai.timeScope||'미지정'),
      usedBaseline:keep,
      casebookMatches:ai.__casebookMatches||[],
      learnedMatches:ai.__learnedMatches||[],
      casebookStats:ai.__casebookStats||{}
    };
    return out;
  }

  async function smartDesign(question,options={}){
    const q=String(question||'').trim();
    if(!q)return typeof baseDesign==='function'?baseDesign.call(this,q):null;
    let baseline=null,baseError=null;
    if(typeof baseDesign==='function'){
      try{baseline=await baseDesign.call(this,q,{localSeed:true})}catch(err){baseError=err;console.warn('[LUNEA Preflight V2] base spread failed; trying question segmentation',err)}
    }
    const segmented=detailedFallback(q,baseline,baseError?'base_error':'baseline_check');
    const plan=questionPlan(q);
    const editorBase=plan?{spreadTitle:plan.title,positions:plan.entries.map(e=>e.label),designRationale:[...plan.conditions,plan.intent].join(' · ')}:segmented||baseline||{spreadTitle:'질문 분해 맞춤 배열',designRationale:'fallback seed',layoutType:'question-segment-seed',positions:questionSegments(q).map((x,i)=>`${i+1}. ${x}`)};
    const ai=await askEditor(q,editorBase,options);
    let result=merge(editorBase,ai);
    if(!result||!Array.isArray(result.positions)||result.positions.length<2)result=detailedFallback(q,baseline,'ai_invalid');
    if(!result||!Array.isArray(result.positions)||result.positions.length<2){if(baseError)throw baseError;return baseline}
    if(!ai&&segmented)result=segmented;
    result=reconcilePlan(plan,editorBase,result,ai);
    if(!plan&&ai&&result?._luneaPreflight){
      const meta=result._luneaPreflight;
      const constraints=Array.isArray(ai.constraints)?ai.constraints.map(clean).filter(Boolean):[];
      meta.intentSummary=[meta.intentSummary,...constraints.filter(c=>!meta.intentSummary.includes(c))].filter(Boolean).join(' · ');
    }
    if(!ai&&result){
      const e=W.LUNEA_AI_SPREAD_PREFLIGHT_ERROR;
      const why=!localStorage.getItem('LUNEA_API_KEY')?'API Key 없음':(e?.message?String(e.message).slice(0,80):'응답 없음');
      result={...result,_luneaPreflight:{...(result._luneaPreflight||{}),aiUnavailable:why}};
    }
    W.LUNEA_AI_SPREAD_PREFLIGHT_LAST={question:q,baseline:safeBaseline(baseline),ai,result:safeBaseline(result)};
    return result;
  }

  function addStyles(){
    if($('luneaSpreadPreviewStyle'))return;
    const s=document.createElement('style'); s.id='luneaSpreadPreviewStyle';
    s.textContent=`
      #luneaSpreadPreviewOverlay{position:fixed;inset:0;z-index:420;display:none;align-items:center;justify-content:center;padding:12px;background:rgba(5,3,10,.94);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px)}
      #luneaSpreadPreviewOverlay.show{display:flex}
      #luneaSpreadPreviewModal{width:100%;max-width:440px;max-height:92dvh;overflow-y:auto;-webkit-overflow-scrolling:touch;border:1px solid rgba(197,178,250,.25);border-radius:24px;background:#140f21;padding:18px 14px calc(22px + env(safe-area-inset-bottom));box-shadow:0 24px 60px rgba(0,0,0,.72);position:relative}
      #luneaSpreadPreviewClose{position:absolute;right:13px;top:9px;border:0;background:none;color:var(--dim);font-size:24px;cursor:pointer}
      .lsp-kicker{font:700 9.5px 'Cinzel',serif;letter-spacing:1.4px;color:var(--moon);margin:2px 34px 5px 0}
      .lsp-title{margin:0 34px 12px 0;font:600 18px 'Noto Serif KR',serif}
      .lsp-intent{margin:0 0 12px;padding:10px 11px;border-radius:12px;background:rgba(157,228,193,.06);border:1px solid rgba(157,228,193,.16)}
      .lsp-intent b{display:block;margin-bottom:4px;color:#bfe7d2;font-size:10px}.lsp-intent div{font-size:11px;line-height:1.55;color:#ebe6f4}.lsp-intent small{display:block;margin-top:5px;color:var(--dim);font-size:9.5px;line-height:1.5}
      #luneaSpreadPreviewModal label{display:block;margin:9px 0 5px;font-size:11px;font-weight:700;color:#ddd5eb}
      #luneaSpreadPreviewPositions{min-height:210px;line-height:1.55;resize:vertical}.lsp-count{margin:5px 2px 10px;color:var(--gold);font-size:9.5px;font-weight:700}
      .lsp-actions{display:grid;grid-template-columns:1fr 1.25fr;gap:7px;margin-top:10px}.lsp-actions button{min-height:44px}.lsp-note{margin:9px 2px 0;color:var(--dim);font-size:9.5px;line-height:1.5}`;
    document.head.appendChild(s);
  }
  function ensurePreview(){
    let o=$('luneaSpreadPreviewOverlay'); if(o)return o;
    addStyles(); o=document.createElement('div'); o.id='luneaSpreadPreviewOverlay'; o.setAttribute('aria-hidden','true');
    o.__luneaLearningCapture=true;
    o.innerHTML=`<div id="luneaSpreadPreviewModal">
      <button type="button" id="luneaSpreadPreviewClose" aria-label="미리보기 닫기">×</button>
      <div class="lsp-kicker">LUNEA · CASEBOOK PREFLIGHT V2</div><h3 class="lsp-title">카드 뽑기 전 배열 확인</h3>
      <div class="lsp-intent"><b>AI가 이해한 질문의 핵심</b><div id="luneaSpreadPreviewIntent"></div><small id="luneaSpreadPreviewMeta"></small></div>
      <label for="luneaSpreadPreviewTitle">스프레드 이름</label><input id="luneaSpreadPreviewTitle">
      <label for="luneaSpreadPreviewPositions">카드 포지션 · 한 줄에 한 자리</label><textarea id="luneaSpreadPreviewPositions"></textarea>
      <div class="lsp-count" id="luneaSpreadPreviewCount"></div>
      <div class="lsp-actions"><button type="button" class="mini" id="luneaSpreadPreviewRegenerate">↻ 다른 배열</button><button type="button" class="primary" id="luneaSpreadPreviewConfirm">✦ 이 배열로 카드 뽑기</button></div>
      <div class="lsp-note">질문 원문은 바뀌지 않아. 포지션만 수정할 수 있고, 확정 전까지 RNG 카드는 생성되지 않아.</div>
    </div>`;
    document.body.appendChild(o); return o;
  }
  function textareaLines(){return String($('luneaSpreadPreviewPositions')?.value||'').split(/\n+/).map(stripNum).filter(Boolean).slice(0,20)}
  function updateCount(){const a=textareaLines(); if($('luneaSpreadPreviewCount'))$('luneaSpreadPreviewCount').textContent=`총 ${a.length}장 · 확정 전 카드 추출 없음`}
  function fill(sp){
    const m=sp?._luneaPreflight||{};
    $('luneaSpreadPreviewTitle').value=sp?.spreadTitle||'질문 맞춤 배열';
    $('luneaSpreadPreviewPositions').value=(sp?.positions||[]).map(stripNum).join('\n');
    $('luneaSpreadPreviewIntent').textContent=m.intentSummary||'LUNEA 기본 구조 분석 결과';
    const matched=Array.isArray(m.casebookMatches)?m.casebookMatches.length:0;
    const learned=Array.isArray(m.learnedMatches)?m.learnedMatches.length:0;
    const total=Number(m.casebookStats?.totalLearned||0);
    const max=Number(W.LUNEA_SPREAD_LEARNING_V1?.max||1000);
    const bits=[m.coverageRepair?'원문 기준 항목 보완':'',m.aiUnavailable?`AI 배열 미사용(${m.aiUnavailable}) · 기본 배열 표시 중`:'',m.targetStructure,m.primaryIntent,m.timeScope&&m.timeScope!=='미지정'?`기간: ${m.timeScope}`:'',learned?`내 교정 ${learned}개 반영`:'',total?`학습 누적 ${total}/${max}`:'',matched?`기본 사례 ${matched}개 참조`:''].filter(Boolean);
    $('luneaSpreadPreviewMeta').textContent=bits.join(' · '); updateCount();
  }
  function snapshot(sp){return{spreadTitle:clean(sp?.spreadTitle),positions:plainPositions(sp?.positions)}}
  function openPreview(question,initial){
    const o=ensurePreview(); let current=initial; let baseline=snapshot(initial); fill(current); o.classList.add('show'); o.setAttribute('aria-hidden','false'); document.body.classList.add('modal-open');
    return new Promise(resolve=>{
      let done=false;
      const finish=v=>{if(done)return;done=true;o.classList.remove('show');o.setAttribute('aria-hidden','true');document.body.classList.remove('modal-open');resolve(v)};
      $('luneaSpreadPreviewClose').onclick=()=>finish(null);
      o.onclick=e=>{if(e.target===o)finish(null)};
      $('luneaSpreadPreviewPositions').oninput=updateCount;
      $('luneaSpreadPreviewConfirm').onclick=()=>{
        const lines=textareaLines(); if(lines.length<2)return alert('카드 포지션을 최소 2개는 남겨줘.');
        const title=clean($('luneaSpreadPreviewTitle').value)||current?.spreadTitle||'질문 맞춤 배열';
        const numbered=lines.map((x,i)=>`${i+1}. ${x}`);
        const changed=title!==baseline.spreadTitle||!samePlainPositions(baseline.positions,lines);
        const pending=changed?{
          question,
          category:activeCategory(),
          originalSpread:{spreadTitle:baseline.spreadTitle,positions:baseline.positions},
          correctedSpread:{spreadTitle:title,positions:numbered},
          meta:current?._luneaPreflight||{}
        }:null;
        finish({...current,spreadTitle:title,positions:numbered,designRationale:String(current?.designRationale||'사례집 기반 AI 배열')+' · PRE-DRAW USER CONFIRMED',_luneaPendingCorrection:pending});
      };
      $('luneaSpreadPreviewRegenerate').onclick=async()=>{
        const b=$('luneaSpreadPreviewRegenerate'),c=$('luneaSpreadPreviewConfirm'),avoid=textareaLines();
        b.disabled=true;c.disabled=true;b.textContent='사례 다시 매칭 중…';
        try{current=await smartDesign(question,{regenerate:true,avoid});fill(current);baseline=snapshot(current)}
        catch(err){console.error('[LUNEA Preflight V2] regenerate failed',err);alert('다른 배열 생성에 실패했어. 현재 배열은 유지할게.')}
        finally{b.disabled=false;c.disabled=false;b.textContent='↻ 다른 배열'}
      };
    });
  }

  async function commitCorrectionAfterStart(confirmed){
    const pending=confirmed?._luneaPendingCorrection;
    if(!pending||typeof W.LUNEA_SPREAD_LEARNING_V1?.record!=='function')return;
    try{W.LUNEA_SPREAD_LEARNING_V1.record(pending)}
    catch(err){console.warn('[LUNEA Preflight V2] post-draw correction learning failed',err)}
  }

  function install(){
    if(installed)return true;
    const drawBtn=$('drawBtn');
    if(!drawBtn||typeof W.designSpread!=='function')return false;
    baseDesign=W.designSpread; W.designSpread=smartDesign; try{designSpread=smartDesign}catch{}
    baseDraw=drawBtn.onclick;
    drawBtn.onclick=async function(event){
      const s=getState();
      if(!s||s.__luneaManualMode||!s.isAi)return typeof baseDraw==='function'?baseDraw.call(this,event):undefined;
      const q=String($('question')?.value||'').trim(); if(!q){alert('질문 원문을 먼저 입력해줘.');$('question')?.focus();return}
      const label=$('drawLabel'); drawBtn.disabled=true; if(label)label.textContent='질문 사례 매칭 & 배열 검수 중…';
      try{
        const sp=await W.designSpread(q); if(!sp||!Array.isArray(sp.positions)||sp.positions.length<2)throw new Error('배열 결과가 비어 있음');
        const confirmed=await openPreview(q,sp); if(!confirmed)return;
        const start=W.startSpread||(typeof startSpread==='function'?startSpread:null); if(typeof start!=='function')throw new Error('카드 펼치기 함수를 찾지 못했어.');
        const started=start(q,confirmed.positions,confirmed.spreadTitle,confirmed.designRationale);
        if(started&&typeof started.then==='function')await started;
        await commitCorrectionAfterStart(confirmed);
      }catch(err){console.error('[LUNEA Preflight V2] custom spread failed',err);alert('맞춤 배열을 만드는 중 오류가 났어. 질문은 그대로 유지돼.')}
      finally{drawBtn.disabled=false;if(label)label.textContent='질문 분석 & 맞춤 배열 설계'}
    };
    ensurePreview(); installed=true;
    W.LUNEA_AI_SPREAD_PREFLIGHT={version:2,design:smartDesign,getLast:()=>W.LUNEA_AI_SPREAD_PREFLIGHT_LAST||null,casebook:()=>W.LUNEA_QUESTION_CASEBOOK_V1||null,segmentQuestion:questionSegments,fallbackSpread:detailedFallback};
    console.info('🧠 LUNEA AI Spread Preflight V2 installed · casebook-grounded semantic QA + pre-draw preview + post-draw learning commit');
    return true;
  }
  function boot(){let tries=0;const t=setInterval(()=>{tries++;if(install()||tries>120)clearInterval(t)},80);install()}
  if(document.readyState==='complete')setTimeout(boot,0);else W.addEventListener('load',boot,{once:true});
})();
