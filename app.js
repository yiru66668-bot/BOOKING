const $ = id => document.getElementById(id);
const icons = {
 logo:'<path d="M3 5c4-1 6 0 9 2 3-2 5-3 9-2v14c-4-1-6 0-9 2-3-2-5-3-9-2zM12 7v14"/><path d="M16 9v5m-2.5-2.5h5"/>',
 panel:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1.6"/><rect x="14" y="3" width="7" height="7" rx="1.6"/><rect x="3" y="14" width="7" height="7" rx="1.6"/><rect x="14" y="14" width="7" height="7" rx="1.6"/>',
 list:'<path d="M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1"/>',
 heart:'<path d="M20.5 4.8c-2.4-2.3-6.1-1.4-8.5 1.2C9.6 3.4 5.9 2.5 3.5 4.8c-3.6 3.7-1 7.5 1.4 10l7.1 6.1 7.1-6.1c2.4-2.5 5-6.3 1.4-10z"/>',
 layers:'<path d="m2 8 10-5 10 5-10 5zM3 12l9 4.5 9-4.5M3 16.5l9 4.5 9-4.5"/>',
 box:'<path d="m3 7 9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5"/>',
 folder:'<path d="M3 7V5a2 2 0 0 1 2-2h5l3 3h6a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7zM3 9h18"/>',
 plus:'<path d="M12 4v16M4 12h16"/>',search:'<circle cx="10" cy="10" r="6.5"/><path d="m15 15 5.5 5.5"/>',
 filter:'<path d="M3 6h18M6 12h12M9 18h6"/>',sort:'<path d="M4 5h15M4 10h10M4 15h5M17 12v8m-3-3 3 3 3-3"/>',
 drive:'<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',menu:'<path d="M3 6h18M3 12h18M3 18h18"/>'
};
function icon(name){return '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[name]+'</svg>'}
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
const colors = {
 '傷口與創傷':['#bc7665','#f7e8e2','#874b3d'],'基礎護理':['#609983','#e4f1e9','#386a55'],
 '穿刺與注射':['#658eaf','#e6eff7','#3b6182'],'急救與氣道':['#c8964d','#f8edda','#815c27'],
 '身體評估':['#9784b1','#eeebf6','#685386'],'臨床設備':['#6d9da2','#e4eff0','#43696d']
};
const categories=Object.keys(colors);
const option = (v,t) => '<option value="'+esc(v)+'">'+esc(t)+'</option>';
function esc(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
const code=id=>'CS-'+String(id).padStart(3,'0');
const colorStyle=c=>{const [accent,pale,ink]=colors[c];return '--accent:'+accent+';--pale:'+pale+';--ink:'+ink};
$('cat').innerHTML=option('','全部分類')+categories.map(c=>option(c,c)).join('');
let records=window.initialCatalog.slice(), db, favOnly=false, mode='grid', page=1, timer;
const pageSize=9;
const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('clinical-library-updates'):null;
function notify(msg){$('toast').textContent=msg;$('toast').classList.add('show');clearTimeout(timer);timer=setTimeout(()=>$('toast').classList.remove('show'),3200)}
async function openDatabase(){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('clinical-material-library',1);
  req.onupgradeneeded=()=>{const store=req.result.createObjectStore('materials',{keyPath:'id',autoIncrement:true});window.initialCatalog.forEach(item=>store.add(item))};
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)
 })
}
async function reload(){
 const rows=await new Promise((resolve,reject)=>{const req=db.transaction('materials').objectStore('materials').getAll();req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});
 records=rows;render()
}
const ready=openDatabase().then(async result=>{db=result;db.onversionchange=()=>db.close();await reload();return true}).catch(()=>{notify('無法開啟本機儲存空間，目前僅能瀏覽教材。');return false});
async function change(action,id,data){
 if(!await ready)throw Error('無法儲存。請確認瀏覽器允許網站儲存資料。');
 await new Promise((resolve,reject)=>{
  const tx=db.transaction('materials','readwrite'),store=tx.objectStore('materials');
  let missing=false;
  tx.oncomplete=resolve;tx.onabort=()=>reject(Error(missing?'這項教材已在其他視窗刪除。':'儲存失敗，請檢查瀏覽器剩餘空間。'));
  if(action==='add'){store.add(data);return}
  const req=store.get(id);
  req.onsuccess=()=>{if(!req.result){missing=true;tx.abort();return}if(action==='remove')store.delete(id);else if(action==='favorite')store.put({...req.result,favorite:!req.result.favorite});else store.put({...req.result,...data})}
 });
 await reload();channel?.postMessage('changed')
}
if(channel)channel.onmessage=async()=>{if(await ready)await reload()};
function navButton(title,mark,count,active,attrs){return '<button class="nav-btn '+(active?'active':'')+'" '+attrs+(active?' aria-current="page"':'')+'>'+mark+'<span>'+esc(title)+'</span><em>'+count+'</em></button>'}
function render(){
 const cat=$('cat').value, query=$('search').value.trim().toLocaleLowerCase(), sort=$('sort').value;
 const name=favOnly?'我的收藏':cat||'教材總覽';
 $('total').textContent=records.length;$('quantity').textContent=records.reduce((n,r)=>n+r.qty,0);$('catcount').textContent=categories.length;
 $('where').textContent=name;document.title=name+'｜教研室';
 $('list-title').textContent=favOnly?'我的收藏':cat||'全部教材';
 $('views').innerHTML=navButton('教材總覽',icon('grid'),records.length,!favOnly&&!cat,'data-view="all"')+navButton('我的收藏',icon('heart'),records.filter(r=>r.favorite).length,favOnly,'data-view="fav"');
 $('categories').innerHTML=categories.map(c=>navButton(c,'<i class="dot" style="'+colorStyle(c)+'"></i>',records.filter(r=>r.category===c).length,!favOnly&&cat===c,'data-cat="'+c+'"')).join('');
 const results=records.filter(r=>(!favOnly||r.favorite)&&(!cat||cat===r.category)&&[r.title,r.brand,r.model,r.category,code(r.id),r.note].some(v=>v.toLocaleLowerCase().includes(query)));
 results.sort((a,b)=>sort==='desc'?b.id-a.id:sort==='name'?a.title.localeCompare(b.title,'zh-Hant'):sort==='qty'?b.qty-a.qty||a.id-b.id:a.id-b.id);
 const pages=Math.max(1,Math.ceil(results.length/pageSize));page=Math.min(pages,page);
 $('summary').textContent='共 '+results.length+' 項教材';
 for(const m of ['grid','list']){$(m).classList.toggle('active',mode===m);$(m).setAttribute('aria-pressed',mode===m)}
 $('cards').className=mode==='list'?'rows':'';
 $('cards').innerHTML=results.slice((page-1)*pageSize,page*pageSize).map(r=>'<article class="card"><div class="photo">'+(r.photo?'<img src="'+esc(r.photo)+'" alt="" loading="lazy">':icon('box'))+'</div><button class="fav '+(r.favorite?'on':'')+'" data-fav="'+r.id+'" aria-label="'+(r.favorite?'取消收藏':'收藏')+' '+esc(r.title)+'" aria-pressed="'+r.favorite+'">'+icon('heart')+'</button><div class="card-main"><span class="tag" style="'+colorStyle(r.category)+'">'+r.category+'</span><h3><button class="open-card" data-detail="'+r.id+'">'+esc(r.title)+'</button></h3><p>'+esc([r.brand,r.model].filter(Boolean).join(' · ')||'未登錄廠牌與型號')+'</p></div><footer><span class="code">'+code(r.id)+'</span><span>'+icon('box')+r.qty+' '+esc(r.unit)+'</span></footer></article>').join('')||
 '<div class="empty"><b>'+(favOnly&&!cat&&!query?'尚未收藏教材':'沒有符合條件的教材')+'</b><p>'+(favOnly&&!cat&&!query?'點選教材上的愛心，即可加入收藏。':'可調整搜尋條件，或新增一項教材。')+'</p></div>';
 $('pagination').className='pager';$('pagination').innerHTML=pages<2?'':Array.from({length:pages},(_,i)=>'<button data-page="'+(i+1)+'" aria-label="第 '+(i+1)+' 頁" '+(page===i+1?'aria-current="page"':'')+'>'+(i+1)+'</button>').join('')
}
function resetPage(){page=1;render()}
function nav(open){document.body.classList.toggle('nav-open',open);$('scrim').hidden=!open;$('menu').setAttribute('aria-expanded',open)}
$('menu').onclick=()=>nav(true);$('scrim').onclick=()=>nav(false);
$('sidebar').onclick=e=>{const btn=e.target.closest('[data-cat],[data-view]');if(!btn)return;favOnly=btn.dataset.view==='fav';$('cat').value=btn.dataset.cat||'';$('search').value='';resetPage();nav(false)};
$('search').oninput=resetPage;$('cat').onchange=resetPage;$('sort').onchange=resetPage;
for(const m of ['grid','list'])$(m).onclick=()=>{mode=m;render()};
$('pagination').onclick=e=>{if(e.target.dataset.page){page=Number(e.target.dataset.page);render();$('catalog').scrollIntoView({block:'start'})}};
const modal=$('modal');
function dialog(title,body){$('dialog-body').innerHTML='<div class="dialog-head"><h2 id="dialog-title">'+esc(title)+'</h2><button class="icon" data-close aria-label="關閉">'+icon('close')+'</button></div>'+body;if(!modal.open)modal.showModal()}
function detail(id){
 const r=records.find(item=>item.id===id);if(!r)return;
 const pairs=[['教材編號',code(id)],['教材分類',r.category],['庫存數量',r.qty+' '+r.unit],['廠牌',r.brand||'未登錄'],['規格／型號',r.model||'未登錄'],['備註',r.note||'無']];
 dialog(r.title,(r.photo?'<img class="detail-photo" src="'+esc(r.photo)+'" alt="'+esc(r.title)+'照片">':'')+'<dl class="details">'+pairs.map(([k,v])=>'<dt>'+k+'</dt><dd>'+esc(v)+'</dd>').join('')+'</dl><div class="actions"><button class="danger left" id="delete">刪除教材</button><button class="primary" id="edit">編輯教材</button></div>');
 $('edit').onclick=()=>edit(r);$('delete').onclick=()=>confirmDelete(r)
}
function confirmDelete(r){
 dialog('刪除教材','<p>確定要刪除「'+esc(r.title)+'」及其照片嗎？刪除後無法復原。</p><div class="actions"><button class="secondary" id="cancel-delete">取消</button><button class="danger" id="confirm-delete">確認刪除</button></div>');
 $('cancel-delete').onclick=()=>detail(r.id);$('confirm-delete').onclick=async e=>{const b=e.currentTarget;b.disabled=true;try{await change('remove',r.id);modal.close();notify('教材已刪除')}catch(err){b.disabled=false;alert(err.message)}}
}
function input(label,key,value,attributes=''){return '<label>'+label+'<input name="'+key+'" value="'+esc(value)+'" '+attributes+'></label>'}
async function resizePhoto(file){
 if(file.size>20*1024*1024)throw Error('請選擇小於 20 MB 的照片。');
 const uri=URL.createObjectURL(file);
 try{const img=new Image();img.src=uri;await img.decode();const ratio=Math.min(1,1100/Math.max(img.width,img.height));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.width*ratio));canvas.height=Math.max(1,Math.round(img.height*ratio));const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);return canvas.toDataURL('image/jpeg',.85)}catch{throw Error('無法讀取照片，請選擇 JPG、PNG 或 WebP 圖片。')}finally{URL.revokeObjectURL(uri)}
}
function edit(r){
 const editing=!!r;r=r||{title:'',qty:1,unit:'具',brand:'',model:'',category:$('cat').value||categories[0],note:''};
 dialog(editing?'編輯教材':'新增教材','<form id="editor"><div class="form-grid"><label class="wide">教材名稱（必填）<input name="title" required maxlength="140" value="'+esc(r.title)+'"></label><label class="wide">教材分類<select name="category">'+categories.map(c=>option(c,c)).join('')+'</select></label>'+input('數量','qty',r.qty,'type="number" min="0" step="1" max="999999" required')+input('單位','unit',r.unit,'maxlength="8" required')+input('廠牌','brand',r.brand,'maxlength="100"')+input('規格／型號','model',r.model,'maxlength="120"')+'<label class="wide">備註<textarea name="note" maxlength="3000">'+esc(r.note)+'</textarea></label><label class="wide">'+(editing?'更換照片':'教材照片')+'<input type="file" name="photo" accept="image/png,image/jpeg,image/webp"></label></div><div id="error" role="alert" class="form-error"></div><div class="actions"><button class="secondary" type="button" data-close>取消</button><button class="primary" type="submit">儲存教材</button></div></form>');
 const form=$('editor');form.elements.category.value=r.category;
 form.onsubmit=async e=>{e.preventDefault();const data=new FormData(form),btn=form.querySelector('[type=submit]');btn.disabled=true;
 try{const fields={};for(const key of ['title','unit','brand','model','category','note'])fields[key]=String(data.get(key)).trim();if(!fields.title||!fields.unit)throw Error('請填寫教材名稱及單位。');fields.qty=Number(data.get('qty'));const file=data.get('photo');if(file.size)fields.photo=await resizePhoto(file);
 if(!editing){fields.favorite=false;fields.photo=fields.photo||''}
 await change(editing?'edit':'add',r.id,fields);
 if(!editing){favOnly=false;$('cat').value='';$('search').value='';$('sort').value='desc';resetPage()}
 modal.close();notify(editing?'教材已更新':'已新增教材')
 }catch(err){$('error').textContent=err.message}finally{btn.disabled=false}}
}
$('new').onclick=()=>edit();$('cards').onclick=async e=>{const button=e.target.closest('[data-detail],[data-fav]');if(!button)return;if(button.dataset.detail){detail(Number(button.dataset.detail));return}try{await change('favorite',Number(button.dataset.fav))}catch(err){notify(err.message)}};
modal.addEventListener('click',e=>{if(e.target.closest('[data-close]'))modal.close()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('nav-open'))nav(false)});
render();
