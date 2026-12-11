let printPreparing=null;
function closePrintPreview(){document.body.classList.remove('print-preview-open');const root=$('printPages');if(root){root.setAttribute('aria-hidden','true');root.removeAttribute('role');root.removeAttribute('aria-modal');}$('previewPrintBtn').focus();}
function buildPrintPages(){
  if(!state.items.length||(!$('orderToggle').checked&&!$('samplesToggle').checked)){document.body.classList.remove('has-print-layout');$('printPages')?.remove();return null;}
  const wasOpen=document.body.classList.contains('print-preview-open');document.body.classList.remove('print-preview-open');$('printPages')?.remove();
  const root=document.createElement('div');root.id='printPages';root.className='print-pages';root.setAttribute('aria-hidden','true');root.innerHTML='<div class="print-toolbar"><span>Предпросмотр печати · A4</span><div><button id="closePrintPreview" type="button">Закрыть</button><button id="printFromPreview" type="button">Печать / PDF</button></div></div>';document.body.append(root);
  const pages=[];let page,lastGroup=null;
  function newPage(){const el=document.createElement('section');el.className='print-page';el.setAttribute('aria-label',`Страница ${pages.length+1}`);const header=document.querySelector('#worksheet .paper-header').cloneNode(true);el.append(header);const body=document.createElement('div');body.className='print-page-body';const items=document.createElement('div');items.className='print-page-items';body.append(items);el.append(body);const footer=document.createElement('div');footer.className='print-page-footer';el.append(footer);root.append(el);page={el,body,items,footer};pages.push(page);lastGroup=null;return page;}
  function normalizeRow(row){
    row.querySelectorAll('.character-details').forEach(info=>info.remove());
    const sequence=row.querySelector('.stroke-sequence');if(sequence)sequence.style.setProperty('--stroke-columns',sequence.children.length);
    const block=row.querySelector('.practice-block');if(!block)return;
    const available=block.getBoundingClientRect().width,cellSize=18*96/25.4,gap=.5*96/25.4,columns=Math.max(1,Math.round((available+gap)/(cellSize+gap)));
    block.style.setProperty('--print-columns',columns);const sample=block.querySelector('.sample-line');if(sample?.firstElementChild){while(sample.children.length>columns)sample.lastElementChild.remove();while(sample.children.length<columns)sample.append(sample.firstElementChild.cloneNode(true));}
  }
  newPage();document.querySelectorAll('#worksheetRows .word-group').forEach(group=>{const heading=group.querySelector('.word-heading');group.querySelectorAll('.worksheet-row').forEach(source=>{
    let unit=document.createElement('div');unit.className='print-unit';const add=()=>{unit.replaceChildren();if(lastGroup!==group)unit.append(heading.cloneNode(true));const row=source.cloneNode(true);unit.append(row);page.items.append(unit);normalizeRow(row);};add();
    if(page.items.getBoundingClientRect().height>page.body.clientHeight-2&&page.items.children.length>1){unit.remove();newPage();add();}
    if(unit.getBoundingClientRect().height>page.body.clientHeight){unit.style.zoom=String((page.body.clientHeight-2)/unit.getBoundingClientRect().height);}
    lastGroup=group;
  });});
  pages.forEach((p,i)=>{p.footer.textContent=`${i+1} / ${pages.length}`;if(!$('samplesToggle').checked)return;
    const space=p.body.clientHeight-p.items.getBoundingClientRect().height-8;if(space<25)return;
    const rows=Math.max(1,Math.round(space/(18*96/25.4))),columns=Math.max(1,Math.round(p.body.clientWidth/(space/rows))),filler=document.createElement('div');filler.className='print-filler';filler.setAttribute('aria-label','Дополнительные клетки для письма');filler.style.height=`${space}px`;filler.style.gridTemplateColumns=`repeat(${columns},minmax(0,1fr))`;filler.style.gridTemplateRows=`repeat(${rows},minmax(0,1fr))`;filler.innerHTML=Array.from({length:rows*columns},()=>`<div class="cell ${$('gridSelect').value}"></div>`).join('');p.body.append(filler);
  });
  document.body.classList.add('has-print-layout');$('closePrintPreview').onclick=closePrintPreview;$('printFromPreview').onclick=()=>window.print();root.style.setProperty('--preview-scale',Math.min(1,(innerWidth-32)/(194*96/25.4)));
  if(wasOpen)openPrintPreview(root);return root;
}
function openPrintPreview(root){root.setAttribute('aria-hidden','false');root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','Предпросмотр печати');document.body.classList.add('print-preview-open');$('closePrintPreview').focus();}
async function preparePrint(){
  if(printPreparing)return printPreparing;
  printPreparing=(async()=>{clearTimeout(inputTimer);if(state.inputValue!==$('charsInput').value)update();await state.sheetReady;await document.fonts.ready;await Promise.all([...document.querySelectorAll('#worksheet img')].map(img=>img.decode?.().catch(()=>{})));return buildPrintPages();})();
  try{return await printPreparing;}finally{printPreparing=null;}
}
$('previewPrintBtn').onclick=async()=>{const button=$('previewPrintBtn');button.disabled=true;const original=button.textContent;button.textContent='Готовим страницы…';try{const root=await preparePrint();if(root)openPrintPreview(root);}catch{toast('Не удалось подготовить печать. Попробуйте ещё раз.');}finally{button.disabled=$('printBtn').disabled;button.textContent=original;}};
$('printBtn').onclick=async()=>{const button=$('printBtn');button.disabled=true;try{const root=await preparePrint();if(root)window.print();}catch{toast('Не удалось подготовить печать. Попробуйте ещё раз.');}finally{button.disabled=!state.items.length||(!$('orderToggle').checked&&!$('samplesToggle').checked);}};
window.addEventListener('beforeprint',()=>{if(!document.querySelector('#worksheetRows .row-content .hint'))buildPrintPages();});
document.addEventListener('keydown',event=>{if(!document.body.classList.contains('print-preview-open'))return;if(event.key==='Escape'){event.preventDefault();closePrintPreview();}if(event.key==='Tab'){const first=$('closePrintPreview'),last=$('printFromPreview');if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}}});
