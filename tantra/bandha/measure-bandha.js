// measure-bandha.js — the bandha tier against the owner's N-body sky (BEO dṛk tier), 400 instants 1850–2150; never fitted.
const T=require('/Users/theunholyindianmagician/Projects/surya-siddhanta-purnanka-engine/purnanka-bandha-tantra.js');
const {Q}=require('/Users/theunholyindianmagician/Projects/surya-siddhanta-purnanka-engine/spanda-lattice.js');
const BEO='/Users/theunholyindianmagician/Projects/bharat-ephemeris-offline/';const M=require(BEO+'math-core.js');
const w=(x)=>((x+540)%360+360)%360-180, LANKA=75.7885/360;
const KEYS=['surya','candra','mangala','budha','guru','shukra','shani','rahu'], map={surya:'sun',candra:'moon',mangala:'mars',budha:'mercury',guru:'jupiter',shukra:'venus',shani:'saturn',rahu:'rahu'};
const JD0=2396758.5+7.3125/2, JD1=2506332.5, n=400, acc={};
for(let i=0;i<n;i++){const jd=JD0+(JD1-JD0)*i/n+0.37*i%1; const rows=M.tierGrahaRows(jd,'drik'); const by=Object.fromEntries(rows.map(r=>[r.key,r]));
 const t=Q(BigInt(Math.round((jd-588465.5+LANKA)*1e9)),10n**9n); const g=T.bandhaGrahas(t,{motion:false});
 for(const k of KEYS)(acc[k]=acc[k]||[]).push(w(g[map[k]].deg-by[k].longitude)*3600);}
console.log('bandha vs the owner\'s N-body sky (BEO dṛk tier: his series + its N-body residual table), '+n+' instants 1850–2150, ″ rms / max');
for(const k of KEYS){const a=acc[k];console.log('  '+k.padEnd(8),Math.sqrt(a.reduce((s,x)=>s+x*x,0)/a.length).toFixed(3).padStart(7),Math.max(...a.map(Math.abs)).toFixed(3).padStart(7));}
