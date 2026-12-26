/* محرك المحاكاة المشترك بين تطبيق سلة وتطبيق الدعم والخدمة.
   كل البيانات وهمية تجريبية داخل الحزمة، وربط سلة الحقيقي غير مفعّل.
   الحالة تُبنى من أحداث (Events) تُحفظ في التطبيقين وتُدمج دون تكرار،
   فإذا ثُبّت التطبيقان على نفس الجوال تزامنا محلياً، وكل واحد يعمل وحده أيضاً. */
'use strict';
const APP_VERSION = '1.0';
const MODELS = [
  { id:'cloud-flat', name:'فلات كعب متوسط كلاود', price:388, cost:175, cat:'كعب طبي' },
  { id:'cushion-flat', name:'فلات كعب متوسط كوشن', price:375, cost:169, cat:'كعب طبي' },
  { id:'lorisa', name:'حذاء كعب متوسط لوريسا المريح', price:249, cost:112, cat:'كعب طبي' },
  { id:'seriva', name:'حذاء كعب متوسط سيريفا المريح', price:239, cost:108, cat:'كعب طبي' },
  { id:'larivia', name:'كعب سهرة لاريفيا', price:306, cost:138, cat:'كعب طبي' },
  { id:'selaron', name:'سيلارون سليبر الطبي', price:199, cost:90, cat:'سليبر طبي' },
  { id:'marinova', name:'مارينوفا سليبر الطبي', price:159, cost:72, cat:'سليبر طبي' },
  { id:'selovara', name:'سيلوفارا سليبر الطبي', price:179, cost:81, cat:'سليبر طبي' },
  { id:'miravin', name:'كعب عالي طبي ميرافين مفتوح', price:298, cost:134, cat:'كعب طبي' },
  { id:'delamora', name:'ديلامورا سليبر الطبي', price:147, cost:66, cat:'سليبر طبي' },
  { id:'orvalina', name:'أورفالينا سليبر الطبي', price:199, cost:90, cat:'سليبر طبي' },
  { id:'marisa-mule', name:'ميول ماريسا الطبي', price:329, cost:148, cat:'سليبر طبي' },
  { id:'orlin', name:'حذاء أورلين الطبي', price:345, cost:155, cat:'طبي مريح' },
  { id:'solera', name:'سوليرا الطبي', price:377, cost:170, cat:'طبي مريح' },
  { id:'elora', name:'إيلورا كعب متوسط', price:149, cost:67, cat:'كعب طبي' },
  { id:'aliora', name:'أليورا الطبي', price:339, cost:153, cat:'طبي مريح' },
  { id:'velora', name:'فيلورا الطبي', price:347, cost:156, cat:'طبي مريح' },
  { id:'zeltra', name:'زيلترا شبشب طبي', price:399, cost:180, cat:'سليبر طبي' },
  { id:'meralis-loafer', name:'لوفر ميراليس', price:137, cost:62, cat:'لوفر' },
  { id:'merana', name:'ميرانا الطبي', price:345, cost:155, cat:'طبي مريح' },
  { id:'kalera', name:'كاليرا الطبي', price:349, cost:157, cat:'طبي مريح' },
  { id:'verona', name:'فيرونا الطبي', price:366, cost:165, cat:'طبي مريح' },
  { id:'tasila', name:'تاسيلا فلات', price:299, cost:135, cat:'فلات' },
  { id:'lumira-loafer', name:'لوفر لوميرا', price:299, cost:135, cat:'لوفر' },
];
const SIZES = [36,37,38,39,40,41,42]; // مقاسات نسائية
const WAREHOUSES = [
  { id:'ruh', name:'مستودع الرياض الرئيسي', city:'الرياض' },
  { id:'jed', name:'مستودع جدة', city:'جدة' },
  { id:'dmm', name:'مستودع الدمام', city:'الدمام' },
  { id:'kbr', name:'فرع الخبر', city:'الخبر' },
  { id:'dxb', name:'مستودع دبي', city:'دبي' },
];
const CITIES_SA = ['الرياض','جدة','الدمام','مكة المكرمة','المدينة المنورة','الخبر','أبها','تبوك','حائل','الطائف','بريدة','خميس مشيط'];
const CITIES_OUT = ['الكويت','دبي','الدوحة','المنامة','مسقط','الشارقة'];
const NAMES = ['أبو فهد','سارة العتيبي','محمد الشمري','نورة القحطاني','خالد المطيري','ريم الدوسري','عبدالله الحربي','هند الزهراني','فيصل الغامدي','لمى السبيعي','تركي العنزي','دانة الرشيدي','سلطان الهاجري','جواهر الشهري','بدر النجار','أمل الحمد','يزيد القاضي','شهد العمري','راكان السالم','منيرة الخالدي'];
const PAYMENTS = ['الدفع عند الاستلام','بطاقة','تابي','مدى','آبل باي','تحويل بنكي','محفظة']; // كما في متجر فوما
const CARRIERS = ['أرامكس','سمسا']; // شركتا التتبع في متجر فوما
const STAFF = ['أحمد (خدمة العملاء)','سارة (خدمة العملاء)','محمد (المستودع)','خالد (المستودع)','نورة (المحاسبة)','المدير'];
const ORDER_STATUSES = ['جديد','بانتظار الدفع','قيد التنفيذ','تم الشحن','تم التوصيل','ملغي','مسترجع'];
const CASE_STATUSES = ['في انتظار الشحنة','وصل المستودع','قيد الفحص','تم الفحص - مقبول','تم الفحص - مرفوض','بانتظار الاسترداد','تم إصدار بوليصة البديل','تم شحن البديل','مكتمل','مغلق'];
const REF_REQUIRED = ['تابي','تحويل بنكي','الدفع عند الاستلام','محفظة'];

function mulberry(seed){ return function(){ seed|=0; seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
const rnd = mulberry(20261226);
function pick(a){ return a[Math.floor(rnd()*a.length)]; }
function ri(a,b){ return a+Math.floor(rnd()*(b-a+1)); }
function model(id){ return MODELS.find(m=>m.id===id)||MODELS[0]; }
function warehouse(id){ return WAREHOUSES.find(w=>w.id===id)||WAREHOUSES[0]; }
function nearestWarehouse(city){
  if(['الرياض','بريدة','حائل'].includes(city)) return 'ruh';
  if(['جدة','مكة المكرمة','الطائف','المدينة المنورة','أبها','خميس مشيط','تبوك'].includes(city)) return 'jed';
  if(['الدمام'].includes(city)) return 'dmm';
  if(['الخبر'].includes(city)) return 'kbr';
  return 'dxb';
}
function shippingEstimate(city){ return city==='الرياض' ? 'داخل الرياض: 24-48 ساعة' : 'خارج الرياض: 5-7 أيام عمل'; }
function fmtMoney(n){ return Number(n||0).toLocaleString('ar-SA')+' ر.س'; }
function fmtTime(ts){
  const d=new Date(ts), now=new Date();
  const hm=d.toLocaleTimeString('ar-SA',{hour:'2-digit',minute:'2-digit'});
  if(d.toDateString()===now.toDateString()) return 'اليوم '+hm;
  const y=new Date(now-864e5); if(d.toDateString()===y.toDateString()) return 'أمس '+hm;
  return d.toLocaleDateString('ar-SA',{day:'numeric',month:'short'})+' '+hm;
}
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function uid(p){ return p+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8); }

/* ---------- البيانات الأولية الوهمية (نفسها في التطبيقين) ---------- */
function seedStock(){
  const r=mulberry(777); const stock={};
  for(const w of WAREHOUSES) for(const m of MODELS) for(const s of SIZES){
    const base = w.id==='ruh'?30 : w.id==='jed'?20 : w.id==='dmm'?15 : 10;
    let q=Math.max(1, Math.round(base*(0.55+r()*0.9) - Math.abs(s-39)*3));
    if(m.id==='zeltra'&&s===42) q=0;               // نفاد مقصود للتنبيه
    if(m.id==='solera'&&s===36&&w.id==='ruh') q=2; // انخفاض مقصود للتنبيه
    stock[w.id+'|'+m.id+'|'+s]=q;
  }
  return stock;
}
function seedOrders(now){
  const r=mulberry(4242); const out=[];
  const statuses=['تم التوصيل','تم التوصيل','تم التوصيل','تم الشحن','قيد التنفيذ','جديد','بانتظار الدفع','تم التوصيل','تم الشحن','جديد','قيد التنفيذ','تم التوصيل','ملغي','مسترجع','تم التوصيل','جديد','قيد التنفيذ','تم الشحن','تم التوصيل','بانتظار الدفع','جديد','تم التوصيل','قيد التنفيذ','تم الشحن'];
  for(let i=0;i<24;i++){
    const city = i<12 ? 'الرياض' : (i<19 ? CITIES_SA[1+Math.floor(r()*(CITIES_SA.length-1))] : CITIES_OUT[Math.floor(r()*CITIES_OUT.length)]);
    const m=MODELS[Math.floor(r()*MODELS.length)], size=SIZES[Math.floor(r()*SIZES.length)];
    const st=statuses[i], qty=r()<0.18?2:1;
    const id=String(355524300+i*7+Math.floor(r()*5));
    out.push({ id, customer:NAMES[i%NAMES.length], phone:'05'+String(10000000+Math.floor(r()*89999999)),
      city, country: CITIES_SA.includes(city)?'السعودية':(city==='الكويت'?'الكويت':city==='الدوحة'?'قطر':city==='المنامة'?'البحرين':city==='مسقط'?'عُمان':'الإمارات'),
      model:m.id, size, qty, amount:m.price*qty, payment:PAYMENTS[Math.floor(r()*PAYMENTS.length)],
      status:st, warehouse:nearestWarehouse(city),
      waybill: ['تم الشحن','تم التوصيل','مسترجع'].includes(st)? 'SA'+(700000000+i*131) : '',
      carrier: CARRIERS[i%CARRIERS.length], createdAt: now-(24-i)*36e5-Math.floor(r()*18e5),
      deliveredAt: st==='تم التوصيل'? now-(20-i)*36e5 : 0, demo:true,
      history:[{ts:now-(24-i)*36e5,msg:'تم إنشاء الطلب'}] });
  }
  return out;
}
function seedCases(now, orders){
  const delivered=orders.filter(o=>o.status==='تم التوصيل');
  const cases=[]; const reasonsX=['المقاس صغير','المقاس كبير','يريد لوناً آخر','ضيق من الأمام'];
  const reasonsR=['لم يعجبه المنتج','وجد سعراً أقل','طلب بالخطأ','الخامة لا تناسبه'];
  const stages=['في انتظار الشحنة','في انتظار الشحنة','وصل المستودع','قيد الفحص','تم الفحص - مقبول','في انتظار الشحنة','وصل المستودع','في انتظار الشحنة','قيد الفحص','تم الفحص - مقبول'];
  for(let i=0;i<10;i++){
    const o=delivered[i%delivered.length];
    cases.push({ id:'EX-'+(1001+i), type:'exchange', orderId:o.id, customer:o.customer, phone:o.phone, city:o.city, country:o.country,
      model:o.model, size:o.size, altModel:o.model, altSize:o.size>=42?41:o.size+1, reason:reasonsX[i%4],
      status:stages[i], payment:o.payment, amount:o.amount, priceDiff:0, priceSettled:true,
      waybill:o.waybill, altWaybill:'', reference:'', notes:'', warehouse:o.warehouse,
      createdAt:now-(10-i)*72e5, demo:true, history:[{ts:now-(10-i)*72e5,msg:'فتح العميل طلب استبدال'}] });
  }
  for(let i=0;i<10;i++){
    const o=delivered[(i+3)%delivered.length];
    cases.push({ id:'RT-'+(2001+i), type:'return', orderId:o.id, customer:o.customer, phone:o.phone, city:o.city, country:o.country,
      model:o.model, size:o.size, altModel:'', altSize:0, reason:reasonsR[i%4],
      status:stages[(i+2)%10]==='تم الفحص - مقبول'?'بانتظار الاسترداد':stages[(i+2)%10], payment:o.payment, amount:o.amount,
      priceDiff:0, priceSettled:true, waybill:o.waybill, altWaybill:'', reference:'', notes:'', warehouse:o.warehouse,
      createdAt:now-(9-i)*72e5, demo:true, history:[{ts:now-(9-i)*72e5,msg:'فتح العميل طلب استرجاع'}] });
  }
  return cases;
}

/* ---------- الحالة والأحداث ---------- */
const Store = {
  app:'', peerInstalled:false, events:[], seen:new Set(),
  orders:[], cases:[], stock:{}, movements:[], activity:[], audit:[], locks:{},
  sim:{ running:true, speed:1, timer:null },
  listeners:[],
  init(app){
    this.app=app;
    this.peerInstalled = !!(window.AndroidBridge && AndroidBridge.peerInstalled && AndroidBridge.peerInstalled());
    this.loadEvents();
    this.rebuild();
    setInterval(()=>{ const n=this.loadEvents(); if(n>0){ this.rebuild(); this.emit('peer'); } }, 2000);
  },
  loadEvents(){
    let raw='[]';
    try{ raw = window.AndroidBridge ? AndroidBridge.getEvents() : (localStorage.getItem('khutuwat-events')||'[]'); }catch(e){}
    let arr=[]; try{ arr=JSON.parse(raw)||[]; }catch(e){}
    let added=0;
    for(const ev of arr){ if(ev && ev.id && !this.seen.has(ev.id)){ this.seen.add(ev.id); this.events.push(ev); added++; } }
    this.events.sort((a,b)=>a.ts-b.ts);
    return added;
  },
  post(type, data, msg, actor){
    const ev=Object.assign({ id:uid('ev'), ts:Date.now(), type, msg:msg||'', actor:actor||'النظام', origin:this.app }, data||{});
    this.seen.add(ev.id); this.events.push(ev);
    try{
      if(window.AndroidBridge) AndroidBridge.postEvent(JSON.stringify(ev));
      else { const a=JSON.parse(localStorage.getItem('khutuwat-events')||'[]'); a.push(ev); localStorage.setItem('khutuwat-events',JSON.stringify(a)); }
    }catch(e){}
    this.rebuild(); this.emit('local');
    return ev;
  },
  resetAll(){
    try{ if(window.AndroidBridge) AndroidBridge.clearEvents(); else localStorage.removeItem('khutuwat-events'); }catch(e){}
    this.events=[]; this.seen=new Set(); this.rebuild(); this.emit('local');
  },
  on(fn){ this.listeners.push(fn); },
  emit(src){ for(const fn of this.listeners) try{ fn(src); }catch(e){} },
  rebuild(){
    const now=Date.now();
    this.orders=seedOrders(now); this.cases=seedCases(now,this.orders);
    this.stock=seedStock(); this.movements=[]; this.activity=[]; this.audit=[]; this.locks={};
    const byOrder={}, byCase={};
    this.orders.forEach(o=>byOrder[o.id]=o); this.cases.forEach(c=>byCase[c.id]=c);
    for(const ev of this.events){
      try{
        if(ev.type==='order' && ev.order && !byOrder[ev.order.id]){ this.orders.unshift(ev.order); byOrder[ev.order.id]=ev.order; }
        else if(ev.type==='order_status' && byOrder[ev.orderId]){ const o=byOrder[ev.orderId]; o.status=ev.status; if(ev.status==='تم التوصيل') o.deliveredAt=ev.ts; o.history.push({ts:ev.ts,msg:ev.msg}); }
        else if(ev.type==='waybill' && byOrder[ev.orderId]){ byOrder[ev.orderId].waybill=ev.waybill; byOrder[ev.orderId].carrier=ev.carrier; }
        else if(ev.type==='order_update' && byOrder[ev.orderId]){ Object.assign(byOrder[ev.orderId], ev.patch||{}); }
        else if(ev.type==='case' && ev.kase && !byCase[ev.kase.id]){ this.cases.unshift(ev.kase); byCase[ev.kase.id]=ev.kase; }
        else if(ev.type==='case_update' && byCase[ev.caseId]){ const c=byCase[ev.caseId]; Object.assign(c, ev.patch||{}); c.history.push({ts:ev.ts,msg:ev.msg}); }
        else if(ev.type==='stock'){ const k=ev.warehouse+'|'+ev.model+'|'+ev.size; this.stock[k]=(this.stock[k]||0)+ev.delta;
          this.movements.unshift({ts:ev.ts,warehouse:ev.warehouse,model:ev.model,size:ev.size,delta:ev.delta,reason:ev.reason,ref:ev.ref||'',actor:ev.actor}); }
        else if(ev.type==='lock'){ if(ev.until>Date.now()) this.locks[ev.caseId]={actor:ev.actor,until:ev.until}; else delete this.locks[ev.caseId]; }
        if(ev.msg) this.activity.unshift({ts:ev.ts,msg:ev.msg,actor:ev.actor,origin:ev.origin});
        if(ev.type==='audit' || ev.audit) this.audit.unshift({ts:ev.ts,actor:ev.actor,msg:ev.msg});
      }catch(e){}
    }
    this.orders.sort((a,b)=>b.createdAt-a.createdAt);
    this.cases.sort((a,b)=>b.createdAt-a.createdAt);
  },
  stockOf(w,m,s){ return this.stock[w+'|'+m+'|'+s]||0; },
  totalStock(m,s){ return WAREHOUSES.reduce((a,w)=>a+this.stockOf(w.id,m,s),0); },
  lowStock(){
    const out=[];
    for(const w of WAREHOUSES) for(const m of MODELS) for(const s of SIZES){
      const q=this.stockOf(w.id,m.id,s);
      if(q<=3) out.push({warehouse:w.id,model:m.id,size:s,qty:q});
    }
    return out.sort((a,b)=>a.qty-b.qty);
  },
  order(id){ return this.orders.find(o=>o.id===id); },
  kase(id){ return this.cases.find(c=>c.id===id); },
};

/* ---------- المحاكاة الواقعية: طلبات تنزل، ثم بعد التوصيل تأتي استبدالات واسترجاعات ---------- */
const Sim = {
  counter: Math.floor(Math.random()*400),
  start(){
    this.stop();
    if(!Store.sim.running) return;
    const base=9000/Store.sim.speed;
    Store.sim.timer=setInterval(()=>this.tick(), base);
    setTimeout(()=>this.tick(), 2500); // أول طلب ينزل سريعاً بعد الفتح
  },
  stop(){ if(Store.sim.timer) clearInterval(Store.sim.timer); Store.sim.timer=null; },
  owner(){
    // تطبيق سلة يولّد الطلبات النازلة؛ الدعم يولّدها فقط إن لم يكن تطبيق سلة مثبّتاً
    if(Store.app==='salla') return true;
    return !Store.peerInstalled;
  },
  tick(){
    if(!Store.sim.running) return;
    const roll=Math.random();
    if(this.owner()){
      if(roll<0.42) return this.newOrder();
      if(roll<0.72) return this.advanceOrder();
      if(roll<0.86) return this.customerCase();
      if(roll<0.93) return this.stockArrival();
      return this.transfer();
    } else {
      // الدعم مع وجود تطبيق سلة: يتقدم بخطوات الحالات والمستودع فقط
      if(roll<0.7) return this.advanceCase();
      if(roll<0.85) return this.stockArrival();
      return this.transfer();
    }
  },
  newOrder(){
    const city = Math.random()<0.5 ? 'الرياض' : (Math.random()<0.8 ? pick(CITIES_SA.slice(1)) : pick(CITIES_OUT));
    const wh=nearestWarehouse(city);
    // اختيار موديل ومقاس متوفر فعلاً في المستودع الأقرب، وإلا من أي مستودع
    let m=pick(MODELS), size=pick(SIZES), from=wh;
    if(Store.stockOf(wh,m.id,size)<=0){
      const alt=WAREHOUSES.find(w=>Store.stockOf(w.id,m.id,size)>0);
      if(alt) from=alt.id; else { const avail=MODELS.filter(x=>Store.totalStock(x.id,size)>0); if(avail.length) m=pick(avail); }
    }
    const qty=(Math.random()<0.15 && Store.stockOf(from,m.id,size)>=2)?2:1;
    const payment=pick(PAYMENTS);
    const id=String(355525000+(++this.counter)*3+ri(0,2));
    const order={ id, customer:pick(NAMES), phone:'05'+ri(10000000,99999999), city,
      country:CITIES_SA.includes(city)?'السعودية':(city==='الكويت'?'الكويت':city==='الدوحة'?'قطر':city==='المنامة'?'البحرين':city==='مسقط'?'عُمان':'الإمارات'),
      model:m.id, size, qty, amount:m.price*qty, payment,
      status:(payment==='تحويل بنكي')?'بانتظار الدفع':'جديد', warehouse:from, waybill:'', carrier:pick(CARRIERS),
      createdAt:Date.now(), deliveredAt:0, demo:true, history:[{ts:Date.now(),msg:'نزل طلب جديد'}] };
    Store.post('order',{order},'نزل طلب جديد #'+id+' — '+order.customer+' من '+city+' — '+m.name+' مقاس '+size+' — '+fmtMoney(order.amount),'عميل');
    Store.post('stock',{warehouse:from,model:m.id,size,delta:-qty,reason:'خروج لطلب جديد',ref:id},
      'نقص مخزون '+warehouse(from).name+': '+m.name+' مقاس '+size+' ‏(-'+qty+') للطلب #'+id,'المستودع');
    const left=Store.stockOf(from,m.id,size);
    if(left<=0) Store.post('audit',{},'تنبيه نفاد مخزون: '+m.name+' مقاس '+size+' في '+warehouse(from).name,'النظام');
    else if(left<=3) Store.post('audit',{},'تنبيه انخفاض مخزون: '+m.name+' مقاس '+size+' في '+warehouse(from).name+' — بقي '+left,'النظام');
  },
  advanceOrder(){
    const flow={'بانتظار الدفع':'جديد','جديد':'قيد التنفيذ','قيد التنفيذ':'تم الشحن','تم الشحن':'تم التوصيل'};
    const cand=Store.orders.filter(o=>flow[o.status]);
    if(!cand.length) return this.newOrder();
    const o=pick(cand.slice(0,14)); const next=flow[o.status];
    if(next==='قيد التنفيذ' && !o.waybill){
      const wb='SA'+ri(710000000,799999999);
      Store.post('waybill',{orderId:o.id,waybill:wb,carrier:o.carrier},'صدرت بوليصة '+wb+' للطلب #'+o.id+' مع '+o.carrier,'المستودع');
    }
    if(Math.random()<0.04 && o.status==='جديد'){
      Store.post('order_status',{orderId:o.id,status:'ملغي'},'ألغى العميل الطلب #'+o.id,'عميل');
      Store.post('stock',{warehouse:o.warehouse,model:o.model,size:o.size,delta:o.qty,reason:'رجوع مخزون بعد إلغاء',ref:o.id},
        'رجع للمخزون '+model(o.model).name+' مقاس '+o.size+' ‏(+'+o.qty+') بعد إلغاء الطلب #'+o.id,'المستودع');
      return;
    }
    const msgs={'جديد':'تم تأكيد دفع الطلب #'+o.id+' ('+o.payment+')','قيد التنفيذ':'بدأ تجهيز الطلب #'+o.id+' في '+warehouse(o.warehouse).name,
      'تم الشحن':'تم شحن الطلب #'+o.id+' إلى '+o.city,'تم التوصيل':'تم توصيل الطلب #'+o.id+' إلى '+o.customer+' في '+o.city};
    Store.post('order_status',{orderId:o.id,status:next},msgs[next], next==='تم التوصيل'?'شركة الشحن':'فريق المتجر');
  },
  customerCase(){
    // الاستبدالات والاسترجاعات تأتي بعد توصيل الطلب
    const delivered=Store.orders.filter(o=>o.status==='تم التوصيل' && !Store.cases.some(c=>c.orderId===o.id && c.status!=='مغلق' && c.status!=='مكتمل'));
    if(!delivered.length) return this.advanceOrder();
    const o=pick(delivered.slice(0,16));
    const isEx=Math.random()<0.6;
    const id=(isEx?'EX-':'RT-')+ri(3000,9999);
    const kase={ id, type:isEx?'exchange':'return', orderId:o.id, customer:o.customer, phone:o.phone, city:o.city, country:o.country,
      model:o.model, size:o.size, altModel:isEx?o.model:'', altSize:isEx?(o.size>=42?41:o.size<=36?37:o.size+(Math.random()<0.5?1:-1)):0,
      reason:isEx?pick(['المقاس صغير','المقاس كبير','يريد لوناً آخر','ضيق من الأمام']):pick(['لم يعجبه المنتج','وجد سعراً أقل','طلب بالخطأ','الخامة لا تناسبه']),
      status:'في انتظار الشحنة', payment:o.payment, amount:o.amount, priceDiff:0, priceSettled:true,
      waybill:o.waybill, altWaybill:'', reference:'', notes:'', warehouse:o.warehouse,
      createdAt:Date.now(), demo:true, history:[{ts:Date.now(),msg:'فتح العميل طلب '+(isEx?'استبدال':'استرجاع')}] };
    Store.post('case',{kase},(isEx?'جاء طلب استبدال ':'جاء طلب استرجاع ')+id+' على الطلب #'+o.id+' — '+o.customer+' ('+o.city+') — الحالة: في انتظار الشحنة','عميل');
  },
  advanceCase(){
    const flow={'في انتظار الشحنة':'وصل المستودع','وصل المستودع':'قيد الفحص','قيد الفحص':'تم الفحص - مقبول'};
    const cand=Store.cases.filter(c=>flow[c.status]);
    if(!cand.length) return;
    const c=pick(cand.slice(0,14)); const next=flow[c.status];
    Store.post('case_update',{caseId:c.id,patch:{status:next}},
      (next==='وصل المستودع'?'وصلت شحنة ':(next==='قيد الفحص'?'بدأ فحص ':'تم فحص وقبول '))+(c.type==='exchange'?'الاستبدال ':'الاسترجاع ')+c.id+' في '+warehouse(c.warehouse).name,
      pick(STAFF));
    if(next==='تم الفحص - مقبول'){
      Store.post('stock',{warehouse:c.warehouse,model:c.model,size:c.size,delta:1,reason:'دخول بعد فحص '+(c.type==='exchange'?'استبدال':'استرجاع')+' مقبول',ref:c.id},
        'زاد مخزون '+warehouse(c.warehouse).name+': '+model(c.model).name+' مقاس '+c.size+' ‏(+1) بعد قبول '+(c.type==='exchange'?'الاستبدال ':'الاسترجاع ')+c.id,'المستودع');
      if(c.type==='return'){
        Store.post('case_update',{caseId:c.id,patch:{status:'بانتظار الاسترداد'}},'الاسترجاع '+c.id+' بانتظار تأكيد الاسترداد ('+c.payment+')','المحاسبة');
      }
    }
  },
  stockArrival(){
    const w=pick(WAREHOUSES), m=pick(MODELS), size=pick(SIZES), qty=ri(6,24);
    Store.post('stock',{warehouse:w.id,model:m.id,size,delta:qty,reason:'دخول توريد من المورد',ref:'PO-'+ri(1000,9999)},
      'وصل توريد إلى '+w.name+': '+m.name+' مقاس '+size+' ‏(+'+qty+')','المستودع');
  },
  transfer(){
    const from=pick(WAREHOUSES); let to=pick(WAREHOUSES); if(to.id===from.id) to=WAREHOUSES[(WAREHOUSES.indexOf(from)+1)%WAREHOUSES.length];
    const m=pick(MODELS), size=pick(SIZES);
    const avail=Store.stockOf(from.id,m.id,size); if(avail<3) return;
    const qty=Math.min(avail-1, ri(2,6));
    Store.post('stock',{warehouse:from.id,model:m.id,size,delta:-qty,reason:'تحويل إلى '+to.name,ref:'TR-'+ri(1000,9999)},
      'تحويل مخزون: '+m.name+' مقاس '+size+' ‏('+qty+') من '+from.name+' إلى '+to.name,'المستودع');
    Store.post('stock',{warehouse:to.id,model:m.id,size,delta:qty,reason:'تحويل من '+from.name,ref:'TR'},'','المستودع');
  },
};

/* ---------- أدوات واجهة مشتركة ---------- */
function statusBadge(st){
  const colors={'جديد':'#1565c0','بانتظار الدفع':'#b26a00','قيد التنفيذ':'#6a4fb3','تم الشحن':'#00838f','تم التوصيل':'#1b7a43','ملغي':'#b3261e','مسترجع':'#795548',
    'في انتظار الشحنة':'#b26a00','وصل المستودع':'#1565c0','قيد الفحص':'#6a4fb3','تم الفحص - مقبول':'#1b7a43','تم الفحص - مرفوض':'#b3261e','بانتظار الاسترداد':'#ad1457',
    'تم إصدار بوليصة البديل':'#00838f','تم شحن البديل':'#00838f','مكتمل':'#1b7a43','مغلق':'#666'};
  const c=colors[st]||'#555';
  return '<span class="badge" style="background:'+c+'1a;color:'+c+';border-color:'+c+'55">'+esc(st)+'</span>';
}
function toast(msg){
  let t=document.getElementById('toast');
  if(!t){ t=document.createElement('div'); t.id='toast'; document.body.appendChild(t); }
  t.textContent=msg; t.classList.add('show');
  clearTimeout(t._h); t._h=setTimeout(()=>t.classList.remove('show'), 3200);
}
function barcodeHtml(code){
  let bars=''; const s=String(code||'');
  for(let i=0;i<s.length;i++){ const n=s.charCodeAt(i)%4+1; bars+='<span style="width:'+n+'px"></span><span class="sp" style="width:'+(n%3+1)+'px"></span>'; }
  return '<div class="barcode">'+bars+'</div><div class="barcode-num">'+esc(s)+'</div>';
}
function printDoc(title, inner){
  const html='<!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><style>'+
    'body{font-family:sans-serif;padding:24px;color:#222}h1{font-size:20px}.box{border:2px solid #14532d;border-radius:12px;padding:16px}'+
    'table{width:100%;border-collapse:collapse}td{padding:6px;border-bottom:1px solid #ddd}.barcode{display:flex;align-items:stretch;height:64px;direction:ltr}'+
    '.barcode span{background:#000}.barcode span.sp{background:#fff}.barcode-num{text-align:center;letter-spacing:2px;direction:ltr}'+
    '.demo{color:#b26a00;font-weight:bold}</style></head><body>'+inner+'</body></html>';
  if(window.AndroidBridge && AndroidBridge.printHtml) AndroidBridge.printHtml(html, title);
  else { const w=window.open('','_blank'); w.document.write(html); w.document.close(); w.print(); }
}
function invoiceHtml(o){
  return '<div class="box"><h1>فاتورة طلب #'+esc(o.id)+' <span class="demo">(تجريبي/محاكاة)</span></h1>'+
  '<table><tr><td>العميل</td><td>'+esc(o.customer)+' — '+esc(o.phone)+'</td></tr>'+
  '<tr><td>المدينة</td><td>'+esc(o.city)+'، '+esc(o.country)+'</td></tr>'+
  '<tr><td>المنتج</td><td>'+esc(model(o.model).name)+' — مقاس '+o.size+' × '+o.qty+'</td></tr>'+
  '<tr><td>الدفع</td><td>'+esc(o.payment)+'</td></tr>'+
  '<tr><td>المبلغ</td><td><b>'+fmtMoney(o.amount)+'</b></td></tr>'+
  '<tr><td>البوليصة</td><td>'+esc(o.waybill||'—')+' ('+esc(o.carrier)+')</td></tr></table></div>';
}
function waybillHtml(o, wb, carrier){
  return '<div class="box"><h1>بوليصة شحن <span class="demo">(تجريبي/محاكاة)</span></h1>'+
  '<p>المرسل: متجر فوما FOMA للأحذية النسائية المريحة والطبية — '+esc(warehouse(o.warehouse).name)+'</p>'+
  '<p>المستلم: <b>'+esc(o.customer)+'</b> — '+esc(o.phone)+'<br>'+esc(o.city)+'، '+esc(o.country)+'</p>'+
  '<p>الطلب #'+esc(o.id)+' — '+esc(model(o.model).name)+' مقاس '+o.size+' — '+esc(carrier||o.carrier)+'</p>'+
  barcodeHtml(wb||o.waybill)+'</div>';
}
function exportExcel(filename, headers, rows){
  const cell=v=>'<Cell><Data ss:Type="'+(typeof v==='number'?'Number':'String')+'">'+esc(v)+'</Data></Cell>';
  const xml='<?xml version="1.0" encoding="UTF-8"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="Sheet1"><Table>'+
    '<Row>'+headers.map(cell).join('')+'</Row>'+rows.map(r=>'<Row>'+r.map(cell).join('')+'</Row>').join('')+'</Table></Worksheet></Workbook>';
  if(window.AndroidBridge && AndroidBridge.saveFile) AndroidBridge.saveFile(filename, xml, 'application/vnd.ms-excel');
  else { const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([xml],{type:'application/vnd.ms-excel'})); a.download=filename; a.click(); }
  toast('تم تصدير ملف Excel: '+filename);
}
function simControlsHtml(){
  return '<div class="simbar"><span class="simdot '+(Store.sim.running?'on':'')+'"></span>'+
    '<b>المحاكاة الواقعية</b><span class="muted">طلبات تنزل، ثم بعد التوصيل تأتي استبدالات واسترجاعات — بيانات تجريبية، ربط سلة الحقيقي غير مفعّل</span>'+
    '<button class="btn small" onclick="toggleSim()">'+(Store.sim.running?'إيقاف':'تشغيل')+'</button>'+
    '<select onchange="setSpeed(this.value)"><option value="0.5"'+(Store.sim.speed===0.5?' selected':'')+'>بطيئة</option>'+
    '<option value="1"'+(Store.sim.speed===1?' selected':'')+'>عادية</option><option value="2"'+(Store.sim.speed===2?' selected':'')+'>سريعة</option>'+
    '<option value="4"'+(Store.sim.speed===4?' selected':'')+'>سريعة جداً</option></select>'+
    '<button class="btn small ghost" onclick="Sim.tick();toast(\'حدث محاكاة الآن\')">حدث الآن</button>'+
    '<button class="btn small ghost danger" onclick="if(confirm(\'إعادة ضبط المحاكاة وحذف كل الأحداث التجريبية؟\')){Store.resetAll();toast(\'تمت إعادة الضبط\')}">إعادة ضبط</button></div>';
}
function toggleSim(){ Store.sim.running=!Store.sim.running; if(Store.sim.running) Sim.start(); else Sim.stop(); render(); }
function setSpeed(v){ Store.sim.speed=parseFloat(v); Sim.start(); }
