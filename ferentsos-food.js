
'use strict';
const SUPABASE_URL='https://vlpmmoxjeyjohqysebba.supabase.co',KEY='sb_publishable__009a5BT4lvoaSgJ3Z7bFQ_sfTpWwZo';
let sb=null;const $=id=>document.getElementById(id);
const shoppingPage=!!$('shoppingTab');
let regularSelection=null,addingRegular=false;
let user=null,batches=[],products=[],conversions=[],completed=new Set(),groupCache=[],editingProductId=null;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s||'').toLocaleLowerCase('uk-UA').trim().replace(/\s+/g,' ');
const num=x=>typeof x==='number'&&Number.isFinite(x)?x:null;
const fmt=x=>new Intl.NumberFormat('uk-UA',{maximumFractionDigits:2}).format(x);
const fail=e=>{console.error(e);alert(e?.message||String(e))};
function canon(u){let x=norm(u).replace(/\s+/g,'');if(['г','гр','г.','g','gram'].includes(x))return ['г',1];if(['кг','kg'].includes(x))return ['г',1000];if(['мл','ml'].includes(x))return ['мл',1];if(['л','l'].includes(x))return ['мл',1000];if(['шт','шт.'].includes(x))return ['шт.',1];return [norm(u),1]}
function getProduct(g){return g.productId?products.find(p=>p.id===g.productId):null}
function basisAmount(product,quantity,unit){
 if(!product||quantity===null)return null;
 const [canonical,multiple]=canon(unit);
 if(product.unit_basis==='g'&&canonical==='г')return quantity*multiple;
 if(product.unit_basis==='ml'&&canonical==='мл')return quantity*multiple;
 const rule=conversions.find(c=>c.product_id===product.id&&norm(c.unit)===norm(unit));
 return rule?quantity*Number(rule.amount_in_basis):null;
}
function group(){
 const grouped=new Map();
 for(const batch of batches)for(const it of batch.items||[]){
  const productId=it.product_id||it.productId||null;
  const p=productId?products.find(x=>x.id===productId):null;
  const name=p?.name||String(it.name||'').trim();if(!name)continue;
  const unit=String(it.unit||'').trim(),note=String(it.note||'').trim();
  const [base,mult]=canon(unit),rawQuantity=num(it.quantity);
  const quantity=rawQuantity===null?null:rawQuantity*mult;
  const upper=quantity===null?null:Math.max(rawQuantity,num(it.quantity_max)??rawQuantity)*mult;
  // UUID is authoritative. Unlinked legacy items NEVER gain an automatic match.
  const key=[productId||'unlinked:'+norm(name),base,norm(note),quantity===null?'unknown':'known'].join('|');
  let entry=grouped.get(key);
  if(!entry){entry={key,productId,name,unit:base,note,quantity:quantity===null?null:0,upper:quantity===null?null:0,contributors:0};grouped.set(key,entry)}
  if(quantity!==null){entry.quantity+=quantity;entry.upper+=upper}entry.contributors++;
 }
 return [...grouped.values()].sort((a,b)=>a.name.localeCompare(b.name,'uk'));
}
function nutrient(g){
 const p=getProduct(g);
 if(!p||p.kcal===null||g.quantity===null||g.upper>g.quantity)return null;
 const q=basisAmount(p,g.quantity,g.unit);if(q===null)return null;
 const f=q/100;
 return {kcal:Number(p.kcal)*f,protein:p.protein===null?null:Number(p.protein)*f,fat:p.fat===null?null:Number(p.fat)*f,carbs:p.carbs===null?null:Number(p.carbs)*f};
}
function fmtQty(g){return g.quantity===null?(g.unit||'кількість не вказана'):`${fmt(g.quantity)}${g.upper>g.quantity?'–'+fmt(g.upper):''}${g.unit?' '+g.unit:''}`}
function render(){renderRegular();if(shoppingPage){groupCache=group();$('countRecipes').textContent=batches.filter(b=>b.recipe_id).length;$('countItems').textContent=groupCache.length;$('countChecked').textContent=groupCache.filter(g=>completed.has(g.key)).length;const known=groupCache.filter(g=>nutrient(g));$('countKnown').textContent=known.length;$('shopEmpty').classList.toggle('hidden',groupCache.length>0);
 $('shoppingItems').innerHTML=groupCache.map(g=>{let k=encodeURIComponent(g.key);let n=nutrient(g);return `<div class="ingredient ${completed.has(g.key)?'checked':''}"><input type="checkbox" data-done="${k}" ${completed.has(g.key)?'checked':''} aria-label="Куплено: ${esc(g.name)}"><label>${esc(g.name.charAt(0).toLocaleUpperCase('uk-UA')+g.name.slice(1))}${!g.productId?`<div class="info">⚠ Не прив’язано до бази — вибери продукт у рецепті</div>`:!getProduct(g)?`<div class="info">⚠ Продукт видалений із бази</div>`:getProduct(g).kcal===null?`<div class="info">⚠ Не вказано калорійність</div>`:''}${g.note?`<div class="info">${esc(g.note)}</div>`:''}</label><span class="amt">${esc(fmtQty(g))}</span><span class="nutrition note">${n?fmt(n.kcal)+' ккал':'—'}</span></div>`}).join('');
 $('sources').innerHTML=batches.length?batches.map(b=>`<div class="source"><div><b>${esc(b.recipe_name)}</b><span class="badge" style="margin-left:8px">${b.servings?fmt(Number(b.servings))+' порц.':'вручну'}</span><div class="note">${(b.items||[]).length} продуктів · ${new Date(b.created_at).toLocaleString('uk-UA')}</div></div><button class="btn" data-delete-batch="${esc(b.id)}">Вилучити</button></div>`).join(''):'<p class="note">Поки порожньо.</p>';
 const kcal=known.reduce((s,g)=>s+nutrient(g).kcal,0),incomplete=groupCache.length-known.length;
 $('nutritionSummary').textContent=groupCache.length?`Орієнтовно ${fmt(kcal)} ккал за ${known.length} розрахованими позиціями. ${incomplete?'Не розраховано '+incomplete+' позицій (є діапазон або бракує даних про продукт, вагу чи кількість).':''} Це НЕ повна калорійність запланованих страв, поки залишаються невідомі позиції.`:'Після додавання рецептів тут з’явиться розрахунок калорій за власною базою продуктів.';
 return;}
 $('productCount').textContent=products.length;$('productPendingCount').textContent=products.filter(p=>p.kcal===null).length+' без калорійності';
 $('productsList').innerHTML=products.length?`<div class="product product-head"><span>Продукт</span><span>Ккал</span><span>Білки</span><span class="hide-sm">Жири</span><span class="hide-sm">Вуглеводи</span><span class="hide-sm">Клітковина</span><span>Дія</span></div>`+products.map(p=>`<div class="product"><span><b>${esc(p.name)}</b>${p.auto_created&&p.kcal===null?'<div class="product-pending">Новий із рецепта · потребує заповнення</div>':''}${p.regular_purchase?'<div class="note">🛒 Регулярна покупка</div>':''}<div class="note">на 100 ${p.unit_basis==='g'?'г':'мл'}${p.note?' · '+esc(p.note):''}</div></span><span>${p.kcal===null?'<span class="product-pending">⚠ Немає даних</span>':fmt(Number(p.kcal))}</span><span>${p.protein===null?'—':fmt(Number(p.protein))}</span><span class="hide-sm">${p.fat===null?'—':fmt(Number(p.fat))}</span><span class="hide-sm">${p.carbs===null?'—':fmt(Number(p.carbs))}</span><span class="hide-sm">${p.fiber===null?'—':fmt(Number(p.fiber))}</span><span class="product-actions"><button class="btn" data-buy-product="${esc(p.id)}" title="Додати до покупок" aria-label="Додати до покупок">🛒</button><button class="btn" data-edit-product="${esc(p.id)}" title="Редагувати">✎</button><button class="btn" data-remove-product="${esc(p.id)}" aria-label="Видалити продукт">×</button></span></div>`).join(''):'<p class="note">Твоя база поки порожня. Додай продукт за його етикеткою або власною таблицею.</p>';
 const previous=$('convProduct').value;
 $('convProduct').innerHTML='<option value="">Вибери продукт</option>'+products.map(p=>`<option value="${esc(p.id)}" ${p.id===previous?'selected':''}>${esc(p.name)} (${p.unit_basis==='g'?'г':'мл'})</option>`).join('');
 $('conversionList').innerHTML=conversions.length?conversions.map(c=>{
  const p=products.find(p=>p.id===c.product_id);return `<div class="conversion"><b>${esc(p?.name||'Видалений продукт')}</b><span>1 ${esc(c.unit)}</span><span>${fmt(Number(c.amount_in_basis))} ${p?.unit_basis==='ml'?'мл':'г'}</span><span class="note">Значення встановлене тобою</span><button class="btn" data-remove-conv="${esc(c.id)}">Видалити</button></div>`;
 }).join(''):'<p class="note">Відповідників поки немає. Додай вагу або об’єм одиниці для конкретного продукту.</p>';

}
async function load(){let [a,b,c]=await Promise.all([sb.from('shopping_batches').select('*').order('created_at',{ascending:false}),sb.from('food_products').select('*').order('name'),sb.from('food_unit_conversions').select('*')]);if(a.error)throw a.error;if(b.error)throw b.error;if(c.error)throw new Error('Не знайдено таблицю відповідників. Спочатку виконай SQL для версії 0.5: '+c.error.message);batches=a.data||[];products=b.data||[];conversions=c.data||[];render()}
async function start(){const {data}=await sb.auth.getUser();if(!data?.user){$('status').textContent='Не авторизовано';$('authPanel').classList.remove('hidden');return}user=data.user;try{completed=new Set(JSON.parse(localStorage.getItem('ferentsos_shopping_checked_'+user.id)||'[]'))}catch{completed=new Set()}$('status').textContent='✓ '+user.email;$('workspace').classList.remove('hidden');$('authPanel').classList.add('hidden');try{await load()}catch(e){fail(e);$('status').textContent='Помилка таблиць — виконай SQL'} }
$('loginForm').onsubmit=async e=>{e.preventDefault();const {error}=await sb.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value});if(error){$('loginError').textContent=error.message;return}$('password').value='';await start()};
if($('conversionForm'))$('conversionForm').onsubmit=async e=>{e.preventDefault();const product_id=$('convProduct').value,unit=$('convUnit').value.trim(),amount_in_basis=Number($('convAmount').value);if(!product_id||!unit||!(amount_in_basis>0))return alert('Заповни продукт, одиницю та додатне числове значення.');const exists=conversions.find(c=>c.product_id===product_id&&norm(c.unit)===norm(unit));if(exists&&!confirm('Замінити попередній відповідник на нове значення?'))return;const row={user_id:user.id,product_id,unit,amount_in_basis};const result=exists?await sb.from('food_unit_conversions').update(row).eq('id',exists.id):await sb.from('food_unit_conversions').insert(row);if(result.error)return fail(result.error);$('convUnit').value='';$('convAmount').value='';await load()};
if($('conversionList'))$('conversionList').onclick=async e=>{const b=e.target.closest('[data-remove-conv]');if(!b)return;if(!confirm('Видалити цей відповідник? Калорійність рецептів із такою одиницею стане невідомою.'))return;const {error}=await sb.from('food_unit_conversions').delete().eq('id',b.dataset.removeConv);if(error)return fail(error);await load()};
if($('manualForm'))$('manualForm').onsubmit=async e=>{e.preventDefault();const n=$('manualName').value.trim(),q=$('manualQty').value.trim();if(!n)return;const quantity=q===''?null:Number(q);if(quantity!==null&&(!Number.isFinite(quantity)||quantity<0))return alert('Некоректна кількість');const row={user_id:user.id,recipe_name:'Додано вручну',servings:null,items:[{name:n,quantity,unit:$('manualUnit').value.trim(),note:'',scalable:false}]};const {error}=await sb.from('shopping_batches').insert(row);if(error)return fail(error);$('manualForm').reset();await load()};

function regularItem(p,quantity=p.regular_quantity,unit=p.regular_unit){
 return {product_id:p.id,name:p.name,quantity:quantity==null?null:Number(quantity),unit:String(unit||'').trim(),note:'',scalable:false};
}
function feedback(msg){$('foodFeedback').textContent=msg}
function renderRegular(){
 const regular=products.filter(p=>p.regular_purchase);
 if(regularSelection===null)regularSelection=new Set(regular.map(p=>p.id));
 $('regularCount').textContent=regular.length;
 $('regularList').innerHTML=regular.length?regular.map(p=>`<div class="regular-line"><label><input type="checkbox" data-regular-id="${esc(p.id)}" ${regularSelection.has(p.id)?'checked':''}><b>${esc(p.name)}</b></label><span>${esc(p.regular_quantity==null?'Кількість не вказана':fmt(Number(p.regular_quantity))+' '+(p.regular_unit||''))}</span><button class="btn" data-regular-buy="${esc(p.id)}" type="button">＋ До покупок</button></div>`).join(''):'<p class="note">Поки немає регулярних продуктів. Познач їх у базі продуктів.</p>';
 const count=regular.filter(p=>regularSelection.has(p.id)).length;
 $('addRegular').disabled=addingRegular||!count;
 $('toggleRegular').disabled=!regular.length;
 $('toggleRegular').textContent=count===regular.length&&count?'Зняти вибір':'Вибрати всі';
}
async function purchaseProducts(items,name){
 if(addingRegular||!items.length)return;
 addingRegular=true;renderRegular();
 try{
 const {error}=await sb.from('shopping_batches').insert({user_id:user.id,recipe_name:name,servings:null,items});
 if(error)throw error;
 // An existing completed position must be checked again after adding new quantity.
 const ids=new Set(items.map(x=>x.product_id));
 for(const k of [...completed])if(ids.has(k.split('|')[0]))completed.delete(k);
 try{localStorage.setItem('ferentsos_shopping_checked_'+user.id,JSON.stringify([...completed]))}catch{}
 await load();feedback('✓ Додано до списку покупок: '+items.length+' поз.');
 }catch(e){fail(e)}finally{addingRegular=false;renderRegular()}
}
function openSinglePurchase(p){
 const d=$('purchaseDialog');$('purchaseName').textContent=p.name;$('purchaseQty').value=p.regular_quantity??'';$('purchaseUnit').value=p.regular_unit||'';
 $('purchaseForm').onsubmit=async e=>{e.preventDefault();const quantity=optional('purchaseQty'),unit=$('purchaseUnit').value.trim();if(quantity!==null&&(!(quantity>0)||!unit))return alert('Вкажи додатну кількість та одиницю.');d.close();await purchaseProducts([regularItem(p,quantity,unit)],'Додано з бази продуктів')};d.showModal()
}
$('regularList').onchange=e=>{const c=e.target.closest('[data-regular-id]');if(!c)return;if(c.checked)regularSelection.add(c.dataset.regularId);else regularSelection.delete(c.dataset.regularId);renderRegular()};
$('regularList').onclick=e=>{const b=e.target.closest('[data-regular-buy]');if(!b)return;const p=products.find(x=>x.id===b.dataset.regularBuy);if(p)openSinglePurchase(p)};
$('toggleRegular').onclick=()=>{const r=products.filter(p=>p.regular_purchase);regularSelection=new Set(r.every(p=>regularSelection.has(p.id))?[]:r.map(p=>p.id));renderRegular()};
$('addRegular').onclick=()=>{const selected=products.filter(p=>p.regular_purchase&&regularSelection.has(p.id));if(selected.length)purchaseProducts(selected.map(p=>regularItem(p)),'Регулярні покупки')};
$('purchaseCancel').onclick=()=>$('purchaseDialog').close();
function optional(id){const val=$(id).value.trim();return val===''?null:Number(val)}
if($('productForm'))$('productForm').onsubmit=async e=>{e.preventDefault();const name=$('productName').value.trim();if(products.some(p=>norm(p.name)===norm(name)&&p.id!==editingProductId))return alert('Такий продукт уже є — введи іншу назву або відредагуй наявний запис.');const row={user_id:user.id,name,unit_basis:$('productBasis').value,kcal:optional('productKcal'),protein:optional('productProtein'),fat:optional('productFat'),carbs:optional('productCarbs'),fiber:optional('productFiber'),note:$('productNote').value.trim(),regular_purchase:$('productRegular').checked,regular_quantity:optional('productRegularQty'),regular_unit:$('productRegularUnit').value.trim()};if(row.regular_quantity!==null&&(!(row.regular_quantity>0)||!row.regular_unit))return alert('Для звичної кількості вкажи додатне число й одиницю.');const result=editingProductId?await sb.from('food_products').update(row).eq('id',editingProductId):await sb.from('food_products').insert(row);if(result.error)return fail(result.error);resetProductEdit();regularSelection=null;await load()};
if($('sources'))$('sources').onclick=async e=>{const b=e.target.closest('[data-delete-batch]');if(!b)return;if(!confirm('Вилучити це додавання зі списку покупок? Рецепт не зміниться.'))return;const {error}=await sb.from('shopping_batches').delete().eq('id',b.dataset.deleteBatch);if(error)return fail(error);await load()};
function resetProductEdit(){editingProductId=null;$('productForm').reset();$('saveProductBtn').textContent='＋ Зберегти продукт';$('cancelProductEdit').classList.add('hidden')}
if($('cancelProductEdit'))$('cancelProductEdit').onclick=resetProductEdit;
if($('productsList'))$('productsList').onclick=async e=>{
 const purchase=e.target.closest('[data-buy-product]');if(purchase){const p=products.find(x=>x.id===purchase.dataset.buyProduct);if(p)openSinglePurchase(p);return}
 const edit=e.target.closest('[data-edit-product]');if(edit){const p=products.find(p=>p.id===edit.dataset.editProduct);if(!p)return;editingProductId=p.id;$('productName').value=p.name;$('productBasis').value=p.unit_basis;for(const [name,id] of [['kcal','productKcal'],['protein','productProtein'],['fat','productFat'],['carbs','productCarbs'],['fiber','productFiber']])$(id).value=p[name]===null?'':p[name];$('productNote').value=p.note||'';$('productRegular').checked=!!p.regular_purchase;$('productRegularQty').value=p.regular_quantity??'';$('productRegularUnit').value=p.regular_unit||'';$('saveProductBtn').textContent='✓ Зберегти зміни';$('cancelProductEdit').classList.remove('hidden');$('productForm').scrollIntoView({behavior:'smooth'});return}
 const b=e.target.closest('[data-remove-product]');if(!b)return;const pid=b.dataset.removeProduct;
 if(batches.some(batch=>(batch.items||[]).some(it=>(it.product_id||it.productId)===pid))){alert('Цей продукт є у списку покупок. Спочатку вилучи відповідні додавання страв.');return}
 const {data:recipeRows,error:refError}=await sb.from('recipes').select('data');if(refError)return fail(refError);
 if((recipeRows||[]).some(row=>(row.data?.ingredientItems||[]).some(it=>it.productId===pid))){alert('Цей продукт використовується в рецепті. Спочатку заміни його там на інший продукт, потім видали запис.');return}
 if(!confirm('Видалити продукт з бази калорійності?'))return;const {error}=await sb.from('food_products').delete().eq('id',b.dataset.removeProduct);if(error)return fail(error);if(editingProductId===b.dataset.removeProduct)resetProductEdit();await load()
};
if($('shoppingItems'))$('shoppingItems').onchange=e=>{const c=e.target.closest('[data-done]');if(!c)return;const k=decodeURIComponent(c.dataset.done);if(c.checked)completed.add(k);else completed.delete(k);try{localStorage.setItem('ferentsos_shopping_checked_'+user.id,JSON.stringify([...completed]))}catch{}render()};
if($('exportBtn'))$('exportBtn').onclick=()=>{const blob=new Blob([JSON.stringify({format:'FerentsOS-shopping-v2',exported:new Date().toISOString(),batches,products,conversions},null,2)],{type:'application/json'});const url=window.URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='ferentsos-shopping-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>window.URL.revokeObjectURL(url),1000)};

// Graceful initialization even if a CDN is unavailable or the auth request stalls.
function loadSupabaseScript(src){return new Promise((resolve,reject)=>{const el=document.createElement('script');el.src=src;el.onload=()=>window.supabase?.createClient?resolve():reject(new Error('Бібліотека Supabase не завантажилася'));el.onerror=()=>reject(new Error('Не вдалося завантажити '+src));document.head.appendChild(el)})}
async function bootstrap(){
 const status=$('status');
 try {
  if(!window.supabase?.createClient){
   status.textContent='Підключаємо Supabase…';
   try{await Promise.race([loadSupabaseScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2'),new Promise((_,reject)=>setTimeout(()=>reject(new Error('Час завантаження вичерпано')),8000))])}
   catch(first){await Promise.race([loadSupabaseScript('https://unpkg.com/@supabase/supabase-js@2/dist/umd/supabase.js'),new Promise((_,reject)=>setTimeout(()=>reject(new Error('Другий CDN не відповідає')),8000))])}
  }
  sb=window.supabase.createClient(SUPABASE_URL,KEY);
  status.textContent='Перевіряємо вхід…';
  await Promise.race([start(),new Promise((_,reject)=>setTimeout(()=>reject(new Error('Не вдалося перевірити вхід за 15 секунд')),15000))]);
  if(user){try{completed=new Set(JSON.parse(localStorage.getItem('ferentsos_shopping_checked_'+user.id)||'[]'))}catch{}render()}
 } catch(err){
  console.error('FerentsOS Shopping startup error:',err);
  status.textContent='Не вдалося підключитися';
  const panel=$('startupError');panel.classList.remove('hidden');
  $('startupErrorText').textContent='Не вдалося запустити сторінку: '+(err?.message||String(err))+'. Перевір підключення до інтернету і спробуй ще раз.';
 }
}
$('retryConnection').onclick=()=>{$('startupError').classList.add('hidden');bootstrap()};
bootstrap();

