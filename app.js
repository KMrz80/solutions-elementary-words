'use strict';
const state = {source:'book', set:'book-1f', direction:'en', mode:'cards', index:0, order:[], revealed:false, answered:false, score:0, options:[], search:''};
const SOURCE_TITLES = {book:'Учебник', notebook:'Тетрадь'};
const $ = id => document.getElementById(id);
const shuffle = values => {const a=[...values]; for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a;};
const escapeHTML = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function words(){return WORD_SETS.filter(s=>s.source===state.source&&s.id===state.set).flatMap(s=>s.words.map(([en,ru])=>({en,ru,source:`${SOURCE_TITLES[s.source]} · ${s.title}`})));}
function question(word){return state.direction==='en'?word.en:word.ru;}
function answer(word){return state.direction==='en'?word.ru:word.en;}
function reset(){state.order=shuffle(words());state.index=0;state.revealed=false;state.answered=false;state.score=0;state.options=[];render();}
function topControls(){
  $('sources').innerHTML=Object.entries(SOURCE_TITLES).map(([id,label])=>`<button class="pill ${state.source===id?'active':''}" data-source="${id}" aria-pressed="${state.source===id}">${escapeHTML(label)}</button>`).join('');
  $('sets').innerHTML=WORD_SETS.filter(s=>s.source===state.source).map(({id,title})=>`<button class="pill ${state.set===id?'active':''}" data-set="${id}" aria-pressed="${state.set===id}">${escapeHTML(title)}</button>`).join('');
  $('directions').innerHTML=[['en','EN → RU'],['ru','RU → EN']].map(([id,label])=>`<button class="pill ${state.direction===id?'active':''}" data-direction="${id}" aria-pressed="${state.direction===id}">${label}</button>`).join('');
  $('modes').innerHTML=[['cards','Карточки'],['quiz','Выбор ответа'],['type','Написать'],['list','Все слова']].map(([id,label])=>`<button class="mode ${state.mode===id?'active':''}" data-mode="${id}" aria-pressed="${state.mode===id}">${label}</button>`).join('');
}
function next(){state.index++;state.revealed=false;state.answered=false;state.options=[];render();}
function speak(text){if('speechSynthesis' in window){const u=new SpeechSynthesisUtterance(text);u.lang='en-GB';speechSynthesis.cancel();speechSynthesis.speak(u);}}
function render(){
  topControls(); const panel=$('panel'),foot=$('foot');
  if(state.mode==='list'){
    const filtered=words().filter(w=>(w.en+' '+w.ru).toLowerCase().includes(state.search.toLowerCase().trim()));
    panel.innerHTML=`<div class="list-head"><div><div class="eyebrow">Словарь</div><strong>Все слова в выбранном наборе</strong></div><input class="search" id="search" placeholder="Найти слово" aria-label="Найти слово" value="${escapeHTML(state.search)}"></div><div class="wordlist">${filtered.map(w=>`<div class="row"><b>${escapeHTML(w.en)}</b><span>${escapeHTML(w.ru)}</span></div>`).join('')}</div>${filtered.length?'':'<p class="empty">Ничего не найдено.</p>'}`;
    $('search').addEventListener('input',e=>{const pos=e.target.selectionStart;state.search=e.target.value;render();$('search').focus();$('search').setSelectionRange(pos,pos);});
    foot.innerHTML=`<span>Найдено: ${filtered.length} из ${words().length}</span>`;return;
  }
  if(state.index>=state.order.length){
    panel.innerHTML=`<div class="word-area"><div class="eyebrow">Отличная работа!</div><div class="word">Раунд завершён ✨</div><p>${state.mode==='cards'?`Ты посмотрела ${state.order.length} слов.`:`Правильных ответов: ${state.score} из ${state.order.length}.`}</p><button class="btn primary" id="restart">Начать ещё раз</button></div>`;
    foot.innerHTML='<span>Все слова пройдены</span><div class="progress"><span style="width:100%"></span></div>'; $('restart').onclick=reset;return;
  }
  const w=state.order[state.index], enShown=state.direction==='en';
  let inner=`<div class="panelhead"><span>${escapeHTML(w.source)}</span><span>${state.index+1} / ${state.order.length}</span></div><div class="word-area"><div class="hint">${enShown?'Переведи на русский':'Переведи на английский'}</div><div class="word">${escapeHTML(question(w))}</div>${enShown?'<button class="sound" id="speak">🔊 Послушать</button>':''}`;
  if(state.mode==='cards'){
    inner+=`<div class="translation ${state.revealed?'':'placeholder'}">${state.revealed?escapeHTML(answer(w)):'Вспомни перевод и проверь себя'}</div><div class="actions"><button class="btn ${state.revealed?'':'primary'}" id="reveal">${state.revealed?'Скрыть перевод':'Показать перевод'}</button><button class="btn ${state.revealed?'primary':''}" id="next">Дальше</button></div>`;
  } else if(state.mode==='quiz'){
    if(!state.options.length){const others=shuffle(words().filter(x=>answer(x)!==answer(w)));state.options=shuffle([answer(w),...others.slice(0,3).map(answer)]);}
    inner+=`</div><div class="choices">${state.options.map((v,i)=>`<button class="choice" data-option="${i}">${escapeHTML(v)}</button>`).join('')}</div><p class="feedback" id="feedback" aria-live="polite"></p><div class="actions" id="after"></div><div>`;
  } else {
    inner+=`<p>${enShown?'Напиши перевод по-русски':'Напиши перевод по-английски'}</p><form class="answerform" id="answerform"><input id="typed" autocomplete="off" aria-label="Твой перевод" placeholder="Твой ответ"><button class="btn primary" type="submit">Проверить</button></form><p class="feedback" id="feedback" aria-live="polite"></p><div class="actions" id="after"></div>`;
  }
  panel.innerHTML=inner+'</div>';foot.innerHTML=`<span>Пройдено ${state.index} из ${state.order.length}</span><div class="progress" aria-label="Прогресс"><span style="width:${100*state.index/state.order.length}%"></span></div><button class="sound" id="reshuffle">Начать заново</button>`;
  if($('speak'))$('speak').onclick=()=>speak(w.en);
  $('reshuffle').onclick=reset;
  if(state.mode==='cards'){$('reveal').onclick=()=>{state.revealed=!state.revealed;render();};$('next').onclick=next;}
  if(state.mode==='quiz')panel.querySelectorAll('[data-option]').forEach(b=>b.onclick=()=>{
    if(state.answered)return;state.answered=true;const selected=state.options[Number(b.dataset.option)],correct=selected===answer(w);if(correct)state.score++;
    panel.querySelectorAll('[data-option]').forEach(el=>{el.disabled=true;if(state.options[Number(el.dataset.option)]===answer(w))el.classList.add('correct');});if(!correct)b.classList.add('wrong');
    showFeedback(correct,w);
  });
  if(state.mode==='type')$('answerform').onsubmit=e=>{e.preventDefault();if(state.answered)return;const input=$('typed');if(!input.value.trim())return;state.answered=true;const normalize=x=>x.toLocaleLowerCase('ru').trim().replace(/ё/g,'е').replace(/\s+/g,' ');const acceptable=answer(w).split(',').map(normalize);const correct=acceptable.includes(normalize(input.value));if(correct)state.score++;input.disabled=true;e.submitter.disabled=true;showFeedback(correct,w);};
}
function showFeedback(correct,w){const el=$('feedback');el.className='feedback '+(correct?'good':'bad');el.textContent=correct?'Верно! ✨':`Правильный ответ: ${answer(w)}`;$('after').innerHTML='<button class="btn primary" id="next">Дальше</button>';$('next').onclick=next;}
document.addEventListener('click',e=>{const source=e.target.closest('[data-source]'),set=e.target.closest('[data-set]'),dir=e.target.closest('[data-direction]'),mode=e.target.closest('[data-mode]');if(source){state.source=source.dataset.source;state.set=WORD_SETS.find(s=>s.source===state.source)?.id;state.search='';reset();}if(set){state.set=set.dataset.set;state.search='';reset();}if(dir){state.direction=dir.dataset.direction;reset();}if(mode){state.mode=mode.dataset.mode;state.search='';reset();}});
reset();
