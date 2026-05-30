'use strict';
/**
 * Fleet Command — Backend v33
 * Vercel-compatible. Uses global module-level store so data
 * survives across warm Lambda invocations on the same instance.
 * Falls back to /tmp file storage as secondary persistence.
 */
const express = require('express');
const fs      = require('fs');
const path    = require('path');
const crypto  = require('crypto');

const app  = express();
const PORT = process.env.PORT || 3000;
const IS_VERCEL   = !!(process.env.VERCEL || process.env.VERCEL_ENV);
const OWNER_EMAIL = 'privateuseonly1011@gmail.com';
const SECRET      = process.env.AUTH_SALT || 'fleet_cmd_2026';

// ─── Storage ─────────────────────────────────────────────────────────────────
// /tmp persists within the same Lambda warm instance
// global.FC_STORE persists even longer — stays until Lambda is recycled
const DATA    = '/tmp/fc_data';
const UPLOADS = DATA + '/uploads';

function mk(d)      { try { fs.mkdirSync(d,{recursive:true}); } catch(e){} }
function rd(f,def)  { try { return JSON.parse(fs.readFileSync(f,'utf8')); } catch(e){ return def; } }
function wr(f,v)    { try { mk(path.dirname(f)); fs.writeFileSync(f,JSON.stringify(v)); } catch(e){} }
function fp(k)      { return DATA+'/'+k+'.json'; }

mk(DATA); mk(UPLOADS);

// Global store — survives warm Lambda invocations
if (!global.FC_STORE) {
  global.FC_STORE = {
    users:    rd(fp('users'),    []),
    cars:     rd(fp('cars'),     []),
    bookings: rd(fp('bookings'), []),
    jobs:     rd(fp('jobs'),     []),
    clients:  rd(fp('clients'),  []),
    requests: rd(fp('requests'), []),
  };
}
const G = global.FC_STORE;
function sv(k) { G[k] && wr(fp(k), G[k]); }  // write to /tmp as backup

// ─── Auth ─────────────────────────────────────────────────────────────────────
const hsh = p => crypto.createHmac('sha256',SECRET).update(String(p)).digest('hex');

function mkTok(uid) {
  const pl  = uid+':'+Date.now();
  const sig = crypto.createHmac('sha256',SECRET).update(pl).digest('hex').slice(0,24);
  return Buffer.from(pl).toString('base64url')+'.'+sig;
}
function rdTok(tok) {
  try {
    const [e,s] = String(tok||'').split('.');
    if(!e||!s) return null;
    const pl = Buffer.from(e,'base64url').toString();
    if(crypto.createHmac('sha256',SECRET).update(pl).digest('hex').slice(0,24)!==s) return null;
    return pl.split(':')[0];
  } catch(_){ return null; }
}

// Seed owner admin once
if (!G.users.find(u=>u.email===OWNER_EMAIL)) {
  G.users.push({ id:'admin_1', name:'Admin', username:'admin', email:OWNER_EMAIL,
    password:hsh('admin123'), role:'admin', phone:'', address:'',
    dob:'', license:'', profileComplete:true, approved:true,
    createdAt:new Date().toISOString() });
  sv('users');
}

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(express.json({limit:'30mb'}));
app.use(express.urlencoded({extended:true}));
app.use((req,res,next)=>{
  res.setHeader('Access-Control-Allow-Origin','*');
  res.setHeader('Access-Control-Allow-Headers','Content-Type,x-auth-token');
  res.setHeader('Access-Control-Allow-Methods','GET,POST,PUT,PATCH,DELETE,OPTIONS');
  if(req.method==='OPTIONS') return res.sendStatus(200);
  next();
});

function auth(req,res,next){
  const uid = rdTok(req.headers['x-auth-token']);
  if(!uid) return res.status(401).json({error:'Not authenticated'});
  const u = G.users.find(u=>u.id===uid);
  if(!u) return res.status(401).json({error:'Session expired — please sign in again'});
  req.user=u; next();
}
function adminOnly(req,res,next){
  if(req.user.role!=='admin') return res.status(403).json({error:'Admins only'});
  next();
}

// ─── Health ───────────────────────────────────────────────────────────────────
app.get('/api/health',(_,res)=>res.json({
  ok:true, ts:Date.now(), env:IS_VERCEL?'vercel':'local',
  cars:G.cars.length, users:G.users.length, bookings:G.bookings.length
}));

// ─── Auth routes ──────────────────────────────────────────────────────────────
app.post('/api/auth/signup',(req,res)=>{
  try {
    const {name,username,email,password}=req.body||{};
    if(!name||!email||!password) return res.status(400).json({error:'Name, email and password required'});
    if(password.length<6)        return res.status(400).json({error:'Password must be 6+ characters'});
    const norm=email.toLowerCase().trim();
    const uname=(username||'').trim().toLowerCase();
    if(G.users.find(u=>u.email===norm))      return res.status(409).json({error:'Email already registered'});
    if(uname&&G.users.find(u=>u.username===uname)) return res.status(409).json({error:'Username taken'});
    if(uname&&!/^[a-zA-Z0-9_]{3,20}$/.test(uname)) return res.status(400).json({error:'Username: 3-20 chars, letters/numbers/_'});
    const un = uname || name.trim().toLowerCase().replace(/[^a-z0-9_]/g,'').slice(0,20)||'user'+Date.now();
    const role = norm===OWNER_EMAIL?'admin':'customer';
    const user = { id:'u_'+Date.now(), name:name.trim(), username:un, email:norm,
      password:hsh(password), role, phone:'', address:'', dob:'', license:'',
      profileComplete:false, approved:true, createdAt:new Date().toISOString() };
    G.users.push(user); sv('users');
    const {password:_,...safe}=user;
    res.json({token:mkTok(user.id),user:safe});
  } catch(e){res.status(500).json({error:e.message});}
});

app.post('/api/auth/login',(req,res)=>{
  try {
    const {email,password}=req.body||{};
    if(!email||!password) return res.status(400).json({error:'Email and password required'});
    const user=G.users.find(u=>u.email===email.toLowerCase().trim());
    if(!user||user.password!==hsh(password)) return res.status(401).json({error:'Invalid email or password'});
    const {password:_,...safe}=user;
    res.json({token:mkTok(user.id),user:safe});
  } catch(e){res.status(500).json({error:e.message});}
});

app.get('/api/auth/me',auth,(req,res)=>{ const {password:_,...s}=req.user; res.json(s); });
app.post('/api/auth/logout',(_,res)=>res.json({ok:true}));

app.put('/api/auth/profile',auth,(req,res)=>{
  const idx=G.users.findIndex(u=>u.id===req.user.id);
  if(idx<0) return res.status(404).json({error:'Not found'});
  ['name','phone','address','dob','license','avatar','profileComplete','username']
    .forEach(k=>{ if(req.body[k]!==undefined) G.users[idx][k]=req.body[k]; });
  sv('users');
  const {password:_,...s}=G.users[idx]; res.json(s);
});

app.post('/api/auth/set-password',auth,(req,res)=>{
  const {password}=req.body||{};
  if(!password||password.length<6) return res.status(400).json({error:'Min 6 characters'});
  const idx=G.users.findIndex(u=>u.id===req.user.id);
  G.users[idx].password=hsh(password);
  G.users[idx].mustChangePassword=false;
  delete G.users[idx].tempPassword;
  sv('users'); res.json({ok:true});
});

// ─── Users ────────────────────────────────────────────────────────────────────
app.get('/api/users',auth,adminOnly,(_,res)=>res.json(G.users.map(({password:_,...u})=>u)));

app.post('/api/users/create',auth,adminOnly,(req,res)=>{
  try {
    const {name,email,role,phone,address,dob,license}=req.body||{};
    if(!name||!email) return res.status(400).json({error:'Name and email required'});
    const norm=email.toLowerCase().trim();
    if(G.users.find(u=>u.email===norm)) return res.status(409).json({error:'Email already registered'});
    const tmp=Math.random().toString(36).slice(2,10);
    const un=name.trim().toLowerCase().replace(/[^a-z0-9_]/g,'').slice(0,20)||'user'+Date.now();
    const user={ id:'u_'+Date.now(), name:name.trim(), username:un, email:norm,
      password:hsh(tmp), role:role||'customer', phone:phone||'',
      address:address||'', dob:dob||'', license:license||'',
      profileComplete:false, approved:true, tempPassword:tmp,
      mustChangePassword:true, createdAt:new Date().toISOString() };
    G.users.push(user); sv('users');
    const {password:_,...safe}=user;
    res.json({...safe,tempPassword:tmp});
  } catch(e){res.status(500).json({error:e.message});}
});

app.put('/api/users/:id',auth,adminOnly,(req,res)=>{
  const idx=G.users.findIndex(u=>u.id===req.params.id);
  if(idx<0) return res.status(404).json({error:'Not found'});
  ['role','name','phone','address','dob','license','approved','username']
    .forEach(k=>{ if(req.body[k]!==undefined) G.users[idx][k]=req.body[k]; });
  sv('users');
  const {password:_,...s}=G.users[idx]; res.json(s);
});

app.delete('/api/users/:id',auth,adminOnly,(req,res)=>{
  if(req.params.id===req.user.id) return res.status(400).json({error:"Can't delete yourself"});
  G.users=G.users.filter(u=>u.id!==req.params.id); sv('users'); res.json({ok:true});
});

// ─── Cars / Fleet ─────────────────────────────────────────────────────────────
// GET /api/fleet — used by ALL portals to load cars
app.get('/api/fleet',(_,res)=>{
  // Always return cars from global store
  res.json(G.cars||[]);
});

// POST /api/cars — primary way admin adds a car
app.post('/api/cars',auth,adminOnly,(req,res)=>{
  try {
    const car={...req.body, id:req.body.id||('car_'+Date.now()),
      status:req.body.status||'available', createdAt:new Date().toISOString()};
    G.cars.push(car);
    sv('cars');
    // Broadcast to all connected clients
    try { const bc = new (require('events')).EventEmitter(); } catch(e){}
    res.status(201).json(car);
  } catch(e){res.status(500).json({error:e.message});}
});

app.put('/api/cars/:id',auth,adminOnly,(req,res)=>{
  const idx=G.cars.findIndex(c=>String(c.id)===String(req.params.id));
  if(idx<0) return res.status(404).json({error:'Car not found'});
  G.cars[idx]={...G.cars[idx],...req.body};
  sv('cars');
  res.json(G.cars[idx]);
});

app.delete('/api/cars/:id',auth,adminOnly,(req,res)=>{
  G.cars=G.cars.filter(c=>String(c.id)!==String(req.params.id));
  sv('cars');
  res.json({ok:true});
});

// ─── Data sync (usePersisted hook → PUT /api/data/:key) ───────────────────────
// This is how the admin's usePersisted syncs fc_cars to the server
app.get('/api/data',(_,res)=>res.json({fc_cars:G.cars,fc_clients:G.clients}));

app.put('/api/data/:key',(req,res)=>{
  try {
    if(req.body.value===undefined) return res.status(400).json({error:'Missing value'});
    const val=req.body.value;
    if(req.params.key==='fc_cars'){
      // Only replace if incoming array is non-empty OR current is empty
      if(Array.isArray(val) && (val.length>0 || G.cars.length===0)){
        G.cars=val; sv('cars');
      }
    }
    if(req.params.key==='fc_clients'){
      if(Array.isArray(val)) { G.clients=val; sv('clients'); }
    }
    res.json({ok:true, cars:G.cars.length});
  } catch(e){res.status(500).json({error:e.message});}
});

// ─── Clients ──────────────────────────────────────────────────────────────────
app.get('/api/clients',(_,res)=>res.json(G.clients));

// ─── Bookings ─────────────────────────────────────────────────────────────────
app.post('/api/bookings',auth,(req,res)=>{
  try {
    const b=req.body||{};
    if(!b.carId||!b.carName) return res.status(400).json({error:'carId and carName required'});
    const car = G.cars.find(c=>String(c.id)===String(b.carId));
    if(!car) return res.status(404).json({error:'Car not found'});
    if(car.status !== 'available') return res.status(400).json({error:'Car not available for booking'});
    const isCustomer=req.user.role==='customer';
    const deliveryMode = b.deliveryMode===false ? 'self' : (b.deliveryMode==='delivery'||b.deliveryMode===true ? 'delivery' : 'self');
    const status = deliveryMode === 'self' ? 'active' : 'pending_delivery';
    const booking={
      id:'bk_'+Date.now(),
      carId:b.carId, carName:b.carName,
      clientId:     isCustomer?req.user.id        :(b.clientId||null),
      clientName:   isCustomer?req.user.name       :(b.clientName||''),
      clientEmail:  isCustomer?req.user.email      :(b.clientEmail||''),
      clientPhone:  isCustomer?(req.user.phone||''):(b.clientPhone||''),
      brokerId:     isCustomer?null                :req.user.id,
      brokerName:   isCustomer?''                  :req.user.name,
      start:b.start||'', end:b.end||'',
      days:Number(b.days)||1,
      sellPrice:Number(b.sellPrice||b.pubRate||0),
      cost:Number(b.cost)||0, margin:Number(b.margin)||0,
      depositAmount:Number(b.depositAmount)||0,
      deliveryMode:deliveryMode,
      notes:b.notes||'',
      status,
      paymentConfirmed:status==='active',
      depositPaid:status==='active',
      source:isCustomer?'customer':'broker',
      createdAt:new Date().toISOString(),
    };
    G.bookings.push(booking); sv('bookings');
    // Update car status
    const ci=G.cars.findIndex(c=>String(c.id)===String(b.carId));
    if(ci>=0){
      G.cars[ci]=status==='active'
        ? {...G.cars[ci],status:'rented',renterName:booking.clientName,rentStart:b.start,rentEnd:b.end,pendingBookingId:null}
        : {...G.cars[ci],status:'pending_delivery',pendingBookingId:booking.id};
      sv('cars');
    }
    res.status(201).json(booking);
  } catch(e){res.status(500).json({error:e.message});}
});

app.get('/api/bookings',auth,(req,res)=>{
  if(req.user.role==='admin')  return res.json(G.bookings);
  if(req.user.role==='broker') return res.json(G.bookings.filter(b=>b.brokerId===req.user.id));
  res.status(403).json({error:'Not authorized'});
});

app.patch('/api/bookings/:id',auth,(req,res)=>{
  try {
    const idx=G.bookings.findIndex(b=>String(b.id)===String(req.params.id));
    if(idx<0) return res.status(404).json({error:'Booking not found'});
    ['status','paymentConfirmed','depositPaid','depositAmount','rentalAmount',
     'paymentMethod','inspection','sig','deliveredAt','returnedAt','lateReturn',
     'damageFlagged','porterJobId','notes']
      .forEach(k=>{ if(req.body[k]!==undefined) G.bookings[idx][k]=req.body[k]; });
    sv('bookings');
    const bk=G.bookings[idx];
    if(req.body.status==='active'){
      const ci=G.cars.findIndex(c=>String(c.id)===String(bk.carId));
      if(ci>=0){ G.cars[ci]={...G.cars[ci],status:'rented',renterName:bk.clientName,rentStart:bk.start,rentEnd:bk.end,pendingBookingId:null}; sv('cars'); }
    }
    if(req.body.status==='returned'){
      const ci=G.cars.findIndex(c=>String(c.id)===String(bk.carId));
      if(ci>=0){ G.cars[ci]={...G.cars[ci],status:'available',renterName:'',rentStart:'',rentEnd:'',pendingBookingId:null}; sv('cars'); }
    }
    res.json(bk);
  } catch(e){res.status(500).json({error:e.message});}
});

app.get('/api/rentals',auth,(req,res)=>{
  try {
    const uid=req.user.id, email=(req.user.email||'').toLowerCase();
    const rentals = G.bookings.filter(b=>
      String(b.clientId)===String(uid)||(b.clientEmail||'').toLowerCase()===email
    );
    res.json(rentals);
  } catch(e) {
    res.status(500).json({error:e.message});
  }
});

// ─── Booking requests ─────────────────────────────────────────────────────────
app.get('/api/booking-requests',auth,(req,res)=>{
  if(req.user.role==='admin'||req.user.role==='broker') return res.json(G.requests);
  res.json(G.requests.filter(r=>r.clientId===req.user.id));
});

app.post('/api/booking-requests',auth,(req,res)=>{
  const u=req.user,b=req.body||{};
  const rq={id:'req_'+Date.now(),carId:b.carId,carName:b.carName,
    clientId:u.id,clientName:u.name,clientEmail:u.email,
    clientPhone:u.phone||b.phone||'',start:b.start,end:b.end,
    days:b.days,notes:b.notes||'',status:'inquiry',
    createdAt:new Date().toISOString()};
  G.requests.push(rq); sv('requests');
  res.status(201).json(rq);
});

// ─── Porter jobs ──────────────────────────────────────────────────────────────
app.get('/api/porter-jobs',auth,(_,res)=>res.json(G.jobs.filter(j=>j.status!=='done')));

app.post('/api/porter-jobs',auth,(req,res)=>{
  const b=req.body||{};
  const job={id:'job_'+Date.now(),type:b.type||'dropoff',
    bookingId:b.bookingId||null,carId:b.carId,carName:b.carName,
    clientId:b.clientId||null,clientName:b.clientName||'',
    clientPhone:b.clientPhone||'',address:b.address||'',
    time:b.time||'',notes:b.notes||'',
    brokerId:req.user.id,brokerName:req.user.name,
    status:'pending',createdAt:new Date().toISOString()};
  G.jobs.push(job); sv('jobs');
  res.status(201).json(job);
});

app.patch('/api/porter-jobs/:id',auth,(req,res)=>{
  const idx=G.jobs.findIndex(j=>String(j.id)===String(req.params.id));
  if(idx<0) return res.status(404).json({error:'Job not found'});
  ['status','inspection','sig','completedAt','mileageIn','fuelLevel']
    .forEach(k=>{ if(req.body[k]!==undefined) G.jobs[idx][k]=req.body[k]; });
  sv('jobs'); res.json(G.jobs[idx]);
});

// ─── Payments / Reviews / Incidents ───────────────────────────────────────────
app.post('/api/payments/confirm',auth,(req,res)=>{
  const {rentalId,depositAmount,rentalAmount,method}=req.body||{};
  if(!rentalId) return res.status(400).json({error:'rentalId required'});
  const idx=G.bookings.findIndex(b=>String(b.id)===String(rentalId));
  if(idx>=0){
    G.bookings[idx].paymentConfirmed=true;
    G.bookings[idx].depositPaid=true;
    G.bookings[idx].paymentMethod=method||'cash';
    sv('bookings');
  }
  res.json({ok:true,rentalId,depositAmount,rentalAmount,method});
});

app.post('/api/reviews',auth,(req,res)=>{
  const {rentalId,lateReturn,damageFlagged}=req.body||{};
  const idx=G.bookings.findIndex(b=>String(b.id)===String(rentalId));
  if(idx>=0){ G.bookings[idx].reviewed=true; G.bookings[idx].lateReturn=!!lateReturn;
    G.bookings[idx].damageFlagged=!!damageFlagged; sv('bookings'); }
  res.json({ok:true});
});

app.post('/api/incidents',(req,res)=>{
  const {type}=req.body||{};
  if(!type) return res.status(400).json({error:'type required'});
  res.json({ok:true,id:'inc_'+Date.now(),...req.body,reportedAt:new Date().toISOString()});
});

// ─── Upload ───────────────────────────────────────────────────────────────────
app.post('/api/upload',(req,res)=>{
  try {
    const {data}=req.body||{};
    if(!data||!data.startsWith('data:')) return res.status(400).json({error:'Invalid image'});
    const m=data.match(/^data:([^;]+);base64,(.+)$/);
    if(!m) return res.status(400).json({error:'Bad base64'});
    const ext=m[1].includes('png')?'png':m[1].includes('gif')?'gif':'jpg';
    mk(UPLOADS);
    const fn='img_'+Date.now()+'_'+Math.random().toString(36).slice(2)+'.'+ext;
    fs.writeFileSync(UPLOADS+'/'+fn, Buffer.from(m[2],'base64'));
    res.json({url:'/uploads/'+fn});
  } catch(e){res.status(500).json({error:'Upload failed: '+e.message});}
});

app.use('/uploads',express.static(UPLOADS));
app.get('/api/events',(_,res)=>res.json({ok:true,msg:'SSE disabled on Vercel'}));

// ─── Static (local dev) ───────────────────────────────────────────────────────
if(!IS_VERCEL){
  const PUB=path.join(__dirname,'..','public');
  app.use(express.static(PUB));
  app.get('*',(_,res)=>res.sendFile(PUB+'/login.html'));
}
if(require.main===module){
  const PUB=path.join(__dirname,'..','public');
  app.use(express.static(PUB));
  app.get('*',(_,res)=>res.sendFile(PUB+'/login.html'));
  app.listen(PORT,()=>console.log('\n🚗  http://localhost:'+PORT+'\n'));
}

module.exports = app;
