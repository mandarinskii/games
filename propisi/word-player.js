class WordPlayer {
  constructor(){this.version=0;this.cursor=0;this.fraction=0;this.playing=false;this.sequence=[];this.frames=[];this.entry=null;this.drawn=-1;this.view='animation';}
  setView(view){
    this.stop();this.view=view;document.querySelector('.preview-panel').classList.toggle('numbered-view',view==='numbered');
    document.querySelectorAll('[data-player-view]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.playerView===view)));
    if(this.entry){this.render();this.labels();if(view==='animation'&&this.sequence.length)this.play();}
  }
  stop(reset=false){cancelAnimationFrame(this.raf);this.playing=false;if(reset){this.cursor=0;this.fraction=0;}document.getElementById('playBtn').textContent=this.fraction>0?'Продолжить':'Проиграть';}
  async setEntry(entry){
    this.stop(true);const version=++this.version;this.entry=entry;this.frames=[];this.sequence=[];
    const empty=!entry;['playBtn','prevBtn','nextBtn','resetBtn'].forEach(id=>document.getElementById(id).disabled=empty);
    document.getElementById('selectedChar').textContent=entry?.word||'';document.getElementById('selectedPinyin').textContent=entry?.pins.join(' ')||'';document.getElementById('selectedTranslation').textContent=entry?meaning(entry.word):'';
    document.getElementById('strokeNamePanel').hidden=empty||!document.getElementById('strokeNamesToggle').checked;
    document.getElementById('stage').className='word-stage';document.getElementById('progressBar').style.width='0%';
    if(empty){document.getElementById('loading').classList.add('hidden');document.getElementById('stage').innerHTML='<p class="player-empty">Введите иероглиф или слово</p>';document.getElementById('stepText').textContent='Порядок написания';document.getElementById('statusText').textContent='Анимация начнётся после ввода';return;}
    const frames=new Array([...entry.word].length).fill(null);this.frames=frames;this.render();document.getElementById('loading').classList.remove('hidden');
    let next=0;const chars=[...entry.word];await Promise.all(Array.from({length:Math.min(6,chars.length)},async()=>{while(next<chars.length&&version===this.version){const i=next++;try{frames[i]=await load(chars[i]);}catch{frames[i]=null;}}}));
    if(version!==this.version)return;
    this.frames.forEach((data,charIndex)=>data?.strokes.forEach((_,i)=>this.sequence.push({charIndex,step:i+1})));
    document.getElementById('loading').classList.add('hidden');this.render();this.labels();if(this.sequence.length&&this.view==='animation')this.play();else if(!this.sequence.length)document.getElementById('statusText').textContent='Для этих знаков пока нет данных порядка черт';
  }
  current(){return this.sequence[this.cursor];}
  render(){
    const stage=document.getElementById('stage'),chars=[...this.entry.word],current=this.current(),numbered=this.view==='numbered';stage.classList.toggle('numbered-stage',numbered);stage.style.setProperty('--word-columns',Math.min(numbered?2:4,chars.length));
    stage.innerHTML=chars.map((char,i)=>{const data=this.frames[i];const active=current?.charIndex===i,count=current?(i<current.charIndex?data?.strokes.length||0:active?current.step:0):0;
      return `<button type="button" class="word-character ${active?'is-current':''}" data-character="${i}" aria-label="${esc(char)}, ${esc(this.entry.pins[i])}"><span class="word-cell grid-stage ${document.getElementById('gridSelect').value}">${data?(numbered?numberedCharacterSvg(data,active?current.step:0,char):svg(data,count,{faint:true,accent:active,progress:active?this.fraction:1,label:char})):`<span class="word-fallback">${char}</span>`}</span><span class="word-pin" lang="zh-Latn">${esc(this.entry.pins[i])}</span></button>`;}).join('');
    stage.querySelectorAll('[data-character]').forEach(button=>button.onclick=event=>{const marker=event.target.closest('[data-stroke]'),step=marker?Number(marker.dataset.stroke):1,cursor=this.sequence.findIndex(s=>s.charIndex===Number(button.dataset.character)&&s.step===step);if(cursor<0)return;this.stop(true);this.cursor=cursor;this.fraction=0;this.render();this.labels();if(!numbered)this.play();});this.drawn=this.cursor;
  }
  labels(){
    if(!this.entry)return;const current=this.current();if(!current)return;const data=this.frames[current.charIndex];
    document.getElementById('selectedTranslation').textContent=meaning(this.entry.word);
    document.getElementById('stepText').textContent=`Иероглиф ${current.charIndex+1} из ${this.frames.length} · черта ${current.step} из ${data.strokes.length}`;
    document.getElementById('statusText').textContent=this.view==='numbered'?'Цифры показывают начало и порядок черт. Нажмите номер или используйте − / +.':this.playing?'Следите за движением оранжевой черты':'Можно выбрать любой знак в слове';this.names();
  }
  async names(){
    const panel=document.getElementById('strokeNamePanel');panel.hidden=!this.entry||!document.getElementById('strokeNamesToggle').checked;if(panel.hidden)return;
    const version=this.version,cursor=this.cursor,current=this.current();if(!current)return;const data=this.frames[current.charIndex],char=[...this.entry.word][current.charIndex],dict=await orders();if(version!==this.version||cursor!==this.cursor)return;
    const seq=dict[char],type=data.strokeType?STROKE_TYPES[data.strokeType]:seq?.length===data.strokes.length?STROKE_TYPES[seq[current.step-1]]:null;
    document.getElementById('strokeNameZh').textContent=type?.zh||'—';document.getElementById('strokeNamePinyin').textContent=type?.pinyin||'';document.getElementById('strokeNameRu').textContent=type?.ru||'Для этой черты название пока не найдено.';
  }
  play(){
    if(this.view==='numbered')return;
    if(this.playing){this.stop();this.labels();return;}if(!this.sequence.length)return;
    if(this.fraction>=1){this.cursor=0;this.fraction=0;}this.playing=true;this.started=performance.now()-this.fraction*Number(document.getElementById('speedSelect').value);this.drawn=-1;document.getElementById('playBtn').textContent='Пауза';this.raf=requestAnimationFrame(now=>this.tick(now));
  }
  tick(now){
    if(!this.playing)return;const duration=Number(document.getElementById('speedSelect').value),advance=Math.floor((now-this.started)/duration);
    if(advance){if(!document.getElementById('loopToggle').checked&&this.cursor+advance>=this.sequence.length){this.cursor=this.sequence.length-1;this.fraction=1;this.stop();this.render();this.labels();return;}this.cursor=(this.cursor+advance)%this.sequence.length;this.started+=advance*duration;}
    this.fraction=Math.max(0,Math.min(1,(now-this.started)/duration));if(this.drawn!==this.cursor){this.render();this.labels();}
    document.getElementById('stage').querySelector('.animated-ink')?.setAttribute('stroke-dashoffset',String(1-this.fraction));document.getElementById('progressBar').style.width=`${(this.cursor+this.fraction)/this.sequence.length*100}%`;this.raf=requestAnimationFrame(t=>this.tick(t));
  }
  step(delta){if(!this.sequence.length)return;this.stop();this.cursor=Math.max(0,Math.min(this.sequence.length-1,this.cursor+delta));this.fraction=1;this.render();this.labels();}
  reset(){this.stop(true);if(this.entry){this.render();this.labels();}}
  speed(){if(this.playing)this.started=performance.now()-this.fraction*Number(document.getElementById('speedSelect').value);}
}

function numberedCharacterSvg(data,selected,label){
  // Stroke medians follow writing direction: the first point is the stroke start.
  const transform=data.transform||'translate(0 900) scale(1 -1)',values=transform.match(/-?\d+(?:\.\d+)?/g).map(Number),[tx,ty,sx,sy]=values;
  const placed=[];
  const markers=data.strokes.map((_,i)=>{
    const start=data.medians?.[i]?.[0];if(!start)return '';
    const anchor={x:tx+start[0]*sx,y:ty+start[1]*sy};let best=null;
    for(let ring=0;ring<=4;ring++)for(let direction=0;direction<(ring?12:1);direction++){
      const angle=direction*Math.PI/6,offset=ring*44;
      const x=Math.max(48,Math.min(976,anchor.x-22+Math.cos(angle)*offset)),y=Math.max(48,Math.min(976,anchor.y-34+Math.sin(angle)*offset));
      const overlap=placed.reduce((sum,p)=>sum+Math.max(0,96-Math.hypot(p.x-x,p.y-y))**2,0),score=overlap*50+Math.hypot(x-anchor.x,y-anchor.y);
      if(!best||score<best.score)best={x,y,score};
    }
    placed.push(best);const active=selected===i+1;
    return `<g class="stroke-marker ${active?'is-selected':''}" data-stroke="${i+1}"><title>Черта ${i+1}</title><line x1="${anchor.x}" y1="${anchor.y}" x2="${best.x}" y2="${best.y}"/><circle cx="${best.x}" cy="${best.y}" r="42"/><text x="${best.x}" y="${best.y}" dy=".35em">${i+1}</text></g>`;
  }).join('');
  return `<svg viewBox="0 0 1024 1024" role="img" aria-label="${esc(label)}, номера черт от 1 до ${data.strokes.length}"><g transform="${transform}">${data.strokes.map((d,i)=>`<path d="${d}" fill="${i+1===selected?'var(--stroke-accent)':'var(--ink)'}"/>`).join('')}</g>${markers}</svg>`;
}
