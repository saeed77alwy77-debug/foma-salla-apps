/* تطبيق سلة - محاكاة: لوحة متجر أحذية، طلبات تنزل واقعياً، كميات ومخازن وكل شيء */
let tab='orders', statusFilter='الكل', query='', openOrder=null, whFilter='all';

function render(){
  document.getElementById('simbar').innerHTML=simControlsHtml();
  document.querySelectorAll('nav.tabs button').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));
  const el=document.getElementById('view');
  if(tab==='orders') el.innerHTML=ordersView();
  else if(tab==='stock') el.innerHTML=stockView();
  else if(tab==='warehouses') el.innerHTML=warehousesView();
  else el.innerHTML=activityView();
  const peer=document.getElementById('peerStatus');
  if(peer) peer.textContent = Store.peerInstalled ? 'تطبيق الدعم مثبّت — المزامنة المحلية تعمل' : 'تطبيق الدعم غير مثبّت — المحاكاة تعمل هنا وحدها';
}
function setTab(t){ tab=t; render(); }
function counters(){
  const o=Store.orders, today=o.filter(x=>new Date(x.createdAt).toDateString()===new Date().toDateString());
  const sales=today.filter(x=>x.status!=='ملغي').reduce((a,x)=>a+x.amount,0);
  const low=Store.lowStock();
  return '<div class="cards">'+
   card(o.filter(x=>x.status==='جديد').length,'طلبات جديدة')+
   card(o.filter(x=>x.status==='قيد التنفيذ').length,'قيد التنفيذ')+
   card(o.filter(x=>x.status==='تم الشحن').length,'تم شحنها')+
   card(o.filter(x=>x.status==='تم التوصيل').length,'تم توصيلها')+
   card(fmtMoney(sales),'مبيعات اليوم (تجريبي)')+
   card(Store.cases.filter(c=>c.status==='في انتظار الشحنة').length,'استبدالات/استرجاعات قادمة','amber')+
   card(low.filter(x=>x.qty===0).length,'أصناف نافدة','warn')+
   card(low.filter(x=>x.qty>0).length,'أصناف منخفضة','amber')+'</div>';
}
function card(n,l,cls){ return '<div class="card '+(cls||'')+'"><div class="n">'+n+'</div><div class="l">'+l+'</div></div>'; }
function ordersView(){
  let list=Store.orders;
  if(statusFilter!=='الكل') list=list.filter(o=>o.status===statusFilter);
  if(query) list=list.filter(o=>(o.id+o.customer+o.city+model(o.model).name).includes(query));
  const chips=['الكل'].concat(ORDER_STATUSES).map(s=>'<button class="'+(statusFilter===s?'active':'')+'" onclick="statusFilter=\''+s+'\';render()">'+s+' ('+(s==='الكل'?Store.orders.length:Store.orders.filter(o=>o.status===s).length)+')</button>').join('');
  const rows=list.slice(0,60).map(o=>{
    const isNew=Date.now()-o.createdAt<120000;
    return '<tr class="'+(isNew?'newflash':'')+'"><td><b>#'+o.id+'</b><div class="muted">'+fmtTime(o.createdAt)+' · تجريبي</div></td>'+
    '<td>'+esc(o.customer)+'<div class="muted" dir="ltr">'+esc(o.phone)+'</div></td>'+
    '<td>'+esc(o.city)+'<div class="muted">'+esc(o.country)+'</div></td>'+
    '<td>'+esc(model(o.model).name)+'<div class="muted">مقاس '+o.size+' × '+o.qty+' · من '+esc(warehouse(o.warehouse).name)+'</div></td>'+
    '<td><b>'+fmtMoney(o.amount)+'</b><div class="muted">'+esc(o.payment)+'</div></td>'+
    '<td>'+statusBadge(o.status)+'</td>'+
    '<td>'+(o.waybill?esc(o.waybill)+'<div class="muted">'+esc(o.carrier)+'</div>':'<span class="muted">لا بوليصة بعد</span>')+'</td>'+
    '<td><button class="btn small" onclick="showOrder(\''+o.id+'\')">فتح الطلب</button></td></tr>';
  }).join('');
  return counters()+'<div class="chips">'+chips+'</div>'+
   '<div class="toolbar"><input type="search" placeholder="ابحث برقم الطلب أو العميل أو المدينة أو المنتج" value="'+esc(query)+'" oninput="query=this.value;render();this.focus();this.setSelectionRange(this.value.length,this.value.length)">'+
   '<button class="btn small ghost" onclick="exportOrders()">تصدير Excel</button></div>'+
   '<div class="tablewrap"><table class="grid"><tr><th>رقم الطلب</th><th>العميل</th><th>المدينة</th><th>المنتج</th><th>المبلغ والدفع</th><th>الحالة</th><th>البوليصة والتتبع</th><th></th></tr>'+
   (rows||'<tr><td colspan="8">لا طلبات مطابقة</td></tr>')+'</table></div>'+
   '<p class="muted">الطلبات تنزل أثناء تشغيل المحاكاة، وبعد توصيل الطلب قد يفتح العميل استبدالاً أو استرجاعاً (عبر واتساب خدمة العملاء كما في متجر فوما) يظهر في تطبيق الدعم بحالة «في انتظار الشحنة». أسماء المنتجات وأسعارها لقطة من www.fomashop.com وقد تتغير.</p>';
}
function showOrder(id){
  const o=Store.order(id); if(!o) return; openOrder=id;
  const flow={'بانتظار الدفع':'تأكيد الدفع','جديد':'بدء التنفيذ وإصدار بوليصة','قيد التنفيذ':'تم الشحن','تم الشحن':'تم التوصيل'};
  const next=flow[o.status];
  document.getElementById('modal').innerHTML='<div class="modal-bg" onclick="if(event.target===this)closeModal()"><div class="modal">'+
   '<h2>طلب #'+o.id+' <span class="demo-tag">تجريبي/محاكاة</span></h2><div class="kv">'+
   '<b>العميل</b><span>'+esc(o.customer)+' — <span dir="ltr">'+esc(o.phone)+'</span></span>'+
   '<b>المدينة</b><span>'+esc(o.city)+'، '+esc(o.country)+'</span>'+
   '<b>المنتج</b><span>'+esc(model(o.model).name)+' — مقاس '+o.size+' × '+o.qty+'</span>'+
   '<b>المبلغ</b><span>'+fmtMoney(o.amount)+' — '+esc(o.payment)+'</span>'+
   '<b>الحالة</b><span>'+statusBadge(o.status)+'</span>'+
   '<b>المستودع</b><span>'+esc(warehouse(o.warehouse).name)+' (المخزون الحالي لهذا المقاس: '+Store.stockOf(o.warehouse,o.model,o.size)+')</span>'+
   '<b>البوليصة</b><span>'+(o.waybill?esc(o.waybill)+' — '+esc(o.carrier):'لم تصدر بعد')+'</span>'+
   '<b>وقت الطلب</b><span>'+fmtTime(o.createdAt)+'</span>'+'<b>مدة التوصيل</b><span>'+shippingEstimate(o.city)+' — التتبع مع '+esc(o.carrier)+'</span></div>'+
   (o.waybill?'<div style="margin-top:14px">'+barcodeHtml(o.waybill)+'</div>':'')+
   '<div class="actions">'+(next?'<button class="btn" onclick="advanceManual(\''+o.id+'\')">'+next+'</button>':'')+
   (!o.waybill&&o.status!=='ملغي'?'<button class="btn ghost" onclick="issueWaybill(\''+o.id+'\')">إصدار بوليصة</button>':'')+
   '<button class="btn ghost" onclick="printDoc(\'فاتورة\',invoiceHtml(Store.order(\''+o.id+'\')))">طباعة الفاتورة</button>'+
   '<button class="btn ghost" onclick="printDoc(\'بوليصة\',waybillHtml(Store.order(\''+o.id+'\')))">طباعة البوليصة</button>'+
   (o.status==='جديد'||o.status==='بانتظار الدفع'?'<button class="btn ghost danger" onclick="cancelOrder(\''+o.id+'\')">إلغاء الطلب</button>':'')+
   '<button class="btn ghost" onclick="closeModal()">إغلاق</button></div>'+
   '<h2 style="margin-top:18px">سجل الحالة</h2><div class="log">'+o.history.slice().reverse().map(h=>'<div>'+esc(h.msg)+'<div class="muted">'+fmtTime(h.ts)+'</div></div>').join('')+'</div>'+
   '</div></div>';
}
function closeModal(){ document.getElementById('modal').innerHTML=''; openOrder=null; }
function issueWaybill(id){
  const o=Store.order(id); const wb='SA'+Math.floor(710000000+Math.random()*89999999);
  Store.post('waybill',{orderId:id,waybill:wb,carrier:o.carrier},'صدرت بوليصة '+wb+' للطلب #'+id+' مع '+o.carrier,'فريق المتجر');
  toast('صدرت البوليصة '+wb); showOrder(id);
}
function advanceManual(id){
  const o=Store.order(id);
  const flow={'بانتظار الدفع':'جديد','جديد':'قيد التنفيذ','قيد التنفيذ':'تم الشحن','تم الشحن':'تم التوصيل'};
  const next=flow[o.status]; if(!next) return;
  if(next==='قيد التنفيذ'&&!o.waybill) issueWaybill(id);
  Store.post('order_status',{orderId:id,status:next},'غيّر فريق المتجر حالة الطلب #'+id+' إلى '+next,'فريق المتجر');
  toast('صارت حالة الطلب: '+next); showOrder(id);
}
function cancelOrder(id){
  const o=Store.order(id);
  Store.post('order_status',{orderId:id,status:'ملغي'},'أُلغي الطلب #'+id,'فريق المتجر');
  Store.post('stock',{warehouse:o.warehouse,model:o.model,size:o.size,delta:o.qty,reason:'رجوع مخزون بعد إلغاء',ref:id},
    'رجع للمخزون '+model(o.model).name+' مقاس '+o.size+' ‏(+'+o.qty+') بعد إلغاء الطلب #'+id,'المستودع');
  closeModal(); toast('أُلغي الطلب ورجع المخزون');
}
function exportOrders(){
  exportExcel('طلبات-سلة-محاكاة.xls',['رقم الطلب','العميل','الجوال','المدينة','الدولة','المنتج','المقاس','الكمية','المبلغ','الدفع','الحالة','البوليصة','شركة الشحن','المستودع'],
    Store.orders.map(o=>[o.id,o.customer,o.phone,o.city,o.country,model(o.model).name,o.size,o.qty,o.amount,o.payment,o.status,o.waybill,o.carrier,warehouse(o.warehouse).name]));
}
/* ---------- الكميات والمخزون ---------- */
function qtyCls(q){ return q<=0?'qty-out':q<=3?'qty-low':'qty-ok'; }
function stockView(){
  const low=Store.lowStock();
  const alerts=low.slice(0,8).map(x=>'<div class="alert '+(x.qty>0?'amber':'')+'">'+(x.qty===0?'نفد المخزون':'انخفض المخزون')+': '+esc(model(x.model).name)+' مقاس '+x.size+' في '+esc(warehouse(x.warehouse).name)+' — المتاح '+x.qty+'</div>').join('');
  const head='<tr><th>المنتج</th>'+SIZES.map(s=>'<th>مقاس '+s+'</th>').join('')+'<th>الإجمالي</th><th>قيمة المخزون</th></tr>';
  const rows=MODELS.map(m=>{
    let total=0;
    const cells=SIZES.map(s=>{ const q=whFilter==='all'?Store.totalStock(m.id,s):Store.stockOf(whFilter,m.id,s); total+=q;
      return '<td class="'+qtyCls(q)+'">'+q+'</td>'; }).join('');
    return '<tr><td><b>'+esc(m.name)+'</b><div class="muted">'+fmtMoney(m.price)+'</div></td>'+cells+'<td><b>'+total+'</b></td><td>'+fmtMoney(total*m.cost)+'</td></tr>';
  }).join('');
  const whChips='<div class="chips"><button class="'+(whFilter==='all'?'active':'')+'" onclick="whFilter=\'all\';render()">كل المستودعات</button>'+
    WAREHOUSES.map(w=>'<button class="'+(whFilter===w.id?'active':'')+'" onclick="whFilter=\''+w.id+'\';render()">'+esc(w.name)+'</button>').join('')+'</div>';
  return '<section><h2>الكميات والمخزون</h2>'+alerts+whChips+
   '<div class="tablewrap"><table class="grid">'+head+rows+'</table></div>'+
   '<p class="muted">الكميات تنقص مع كل طلب نازل وحجز بديل، وتزيد مع الاسترجاع المقبول بعد الفحص وإلغاء الطلب والتوريد والتحويل بين المستودعات.</p>'+
   stockFormHtml()+'</section>';
}
function stockFormHtml(){
  const opts=(arr,f)=>arr.map(f).join('');
  return '<h2>حركة مخزون يدوية</h2><div class="card"><div class="formgrid">'+
   '<label>نوع الحركة<select id="mvType"><option value="in">دخول توريد</option><option value="out">خروج / تالف</option><option value="transfer">تحويل بين مستودعين</option></select></label>'+
   '<label>المستودع<select id="mvWh">'+opts(WAREHOUSES,w=>'<option value="'+w.id+'">'+esc(w.name)+'</option>')+'</select></label>'+
   '<label>إلى مستودع (للتحويل)<select id="mvTo">'+opts(WAREHOUSES,w=>'<option value="'+w.id+'">'+esc(w.name)+'</option>')+'</select></label>'+
   '<label>المنتج<select id="mvModel">'+opts(MODELS,m=>'<option value="'+m.id+'">'+esc(m.name)+'</option>')+'</select></label>'+
   '<label>المقاس<select id="mvSize">'+opts(SIZES,s=>'<option>'+s+'</option>')+'</select></label>'+
   '<label>الكمية<input id="mvQty" type="number" value="5" min="1"></label></div>'+
   '<div class="actions"><button class="btn" onclick="manualStock()">تنفيذ الحركة</button></div></div>';
}
function manualStock(){
  const type=document.getElementById('mvType').value, wh=document.getElementById('mvWh').value, to=document.getElementById('mvTo').value,
    m=document.getElementById('mvModel').value, size=+document.getElementById('mvSize').value, qty=Math.max(1,+document.getElementById('mvQty').value||1);
  if(type==='in') Store.post('stock',{warehouse:wh,model:m,size,delta:qty,reason:'دخول يدوي',ref:'MAN'},'دخول مخزون يدوي: '+model(m).name+' مقاس '+size+' ‏(+'+qty+') في '+warehouse(wh).name,'فريق المتجر');
  else if(type==='out'){
    if(Store.stockOf(wh,m,size)<qty){ toast('المتاح أقل من الكمية المطلوبة'); return; }
    Store.post('stock',{warehouse:wh,model:m,size,delta:-qty,reason:'خروج يدوي / تالف',ref:'MAN'},'خروج مخزون يدوي: '+model(m).name+' مقاس '+size+' ‏(-'+qty+') من '+warehouse(wh).name,'فريق المتجر');
  } else {
    if(wh===to){ toast('اختر مستودعين مختلفين'); return; }
    if(Store.stockOf(wh,m,size)<qty){ toast('المتاح في مستودع المصدر أقل من الكمية'); return; }
    Store.post('stock',{warehouse:wh,model:m,size,delta:-qty,reason:'تحويل إلى '+warehouse(to).name,ref:'TR-MAN'},'تحويل مخزون: '+model(m).name+' مقاس '+size+' ‏('+qty+') من '+warehouse(wh).name+' إلى '+warehouse(to).name,'فريق المتجر');
    Store.post('stock',{warehouse:to,model:m,size,delta:qty,reason:'تحويل من '+warehouse(wh).name,ref:'TR-MAN'},'','فريق المتجر');
  }
  toast('تم تنفيذ حركة المخزون');
}
function warehousesView(){
  const cards=WAREHOUSES.map(w=>{
    let units=0,value=0,low=0;
    for(const m of MODELS) for(const s of SIZES){ const q=Store.stockOf(w.id,m.id,s); units+=q; value+=q*m.cost; if(q<=3) low++; }
    const orders=Store.orders.filter(o=>o.warehouse===w.id && !['تم التوصيل','ملغي'].includes(o.status)).length;
    return '<div class="card"><div class="n">'+units+'</div><div class="l">'+esc(w.name)+' — قطعة</div>'+
      '<div class="muted">قيمة المخزون '+fmtMoney(value)+'<br>طلبات جارية '+orders+' · أصناف منخفضة/نافدة '+low+'</div></div>';
  }).join('');
  const moves=Store.movements.slice(0,50).map(mv=>'<tr><td>'+fmtTime(mv.ts)+'</td><td>'+esc(warehouse(mv.warehouse).name)+'</td>'+
    '<td>'+esc(model(mv.model).name)+' مقاس '+mv.size+'</td><td class="'+(mv.delta>0?'delta-pos':'delta-neg')+'">'+(mv.delta>0?'+':'')+mv.delta+'</td>'+
    '<td>'+esc(mv.reason)+'</td><td>'+esc(mv.ref)+'</td><td>'+esc(mv.actor)+'</td></tr>').join('');
  return '<section><h2>المستودعات والفروع</h2><div class="cards">'+cards+'</div>'+
   '<h2>حركات المخزون (دخول وخروج وتحويل)</h2><div class="tablewrap"><table class="grid"><tr><th>الوقت</th><th>المستودع</th><th>المنتج</th><th>الكمية</th><th>السبب</th><th>المرجع</th><th>بواسطة</th></tr>'+
   (moves||'<tr><td colspan="7">لا حركات بعد — شغّل المحاكاة وستنزل الطلبات والحركات</td></tr>')+'</table></div>'+
   '<div class="toolbar"><button class="btn small ghost" onclick="exportMoves()">تصدير الحركات Excel</button></div></section>';
}
function exportMoves(){
  exportExcel('حركات-المخزون.xls',['الوقت','المستودع','المنتج','المقاس','الكمية','السبب','المرجع','بواسطة'],
    Store.movements.map(m=>[new Date(m.ts).toLocaleString('ar-SA'),warehouse(m.warehouse).name,model(m.model).name,m.size,m.delta,m.reason,m.ref,m.actor]));
}
function activityView(){
  const byCity={}, byPay={};
  Store.orders.filter(o=>o.status!=='ملغي').forEach(o=>{ byCity[o.city]=(byCity[o.city]||0)+o.amount; byPay[o.payment]=(byPay[o.payment]||0)+o.amount; });
  const rep=(title,obj)=>'<div class="card"><b>'+title+'</b>'+Object.entries(obj).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([k,v])=>'<div>'+esc(k)+': '+fmtMoney(v)+'</div>').join('')+'</div>';
  return '<section><h2>تقارير المحاكاة</h2><div class="cards">'+rep('المبيعات حسب المدينة',byCity)+rep('المبيعات حسب وسيلة الدفع',byPay)+'</div>'+
   '<h2>سجل النشاط الحي والتنبيهات</h2><div class="log">'+
   (Store.activity.slice(0,60).map(a=>'<div>'+esc(a.msg)+'<div class="muted">'+fmtTime(a.ts)+' · '+esc(a.actor)+(a.origin==='support'?' · من تطبيق الدعم':'')+'</div></div>').join('')||'<div>لا نشاط بعد</div>')+
   '</div></section>';
}
Store.init('salla');
Store.on(src=>{ render(); if(src==='peer' && Store.activity[0]) toast(Store.activity[0].msg); });
render(); Sim.start();
