const url = window.MASTER_URL;
const sections = {cat:'Меню и цены',works:'Работы (галерея)',fills:'Начинки и подбор',reviews:'Отзывы',faq:'Частые вопросы',what:'Список «Что заказать»',texts:'Тексты страницы',photos:'Фотографии страницы',contacts:'Телефоны и ссылки',theme:'Цвет сайта'};
const fields = {
  cat:[['t','Название'],['tab','Раздел',{cake:'Торты',mini:'Бенто и капкейки',roll:'Рулеты, зефир, букеты',ny:'Новый год (блок вверху)'}],['p','Цена (пусто: «цена по весу»)'],['w','Вес или пометка'],['d','Описание','long'],['img','Фото','image'],['what','Что подставить в заявку','what'],['fill','Начинка в заявке','fill']],
  works:[['n','Подпись'],['g','Повод','multi',{kid:'Детские',adult:'Взрослые',classic:'Ягоды и классика',holiday:'К праздникам',corp:'Для компаний'}],['img','Фото работы','image']],
  fills:[['n','Название'],['d','Состав','long'],['base','Бисквит',{light:'Светлый',choco:'Шоколадный'}],['fruit','Ягоды и фрукты','multi',{none:'Без ягод',malina:'Малина',klubnika:'Клубника',vishnya:'Вишня',tropic:'Манго, маракуйя',citrus:'Лимон, лайм'}],['feel','Вкус',{mousse:'Лёгкий, муссовый',cream:'Сливочный',rich:'Насыщенный шоколадный'}],['img','Фото разреза (не обязательно)','optional-image']],
  reviews:[['n','Имя'],['quote','Отзыв','long'],['from','Откуда отзыв']],
  faq:[['q','Вопрос'],['a','Ответ','long']],
  what:[['n','Пункт списка']]
};
const contactNames = {tel1:'Основной телефон',tel2:'Второй телефон',max:'Ссылка MAX',vkme:'Сообщения ВКонтакте',vk:'Группа ВКонтакте',map:'Яндекс Карты'};
const dialog = document.createElement('dialog');
dialog.className = 'master-dialog';
dialog.setAttribute('aria-labelledby','master-title');
document.body.append(dialog);
const draftKey = 'hochu-tortik-editor-v1';
const authKey = draftKey + '-session';
let state, files, dirty, token, busy = false;
function el(tag, text, attrs={}) {
  const node=document.createElement(tag);
  if(text!==undefined) node.textContent=text;
  for(const [k,v] of Object.entries(attrs)) node.setAttribute(k,v);
  return node;
}
function button(label, fn, primary=false) {
  const b=el('button',label,{type:'button'});
  if(primary) b.className='primary';
  b.onclick=fn;
  return b;
}
function page(title,back) {
  const header=el('header');
  if(back) header.append(button('Назад',back));
  header.append(el('h2',title,{id:'master-title'}),button('Закрыть',()=>dialog.close()));
  const body=el('div',undefined,{class:'master-body'});
  dialog.replaceChildren(header,body);
  if(!dialog.open) dialog.showModal();
  dialog.scrollTop=0;
  return body;
}
async function api(payload) {
  const res=await fetch(url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(payload),signal:AbortSignal.timeout(110000)});
  if(!res.ok) throw Error('Связь с сервером прервалась.');
  return await res.json();
}
function dbWrite(value) {
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open(draftKey,1);
    req.onupgradeneeded=()=>req.result.createObjectStore('editor');
    req.onerror=()=>reject(req.error);
    req.onsuccess=()=>{
      const db=req.result;
      const tx=db.transaction('editor',value===undefined?'readonly':'readwrite'), store=tx.objectStore('editor');
      const action=value===undefined?store.get('draft'):value===null?store.delete('draft'):store.put(value,'draft');
      tx.oncomplete=()=>{db.close();resolve(action.result)};
      tx.onabort=()=>{db.close();reject(tx.error)};
    };
  });
}
async function enter() {
  const draft=await dbWrite();
  state=draft?.state || structuredClone(window.SITE_DATA);
  files=draft?.files || {};
  dirty=Boolean(draft);
  menu();
}
async function login() {
  const body=page('Вход для мастера');
  const form=el('form'), label=el('label','Пароль мастера');
  const input=el('input',undefined,{type:'password',required:'',autocomplete:'current-password'});
  const submit=el('button','Войти',{class:'primary'}), msg=el('p','',{role:'status'});
  label.append(input); form.append(label,submit,msg); body.append(form);
  form.onsubmit=async e=>{
    e.preventDefault();submit.disabled=true;
    try {
      const result=await api({a:'login',pw:input.value});
      if(!result.ok) throw Error(result.err==='locked'?'Повторите через 15 минут.':'Проверьте пароль.');
      token=result.token;sessionStorage.setItem(authKey,token);input.value='';await enter();
    } catch(err){msg.textContent=err.message} finally{submit.disabled=false}
  };
}
async function openEditor(){
  if(!url){
    page('Вход для мастера').append(el('p','Подключаем публикацию изменений. Вход скоро будет доступен.'));
    return;
  }
  token=sessionStorage.getItem(authKey);
  if(token) {
    try { if((await api({a:'check',token})).ok) {await enter();return} } catch{}
  }
  login();
}
document.getElementById('master-open').onclick=openEditor;
if(new URLSearchParams(location.search).has('master') || location.hash==='#master') openEditor();
addEventListener('hashchange',()=>{if(location.hash==='#master') openEditor()});
function menu(message=''){
  const body=page('Режим мастера');
  const nav=el('div',undefined,{class:'choices'});
  for(const [key,label] of Object.entries(sections)) nav.append(button(label,()=>key==='contacts'?contacts():key==='theme'?theme():list(key)));
  const status=el('p',message || (dirty?'Есть неопубликованные изменения.':''),{role:'status'});
  const publish=button('Опубликовать изменения',()=>save(),true);
  publish.disabled=!dirty;
  body.append(nav,status,publish);
  if(dirty) body.append(button('Сбросить черновик',async()=>{
    if(!confirm('Сбросить все неопубликованные изменения?')) return;
    await dbWrite(null); await enter();
  }));
  body.append(button('Выйти',()=>{sessionStorage.removeItem(authKey);token=null;dialog.close()}));
}
function list(key, filter='') {
  const body=page(sections[key],()=>menu());
  const input=el('input',undefined,{type:'search',placeholder:'Поиск', 'aria-label':'Поиск'});
  input.value=filter;body.append(input);
  const rows=fields[key]?state[key]:staticFields[key];
  if(fields[key]) body.append(button('Добавить',()=>edit(key,-1,filter),true));
  const result=el('div',undefined,{class:'master-body'});body.append(result);
  function draw(){
    result.replaceChildren();
    rows.forEach((row,i)=>{
      const title=fields[key]?(row.n || row.t || row.q || 'Запись'):(row.title+' · '+(row.label || state[key][row.key] || row.value).toString().trim());
      if(!title.toLowerCase().includes(input.value.toLowerCase()))return;
      const b=button(title,()=>edit(key,i,input.value));
      if(key==='works'||key==='cat'){const img=el('img',undefined,{src:photoURL(row.img),alt:''});b.prepend(img)}
      result.append(b);
    });
  }
  input.oninput=draw;draw();
}
function photoURL(path){return files[path]?'data:image/jpeg;base64,'+files[path]:path}
async function resize(file){
  const bitmap=await createImageBitmap(file);
  const ratio=Math.min(1,1400/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(bitmap.width*ratio));canvas.height=Math.max(1,Math.round(bitmap.height*ratio));
  const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
  return canvas.toDataURL('image/jpeg',.84).split(',')[1];
}
function images(label, value, many, stage, changed) {
  let paths=[].concat(value||[]).filter(Boolean);
  const box=el('fieldset');box.append(el('legend',label));
  const preview=el('div'),input=el('input',undefined,{type:'file',accept:'image/*','aria-label':label});
  if(many)input.multiple=true;
  const msg=el('p','',{role:'status'});box.append(preview,input,msg);
  function paint(){
    preview.replaceChildren();
    paths.forEach((path,index)=>{
      const img=el('img',undefined,{src:stage[path]?'data:image/jpeg;base64,'+stage[path]:photoURL(path),alt:label});
      preview.append(img);
      if(many) preview.append(button('Убрать фото '+(index+1),()=>{paths.splice(index,1);paint();changed(paths)}));
    });
  }
  input.onchange=async()=>{
    const saveButton=box.closest('form').querySelector('[type=submit]');
    box.disabled=true;saveButton.disabled=true;
    try{
      const added=[];
      for(const file of input.files){
        const path='img/u/c/'+crypto.randomUUID().replaceAll('-','')+'.jpg';
        stage[path]=await resize(file);added.push(path);
      }
      paths=many?paths.concat(added):added;changed(many?paths:paths[0]);paint();msg.textContent='';
    }catch{msg.textContent='Не удалось прочитать фото. Выберите JPG, PNG или WebP.'}
    finally{box.disabled=false;saveButton.disabled=false;input.value=''}
  };
  paint();return box;
}
function edit(key,index,filter){
  const back=()=>list(key,filter);
  const body=page(index<0?'Добавить · '+sections[key]:sections[key],back), form=el('form');
  const fixed=!fields[key], original=fixed?staticFields[key][index]:state[key][index];
  const row=fixed?{value:state[key][original.key]??original.value}:structuredClone(original||{});
  const schema=fields[key]||[['value',original.label||original.title,key==='photos'?'image':'long']];
  const stage={};
  for(const [name,label,type] of schema){
    if(type==='images'||type==='image'||type==='optional-image'){
      form.append(images(label,row[name],type==='images',stage,v=>row[name]=v));continue;
    }
    if(type==='multi'){
      const box=el('fieldset');box.append(el('legend',label));
      const chosen=new Set(String(row[name]||'').split(' ').filter(Boolean));
      for(const [k,v] of Object.entries(schema.find(s=>s[0]===name)[3])){
        const l=el('label',undefined,{class:'check'}),c=el('input',undefined,{type:'checkbox'});
        c.checked=chosen.has(k);c.onchange=()=>{c.checked?chosen.add(k):chosen.delete(k);row[name]=[...chosen].join(' ')};
        l.append(c,v);box.append(l);
      }
      row[name]=[...chosen].join(' ');form.append(box);continue;
    }
    const l=el('label',label);let input,options=type;
    if(type==='what') options=Object.fromEntries(state.what.map(w=>[w.n,w.n]));
    if(type==='fill') options=Object.fromEntries([['','Не указывать'],...state.fills.map(f=>[f.n,f.n])]);
    if(options && typeof options==='object'){
      input=el('select');
      for(const [k,v] of Object.entries(options))input.append(el('option',v,{value:k}));
      input.value=String(row[name]??Object.keys(options)[0]);
    }else{
      input=el(type==='long'?'textarea':'input');
      input.value=row[name]??'';
      input.required=['n','t','q','value'].includes(name);
    }
    const read=()=>{row[name]=input.value};
    input.oninput=read;input.onchange=read;read();l.append(input);form.append(l);
  }
  const msg=el('p','',{role:'status'});const submit=el('button','Сохранить в черновик',{type:'submit',class:'primary'});
  form.append(msg,submit);body.append(form);
  async function record(next) {
    const referenced=JSON.stringify(next), pending={};
    for(const [path,b64] of Object.entries({...files,...stage}))if(referenced.includes(path))pending[path]=b64;
    await dbWrite({state:next,files:pending});state=next;files=pending;dirty=true;back();
  }
  form.onsubmit=async e=>{
    e.preventDefault();
    if(schema.some(([k,,type])=>(type==='images'&&!row[k]?.length)||(type==='image'&&!row[k]))){msg.textContent='Добавьте фото.';return}
    const next=structuredClone(state);
    if(fixed) next[key][original.key]=row.value;
    else if(index<0 && key==='works')next.works.unshift(row);
    else if(index<0)next[key].push(row);
    else next[key][index]=row;
    try{await record(next)}catch{msg.textContent='Не удалось сохранить черновик на устройстве.'}
  };
  if(!fixed && index>=0) for(const [label,step] of [['Поставить выше',-1],['Поставить ниже',1]]){
    const to=index+step;
    if(to>=0 && to<state[key].length) form.append(button(label,async()=>{
      const next=structuredClone(state);[next[key][index],next[key][to]]=[next[key][to],next[key][index]];await record(next);
    }));
  }
  if(!fixed && index>=0 && state[key].length>1)form.append(button('Удалить',async()=>{
    if(!confirm('Удалить эту запись из черновика?'))return;
    const next=structuredClone(state);next[key].splice(index,1);await record(next);
  }));
}
async function keep(next){await dbWrite({state:next,files});state=next;dirty=true}
function contacts(){
  const body=page('Телефоны и ссылки',()=>menu()),form=el('form'),inputs={};
  for(const [key,label] of Object.entries(contactNames)){
    const l=el('label',label),input=el('input',undefined,{required:''});
    input.value=state.contacts[key];inputs[key]=input;l.append(input);form.append(l);
  }
  const msg=el('p','',{role:'status'});form.append(msg,el('button','Сохранить в черновик',{type:'submit',class:'primary'}));body.append(form);
  form.onsubmit=async e=>{
    e.preventDefault();const next=structuredClone(state);
    for(const [key,input] of Object.entries(inputs)){
      const v=input.value.trim();
      if(key.startsWith('tel')?!/^(\+7|8)[\d\s()-]{10,}$/.test(v):!/^https:\/\//i.test(v)){msg.textContent='Проверьте поле «'+contactNames[key]+'».';return}
      next.contacts[key]=v;
    }
    try{await keep(next);menu()}catch{msg.textContent='Не удалось сохранить черновик на устройстве.'}
  };
}
function theme(){
  const body=page('Цвет сайта',()=>menu());
  for(const [key,label] of [['1','Малиновый'],['2','Мятный с клубникой'],['3','Ягодный фиолетовый']])
    body.append(button((state.theme===key?'✓ ':'')+label,async()=>{const next=structuredClone(state);next.theme=key;await keep(next);theme()},state.theme===key));
}
async function save(){
  if(busy)return;
  busy=true;
  const body=page('Публикация'), msg=el('p','Сохраняю изменения…',{role:'status'});
  body.append(msg);dialog.querySelector('header button').disabled=true;
  try{
    const result=await api({a:'save',base:state.rev,token,data:state,files:Object.entries(files).map(([path,b64])=>({path,b64}))});
    if(!result.ok){
      const errors={auth:'Срок входа истёк. Войдите снова.',conflict:'Сайт уже изменился. Черновик сохранён. Откройте свежую версию перед следующей правкой.',too_big:'Слишком большой объём данных.',too_many_files:'Слишком много новых фото за одну публикацию.',no_gh_token:'Публикация ещё не подключена.'};
      throw Error(errors[result.err]||'Сервер отклонил публикацию. Черновик сохранён.');
    }
    state.rev=result.rev;await dbWrite(null);files={};dirty=false;
    const done=page('Изменения отправлены');done.append(el('p','Изменения появятся на сайте после обновления GitHub Pages.'),button('Закрыть',()=>location.reload()));
  }catch(err){menu(err.message)}finally{busy=false}
}
