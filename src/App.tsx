import { useEffect, useMemo, useState } from "react";
import {
  Activity, AlertTriangle, BatteryCharging, Bell, Check, ChevronRight, CircleHelp,
  Clock3, Cpu, Gauge, Grid2X2, HardDrive, LayoutDashboard, ListFilter, Power,
  RadioTower, RotateCcw, Settings2, ShieldAlert, SlidersHorizontal, Thermometer,
  Zap, Fuel, Waves, Fan, Menu, X, Play, Square, RotateCw, Cable, Server
} from "lucide-react";
import {
  Area, AreaChart, CartesianGrid, Line, LineChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis
} from "recharts";

type State = "OFF" | "STARTING" | "IDLE" | "RUNNING" | "LOADING" | "WARNING" | "FAULT" | "COOLING DOWN";
type Mode = "AUTO" | "MANUAL";
type Alarm = { id:number; time:string; level:"INFO"|"WARNING"|"CRITICAL"; title:string; detail:string; active:boolean };
type Sample = { t:string; power:number; rpm:number; voltage:number; frequency:number; coolant:number; fuel:number };
const initialAlarms:Alarm[] = [{id:1,time:"08:42:16",level:"INFO",title:"SIMULATOR READY",detail:"Local training environment initialized.",active:false}];
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
const fmt=(v:number,d=0)=>v.toLocaleString("en-US",{minimumFractionDigits:d,maximumFractionDigits:d});
const timeNow=()=>new Date().toLocaleTimeString("en-GB");
const nav=[["Overview",LayoutDashboard],["Generator",HardDrive],["Electrical",Zap],["Engine",Gauge],["Monitoring",Activity],["Alarms",Bell],["Settings",Settings2]] as const;

export default function App(){
 const [page,setPage]=useState("Overview"),[state,setState]=useState<State>("OFF"),[mode,setMode]=useState<Mode>("AUTO");
 const [load,setLoad]=useState(42),[elapsed,setElapsed]=useState(0),[clock,setClock]=useState(new Date());
 const [rpm,setRpm]=useState(0),[voltage,setVoltage]=useState(0),[frequency,setFrequency]=useState(0),[coolant,setCoolant]=useState(22),[oil,setOil]=useState(0),[oilTemp,setOilTemp]=useState(22),[fuel,setFuel]=useState(86),[exhaust,setExhaust]=useState(22);
 const [alarms,setAlarms]=useState<Alarm[]>(initialAlarms),[fault,setFault]=useState(""),[history,setHistory]=useState<Sample[]>([]);
 const [menuOpen,setMenuOpen]=useState(false),[showConfirm,setShowConfirm]=useState(false),[autoStop,setAutoStop]=useState(true);
 const active=state!=="OFF"&&state!=="COOLING DOWN";
 const critical=state==="FAULT";
 const power=active?Math.round(2500*(load/100)*(rpm/1500)):0;
 const kva=voltage>0?power/0.8:0, kvar=Math.sqrt(Math.max(0,kva*kva-power*power));
 const statusColor=critical?"red":state==="WARNING"?"amber":active?"green":"muted";
 const addAlarm=(level:Alarm["level"],title:string,detail:string)=>setAlarms(a=>[{id:Date.now()+Math.random(),time:timeNow(),level,title,detail,active:true},...a].slice(0,60));
 const start=()=>{if(state==="FAULT"){addAlarm("WARNING","START BLOCKED","Reset the simulation fault before starting.");return;} if(state==="OFF"){setState("STARTING");addAlarm("INFO","START SEQUENCE","Simulated start sequence initiated.");}};
 const stop=()=>{if(active){setState("COOLING DOWN");addAlarm("INFO","STOP SEQUENCE","Generator unloading and cooling down.");}};
 const emergency=()=>{setState("FAULT");setFault("EMERGENCY STOP");setRpm(0);setVoltage(0);setFrequency(0);addAlarm("CRITICAL","EMERGENCY STOP","Simulation latched in fault state. No physical equipment is connected.");};
 const reset=()=>{setFault("");setState("OFF");setRpm(0);setVoltage(0);setFrequency(0);setOil(0);addAlarm("INFO","FAULT RESET","Simulation fault latch cleared.");};
 const trigger=(name:string)=>{
   setFault(name);setState("WARNING");
   addAlarm("WARNING",name.replaceAll("_"," "),`Training scenario injected: ${name.replaceAll("_"," ").toLowerCase()}.`);
 };
 const ack=(id:number)=>setAlarms(a=>a.map(x=>x.id===id?{...x,active:false}:x));
 useEffect(()=>{
  const id=setInterval(()=>{
   setClock(new Date());
   setElapsed(e=>active?e+1:e);
   setState(s=>{
    if(s==="STARTING")return "IDLE";
    if(s==="IDLE")return "RUNNING";
    if(s==="RUNNING")return load>5?"LOADING":"RUNNING";
    if(s==="LOADING")return fault?"WARNING":(load>88?"WARNING":"LOADING");
    if(s==="WARNING")return "WARNING";
    if(s==="COOLING DOWN")return rpm>100?"COOLING DOWN":"OFF";
    return s;
   });
   setRpm(v=>{const target=state==="STARTING"?900:active?(load>5?1500:900):state==="COOLING DOWN"?0:0;return v+(target-v)*0.23+(target>0?(Math.random()-.5)*5:0)});
   setVoltage(v=>{const target=active&&state!=="STARTING"?400:0;return Math.max(0,v+(target-v)*.28+(target?Math.random()*1.5-.75:0))});
   setFrequency(v=>{const target=active&&state!=="STARTING"?50:0;return Math.max(0,v+(target-v)*.3+(target?Math.random()*.06-.03:0))});
   setCoolant(v=>clamp(v+(active?0.13+(load/100)*.07:-0.16),20,108));
   setOil(v=>active?clamp(4.2-(load/100)*.35+(Math.random()-.5)*.04,0,5):Math.max(0,v-.3));
   setOilTemp(v=>clamp(v+(active?.08:-.1),22,125));
   setExhaust(v=>clamp(v+(active?0.3+(load/100)*1.5:-.4),22,550));
   setFuel(v=>clamp(v-(active?load*.0007:0),0,100));
   setHistory(h=>[...h,{t:timeNow(),power:Math.round(power),rpm:Math.round(rpm),voltage:Math.round(voltage),frequency:Number(frequency.toFixed(1)),coolant:Math.round(coolant),fuel:Math.round(fuel)}].slice(-90));
  },1000);return()=>clearInterval(id);
 },[active,state,load,power,rpm,voltage,frequency,coolant,fuel,fault]);
 useEffect(()=>{if(state==="WARNING"&&!fault&&coolant>95){setFault("HIGH COOLANT TEMPERATURE");addAlarm("WARNING","HIGH COOLANT TEMPERATURE","Coolant temperature exceeded the simulated warning threshold.");}},[coolant,state,fault]);
 const acknowledgeAll=()=>setAlarms(a=>a.map(x=>({...x,active:false})));
 const metrics=[
  {name:"Voltage",value:fmt(voltage,1),unit:"V",icon:Zap,color:"cyan",bar:voltage/500*100},
  {name:"Current",value:fmt(power/(Math.sqrt(3)*Math.max(voltage,1)*.8)*1000,1),unit:"A",icon:Activity,color:"blue",bar:load},
  {name:"Frequency",value:fmt(frequency,2),unit:"Hz",icon:Waves,color:"cyan",bar:frequency/60*100},
  {name:"Active power",value:fmt(power),unit:"kW",icon:BatteryCharging,color:"green",bar:power/2500*100},
  {name:"Reactive power",value:fmt(kvar),unit:"kVAR",icon:Activity,color:"blue",bar:kvar/2000*100},
  {name:"Apparent power",value:fmt(kva),unit:"kVA",icon:RadioTower,color:"blue",bar:kva/3000*100},
 ];
 const engine=[
  {name:"Engine speed",value:fmt(rpm),unit:"RPM",icon:Gauge,max:1800},
  {name:"Coolant temp.",value:fmt(coolant,1),unit:"°C",icon:Thermometer,max:110},
  {name:"Oil pressure",value:fmt(oil,2),unit:"bar",icon:Waves,max:6},
  {name:"Oil temperature",value:fmt(oilTemp,1),unit:"°C",icon:Thermometer,max:130},
  {name:"Fuel level",value:fmt(fuel,1),unit:"%",icon:Fuel,max:100},
  {name:"Exhaust temp.",value:fmt(exhaust),unit:"°C",icon:Activity,max:600},
 ];
 const chartData=history.length?history:Array.from({length:18},(_,i)=>({t:`-${18-i}s`,power:0,rpm:0,voltage:0,frequency:0,coolant:22,fuel:86}));
 const activeAlarms=alarms.filter(a=>a.active).length;
 const uptime=`${String(Math.floor(elapsed/3600)).padStart(2,"0")}:${String(Math.floor(elapsed/60)%60).padStart(2,"0")}:${String(elapsed%60).padStart(2,"0")}`;
 const Header=()=> <header className="topbar"><div className="brand"><div className="brand-icon"><Cpu size={22}/></div><div><b>GRID<span>CORE</span></b><small>POWER SYSTEMS / SIMULATION</small></div></div><div className="unit-name"><span className="live-dot"/><div><b>POWER GENERATION UNIT <em>PG-2500</em></b><small>INDUSTRIAL DIESEL GENERATOR · TRAINING SIMULATOR</small></div></div><div className="top-meta"><div><small>LOCAL TIME</small><b>{clock.toLocaleTimeString("en-GB")}</b></div><div><small>UPTIME</small><b>{uptime}</b></div><div className="connection"><span className="dot green-dot"/> GRID LINK <b>SIM</b></div><button className="mobile-menu" onClick={()=>setMenuOpen(!menuOpen)}>{menuOpen?<X/>:<Menu/>}</button></div></header>;
 const MetricCard=({item}:any)=> <div className="metric-card"><div className="metric-head"><span>{item.name}</span><item.icon size={15}/></div><div className="metric-value">{item.value}<small>{item.unit}</small></div><div className="meter"><i style={{width:`${clamp(item.bar,0,100)}%`}}/></div><div className="metric-foot"><span>LIVE VALUE</span><span>{active?"● ONLINE":"○ STANDBY"}</span></div></div>;
 const SectionTitle=({title,sub}:any)=><div className="section-title"><div><h2>{title}</h2><p>{sub}</p></div><span className="section-tag">SIMULATED DATA</span></div>;
 const GeneratorDiagram=()=> <div className="diagram-wrap"><div className="diagram-top"><span>PG-2500 / SYSTEM OVERVIEW</span><span className="diagram-state"><i className={active?"green-dot":"grey-dot"}/>{state}</span></div><svg className="generator-svg" viewBox="0 0 900 340" role="img" aria-label="Illustrated diesel generator system diagram">
  <defs><linearGradient id="metal" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#35424d"/><stop offset="1" stopColor="#1a242d"/></linearGradient><linearGradient id="engine" x1="0" x2="1"><stop stopColor="#263b48"/><stop offset="1" stopColor="#15232d"/></linearGradient></defs>
  <path d="M80 270H820" stroke="#52616c" strokeWidth="2" strokeDasharray="5 6"/>
  <rect x="70" y="105" width="500" height="155" rx="8" fill="url(#engine)" stroke="#52616c" strokeWidth="2"/>
  <rect x="92" y="125" width="275" height="115" rx="5" fill="url(#metal)" stroke="#62727e"/>
  <text x="110" y="146" fill="#9db0bd" fontSize="11" letterSpacing="2">DIESEL ENGINE / V12</text>
  {Array.from({length:6},(_,i)=><g key={i}><rect x={110+i*39} y="160" width="28" height="62" rx="3" fill="#19242d" stroke="#60717c"/><path d={`M${116+i*39} 174h16m-16 9h16m-16 9h16m-16 9h16`} stroke="#425662"/></g>)}
  <rect x="390" y="135" width="145" height="88" rx="5" fill="#18252e" stroke="#657681"/>
  <circle cx="462" cy="179" r="31" fill="#101920" stroke="#45b8c6" strokeWidth="2"/><circle cx="462" cy="179" r="8" fill="#45b8c6"/>{Array.from({length:8},(_,i)=><path key={i} d="M462 151v20" stroke="#4e8d9a" strokeWidth="3" transform={`rotate(${i*45} 462 179)`}/>)}
  <text x="405" y="245" fill="#a9c2cd" fontSize="10">ALTERNATOR</text>
  <rect x="585" y="85" width="105" height="175" rx="5" fill="#1a2832" stroke="#60727e"/><rect x="598" y="100" width="79" height="48" rx="3" fill="#08141b" stroke="#2e7681"/><text x="606" y="119" fill="#54d6dc" fontSize="9">CONTROL</text><text x="606" y="134" fill="#54d6dc" fontSize="9">PANEL</text><circle cx="612" cy="170" r="5" fill="#45c987"/><circle cx="633" cy="170" r="5" fill="#e3b34b"/><circle cx="654" cy="170" r="5" fill="#e15e5e"/><rect x="605" y="189" width="65" height="48" rx="2" fill="#253640" stroke="#52636e"/>
  <rect x="715" y="125" width="108" height="115" rx="5" fill="#182832" stroke="#52636e"/><path d="M730 143h78M730 155h78M730 167h78M730 179h78M730 191h78M730 203h78" stroke="#58707d" strokeWidth="2"/><text x="725" y="257" fill="#9db0bd" fontSize="10">RADIATOR</text>
  <path d="M535 180H585M690 180H715" stroke="#3bb7c8" strokeWidth="3" strokeDasharray="8 6" className={active?"flowline":""}/><path d="M823 180H866" stroke="#46c98a" strokeWidth="4" className={active?"flowline":""}/><path d="M866 180v-26m0 26v26" stroke="#46c98a" strokeWidth="3"/>
  <path d="M78 90h100V70h65" stroke="#d5a84c" strokeWidth="3" fill="none"/><rect x="210" y="48" width="86" height="32" rx="4" fill="#302b20" stroke="#c89c42"/><text x="222" y="68" fill="#e8bd61" fontSize="10">FUEL LINE</text>
  <path d="M462 148V55h125" stroke="#45b8c6" strokeWidth="2" fill="none" strokeDasharray="5 5"/><text x="595" y="58" fill="#75c9d3" fontSize="10">COOLANT CIRCUIT</text>
  <text x="90" y="292" fill="#71838f" fontSize="10">01 / ENGINE BLOCK</text><text x="390" y="292" fill="#71838f" fontSize="10">02 / ALTERNATOR</text><text x="590" y="292" fill="#71838f" fontSize="10">03 / CONTROLLER</text><text x="735" y="292" fill="#71838f" fontSize="10">04 / COOLING</text>
  <text x="790" y="168" fill="#52d494" fontSize="9">OUTPUT</text>
 </svg><div className="diagram-legend"><span><i className="legend-cyan"/> COOLANT FLOW</span><span><i className="legend-green"/> ELECTRICAL OUTPUT</span><span><i className="legend-amber"/> FUEL SUPPLY</span></div></div>;
 const ControlPanel=()=> <div className="panel control-panel"><SectionTitle title="OPERATOR CONTROL" sub="LOCAL SIMULATION COMMANDS"/><div className="control-buttons"><button className="cmd start" onClick={start} disabled={active||state==="COOLING DOWN"}><Play size={16} fill="currentColor"/> START</button><button className="cmd stop" onClick={stop} disabled={!active}><Square size={15} fill="currentColor"/> STOP</button><button className="cmd emergency" onClick={emergency}><ShieldAlert size={16}/> EMERGENCY STOP</button><button className="cmd reset" onClick={reset}><RotateCcw size={15}/> RESET</button></div><div className="mode-row"><span>OPERATING MODE</span><div><button className={mode==="AUTO"?"selected":""} onClick={()=>setMode("AUTO")}>AUTO MODE</button><button className={mode==="MANUAL"?"selected":""} onClick={()=>setMode("MANUAL")}>MANUAL MODE</button></div></div><div className="load-control"><div><span>SIMULATED LOAD</span><b>{load}<small>%</small></b></div><input type="range" min="0" max="100" value={load} onChange={e=>setLoad(+e.target.value)} disabled={!active}/><div className="range-labels"><span>0% / NO LOAD</span><span>100% / RATED</span></div></div><p className="control-note"><CircleHelp size={13}/> Commands affect this local simulation only. No hardware connection.</p></div>;
 const ChartCard=({title,dataKey,color,unit}:any)=><div className="chart-card"><div className="chart-head"><b>{title}</b><span>LAST 90 SEC</span></div><ResponsiveContainer width="100%" height={155}><AreaChart data={chartData}><defs><linearGradient id={`fill-${dataKey}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity={.28}/><stop offset="95%" stopColor={color} stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#26323c" strokeDasharray="3 3"/><XAxis dataKey="t" hide/><YAxis width={38} tick={{fill:"#788894",fontSize:10}} axisLine={false} tickLine={false}/><Tooltip contentStyle={{background:"#111a22",border:"1px solid #35434e",borderRadius:6,fontSize:11}}/><Area type="monotone" dataKey={dataKey} stroke={color} strokeWidth={2} fill={`url(#fill-${dataKey})`} isAnimationActive={false}/></AreaChart></ResponsiveContainer><small>UNIT: {unit} · 1 SEC SAMPLE RATE</small></div>;
 const Overview=()=> <><div className="status-strip"><div className="status-main"><span className={`status-light ${statusColor}`}/><div><small>GENERATOR STATUS</small><b>{state}</b></div></div><div><small>OPERATING MODE</small><b>{mode}</b></div><div><small>RATED OUTPUT</small><b>2,500 <i>kW</i></b></div><div><small>POWER FACTOR</small><b>0.80 <i>cos φ</i></b></div><div><small>GRID CONNECTION</small><b><span className="dot green-dot"/> SIMULATED</b></div></div><div className="metric-grid">{metrics.map(m=><MetricCard key={m.name} item={m}/>)}</div><div className="main-grid"><GeneratorDiagram/><ControlPanel/></div><SectionTitle title="ENGINE TELEMETRY" sub="THERMAL & MECHANICAL PARAMETERS"/><div className="engine-grid">{engine.map((m,i)=><div className="engine-card" key={m.name}><div className="engine-icon"><m.icon size={17}/></div><div className="engine-copy"><small>{m.name}</small><b>{m.value}<i>{m.unit}</i></b><div className="meter"><i style={{width:`${clamp(Number(m.value)/m.max*100,0,100)}%`}}/></div></div></div>)}</div><SectionTitle title="LIVE MONITORING" sub="REAL-TIME TREND DATA"/><div className="charts-grid"><ChartCard title="POWER OUTPUT" dataKey="power" color="#43ca91" unit="kW"/><ChartCard title="ENGINE RPM" dataKey="rpm" color="#4bbbd0" unit="RPM"/><ChartCard title="VOLTAGE" dataKey="voltage" color="#6b9df4" unit="V"/><ChartCard title="FREQUENCY" dataKey="frequency" color="#c09af4" unit="Hz"/></div><AlarmsPreview/></>;
 const AlarmsPreview=()=> <div className="panel alarms-panel"><div className="alarm-head"><SectionTitle title="ALARMS & EVENTS" sub={`${activeAlarms} ACTIVE EVENTS`}/><button className="text-button" onClick={()=>setPage("Alarms")}>VIEW EVENT LOG <ChevronRight size={14}/></button></div>{alarms.slice(0,4).map(a=><div className="alarm-row" key={a.id}><span className={`alarm-level ${a.level.toLowerCase()}`}>{a.level}</span><b>{a.title}</b><span>{a.detail}</span><time>{a.time}</time></div>)}</div>;
 const DetailPage=()=>{let title=page.toUpperCase();let items=page==="Electrical"?metrics:page==="Engine"?engine:[];return <><SectionTitle title={`${title} / TELEMETRY`} sub="DETAILED SIMULATION READOUT"/>{page==="Generator"?<div className="panel"><GeneratorDiagram/><div className="detail-grid"><div><small>UNIT IDENTIFIER</small><b>PG-2500 / V12 DIESEL</b></div><div><small>ALTERNATOR</small><b>3-PHASE / 50 HZ</b></div><div><small>COOLING</small><b>LIQUID / RADIATOR</b></div><div><small>CONTROL</small><b>LOCAL SIMULATOR</b></div></div></div>:<div className="metric-grid">{items.map((m:any)=><MetricCard key={m.name} item={{...m,bar:m.bar??(Number(m.value)/m.max*100)}}/>)}</div>}</>};
 const Monitoring=()=> <><SectionTitle title="LIVE MONITORING" sub="90-SECOND ROLLING TELEMETRY"/><div className="charts-grid large-charts"><ChartCard title="POWER OUTPUT" dataKey="power" color="#43ca91" unit="kW"/><ChartCard title="ENGINE RPM" dataKey="rpm" color="#4bbbd0" unit="RPM"/><ChartCard title="VOLTAGE" dataKey="voltage" color="#6b9df4" unit="V"/><ChartCard title="FREQUENCY" dataKey="frequency" color="#c09af4" unit="Hz"/><ChartCard title="COOLANT TEMPERATURE" dataKey="coolant" color="#e6b65c" unit="°C"/><ChartCard title="FUEL LEVEL" dataKey="fuel" color="#54c6ad" unit="%"/></div></>;
 const AlarmsPage=()=> <div className="panel"><div className="alarm-head"><SectionTitle title="ALARMS & EVENTS" sub="SIMULATION EVENT LOGGER"/><button className="text-button" onClick={acknowledgeAll}><Check size={14}/> ACKNOWLEDGE ALL</button></div><div className="scenario-row"><span>INJECT TEST SCENARIO</span>{["HIGH COOLANT TEMPERATURE","LOW OIL PRESSURE","LOW FUEL LEVEL","GENERATOR OVERLOAD","VOLTAGE DEVIATION"].map((n,i)=><button key={n} onClick={()=>trigger(n.replaceAll(" ","_"))}>{n}</button>)}</div><div className="event-table"><div className="event-th"><span>TIME</span><span>LEVEL</span><span>EVENT / DESCRIPTION</span><span>STATUS</span></div>{alarms.map(a=><div className="event-tr" key={a.id}><time>{a.time}</time><span className={`alarm-level ${a.level.toLowerCase()}`}>{a.level}</span><div><b>{a.title}</b><small>{a.detail}</small></div><span className={a.active?"active-text":"cleared-text"}>{a.active?"ACTIVE":"CLEARED"}</span>{a.active&&<button className="ack-btn" onClick={()=>ack(a.id)}>ACK</button>}</div>)}</div></div>;
 const Settings=()=> <div className="panel settings-panel"><SectionTitle title="SIMULATOR SETTINGS" sub="LOCAL TRAINING CONFIGURATION"/><div className="setting-row"><div><b>Automatic shutdown on critical fault</b><small>Stop simulated output when a critical scenario is injected.</small></div><button className={`toggle ${autoStop?"on":""}`} onClick={()=>setAutoStop(!autoStop)}><i/></button></div><div className="setting-row"><div><b>Simulation profile</b><small>Nominal diesel generator / 2.5 MW / 400 V / 50 Hz.</small></div><span className="setting-value">PG-2500</span></div><div className="setting-row"><div><b>Telemetry sample interval</b><small>Chart history updates at a fixed one-second interval.</small></div><span className="setting-value">1 SECOND</span></div><div className="setting-row"><div><b>Data retention</b><small>Rolling in-memory trend history; cleared on page reload.</small></div><span className="setting-value">90 SAMPLES</span></div><div className="disclaimer"><ShieldAlert size={18}/><div><b>SIMULATION ONLY</b><p>This application is an educational frontend model. It does not communicate with, monitor, or control real generators, electrical networks, PLCs, or SCADA equipment. Values are illustrative and are not suitable for engineering decisions.</p></div></div></div>;
 return <div className="app-shell"><Header/><div className="body-layout"><aside className={`sidebar ${menuOpen?"open":""}`}><div className="side-label">MAIN MENU</div>{nav.map(([n,I])=><button key={n} className={`nav-item ${page===n?"active":""}`} onClick={()=>{setPage(n);setMenuOpen(false)}}><I size={17}/>{n}{page===n&&<ChevronRight size={14} className="nav-arrow"/>}</button>)}<div className="sidebar-bottom"><div className="system-health"><span className="green-dot dot"/><div><b>SYSTEM HEALTH</b><small>ALL SERVICES NOMINAL</small></div></div><small>GRIDCORE SIM v1.0.0</small><small>LOCAL ENVIRONMENT / NO PLC</small></div></aside><main className="content"><div className="page-heading"><div><div className="breadcrumb">POWER SYSTEMS <ChevronRight size={12}/> {page.toUpperCase()}</div><h1>{page==="Overview"?"Generator Overview":page}</h1><p>PG-2500 / INDUSTRIAL POWER GENERATION SIMULATOR</p></div><div className="heading-right"><span className="update-indicator"><i className="green-dot"/> LIVE SIMULATION</span><span>{clock.toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric"})}</span></div></div>{page==="Overview"?<Overview/>:page==="Monitoring"?<Monitoring/>:page==="Alarms"?<AlarmsPage/>:page==="Settings"?<Settings/>:<DetailPage/>}<footer><span>© 2026 GRIDCORE POWER SYSTEMS</span><span>EDUCATIONAL SIMULATION · NOT CONNECTED TO HARDWARE</span><span>BUILD 1.0.0</span></footer></main></div></div>;
}