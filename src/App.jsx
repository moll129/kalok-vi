
import React, { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from "react-leaflet";
import L from "leaflet";
import BlackMarket from "./BlackMarket";
import MysteryVault from "./MysteryVault";
import PlayerRank from "./PlayerRank";
import BoyfriendLicence from "./BoyfriendLicence";
import LuckyWheel from "./LuckyWheel";
import GirlfriendComplaints from "./GirlfriendComplaints";
import Kiki from "./Kiki";
import GirlfriendStatus from "./GirlfriendStatus";
import CountdownCentre from "./CountdownCentre";
import HomeScreen from "./HomeScreen";
import LoadingScreen from "./LoadingScreen";
import BottomNav from "./BottomNav";
import RankPromotion from "./RankPromotion";
import BoyfriendContract from "./BoyfriendContract";
import MollokMessages from "./MollokMessages";
import PushNotifications from "./PushNotifications";
import { EvidencePicker, EvidenceViewer, uploadEvidence } from "./MissionEvidence";
import { Crown, Map as MapIcon, Target, LogOut, Plus, CheckCircle2, Trophy } from "lucide-react";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = url && key ? createClient(url, key) : null;

const pin = L.divIcon({
  className: "game-pin",
  html: "✦",
  iconSize: [30,30],
  iconAnchor: [15,15]
});

function Auth() {
  const [mode,setMode] = useState("in");
  const [email,setEmail] = useState("");
  const [password,setPassword] = useState("");
  const [msg,setMsg] = useState("");

  async function submit(e) {
    e.preventDefault();
    setMsg("");

    const result = mode === "in"
      ? await supabase.auth.signInWithPassword({email,password})
      : await supabase.auth.signUp({email,password});

    if(result.error) setMsg(result.error.message);
    else if(mode === "up") setMsg("Account created. Check your email to confirm, then sign in.");
  }

  return (
    <main className="auth-shell">
      <section className="auth-card">
        <p className="eyebrow">GREATER MANCHESTER · 2026</p>
        <h1>KALOK <em>VI</em></h1>
        <h2>THE GIRLFRIEND CHRONICLES</h2>
        <p className="muted">Your mission starts here.</p>

        <form onSubmit={submit}>
          <label>Email address</label>
          <input type="email" value={email} onChange={e=>setEmail(e.target.value)} required/>

          <label>Password</label>
          <input type="password" value={password} onChange={e=>setPassword(e.target.value)} required minLength={8}/>

          <button className="primary wide">
            {mode==="in"?"LOG IN":"CREATE ACCOUNT"}
          </button>
        </form>

        <button className="link" onClick={()=>setMode(mode==="in"?"up":"in")}>
          {mode==="in"?"Need an account? Sign up":"Already registered? Log in"}
        </button>

        {msg && <p className="notice">{msg}</p>}
      </section>
    </main>
  );
}

function LocationPicker({onPick}) {
  useMapEvents({
    click(e) {
      onPick(e.latlng);
    }
  });

  return null;
}

export default function App() {
  const [session,setSession] = useState(null);
  const [profile,setProfile] = useState(null);
  const [missions,setMissions] = useState([]);
  const [casinoSpins,setCasinoSpins] = useState([]);
  const [complaints,setComplaints] = useState([]);
  const [kikiHistory,setKikiHistory] = useState([]);
  const [tab,setTab] = useState("home");
  const [unreadChat, setUnreadChat] = useState(0);
const [unreadStatus, setUnreadStatus] = useState(0);

useEffect(() => {
  setUnreadChat(0);
  setUnreadStatus(0);

  if (!session?.user?.id || !supabase) return;

  let active = true;
  let checking = false;

  async function checkUnread() {
    if (checking) return;
    checking = true;

    try {
      const results = await Promise.all(
        ["chat", "status"].map(channel =>
          supabase
            .from("mollok_messages")
            .select("id", { count: "exact", head: true })
            .eq("recipient_id", session.user.id)
            .eq("channel", channel)
            .is("read_at", null)
        )
      );

      if (active) {
        if (!results[0].error) {
          setUnreadChat(results[0].count || 0);
        }

        if (!results[1].error) {
          setUnreadStatus(results[1].count || 0);
        }
      }
    } finally {
      checking = false;
    }
  }

  checkUnread();

  const timer = setInterval(checkUnread, 3000);

  return () => {
    active = false;
    clearInterval(timer);
  };
}, [session?.user?.id]);
  const [showIntro,setShowIntro] = useState(true);
  const [title,setTitle] = useState("");
  const [description,setDescription] = useState("");
  const [xp,setXp] = useState(250);
  const [kind,setKind] = useState("Side quest");
  const [locationName,setLocationName] = useState("");
  const [missionLocation,setMissionLocation] = useState(null);
  const [editing,setEditing] = useState(null);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const [loaded,setLoaded] = useState(false);
  const [evidenceRequired,setEvidenceRequired] = useState(false);
  const [photos,setPhotos] = useState({});
  const [uploading,setUploading] = useState(null);

  const [licencePlayers,setLicencePlayers] = useState([]);
  const [licencePlayerId,setLicencePlayerId] = useState("");
  const [licenceError,setLicenceError] = useState("");
  const [licenceLoading,setLicenceLoading] = useState(false);

  useEffect(()=>{
    if(!supabase) return;

    supabase.auth.getSession().then(({data})=>setSession(data.session));

    const {data:{subscription}} =
      supabase.auth.onAuthStateChange((_event,s)=>setSession(s));

    return ()=>subscription.unsubscribe();
  },[]);

  useEffect(()=>{
    if(session?.user) load();
    else {
      setProfile(null);
      setMissions([]);
      setCasinoSpins([]);
      setComplaints([]);
      setKikiHistory([]);
      setLoaded(false);
      setPhotos({});
      setUploading(null);
      setTab("home");
      resetForm();
    }
  },[session]);

  useEffect(()=>{
    let active = true;

    setLicencePlayers([]);
    setLicencePlayerId("");
    setLicenceError("");
    setLicenceLoading(false);

    if(!profile || !session?.user ||
       profile.id !== session.user.id) return;

    if(profile.role !== "admin") {
      setLicencePlayerId(session.user.id);
      return;
    }

    setLicenceLoading(true);

    supabase.from("profiles")
      .select("id,display_name")
      .eq("role","player")
      .then(({data,error})=>{
        if(!active) return;

        setLicenceLoading(false);

        if(error) {
          setLicenceError(error.message);
          return;
        }

        setLicencePlayers(data || []);

        if(data?.length === 1) {
          setLicencePlayerId(data[0].id);
        }
      });

    return ()=>{ active = false; };
  },[profile?.id,profile?.role,session?.user?.id]);

  useEffect(()=>{
    if(!session?.user) return;

    const refresh=()=>{
      if(document.visibilityState==="visible") load();
    };

    const timer=setInterval(refresh,15000);
    window.addEventListener("focus",refresh);

    return ()=>{
      clearInterval(timer);
      window.removeEventListener("focus",refresh);
    };
  },[session]);

  async function load() {
    if(!session?.user) return;

    setError("");

    const [
      {data:p,error:pe},
      {data:m,error:me},
      {data:c,error:ce},
      {data:g,error:ge}
    ] = await Promise.all([
      supabase.from("profiles")
        .select("*")
        .eq("id",session.user.id)
        .single(),

      supabase.from("missions")
        .select("*, mission_submissions(id,mission_id,status,submitted_at,player_id,evidence_path)")
        .order("created_at",{ascending:false}),

      supabase.from("casino_spins")
        .select("id,player_id,xp"),

      supabase.from("girlfriend_complaints")
        .select("id,player_id,status,awarded_xp")
    ]);

    if(pe) setError("Profile error: "+pe.message);
    else setProfile(p);

    if(me) setError(me.message);
    else setMissions(m||[]);

    if(ce) setError("Casino XP error: "+ce.message);
    else setCasinoSpins(c||[]);

    if(ge) setError("Complaint XP error: "+ge.message);
    else setComplaints(g||[]);

    const pets = await supabase
  .from("kiki_pets")
  .select("player_id");

let ke = pets.error;

if (!ke) {
  for (const pet of pets.data || []) {
    const sync = await supabase.rpc(
      "kiki_refresh",
      { p_player: pet.player_id }
    );

    if (sync.error) {
      ke = sync.error;
      break;
    }
  }
}

if (!ke) {
  const h = await supabase
    .from("kiki_xp_history")
    .select("player_id,xp");

  ke = h.error;

  if (!ke) setKikiHistory(h.data || []);
}

if (ke) setError("Kiki XP error: " + ke.message);

setLoaded(!pe && !me && !ce && !ge && !ke);
  }

  function resetForm() {
    setTitle("");
    setDescription("");
    setXp(250);
    setKind("Side quest");
    setLocationName("");
    setMissionLocation(null);
    setEvidenceRequired(false);
    setEditing(null);
  }

  function editMission(m) {
    setEditing(m);
    setTitle(m.title);
    setDescription(m.description);
    setXp(m.xp);
    setKind(m.kind);
    setEvidenceRequired(!!m.evidence_required);
    setLocationName(m.location_name||"");

    setMissionLocation(
      m.latitude!=null && m.longitude!=null
        ? {lat:m.latitude,lng:m.longitude}
        : null
    );

    window.scrollTo({top:0,behavior:"smooth"});
  }

  async function saveMission(e) {
    e.preventDefault();

    setBusy(true);
    setError("");

    const values = {
      title,
      description,
      kind,
      evidence_required:evidenceRequired,
      location_name:locationName||null,
      latitude:missionLocation?.lat??null,
      longitude:missionLocation?.lng??null
    };

    if(!editing || !(editing.mission_submissions||[]).length) {
      values.xp=xp;
    }

    const result = editing
      ? await supabase.from("missions").update(values).eq("id",editing.id)
      : await supabase.from("missions").insert({...values,active:true});

    if(result.error) setError(result.error.message);
    else {
      resetForm();
      await load();
    }

    setBusy(false);
  }

  async function toggleMission(m) {
    setBusy(true);
    setError("");

    const {error:e2} = await supabase.from("missions")
      .update({active:!m.active})
      .eq("id",m.id);

    if(e2) setError(e2.message);
    else await load();

    setBusy(false);
  }

  async function deleteMission(m) {
    if((m.mission_submissions||[]).length) {
      setError("This mission has submissions. Deactivate it instead.");
      return;
    }

    if(!window.confirm("Permanently delete this mission?")) return;

    setBusy(true);
    setError("");

    const {data:existing,error:checkError} = await supabase
      .from("mission_submissions")
      .select("id")
      .eq("mission_id",m.id)
      .limit(1);

    if(checkError || existing?.length) {
      setError(checkError?.message||"This mission now has submissions.");
      setBusy(false);
      return;
    }

    const {error:e2} = await supabase.from("missions")
      .delete()
      .eq("id",m.id);

    if(e2) setError(e2.message);
    else {
      if(editing?.id===m.id) resetForm();
      await load();
    }

    setBusy(false);
  }

  async function submitMission(m) {
    if(busy || !profile || profile.role==="admin") return;

    const file = photos[m.id];

    if(m.evidence_required && !file) {
      setError("Moll requires photographic evidence for this mission!");
      return;
    }

    setBusy(true);
    setUploading(m.id);
    setError("");

    try {
      const path = file
        ? await uploadEvidence(
            supabase,
            session.user.id,
            m.id,
            file
          )
        : null;

      const {error:e2} = await supabase
        .from("mission_submissions")
        .insert({
          mission_id:m.id,
          player_id:session.user.id,
          status:"pending",
          evidence_path:path
        });

      if(e2) throw e2;

      setPhotos(previous=>{
        const updated={...previous};
        delete updated[m.id];
        return updated;
      });

      await load();

    } catch(err) {
      setError(err.message||"Unable to submit mission.");
    } finally {
      setBusy(false);
      setUploading(null);
    }
  }

  async function reviewSubmission(id,status) {
    setBusy(true);
    setError("");

    const {error:e2} = await supabase.from("mission_submissions")
      .update({
        status,
        reviewed_at:new Date().toISOString()
      })
      .eq("id",id)
      .eq("status","pending");

    if(e2) setError(e2.message);
    else await load();

    setBusy(false);
  }

  if(!supabase) return <p>SETUP NEEDED</p>;
  if(!session) return <Auth/>;

  const isAdmin = profile?.role==="admin";
  const activeMissions = missions.filter(m=>m.active);

  const allSubmissions = missions.flatMap(m=>
    (m.mission_submissions||[])
      .map(s=>({...s,mission:m}))
  );

  const pending = allSubmissions.filter(
    s=>s.status==="pending"
  );

  const reviewedEvidence = allSubmissions
    .filter(s=>s.status!=="pending" && s.evidence_path)
    .sort((a,b)=>new Date(b.submitted_at)-new Date(a.submitted_at));

  const missionXP = allSubmissions
    .filter(s=>
      s.status==="approved" &&
      (isAdmin || s.player_id===session.user.id)
    )
    .reduce((total,s)=>total+s.mission.xp,0);

  const casinoXP = casinoSpins
    .filter(s=>isAdmin || s.player_id===session.user.id)
    .reduce((total,s)=>total+Number(s.xp||0),0);

  const complaintXP = complaints
    .filter(c=>
      c.status==="approved" &&
      (isAdmin || c.player_id===session.user.id)
    )
    .reduce((total,c)=>total+Number(c.awarded_xp||0),0);

  const pendingComplaints = complaints.filter(
    c=>c.status==="pending"
  ).length;

  const kikiXP = kikiHistory
  .filter(h => isAdmin || h.player_id === session.user.id)
  .reduce((total,h) => total + Number(h.xp), 0);

const earned = Math.max(
  0, missionXP + casinoXP + complaintXP + kikiXP
);

  const licenceCompleted = allSubmissions.filter(s=>
    s.player_id===licencePlayerId &&
    s.status==="approved"
  );

  const licenceMissionXP = licenceCompleted.reduce(
    (total,s)=>total+s.mission.xp,0
  );

  const licenceCasinoXP = casinoSpins
    .filter(s=>s.player_id===licencePlayerId)
    .reduce((total,s)=>total+Number(s.xp||0),0);

  const licenceComplaintXP = complaints
    .filter(c=>
      c.status==="approved" &&
      c.player_id===licencePlayerId
    )
    .reduce((total,c)=>total+Number(c.awarded_xp||0),0);

  const licenceXP = Math.max(
  0,
  licenceMissionXP +
  licenceCasinoXP +
  licenceComplaintXP +
  kikiHistory
    .filter(h => h.player_id === licencePlayerId)
    .reduce((total,h) => total + Number(h.xp), 0)
);


  return (
    <div className="app">
{showIntro && <LoadingScreen onFinish={() => setShowIntro(false)} />}
      <header className="top">
        <div>
          <p className="eyebrow">ROCHDALE × ATHERTON</p>
          <h1>KALOK <em>VI</em></h1>
          <p className="subtitle">THE GIRLFRIEND CHRONICLES</p>
        </div>

        <button
          className="icon-btn"
          disabled={busy}
          onClick={async () => {
  try {
    if ("serviceWorker" in navigator) {
      const registration =
        await navigator.serviceWorker.getRegistration();

      const subscription =
        await registration?.pushManager.getSubscription();

      if (subscription) {
        const endpoint = subscription.endpoint;

        await subscription.unsubscribe();

        await supabase
          .from("push_subscriptions")
          .delete()
          .eq("user_id", session.user.id)
          .eq("endpoint", endpoint);
      }
    }

    await supabase.auth.signOut();

  } catch (err) {
    alert("Could not safely log out: " + err.message);
  }
}}
          title="Sign out"
        >
          <LogOut/>
        </button>
      </header>

      <section className="stats">
        <div>
          <span>PLAYER</span>
          <b>{profile?.display_name||session.user.email}</b>
        </div>

        <div>
          <span>ROLE</span>
          <b>{isAdmin?"MISSION CONTROL":"PLAYER"}</b>
        </div>

        <div>
          <span>LIFETIME XP</span>
          <b className="pink">{earned}</b>
        </div>
      </section>

      

      {error && <p className="notice">{error}</p>}
{tab==="home" && loaded && profile && (
  <HomeScreen
    supabase={supabase}
    isAdmin={isAdmin}
    playerId={isAdmin ? licencePlayerId : session.user.id}
    earned={isAdmin ? licenceXP : earned}
    setTab={setTab}
    pendingMissions={pending.length}
    pendingComplaints={pendingComplaints}
  />
)}
      {tab==="missions" && loaded && profile && (
        <PlayerRank
          key={session.user.id}
          earned={earned}
          playerId={isAdmin ? undefined : session.user.id}
        />
      )}

      {tab==="complaints" && profile?.id===session.user.id && (
        <GirlfriendComplaints
          key={session.user.id}
          supabase={supabase}
          playerId={session.user.id}
          isAdmin={isAdmin}
          onChange={load}
        />
      )}

      {tab==="shop" && loaded && profile && (
  <>
    <BlackMarket
      supabase={supabase}
      isAdmin={isAdmin}
      earned={earned}
      onChange={load}
    />

    <MysteryVault
      key={session.user.id}
      supabase={supabase}
      isAdmin={isAdmin}
      onRefresh={load}
    />
  </>
)}
 {tab==="kiki" && profile?.id===session.user.id && (
  <Kiki
    key={session.user.id}
    supabase={supabase}
    playerId={session.user.id}
    isAdmin={isAdmin}
    onChange={load}
  />
)}
      {tab==="status" && profile && (
  <>
    <GirlfriendStatus
      supabase={supabase}
      isAdmin={isAdmin}
    />

    <MollokMessages
      supabase={supabase}
      playerId={session.user.id}
      isAdmin={isAdmin}
      channel="status"
    />
  </>
)}
      {tab === "chat" && profile && (
  <>
    <MollokMessages
      supabase={supabase}
      playerId={session.user.id}
      isAdmin={isAdmin}
      channel="chat"
    />

    <PushNotifications
      supabase={supabase}
      playerId={session.user.id}
    />
  </>
)}
      {tab === "contract" && profile && (
  <BoyfriendContract
    supabase={supabase}
    isAdmin={isAdmin}
    playerId={session.user.id}
  />
)}
      {tab==="countdown" && profile && (
  <CountdownCentre
    supabase={supabase}
    isAdmin={isAdmin}
  />
)}
      {tab==="casino" && loaded && profile &&
        profile.id===session.user.id && (
        <>
          <section className="panel" style={{
            textAlign:"center",
            border:"1px solid #facc15"
          }}>
            <p className="eyebrow">CASINO STATISTICS</p>

            <h2 style={{color:"#facc15"}}>
              💰 {casinoXP.toLocaleString()} XP
            </h2>

            <p className="muted">
              Lifetime casino winnings
            </p>
          </section>

          <LuckyWheel
            key={session.user.id}
            supabase={supabase}
            isAdmin={isAdmin}
            playerId={session.user.id}
            onChange={load}
          />
        </>
      )}

      {tab==="licence" && loaded && profile &&
        profile.id===session.user.id && (
        <>
          {licenceError && (
            <p className="notice">{licenceError}</p>
          )}

          {isAdmin && licencePlayers.length>1 && (
            <section className="panel">
              <label>Select Kalok's account</label>

              <select
                value={licencePlayerId}
                onChange={e=>setLicencePlayerId(e.target.value)}
              >
                <option value="">Choose player</option>

                {licencePlayers.map(p=>(
                  <option key={p.id} value={p.id}>
                    {p.display_name} — {p.id.slice(0,8)}
                  </option>
                ))}
              </select>
            </section>
          )}

          {licencePlayerId ? (
            <BoyfriendLicence
              key={licencePlayerId}
              supabase={supabase}
              playerId={licencePlayerId}
              isAdmin={isAdmin}
              earned={licenceXP}
              completed={licenceCompleted.length}
            />
          ) : (
            <p className="muted">
              {licenceLoading
                ? "Loading boyfriend licence..."
                : licenceError
                  ? "Unable to load licence."
                  : licencePlayers.length>1
                    ? "Select Kalok's account above."
                    : "No player account selected."}
            </p>
          )}
        </>
      )}

      {tab==="map" && (
        <section className="panel">
          <h2>THE TERRITORIES</h2>

          <p className="muted">
            Two territories. One girlfriend. Endless missions.
          </p>

          <div className="map">
            <MapContainer
              center={[53.57,-2.35]}
              zoom={10}
              scrollWheelZoom={false}
            >
              <TileLayer
                attribution="&copy; OpenStreetMap contributors"
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />

              <Marker position={[53.617,-2.155]} icon={pin}>
                <Popup>Moll's territory · Rochdale</Popup>
              </Marker>

              <Marker position={[53.523,-2.493]} icon={pin}>
                <Popup>Kalok's territory · Atherton</Popup>
              </Marker>

              {activeMissions
                .filter(m=>m.latitude!=null && m.longitude!=null)
                .map(m=>(
                  <Marker
                    key={m.id}
                    position={[m.latitude,m.longitude]}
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
                ))}
            </MapContainer>
          </div>
        </section>
      )}

      {tab==="missions" && (
        <section className="mission-list">

          <div className="section-head">
            <h2>ACTIVE MISSIONS</h2>
            <span>{activeMissions.length} AVAILABLE</span>
          </div>

          {activeMissions.map(m=>{
            const mine=(m.mission_submissions||[])
              .find(s=>s.player_id===session.user.id);

            return (
              <article className="mission" key={m.id}>

                <div className="mission-meta">
                  <span>{m.kind}</span>
                  <b>+{m.xp} XP</b>
                </div>

                <h3>{m.title}</h3>
                <p>{m.description}</p>

                {m.location_name && (
                  <p>📍 {m.location_name}</p>
                )}

                {m.evidence_required && (
                  <p style={{
                    color:"#f472b6",
                    fontWeight:"bold"
                  }}>
                    📸 PHOTO EVIDENCE REQUIRED
                  </p>
                )}

                {mine ? (
                  <>
                    <div className="status">
                      <CheckCircle2 size={16}/>
                      {mine.status==="pending"
                        ? "AWAITING MOLL'S APPROVAL"
                        : mine.status.toUpperCase()}
                    </div>

                    {mine.evidence_path && (
                      <EvidenceViewer
                        supabase={supabase}
                        path={mine.evidence_path}
                      />
                    )}
                  </>
                ) : (
                  <>
                    {loaded && profile && !isAdmin && (
                      <EvidencePicker
                        file={photos[m.id]||null}
                        required={m.evidence_required}
                        disabled={busy}
                        onChange={file=>setPhotos(previous=>({
                          ...previous,
                          [m.id]:file
                        }))}
                      />
                    )}

                    <button
                      className="primary wide"
                      disabled={
                        busy ||
                        !loaded ||
                        !profile ||
                        isAdmin ||
                        (m.evidence_required && !photos[m.id])
                      }
                      onClick={()=>submitMission(m)}
                    >
                      {isAdmin
                        ? "PLAYER VIEW ONLY"
                        : uploading===m.id
                          ? "UPLOADING EVIDENCE..."
                          : "SUBMIT MISSION COMPLETE"}
                    </button>
                  </>
                )}
              </article>
            );
          })}

          {activeMissions.length===0 && (
            <p className="muted">
              Moll is preparing your missions...
            </p>
          )}
        </section>
      )}

      {tab==="admin" && isAdmin && (
        <section className="panel">

          <h2><Crown/> MOLL'S MISSION CONTROL</h2>

          <button
            className="primary wide"
            onClick={()=>setTab("shop")}
          >
            🛍️ MANAGE BLACK MARKET
          </button>

          <p/>

          <button
            className="primary wide"
            onClick={()=>setTab("licence")}
          >
            🪪 MANAGE BOYFRIEND LICENCE
          </button>

          <p/>

          <button
            className="primary wide"
            onClick={()=>setTab("casino")}
          >
            🎰 MANAGE CASINO
          </button>

          <p/>

          <button
            className="primary wide"
            onClick={()=>setTab("complaints")}
          >
            🚨 REVIEW COMPLAINTS ({pendingComplaints})
          </button>

          <form onSubmit={saveMission} className="mission-form">

            <h2>{editing?"EDIT MISSION":"CREATE NEW MISSION"}</h2>

            <label>Mission title</label>

            <input
              value={title}
              onChange={e=>setTitle(e.target.value)}
              required
              placeholder="OPERATION: DATE NIGHT"
            />

            <label>Instructions</label>

            <textarea
              value={description}
              onChange={e=>setDescription(e.target.value)}
              required
            />

            <label>Mission type</label>

            <select
              value={kind}
              onChange={e=>setKind(e.target.value)}
            >
              <option>Main mission</option>
              <option>Side quest</option>
              <option>Romance</option>
              <option>Daily mission</option>
              <option>Secret mission</option>
            </select>

            <div style={{
              border:"1px solid #ec4899",
              borderRadius:"10px",
              padding:"14px",
              margin:"12px 0"
            }}>

              <label style={{
                display:"flex",
                alignItems:"center",
                gap:"10px",
                color:"#f472b6",
                fontWeight:"bold"
              }}>
                <input
                  type="checkbox"
                  checked={evidenceRequired}
                  onChange={e=>setEvidenceRequired(e.target.checked)}
                  style={{
                    width:"22px",
                    height:"22px",
                    accentColor:"#ec4899"
                  }}
                />

                📸 REQUIRE PHOTO EVIDENCE
              </label>

              <p className="muted">
                Kalok must upload photographic proof before submitting this mission.
              </p>
            </div>

            <label>Mission location (optional)</label>

            <input
              value={locationName}
              onChange={e=>setLocationName(e.target.value)}
              placeholder="Enter place name"
            />

            <p className="muted">
              Tap the map to choose a destination.
            </p>

            <div className="map">
              <MapContainer
                key={editing?.id||"new"}
                center={missionLocation
                  ? [missionLocation.lat,missionLocation.lng]
                  : [53.57,-2.35]}
                zoom={10}
              >
                <TileLayer
                  attribution="&copy; OpenStreetMap contributors"
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                <LocationPicker onPick={setMissionLocation}/>

                {missionLocation && (
                  <Marker position={missionLocation} icon={pin}/>
                )}
              </MapContainer>
            </div>

            {missionLocation && (
              <p className="muted">📍 Location selected!</p>
            )}

            <button
              type="button"
              className="primary"
              onClick={()=>{
                setMissionLocation(null);
                setLocationName("");
              }}
            >
              CLEAR LOCATION
            </button>

            <label>XP reward</label>

            <select
              value={xp}
              disabled={
                !!editing &&
                !!(editing.mission_submissions||[]).length
              }
              onChange={e=>setXp(Number(e.target.value))}
            >
              {[...new Set([100,250,500,1000,2000,xp])]
                .sort((a,b)=>a-b)
                .map(value=>(
                  <option key={value} value={value}>
                    {value} XP
                  </option>
                ))}
            </select>

            {editing && !!(editing.mission_submissions||[]).length && (
              <p className="muted">
                XP is locked because this mission has submissions.
              </p>
            )}

            <button className="primary wide" disabled={busy}>
              <Plus/> {editing?"SAVE CHANGES":"CREATE MISSION"}
            </button>

            {editing && (
              <button
                type="button"
                className="primary wide"
                onClick={resetForm}
              >
                CANCEL EDIT
              </button>
            )}
          </form>

          <h2>MANAGE MISSIONS ({missions.length})</h2>

          {missions.map(m=>(
            <article className="mission" key={m.id}>

              <div className="mission-meta">
                <span>{m.active?"ACTIVE":"INACTIVE"}</span>
                <b>{m.xp} XP</b>
              </div>

              <h3>{m.title}</h3>
              <p>{m.description}</p>

              {m.location_name && (
                <p>📍 {m.location_name}</p>
              )}

              <p style={{color:"#f472b6"}}>
                📸 Evidence: {m.evidence_required?"REQUIRED":"OPTIONAL"}
              </p>

              <p>{(m.mission_submissions||[]).length} submissions</p>

              <button
                className="primary wide"
                disabled={busy}
                onClick={()=>editMission(m)}
              >
                EDIT MISSION
              </button>

              <p/>

              <button
                className="primary wide"
                disabled={busy}
                onClick={()=>toggleMission(m)}
              >
                {m.active?"DEACTIVATE MISSION":"REACTIVATE MISSION"}
              </button>

              {!(m.mission_submissions||[]).length && (
                <>
                  <p/>

                  <button
                    className="primary wide"
                    disabled={busy}
                    onClick={()=>deleteMission(m)}
                  >
                    DELETE MISSION
                  </button>
                </>
              )}
            </article>
          ))}

          <h2 className="review-title">
            <Trophy/> COMPLETION REQUESTS ({pending.length})
          </h2>

          {pending.length===0 && (
            <p className="muted">
              No missions awaiting approval.
            </p>
          )}

          {pending.map(s=>(
            <article className="mission" key={s.id}>

              <div className="mission-meta">
                <span>AWAITING APPROVAL</span>
                <b>+{s.mission.xp} XP</b>
              </div>

              <h3>{s.mission.title}</h3>

              <p className="muted">Submitted by player</p>

              <EvidenceViewer
                supabase={supabase}
                path={s.evidence_path}
              />

              <div className="review">
                <button
                  disabled={busy}
                  onClick={()=>reviewSubmission(s.id,"approved")}
                >
                  Approve
                </button>

                <button
                  disabled={busy}
                  className="reject"
                  onClick={()=>reviewSubmission(s.id,"rejected")}
                >
                  Reject
                </button>
              </div>
            </article>
          ))}

          <h2>📁 CLASSIFIED EVIDENCE ARCHIVE</h2>

          <p className="muted">
            Previously reviewed photographic evidence.
          </p>

          {reviewedEvidence.length===0 && (
            <p className="muted">
              No archived evidence yet.
            </p>
          )}

          {reviewedEvidence.map(s=>(
            <article className="mission" key={s.id}>

              <div className="mission-meta">
                <span>{s.status.toUpperCase()}</span>
                <b>+{s.mission.xp} XP</b>
              </div>

              <h3>{s.mission.title}</h3>

              <p className="muted">
                {new Date(s.submitted_at).toLocaleDateString("en-GB")}
              </p>

              <EvidenceViewer
                supabase={supabase}
                path={s.evidence_path}
              />
            </article>
          ))}
        </section>
      )}

      <footer>
        PROPERTY OF MOLL · KALOK HAS PLAYER ACCESS ONLY
      </footer>
      <RankPromotion
  earned={isAdmin ? licenceXP : earned}
  playerId={isAdmin ? licencePlayerId : session.user.id}
  isAdmin={isAdmin}
  loaded={loaded && !!profile}
/>
      <BottomNav
  tab={tab}
  setTab={setTab}
  isAdmin={isAdmin}
  unreadChat={unreadChat}
  unreadStatus={unreadStatus}
/>
    </div>
  );
}
