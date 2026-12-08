import React, { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js"
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from "react-leaflet";
import L from "leaflet";
import { Crown, Map as MapIcon, Target, LogOut, Plus, CheckCircle2, LockKeyhole, Trophy } from "lucide-react";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = url && key ? createClient(url, key) : null;
const pin = L.divIcon({ className: "game-pin", html: "✦", iconSize: [30,30], iconAnchor: [15,15] });

function Auth({ onSignedIn }) {
  const [mode,setMode] = useState("in"), [email,setEmail] = useState(""), [password,setPassword] = useState(""), [msg,setMsg] = useState("");
  async function submit(e) {
    e.preventDefault(); setMsg("");
    const result = mode === "in"
      ? await supabase.auth.signInWithPassword({email,password})
      : await supabase.auth.signUp({email,password});
    if (result.error) setMsg(result.error.message);
    else if (mode === "up") setMsg("Account created. Check your email to confirm, then sign in.");
    else onSignedIn(result.data.user);
  }
  return <main className="auth-shell"><section className="auth-card">
    <p className="eyebrow">GREATER MANCHESTER · 2026</p><h1>KALOK <em>VI</em></h1><h2>THE GIRLFRIEND CHRONICLES</h2>
    <p className="muted">Your mission starts here.</p>
    <form onSubmit={submit}><label>Email address</label><input type="email" value={email} onChange={e=>setEmail(e.target.value)} required placeholder="you@example.com"/>
      <label>Password</label><input type="password" value={password} onChange={e=>setPassword(e.target.value)} required minLength="8" placeholder="At least 8 characters"/>
      <button className="primary wide">{mode==="in"?"LOG IN":"CREATE ACCOUNT"}</button></form>
    <button className="link" onClick={()=>setMode(mode==="in"?"up":"in")}>{mode==="in"?"Need an account? Sign up":"Already registered? Log in"}</button>
    {msg && <p className="notice">{msg}</p>}
  </section></main>;
}
function LocationPicker({ onPick }) {
  useMapEvents({
    click(e) {
      onPick(e.latlng);
    }
  });
  return null;
}
export default function App() {
  const [locationName, setLocationName] = useState("");
const [missionLocation, setMissionLocation] = useState(null);
  const [session,setSession] = useState(null), [profile,setProfile] = useState(null), [missions,setMissions] = useState([]);
  const [tab,setTab] = useState("missions"), [title,setTitle] = useState(""), [description,setDescription] = useState(""), [xp,setXp] = useState(250), [kind,setKind] = useState("Side quest"), [busy,setBusy] = useState(false), [error,setError] = useState("");
  useEffect(()=>{
    if (!supabase) return;
    supabase.auth.getSession().then(({data})=>setSession(data.session));
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,s)=>setSession(s));
    return ()=>subscription.unsubscribe();
  },[]);
  useEffect(()=>{ if(session?.user) load(); else {setProfile(null);setMissions([]);} },[session]);
  async function load(){
    setError("");
    const [{data:p,error:pe},{data:m,error:me}] = await Promise.all([
      supabase.from("profiles").select("*").eq("id",session.user.id).single(),
    supabase.from("missions").select("*, mission_submissions(id,mission_id,status,submitted_at,player_id)").order("created_at",{ascending:false})
    ]);
   if(pe) setError("Profile error: " + pe.message);
    else setProfile(p);
    if(me) setError(me.message); else setMissions(m||[]);
  }
  async function createMission(e){
    e.preventDefault(); setBusy(true); setError("");
    const {error:e2}=await supabase.from("missions").insert({
  title,
  description,
  xp,
  kind,
  active: true,
  location_name: locationName || null,
  latitude: missionLocation?.lat ?? null,
  longitude: missionLocation?.lng ?? null
});
if(e2) setError(e2.message);
    else {
  setTitle("");
  setDescription("");
  setLocationName("");
  setMissionLocation(null);
  await load();
}
    setBusy(false);
  }
  async function submitMission(id){
    setBusy(true); setError("");
    const {error:e2}=await supabase.from("mission_submissions").insert({mission_id:id,player_id:session.user.id,status:"pending"});
    if(e2) setError(e2.message); else await load();
    setBusy(false);
  }
  async function reviewSubmission(id,status){
    setBusy(true);
    const {error:e2}=await supabase.from("mission_submissions").update({status,reviewed_at:new Date().toISOString()}).eq("id",id);
    if(e2) setError(e2.message); else await load();
    setBusy(false);
  }
  async function signOut(){await supabase.auth.signOut();}
  if(!supabase) return <main className="auth-shell"><section className="auth-card"><h1>KALOK <em>VI</em></h1><h2>SETUP NEEDED</h2><p>Add your Supabase project URL and anon key to a local <code>.env</code> file. See README for the safe setup steps.</p></section></main>;
  if(!session) return <Auth onSignedIn={()=>{}}/>;
  const isAdmin = profile?.role === "admin";
  const pending = missions.flatMap(m=>(m.mission_submissions||[]).filter(s=>s.status==="pending").map(s=>({...s,mission:m})));
  const approved = missions.flatMap(m=>(m.mission_submissions||[]).filter(s=>s.status==="approved"));
  const earned = approved.reduce((n,s)=>n+(missions.find(m=>m.id===s.mission_id)?.xp||0),0);
  return <div className="app"><header className="top"><div><p className="eyebrow">ROCHDALE × ATHERTON</p><h1>KALOK <em>VI</em></h1><p className="subtitle">THE GIRLFRIEND CHRONICLES</p></div><button className="icon-btn" onClick={signOut} title="Sign out"><LogOut/></button></header>
    <section className="stats"><div><span>PLAYER</span><b>{profile?.display_name||session.user.email}</b></div><div><span>ROLE</span><b>{isAdmin?"MISSION CONTROL":"PLAYER"}</b></div><div><span>XP BANK</span><b className="pink">{earned}</b></div></section>
    <nav className="tabs"><button className={tab==="missions"?"active":""} onClick={()=>setTab("missions")}><Target/> Missions</button><button className={tab==="map"?"active":""} onClick={()=>setTab("map")}><MapIcon/> Map</button>{isAdmin&&<button className={tab==="admin"?"active":""} onClick={()=>setTab("admin")}><Crown/> Moll HQ {pending.length>0&&<i>{pending.length}</i>}</button>}</nav>
    {error&&<p className="notice">{error}</p>}
    {tab==="map"&&<section className="panel"><h2>THE TERRITORIES</h2><p className="muted">Two territories. One girlfriend. Endless missions.</p><div className="map"><MapContainer center={[53.57,-2.35]} zoom={10} scrollWheelZoom={false}><TileLayer attribution='&copy; OpenStreetMap contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"/><Marker position={[53.617,-2.155]} icon={pin}><Popup>Moll's territory · Rochdale</Popup></Marker><Marker position={[53.523,-2.493]} icon={pin}><Popup>Kalok's territory · Atherton</Popup></Marker>{missions.filter(m =>
  m.active &&
  m.latitude != null &&
  m.longitude != null
).map(m => (
  <Marker
    key={m.id}
    position={[m.latitude, m.longitude]}
    icon={pin}
  >
    <Popup>
      <strong>{m.title}</strong>
      <p>{m.location_name}</p>
      <p>{m.description}</p>
      <b>Reward: {m.xp} XP</b>
      <p>
        <a
          href={`https://www.google.com/maps/dir/?api=1&destination=${m.latitude},${m.longitude}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Get directions
        </a>
      </p>
    </Popup>
  </Marker>
))}</MapContainer></div><p className="muted small">Pins show town centres, not private addresses.</p></section>}
    {tab==="missions"&&<section className="mission-list"><div className="section-head"><h2>ACTIVE MISSIONS</h2><span>{missions.filter(m=>m.active).length} AVAILABLE</span></div>{missions.filter(m=>m.active).map(m=>{const mine=(m.mission_submissions||[]).find(s=>s.player_id===session.user.id);return <article className="mission" key={m.id}><div className="mission-meta"><span>{m.kind}</span><b>+{m.xp} XP</b></div><h3>{m.title}</h3><p>{m.description}</p>{mine?<div className="status"><CheckCircle2 size={16}/> {mine.status==="pending"?"AWAITING MOLL'S APPROVAL":mine.status.toUpperCase()}</div>:<button className="primary wide" disabled={busy||isAdmin} onClick={()=>submitMission(m.id)}>{isAdmin?"PLAYER VIEW ONLY":"SUBMIT MISSION COMPLETE"}</button>}</article>})}{missions.length===0&&<p className="muted">No missions yet. Moll is preparing your assignments…</p>}</section>}
    {tab==="admin"&&isAdmin&&<section className="panel"><h2><Crown/> MOLL'S MISSION CONTROL</h2><form onSubmit={createMission} className="mission-form"><label>Mission title</label><input value={title} onChange={e=>setTitle(e.target.value)} required placeholder="OPERATION: DATE NIGHT"/><label>Instructions</label><textarea value={description} onChange={e=>setDescription(e.target.value)} required placeholder="What must Kalok do?"/><label>Mission type</label><select value={kind} onChange={e=>setKind(e.target.value)}><option>Main mission</option><option>Side quest</option><option>Romance</option><option>Daily mission</option><option>Secret mission</option></select><label>Mission location (optional)</label>
<input
  value={locationName}
  onChange={e=>setLocationName(e.target.value)}
  placeholder="Enter place name"
/>
<p className="muted">Tap the map to choose a destination.</p>
<div className="map">
  <MapContainer center={[53.57,-2.35]} zoom={10}>
    <TileLayer
      attribution="&copy; OpenStreetMap contributors"
      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
    />
    <LocationPicker onPick={setMissionLocation}/>
    {missionLocation && (
      <Marker position={missionLocation}/>
    )}
  </MapContainer>
</div>
{missionLocation && (
  <p className="muted">📍 Location selected!</p>
)}
<button type="button" onClick={()=>{
  setMissionLocation(null);
  setLocationName("");
}}>
  Clear location
</button>
<label>XP reward</label><select value={xp} onChange={e=>setXp(Number(e.target.value))}><option value="100">100 XP</option><option value="250">250 XP</option><option value="500">500 XP</option><option value="1000">1,000 XP</option><option value="2000">2,000 XP</option></select><button className="primary wide" disabled={busy}><Plus/> CREATE MISSION</button></form><h2 className="review-title"><Trophy/> COMPLETION REQUESTS ({pending.length})</h2>{pending.map(s=><div className="review" key={s.id}><div><b>{s.mission.title}</b><p className="muted small">Submitted by player</p></div><button onClick={()=>reviewSubmission(s.id,"approved")}>Approve</button><button className="reject" onClick={()=>reviewSubmission(s.id,"rejected")}>Reject</button></div>)}</section>}
    <footer>PROPERTY OF MOLL · KALOK HAS PLAYER ACCESS ONLY</footer>
  </div>;
}
