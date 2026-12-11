let characterDictionaryPromise;
function characterDictionary(){return characterDictionaryPromise??=fetch('assets/character-dictionary.txt').then(r=>{if(!r.ok)throw Error();return r.text();}).then(text=>new Map(text.trim().split('\n').map(line=>{const d=JSON.parse(line);return [d.character,d];}))).catch(()=>new Map());}
const CHARACTER_HINTS={中:'Вертикальная линия проходит через середину 口 — наглядная идея «центра».',人:'Древняя форма изображала человека; современный знак сохранил очертания фигуры.',你:'Сочетает 亻 — компонент человека — и 尔, использовавшийся как местоимение.',好:'Сочетает 女 «женщина» и 子 «ребёнок»; это смысловое сочетание компонентов.',学:'Упрощённая форма 學. В современном знаке видны 子 «ребёнок» и верхние компоненты, связанные с местом учёбы.',文:'Древняя форма изображала узор на груди; отсюда связь с узором и письменностью.',日:'Древняя форма изображала солнце.',月:'Древняя форма изображала лунный серп.',木:'Древняя форма изображала дерево со стволом, ветвями и корнями.',山:'Контур восходит к изображению горных вершин.',水:'Древняя форма изображала поток воды между берегами.',火:'Древняя форма изображала языки пламени.'};
async function characterInfoHtml(char){
  if(STROKE_PRACTICE[char]){const type=STROKE_TYPES[STROKE_PRACTICE[char].type];return `<p class="character-details"><b>Черта:</b> ${esc(type.zh)} (${esc(type.pinyin)}) — ${esc(type.ru)}. Это элемент письма, а не самостоятельный иероглиф.</p>`;}
  const dict=await characterDictionary(),d=dict.get(char);if(!d)return '<p class="character-details">Ключ и происхождение: сведения в словаре пока отсутствуют.</p>';
  const et=d.etymology,type={pictophonetic:'Фоноидеограмма (形声字)',pictographic:'Пиктограмма (象形字)',ideographic:'Идеограмма — смысловое образование'}[et?.type]||'В словаре не указан';
  let explanation=CHARACTER_HINTS[char];
  if(!explanation&&et?.type==='pictophonetic'){const parts=[];if(et.semantic)parts.push(`Компонент ${et.semantic} связан со значением`);if(et.phonetic)parts.push(`${parts.length?'компонент':'Компонент'} ${et.phonetic} подсказывает историческое произношение`);explanation=parts.length?parts.join(', ')+'.':'Сочетает смысловой и фонетический компоненты; современное чтение может отличаться от исторического.';}
  if(!explanation&&et?.type==='pictographic')explanation='Рисуночное происхождение: древняя форма изображала предмет или явление.';
  if(!explanation&&et?.type==='ideographic')explanation='Значение передаётся расположением элементов или сочетанием смысловых компонентов.';
  if(!explanation)explanation='Подробное происхождение не описано. Ключ служит для поиска знака в словаре.';
  const composition=d.decomposition&&!d.decomposition.includes('？')?` <span>Состав: ${esc(d.decomposition)}.</span>`:'';
  return `<p class="character-details"><span><b>Ключ:</b> <span lang="zh">${esc(d.radical||'—')}</span>.</span> <span><b>Тип:</b> ${esc(type)}.</span> <span>${esc(explanation)}</span>${composition}</p>`;
}
