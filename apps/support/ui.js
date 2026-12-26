/* تطبيق الدعم والخدمة: استبدالات واسترجاعات ومستودع ومخزون وتقارير، خانة خضراء ووضع عرضي */
let tab='exchange', geo='riyadh', query='', openCase=null, role='خدمة العملاء', whFilter='all';
const ROLES=['خدمة العملاء','المستودع','المحاسبة','الإدارة'];
function can(action){
  if(role==='الإدارة') return true;
  if(action==='inspect'||action==='stock') return role==='المستودع';
  if(action==='refund') return role==='المحاسبة';
  return role==='خدمة العملاء';
}
function deny(action){
  const need={'inspect':'المستودع','stock':'المستودع','refund':'المحاسبة','process':'خدمة العملاء'}[action];
  toast('هذه الخطوة من صلاحية '+need+' — بدّل الدور من أعلى الشاشة (محاكاة أدوار)');
}
function render(){
  document.getElementById('simbar').innerHTML=simControlsHtml();
  document.querySelectorAll('nav.tabs button').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));
  const el=document.getElementById('view');
  if(tab==='exchange'||tab==='return') el.innerHTML=casesView(tab);
  else if(tab==='warehouse') el.innerHTML=warehouseView();
  else if(tab==='reports') el.innerHTML=reportsView();
  else el.innerHTML=settingsView();
  const peer=document.getElementById('peerStatus');
  if(peer) peer.textContent = Store.peerInstalled ? 'تطبيق سلة مثبّت — الطلبات النازلة والاستبدالات تتزامن محلياً' : 'تطبيق سلة غير مثبّت — المحاكاة تولّد الطلبات والاستبدالات هنا';
  if(document.getElementById('landscapeWrap').classList.contains('on')) renderLandscape();
}
function setTab(t){ tab=t; openCase=null; render(); }
function geoOf(c){ return c.city==='الرياض'?'riyadh':(CITIES_SA.includes(c.city)?'sa':'out'); }
function counters(type){
  const list=Store.cases.filter(c=>c.type===type);
  return '<div class="cards">'+
   card(list.length,type==='exchange'?'كل الاستبدالات':'كل الاسترجاعات')+
   card(list.filter(c=>c.status==='في انتظار الشحنة').length,'في انتظار الشحنة','amber')+
   card(list.filter(c=>['وصل المستودع','قيد الفحص'].includes(c.status)).length,'في المستودع/الفحص')+
   card(list.filter(c=>c.status==='بانتظار الاسترداد').length,'بانتظار الاسترداد','warn')+
   card(list.filter(c=>['مكتمل','مغلق'].includes(c.status)).length,'مكتملة/مغلقة')+
   card(Store.lowStock().filter(x=>x.qty===0).length,'أصناف مخزون نافدة','warn')+'</div>';
}
function card(n,l,cls){ return '<div class="card '+(cls||'')+'"><div class="n">'+n+'</div><div class="l">'+l+'</div></div>'; }
function casesView(type){
  const all=Store.cases.filter(c=>c.type===type);
  const geos=[['riyadh','الرياض'],['sa','باقي مدن السعودية'],['out','الدول الأخرى'],['all','الكل']];
  let list=geo==='all'?all:all.filter(c=>geoOf(c)===geo);
  if(query) list=list.filter(c=>(c.id+c.orderId+c.customer+c.city+model(c.model).name).includes(query));
  const chips=geos.map(([k,l])=>'<button class="'+(geo===k?'active':'')+'" onclick="geo=\''+k+'\';render()">'+l+' ('+(k==='all'?all.length:all.filter(c=>geoOf(c)===k).length)+')</button>').join('');
  const rows=list.slice(0,60).map(c=>{
    const lock=Store.locks[c.id];
    const isNew=Date.now()-c.createdAt<180000;
    let h='<tr class="'+(isNew?'newflash':'')+'"><td><b>'+c.id+'</b><div class="muted">طلب #'+c.orderId+' · '+fmtTime(c.createdAt)+'</div></td>'+
     '<td>'+esc(c.customer)+'<div class="muted" dir="ltr">'+esc(c.phone)+'</div></td>'+
     '<td>'+esc(c.city)+'<div class="muted">'+esc(c.country)+'</div></td>'+
     '<td>'+esc(model(c.model).name)+'<div class="muted">مقاس '+c.size+(type==='exchange'?' ← بديل مقاس '+c.altSize:'')+' · '+esc(c.reason)+'</div></td>'+
     '<td>'+fmtMoney(c.amount)+'<div class="muted">'+esc(c.payment)+'</div></td>'+
     '<td>'+statusBadge(c.status)+(lock?'<div class="muted">🔒 '+esc(lock.actor)+' يعدّل الآن</div>':'')+'</td>'+
     '<td>'+(c.waybill?esc(c.waybill):'—')+(c.altWaybill?'<div class="muted">بديل: '+esc(c.altWaybill)+'</div>':'')+'</td>'+
     '<td><button class="green-btn" onclick="toggleProcess(\''+c.id+'\')">معالجة الطلب</button></td></tr>';
    if(openCase===c.id) h+='<tr><td colspan="8">'+processPanel(c)+'</td></tr>';
    return h;
  }).join('');
  return counters(type)+'<div class="chips">'+chips+'</div>'+
   '<div class="toolbar"><input type="search" placeholder="ابحث برقم الحالة أو الطلب أو العميل أو المدينة" value="'+esc(query)+'" oninput="query=this.value;render();this.focus();this.setSelectionRange(this.value.length,this.value.length)">'+
   '<button class="btn small ghost" onclick="exportCases(\''+type+'\')">تصدير Excel</button>'+
   '<button class="btn small ghost" onclick="enterLandscape()">وضع الكمبيوتر العرضي</button></div>'+
   '<div class="tablewrap"><table class="grid"><tr><th>'+(type==='exchange'?'الاستبدال':'الاسترجاع')+'</th><th>العميل</th><th>المدينة</th><th>المنتج والسبب</th><th>المبلغ والدفع</th><th>الحالة</th><th>البوليصة</th><th></th></tr>'+
   (rows||'<tr><td colspan="8">لا حالات في هذا النطاق بعد — مع تشغيل المحاكاة تنزل طلبات ثم تأتي '+(type==='exchange'?'استبدالات':'استرجاعات')+'</td></tr>')+'</table></div>';
}
function toggleProcess(id){
  if(openCase===id){ openCase=null; render(); return; }
  openCase=id;
  Store.post('lock',{caseId:id,until:Date.now()+120000},'',role);
  render();
}
function guards(c){
  const g=[];
  if(c.status==='في انتظار الشحنة') g.push('الشحنة لم تصل المستودع بعد: لا يمكن إصدار بوليصة البديل ولا تأكيد الاسترداد النهائي حتى تصل وتُفحص.');
  if(c.type==='exchange' && c.status==='تم الفحص - مقبول'){
    const avail=Store.stockOf(c.warehouse,c.altModel,c.altSize);
    if(avail<=0) g.push('البديل غير متوفر في '+warehouse(c.warehouse).name+' (المقاس '+c.altSize+') — انتظر توريداً أو تحويلاً من مستودع آخر.');
    if(c.priceDiff!==0 && !c.priceSettled) g.push('يوجد فرق سعر '+fmtMoney(c.priceDiff)+' لم يُسوَّ بعد.');
  }
  if(c.type==='return' && c.status==='بانتظار الاسترداد' && REF_REQUIRED.includes(c.payment) && !c.reference)
    g.push('وسيلة الدفع '+c.payment+': رقم المرجع أو الإيصال إلزامي قبل تأكيد الاسترداد وإغلاق الحالة.');
  return g;
}
function processPanel(c){
  const o=Store.order(c.orderId)||{id:c.orderId,customer:c.customer,phone:c.phone,city:c.city,country:c.country,model:c.model,size:c.size,qty:1,amount:c.amount,payment:c.payment,waybill:c.waybill,carrier:'سمسا',warehouse:c.warehouse};
  const g=guards(c);
  const altAvail=c.type==='exchange'?Store.stockOf(c.warehouse,c.altModel,c.altSize):0;
  const modelOpts=sel=>MODELS.map(m=>'<option value="'+m.id+'"'+(sel===m.id?' selected':'')+'>'+esc(m.name)+'</option>').join('');
  const sizeOpts=sel=>SIZES.map(s=>'<option'+(sel===s?' selected':'')+'>'+s+'</option>').join('');
  const statusOpts=CASE_STATUSES.map(s=>'<option'+(c.status===s?' selected':'')+'>'+s+'</option>').join('');
  return '<div class="process"><h3>🟢 معالجة الطلب — '+(c.type==='exchange'?'استبدال ':'استرجاع ')+c.id+' (طلب #'+c.orderId+') · دورك: '+esc(role)+'</h3>'+
   (g.length?'<div class="guard">⛔ '+g.join('<br>⛔ ')+'</div>':'<div class="okbox">لا حواجز حالياً — يمكنك تنفيذ الخطوة التالية.</div>')+
   '<div class="formgrid" style="margin-top:12px">'+
   '<label>العميل<input id="f_customer" value="'+esc(c.customer)+'"></label>'+
   '<label>الجوال<input id="f_phone" value="'+esc(c.phone)+'" dir="ltr"></label>'+
   '<label>المدينة<input id="f_city" value="'+esc(c.city)+'"></label>'+
   '<label>المنتج<select id="f_model">'+modelOpts(c.model)+'</select></label>'+
   '<label>المقاس<select id="f_size">'+sizeOpts(c.size)+'</select></label>'+
   (c.type==='exchange'?'<label>البديل<select id="f_altModel">'+modelOpts(c.altModel)+'</select></label><label>مقاس البديل<select id="f_altSize">'+sizeOpts(c.altSize)+'</select></label>':'')+
   '<label>السبب<input id="f_reason" value="'+esc(c.reason)+'"></label>'+
   '<label>فرق السعر (ر.س)<input id="f_priceDiff" type="number" value="'+c.priceDiff+'"></label>'+
   '<label>فرق السعر مسوّى؟<select id="f_priceSettled"><option value="1"'+(c.priceSettled?' selected':'')+'>نعم</option><option value="0"'+(!c.priceSettled?' selected':'')+'>لا</option></select></label>'+
   '<label>الحالة<select id="f_status">'+statusOpts+'</select></label>'+
   '<label>وسيلة الدفع الأصلية (من سلة — قراءة فقط)<input value="'+esc(c.payment)+'" disabled></label>'+
   '<label>رقم مرجع الاسترداد<input id="f_reference" value="'+esc(c.reference)+'" placeholder="'+(REF_REQUIRED.includes(c.payment)?'إلزامي لوسيلة '+esc(c.payment):'اختياري')+'"></label>'+
   '<label>بوليصة الشحنة الراجعة<input id="f_waybill" value="'+esc(c.waybill)+'"></label>'+
   (c.type==='exchange'?'<label>بوليصة البديل<input id="f_altWaybill" value="'+esc(c.altWaybill)+'" placeholder="تُجلب عند الإصدار أو تُدخل يدوياً"></label>':'')+
   '<label>ملاحظات<textarea id="f_notes" rows="2">'+esc(c.notes)+'</textarea></label></div>'+
   (c.type==='exchange'?'<p class="muted">متاح البديل في '+esc(warehouse(c.warehouse).name)+': <b class="'+(altAvail<=0?'qty-out':altAvail<=3?'qty-low':'qty-ok')+'">'+altAvail+'</b> — حجز البديل ينقص المتاح فوراً.</p>':'')+
   '<div class="actions">'+
   '<button class="btn" onclick="saveCase(\''+c.id+'\')">تثبيت التعديل</button>'+
   (c.status==='في انتظار الشحنة'?'<button class="btn ghost" onclick="caseStep(\''+c.id+'\',\'وصل المستودع\',\'inspect\')">تأكيد وصول الشحنة للمستودع</button>':'')+
   (c.status==='وصل المستودع'?'<button class="btn ghost" onclick="caseStep(\''+c.id+'\',\'قيد الفحص\',\'inspect\')">بدء الفحص</button>':'')+
   (c.status==='قيد الفحص'?'<button class="btn ghost" onclick="inspectCase(\''+c.id+'\',true)">فحص: مقبول</button><button class="btn ghost danger" onclick="inspectCase(\''+c.id+'\',false)">فحص: مرفوض</button>':'')+
   (c.type==='exchange'&&c.status==='تم الفحص - مقبول'?'<button class="btn" onclick="issueAltWaybill(\''+c.id+'\')">حجز البديل وإصدار بوليصته</button>':'')+
   (c.type==='exchange'&&c.status==='تم إصدار بوليصة البديل'?'<button class="btn" onclick="caseStep(\''+c.id+'\',\'تم شحن البديل\',\'process\')">تم شحن البديل</button>':'')+
   (c.type==='exchange'&&c.status==='تم شحن البديل'?'<button class="btn" onclick="caseStep(\''+c.id+'\',\'مكتمل\',\'process\')">اكتمل الاستبدال</button>':'')+
   (c.type==='return'&&(c.status==='بانتظار الاسترداد'||c.status==='تم الفحص - مقبول')?'<button class="btn" onclick="confirmRefund(\''+c.id+'\')">تأكيد الاسترداد</button>':'')+
   '<button class="btn ghost" onclick="printInvoiceCase(\''+c.id+'\')">طباعة الفاتورة</button>'+
   '<button class="btn ghost" onclick="printCaseWaybill(\''+c.id+'\')">طباعة البوليصة</button>'+
   '<button class="btn ghost" onclick="printBoth(\''+c.id+'\')">طباعة الاثنين</button>'+
   '</div>'+
   '<h3 style="margin-top:16px">سجل الحالة والتدقيق</h3><div class="log">'+c.history.slice().reverse().map(h=>'<div>'+esc(h.msg)+'<div class="muted">'+fmtTime(h.ts)+'</div></div>').join('')+'</div></div>';
}
function saveCase(id){
  if(!can('process')) return deny('process');
  const c=Store.kase(id); const v=x=>document.getElementById(x).value;
  const patch={ customer:v('f_customer'), phone:v('f_phone'), city:v('f_city'), model:v('f_model'), size:+v('f_size'),
    reason:v('f_reason'), priceDiff:+v('f_priceDiff')||0, priceSettled:v('f_priceSettled')==='1',
    status:v('f_status'), reference:v('f_reference'), waybill:v('f_waybill'), notes:v('f_notes') };
  if(c.type==='exchange'){ patch.altModel=v('f_altModel'); patch.altSize=+v('f_altSize'); patch.altWaybill=v('f_altWaybill'); }
  Store.post('case_update',{caseId:id,patch,audit:true},'عدّل '+role+' تفاصيل '+(c.type==='exchange'?'الاستبدال ':'الاسترجاع ')+id+' وثبّت التعديل',role);
  toast('تم تثبيت التعديل وانعكس في كل النوافذ');
}
function caseStep(id,status,action){
  if(!can(action)) return deny(action);
  const c=Store.kase(id);
  Store.post('case_update',{caseId:id,patch:{status},audit:true},'صارت حالة '+(c.type==='exchange'?'الاستبدال ':'الاسترجاع ')+id+': '+status,role);
  toast('الحالة الآن: '+status);
}
function inspectCase(id,ok){
  if(!can('inspect')) return deny('inspect');
  const c=Store.kase(id);
  if(!ok){ caseStep(id,'تم الفحص - مرفوض','inspect'); return; }
  Store.post('case_update',{caseId:id,patch:{status:c.type==='return'?'بانتظار الاسترداد':'تم الفحص - مقبول'},audit:true},
    'تم فحص وقبول '+(c.type==='exchange'?'الاستبدال ':'الاسترجاع ')+id+' في '+warehouse(c.warehouse).name,role);
  Store.post('stock',{warehouse:c.warehouse,model:c.model,size:c.size,delta:1,reason:'دخول بعد فحص مقبول',ref:id},
    'زاد مخزون '+warehouse(c.warehouse).name+': '+model(c.model).name+' مقاس '+c.size+' ‏(+1) بعد قبول '+(c.type==='exchange'?'الاستبدال ':'الاسترجاع ')+id,role);
  toast('تم القبول وزاد المخزون');
}
function issueAltWaybill(id){
  if(!can('process')) return deny('process');
  const c=Store.kase(id);
  if(c.status==='في انتظار الشحنة'){ toast('ممنوع: الشحنة لم تصل بعد'); return; }
  if(c.priceDiff!==0&&!c.priceSettled){ toast('ممنوع: فرق السعر لم يُسوَّ بعد'); return; }
  if(Store.stockOf(c.warehouse,c.altModel,c.altSize)<=0){ toast('ممنوع: البديل غير متوفر في المستودع'); return; }
  const wb='SA'+Math.floor(710000000+Math.random()*89999999);
  Store.post('stock',{warehouse:c.warehouse,model:c.altModel,size:c.altSize,delta:-1,reason:'حجز بديل استبدال',ref:id},
    'حُجز بديل الاستبدال '+id+': '+model(c.altModel).name+' مقاس '+c.altSize+' ‏(-1) من '+warehouse(c.warehouse).name,role);
  Store.post('case_update',{caseId:id,patch:{status:'تم إصدار بوليصة البديل',altWaybill:wb},audit:true},
    'صدرت بوليصة البديل '+wb+' للاستبدال '+id,role);
  toast('صدرت بوليصة البديل '+wb);
}
function confirmRefund(id){
  if(!can('refund')) return deny('refund');
  const c=Store.kase(id);
  const ref=(document.getElementById('f_reference')||{}).value||c.reference;
  if(c.status==='في انتظار الشحنة'){ toast('ممنوع: الشحنة لم تصل بعد'); return; }
  if(REF_REQUIRED.includes(c.payment)&&!ref){ toast('ممنوع: رقم المرجع إلزامي لوسيلة '+c.payment); return; }
  Store.post('case_update',{caseId:id,patch:{status:'مكتمل',reference:ref||('REF-'+Math.floor(100000+Math.random()*899999))},audit:true},
    'تأكد استرداد '+fmtMoney(c.amount)+' للاسترجاع '+id+' عبر '+c.payment+' بمرجع '+(ref||'تلقائي'),role);
  Store.post('order_status',{orderId:c.orderId,status:'مسترجع'},'صارت حالة الطلب #'+c.orderId+': مسترجع',role);
  toast('تم تأكيد الاسترداد وإغلاق الاسترجاع');
}
function printInvoiceCase(id){
  const c=Store.kase(id); const o=Store.order(c.orderId);
  printDoc('فاتورة', invoiceHtml(o||{id:c.orderId,customer:c.customer,phone:c.phone,city:c.city,country:c.country,model:c.model,size:c.size,qty:1,amount:c.amount,payment:c.payment,waybill:c.waybill,carrier:'سمسا',warehouse:c.warehouse}));
}
function printCaseWaybill(id){
  const c=Store.kase(id); const o=Store.order(c.orderId);
  const base=o||{id:c.orderId,customer:c.customer,phone:c.phone,city:c.city,country:c.country,model:c.model,size:c.size,carrier:'سمسا',warehouse:c.warehouse,waybill:c.waybill};
  printDoc('بوليصة', waybillHtml(base, c.altWaybill||c.waybill, base.carrier));
}
function printBoth(id){
  const c=Store.kase(id); const o=Store.order(c.orderId);
  if(o) printDoc('فاتورة وبوليصة', invoiceHtml(o)+'<hr>'+waybillHtml(o,c.altWaybill||c.waybill,o.carrier));
}
function exportCases(type){
  exportExcel((type==='exchange'?'الاستبدالات':'الاسترجاعات')+'.xls',
   ['رقم الحالة','رقم الطلب','العميل','الجوال','المدينة','الدولة','المنتج','المقاس','البديل','مقاس البديل','السبب','المبلغ','الدفع','الحالة','البوليصة','بوليصة البديل','المرجع','المستودع'],
   Store.cases.filter(c=>c.type===type).map(c=>[c.id,c.orderId,c.customer,c.phone,c.city,c.country,model(c.model).name,c.size,c.altModel?model(c.altModel).name:'',c.altSize||'',c.reason,c.amount,c.payment,c.status,c.waybill,c.altWaybill,c.reference,warehouse(c.warehouse).name]));
}
/* ---------- المستودع والمخزون ---------- */
function qtyCls(q){ return q<=0?'qty-out':q<=3?'qty-low':'qty-ok'; }
function warehouseView(){
  const inWh=Store.cases.filter(c=>['في انتظار الشحنة','وصل المستودع','قيد الفحص'].includes(c.status));
  const low=Store.lowStock();
  const alerts=low.slice(0,6).map(x=>'<div class="alert '+(x.qty>0?'amber':'')+'">'+(x.qty===0?'نفد':'انخفض')+': '+esc(model(x.model).name)+' مقاس '+x.size+' في '+esc(warehouse(x.warehouse).name)+' — المتاح '+x.qty+'</div>').join('');
  const whCards=WAREHOUSES.map(w=>{
    let units=0; for(const m of MODELS) for(const s of SIZES) units+=Store.stockOf(w.id,m.id,s);
    const pending=inWh.filter(c=>c.warehouse===w.id).length;
    return '<div class="card"><div class="n">'+units+'</div><div class="l">'+esc(w.name)+' — قطعة</div><div class="muted">حالات بانتظار/فحص: '+pending+'</div></div>';
  }).join('');
  const head='<tr><th>المنتج</th>'+SIZES.map(s=>'<th>'+s+'</th>').join('')+'<th>الإجمالي</th></tr>';
  const rows=MODELS.map(m=>{ let t=0; const cells=SIZES.map(s=>{const q=whFilter==='all'?Store.totalStock(m.id,s):Store.stockOf(whFilter,m.id,s);t+=q;return '<td class="'+qtyCls(q)+'">'+q+'</td>';}).join('');
    return '<tr><td><b>'+esc(m.name)+'</b></td>'+cells+'<td><b>'+t+'</b></td></tr>'; }).join('');
  const moves=Store.movements.slice(0,40).map(mv=>'<tr><td>'+fmtTime(mv.ts)+'</td><td>'+esc(warehouse(mv.warehouse).name)+'</td><td>'+esc(model(mv.model).name)+' مقاس '+mv.size+'</td><td class="'+(mv.delta>0?'delta-pos':'delta-neg')+'">'+(mv.delta>0?'+':'')+mv.delta+'</td><td>'+esc(mv.reason)+'</td><td>'+esc(mv.ref)+'</td></tr>').join('');
  return '<section><h2>لوحة المستودع والمخزون</h2><div class="cards">'+whCards+'</div>'+alerts+
   '<div class="chips"><button class="'+(whFilter==='all'?'active':'')+'" onclick="whFilter=\'all\';render()">كل المستودعات</button>'+
   WAREHOUSES.map(w=>'<button class="'+(whFilter===w.id?'active':'')+'" onclick="whFilter=\''+w.id+'\';render()">'+esc(w.name)+'</button>').join('')+'</div>'+
   '<div class="tablewrap"><table class="grid">'+head+rows+'</table></div>'+
   '<h2>حالات تنتظر الشحنة أو الفحص</h2><div class="log">'+
   (inWh.slice(0,20).map(c=>'<div><b>'+c.id+'</b> '+(c.type==='exchange'?'استبدال':'استرجاع')+' — '+esc(c.customer)+' ('+esc(c.city)+') — '+statusBadge(c.status)+' <button class="green-btn" onclick="tab=\''+c.type+'\';openCase=\''+c.id+'\';render()">معالجة الطلب</button></div>').join('')||'<div>لا حالات منتظرة</div>')+'</div>'+
   '<h2>حركات المخزون</h2><div class="tablewrap"><table class="grid"><tr><th>الوقت</th><th>المستودع</th><th>المنتج</th><th>الكمية</th><th>السبب</th><th>المرجع</th></tr>'+
   (moves||'<tr><td colspan="6">لا حركات بعد</td></tr>')+'</table></div></section>';
}
function reportsView(){
  const ex=Store.cases.filter(c=>c.type==='exchange'), rt=Store.cases.filter(c=>c.type==='return');
  const refunded=rt.filter(c=>c.status==='مكتمل').reduce((a,c)=>a+c.amount,0);
  let units=0,value=0; for(const w of WAREHOUSES) for(const m of MODELS) for(const s of SIZES){const q=Store.stockOf(w.id,m.id,s);units+=q;value+=q*m.cost;}
  return '<section><h2>التقارير</h2><div class="cards">'+
   card(Store.orders.length,'طلبات في المحاكاة')+card(ex.length,'استبدالات')+card(rt.length,'استرجاعات')+
   card(fmtMoney(refunded),'استردادات مؤكدة')+card(units,'قطع المخزون كلها')+card(fmtMoney(value),'قيمة المخزون بالتكلفة')+
   card(Store.lowStock().filter(x=>x.qty===0).length,'أصناف نافدة','warn')+card(Store.movements.length,'حركات مخزون')+'</div>'+
   '<h2>سجل التدقيق والنشاط</h2><div class="log">'+
   (Store.activity.slice(0,60).map(a=>'<div>'+esc(a.msg)+'<div class="muted">'+fmtTime(a.ts)+' · '+esc(a.actor)+(a.origin==='salla'?' · من تطبيق سلة':'')+'</div></div>').join('')||'<div>لا نشاط بعد</div>')+'</div></section>';
}
function settingsView(){
  return '<section><h2>إعدادات سلة والمحاكاة</h2><div class="card">'+
   '<p><b>حالة الربط:</b> محاكاة واقعية — ربط سلة الحقيقي غير مفعّل بعد، ولا تُنفذ أوامر على حسابك الحقيقي.</p>'+
   '<p><b>المزامنة بين التطبيقين:</b> '+(Store.peerInstalled?'تطبيق سلة مثبّت على نفس الجوال — الأحداث تتزامن محلياً بين التطبيقين.':'تطبيق سلة غير مثبّت — ثبّته على نفس الجوال لتعمل المزامنة المحلية، وحتى ذلك الحين المحاكاة تعمل هنا وحدها.')+'</p>'+
   '<p><b>المتجر:</b> فوما FOMA — أحذية نسائية مريحة وطبية (www.fomashop.com). الدفع: عند الاستلام وبطاقة وتابي. التوصيل داخل الرياض 24-48 ساعة وخارجها 5-7 أيام عمل، والتتبع أرامكس أو سمسا، والاستبدال/الاسترجاع عبر واتساب خدمة العملاء. أسماء المنتجات وأسعارها في المحاكاة لقطة من الموقع وقد تتغير.</p>'+'<p><b>الإصدار:</b> '+APP_VERSION+' · كل البيانات الوهمية داخل التطبيق وتعمل دون نت من أول فتح.</p>'+
   '<div class="actions"><button class="btn ghost" onclick="enterLandscape()">وضع الكمبيوتر العرضي</button>'+
   '<button class="btn ghost danger" onclick="if(confirm(\'حذف كل الأحداث التجريبية وإعادة الضبط؟\')){Store.resetAll();toast(\'تمت إعادة الضبط\')}">حذف البيانات التجريبية وإعادة الضبط</button></div></div>'+
   '<h2>أدوار الفريق (محاكاة)</h2><div class="card">الدور الحالي: <b>'+esc(role)+'</b><div class="muted">خدمة العملاء: المعالجة والبوالص · المستودع: الوصول والفحص والمخزون · المحاسبة: تأكيد الاسترداد · الإدارة: كل شيء. بدّل الدور من أعلى الشاشة.</div></div></section>';
}
/* ---------- وضع الكمبيوتر العرضي: يملأ الشاشة ويسحب باللمس ---------- */
function enterLandscape(){
  const wrap=document.getElementById('landscapeWrap'); wrap.classList.add('on');
  renderLandscape(); toast('دوّر جوالك بيدك — اسحب بإصبعك لتحت وللجداول');
}
function exitLandscape(){ document.getElementById('landscapeWrap').classList.remove('on'); render(); }
function renderLandscape(){
  const inner=document.getElementById('landscapeInner');
  const W=window.innerWidth, H=window.innerHeight;
  inner.style.width=H+'px'; inner.style.height=W+'px';
  inner.style.transform='rotate(90deg) translateY(-100%)';
  const type=(tab==='return')?'return':'exchange';
  const list=Store.cases.filter(c=>c.type===type);
  inner.innerHTML='<div id="landscapeBar"><b>وضع الكمبيوتر العرضي — '+(type==='exchange'?'الاستبدالات':'الاسترجاعات')+' (اسحب بإصبعك لتحت وللجداول يميناً ويساراً)</b>'+
   '<button onclick="exitLandscape()">الخروج — رجوع للعمودي</button></div>'+
   '<main style="max-width:none">'+counters(type)+
   '<div class="tablewrap"><table class="grid" style="min-width:1100px"><tr><th>الحالة</th><th>الطلب</th><th>العميل</th><th>المدينة</th><th>المنتج</th><th>المقاس</th><th>البديل</th><th>المبلغ</th><th>الدفع</th><th>الحالة</th><th>البوليصة</th><th></th></tr>'+
   list.map(c=>'<tr><td><b>'+c.id+'</b></td><td>#'+c.orderId+'</td><td>'+esc(c.customer)+'</td><td>'+esc(c.city)+'</td><td>'+esc(model(c.model).name)+'</td><td>'+c.size+'</td><td>'+(c.altSize||'—')+'</td><td>'+fmtMoney(c.amount)+'</td><td>'+esc(c.payment)+'</td><td>'+statusBadge(c.status)+'</td><td>'+esc(c.altWaybill||c.waybill||'—')+'</td><td><button class="green-btn" onclick="exitLandscape();tab=\''+c.type+'\';openCase=\''+c.id+'\';render()">معالجة الطلب</button></td></tr>').join('')+
   '</table></div><div class="log" style="margin-top:14px">'+Store.activity.slice(0,25).map(a=>'<div>'+esc(a.msg)+'<div class="muted">'+fmtTime(a.ts)+'</div></div>').join('')+'</div></main>'+
   '<div class="land-scroll-btns"><button onclick="landScroll(-420)">▲</button><button onclick="landScroll(420)">▼</button></div>';
  bindLandscapeDrag(inner);
}
function landScroll(dy){ document.getElementById('landscapeInner').scrollBy({top:dy,behavior:'smooth'}); }
function bindLandscapeDrag(inner){
  if(inner._dragBound) return; inner._dragBound=true;
  let start=null, moved=false;
  inner.addEventListener('pointerdown',e=>{ start={x:e.clientX,y:e.clientY,top:inner.scrollTop,left:inner.scrollLeft,t:Date.now()}; moved=false; });
  inner.addEventListener('pointermove',e=>{
    if(!start) return;
    const dx=e.clientX-start.x, dy=e.clientY-start.y;
    if(Math.abs(dx)+Math.abs(dy)>8) moved=true;
    if(moved){
      // الحاوية مدوّرة ٩٠ درجة: حركة الإصبع الأفقية على الشاشة = تمرير عمودي داخلها
      inner.scrollTop=start.top+dx;
      inner.scrollLeft=start.left-dy;
      e.preventDefault();
    }
  },{passive:false});
  const end=e=>{ if(moved){ e.preventDefault(); e.stopPropagation(); } start=null; setTimeout(()=>moved=false,50); };
  inner.addEventListener('pointerup',end,true);
  inner.addEventListener('pointercancel',()=>{start=null;});
  inner.addEventListener('click',e=>{ if(moved){ e.preventDefault(); e.stopPropagation(); } },true);
}
window.addEventListener('resize',()=>{ if(document.getElementById('landscapeWrap').classList.contains('on')) renderLandscape(); });
Store.init('support');
Store.on(src=>{ render(); if(src==='peer' && Store.activity[0]) toast(Store.activity[0].msg); });
render(); Sim.start();
