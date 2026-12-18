'use strict';
const state = {source:'book', set:'book-1f', direction:'en', mode:'cards', index:0, order:[], revealed:false, answered:false, score:0, options:[], search:'', records:new Map(), optionsByIndex:new Map(), mistakes:new Set(), review:[]};
const SOURCE_TITLES = {book:'Учебник', notebook:'Тетрадь'};
const $ = id => document.getElementById(id);
const shuffle = values => {const a=[...values]; for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a;};
const escapeHTML = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let savedHard={};
try{savedHard=JSON.parse(localStorage.getItem('solutionsElementaryHard')||'{}');if(!savedHard||Array.isArray(savedHard)||typeof savedHard!=='object')savedHard={};}catch(_) {savedHard={};}
function hardSet(){const value=savedHard[state.set];return new Set(Array.isArray(value)?value:[]);}
function markHard(w,isHard){const set=hardSet();if(isHard)set.add(w.en);else set.delete(w.en);savedHard[state.set]=[...set];try{localStorage.setItem('solutionsElementaryHard',JSON.stringify(savedHard));}catch(_) {}}
function words(){return WORD_SETS.filter(s=>s.source===state.source&&s.id===state.set).flatMap(s=>s.words.map(([en,ru])=>({en,ru,source:`${SOURCE_TITLES[s.source]} · ${s.title}`})));}
function question(word){return state.direction==='en'?word.en:word.ru;}
function answer(word){return state.direction==='en'?word.ru:word.en;}
function reset(custom){state.order=shuffle(Array.isArray(custom)?custom:words());state.index=0;state.revealed=false;state.answered=false;state.score=0;state.options=[];state.records=new Map();state.optionsByIndex=new Map();state.mistakes=new Set();state.review=[];render();}
function topControls(){
  $('sources').innerHTML=Object.entries(SOURCE_TITLES).map(([id,label])=>`<button class="pill ${state.source===id?'active':''}" data-source="${id}" aria-pressed="${state.source===id}">${escapeHTML(label)}</button>`).join('');
  $('sets').innerHTML=WORD_SETS.filter(s=>s.source===state.source).map(({id,title})=>`<button class="pill ${state.set===id?'active':''}" data-set="${id}" aria-pressed="${state.set===id}">${escapeHTML(title)}</button>`).join('');
  $('directions').innerHTML=[['en','EN → RU'],['ru','RU → EN']].map(([id,label])=>`<button class="pill ${state.direction===id?'active':''}" data-direction="${id}" aria-pressed="${state.direction===id}">${label}</button>`).join('');
  $('modes').innerHTML=[['cards','Карточки'],['quiz','Выбор ответа'],['type','Написать'],['list','Все слова']].map(([id,label])=>`<button class="mode ${state.mode===id?'active':''}" data-mode="${id}" aria-pressed="${state.mode===id}">${label}</button>`).join('');
}
function next(){state.index++;state.revealed=false;state.answered=false;state.options=[];render();}
function previous(){if(state.index>0)state.index--;state.revealed=false;state.answered=false;state.options=[];render();}
function speak(text){if('speechSynthesis' in window){const u=new SpeechSynthesisUtterance(text);u.lang='en-GB';speechSynthesis.cancel();speechSynthesis.speak(u);}}
function render(){
  topControls();const panel=$('panel'),foot=$('foot');
  if(state.mode==='list'){
    const filtered=words().filter(w=>(w.en+' '+w.ru).toLowerCase().includes(state.search.toLowerCase().trim()));
    panel.innerHTML=`<div class="list-head"><div><div class="eyebrow">Словарь</div><strong>Все слова в выбранном наборе</strong></div><input class="search" id="search" placeholder="Найти слово" aria-label="Найти слово" value="${escapeHTML(state.search)}"></div><div class="wordlist">${filtered.map(w=>`<div class="row"><b>${escapeHTML(w.en)}</b><span>${escapeHTML(w.ru)}</span></div>`).join('')}</div>${filtered.length?'':'<p class="empty">Ничего не найдено.</p>'}`;
    $('search').addEventListener('input',e=>{const pos=e.target.selectionStart;state.search=e.target.value;render();$('search').focus();$('search').setSelectionRange(pos,pos);});
    foot.innerHTML=`<span>Найдено: ${filtered.length} из ${words().length}</span>`;return;
  }
  if(state.index>=state.order.length){
    const hard=hardSet();state.review=state.order.filter(w=>state.mistakes.has(w.en)||hard.has(w.en));
    panel.innerHTML=`<div class="word-area"><div class="eyebrow">Отличная работа!</div><div class="word">Раунд завершён ✨</div><p>${state.mode==='cards'?`Ты посмотрела ${state.order.length} слов.`:`Правильных ответов: ${state.score} из ${state.order.length}.`}</p>${state.review.length?`<p>Слов, которые стоит повторить: <b>${state.review.length}</b>.</p><button class="btn primary" id="repeat-hard">Повторить трудные слова</button> `:''}<button class="btn" id="restart">Начать ещё раз</button></div>`;
    foot.innerHTML='<span>Все слова пройдены</span><div class="progress"><span style="width:100%"></span></div>';$('restart').onclick=()=>reset();if($('repeat-hard'))$('repeat-hard').onclick=()=>reset(state.review);return;
  }
  const w=state.order[state.index],enShown=state.direction==='en',saved=state.records.get(state.index);
  let inner=`<div class="panelhead"><span>${escapeHTML(w.source)}</span><span>${state.index+1} / ${state.order.length}</span></div><div class="word-area"><div class="hint">${enShown?'Переведи на русский':'Переведи на английский'}</div><div class="word">${escapeHTML(question(w))}</div>${enShown?'<button class="sound" id="speak">🔊 Послушать</button>':''}`;
  if(state.mode==='cards'){
    inner+=`<div class="translation ${state.revealed?'':'placeholder'}">${state.revealed?escapeHTML(answer(w)):'Вспомни перевод и проверь себя'}</div><div class="actions"><button class="btn" id="previous" ${state.index===0?'disabled':''}>← Назад</button><button class="btn ${state.revealed?'':'primary'}" id="reveal">${state.revealed?'Скрыть перевод':'Показать перевод'}</button><button class="btn" id="learning">Ещё учу</button><button class="btn" id="known">Знаю ✓</button><button class="btn ${state.revealed?'primary':''}" id="next">Дальше →</button></div>`;
  }else if(state.mode==='quiz'){
    if(!state.optionsByIndex.has(state.index)){const alternatives=shuffle([...new Set(words().map(answer).filter(v=>v!==answer(w)))]);state.optionsByIndex.set(state.index,shuffle([answer(w),...alternatives.slice(0,3)]));}state.options=state.optionsByIndex.get(state.index);
    inner+=`</div><div class="choices">${state.options.map((v,i)=>`<button class="choice" data-option="${i}">${escapeHTML(v)}</button>`).join('')}</div><p class="feedback" id="feedback" aria-live="polite"></p><div class="actions" id="after"><button class="btn" id="previous" ${state.index===0?'disabled':''}>← Назад</button><button class="btn primary" id="next" disabled>Дальше →</button></div><div>`;
  }else{
    inner+=`<p>${enShown?'Напиши перевод по-русски':'Напиши перевод по-английски'}</p><form class="answerform" id="answerform"><input id="typed" autocomplete="off" aria-label="Твой перевод" placeholder="Твой ответ"><button class="btn primary" id="check" type="submit">Проверить</button></form><p class="feedback" id="feedback" aria-live="polite"></p><div class="actions" id="after"><button class="btn" id="previous" ${state.index===0?'disabled':''}>← Назад</button><button class="btn primary" id="next" disabled>Дальше →</button></div>`;
  }
  panel.innerHTML=inner+'</div>';foot.innerHTML=`<span>Пройдено ${state.index} из ${state.order.length}</span><div class="progress" aria-label="Прогресс"><span style="width:${100*state.index/state.order.length}%"></span></div><button class="sound" id="reshuffle">Начать заново</button>`;
  if($('speak'))$('speak').onclick=()=>speak(w.en);$('reshuffle').onclick=()=>reset();$('previous').onclick=previous;$('next').onclick=next;
  if(state.mode==='cards'){$('reveal').onclick=()=>{state.revealed=!state.revealed;render();};$('learning').onclick=()=>{markHard(w,true);state.mistakes.add(w.en);next();};$('known').onclick=()=>{markHard(w,false);state.mistakes.delete(w.en);next();};return;}
  function showFeedback(record){const el=$('feedback');el.className='feedback '+(record.correct?'good':'bad');el.textContent=record.correct?'Верно! ✨':`Правильный ответ: ${answer(w)}`;$('next').disabled=false;}
  function recordAnswer(correct,value){state.answered=true;state.records.set(state.index,{correct,value});state.score=[...state.records.values()].filter(r=>r.correct).length;if(!correct){state.mistakes.add(w.en);markHard(w,true);}else if(!state.mistakes.has(w.en))markHard(w,false);}
  if(state.mode==='quiz'){
    function showChoice(record){panel.querySelectorAll('[data-option]').forEach(el=>{const value=state.options[Number(el.dataset.option)];el.disabled=true;if(value===answer(w))el.classList.add('correct');if(!record.correct&&value===record.value)el.classList.add('wrong');});showFeedback(record);}
    if(saved){state.answered=true;showChoice(saved);}
    panel.querySelectorAll('[data-option]').forEach(b=>b.onclick=()=>{if(state.answered)return;const selected=state.options[Number(b.dataset.option)],correct=selected===answer(w);recordAnswer(correct,selected);showChoice(state.records.get(state.index));});
  }else{
    function showTyped(record){$('typed').value=record.value;$('typed').disabled=true;$('check').disabled=true;showFeedback(record);}
    if(saved){state.answered=true;showTyped(saved);}
    $('answerform').onsubmit=e=>{e.preventDefault();if(state.answered)return;const input=$('typed');if(!input.value.trim())return;const normalize=x=>x.toLocaleLowerCase('ru').trim().replace(/ё/g,'е').replace(/\s+/g,' ');const acceptable=answer(w).split(',').map(normalize),correct=acceptable.includes(normalize(input.value));recordAnswer(correct,input.value);showTyped(state.records.get(state.index));};
  }
}
document.addEventListener('click',e=>{const source=e.target.closest('[data-source]'),set=e.target.closest('[data-set]'),dir=e.target.closest('[data-direction]'),mode=e.target.closest('[data-mode]');if(source){state.source=source.dataset.source;state.set=WORD_SETS.find(s=>s.source===state.source)?.id;state.search='';reset();}if(set){state.set=set.dataset.set;state.search='';reset();}if(dir){state.direction=dir.dataset.direction;reset();}if(mode){state.mode=mode.dataset.mode;state.search='';reset();}});
reset();
