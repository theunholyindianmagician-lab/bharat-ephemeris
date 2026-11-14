const SSP=require('../_roots.js').YANTRA,BEO=require('../_roots.js').BEO;
const T=require(SSP+'purnanka-bandha-tantra.js'),{Q}=require(SSP+'spanda-lattice.js');require(BEO+'math-core.js');const ST=require(BEO+'siddhanta-tier.js');
const SW=require('/tmp/res/swiss-grid.json'),N=Number(require(SSP+'spanda-lattice.js').N_SPANDAS),LANKA=require(require('../_roots.js').YANTRA + 'meridian.js').RECORD_MERIDIAN_DEG/360,w=(x)=>((x+540)%360+360)%360-180;
let a=[],rows=[];
SW.jd.forEach((jd,n)=>{const ay=ST.ayanamsha(jd,{timeScale:'TT'}).deg;a.push((SW.ayanLahiri[n]-ay)*3600);
 const tau=Q(BigInt(Math.round((jd-require(require('../_roots.js').YANTRA + 'meridian.js').KALI_JD0+LANKA)*1e9)),10n**9n);   // the record's τ on its own meridian (D13 rule A)const rk=((T.anglesAt(tau).lin.N_M-T.patra()._frame)%N+N)%N/N*360;
 const Tc=(jd-2451545)/36525;rows.push([Tc,w(rk+ay-SW.lon.rahu[n])*3600]);});
const m=a.reduce((s,x)=>s+x,0)/a.length;console.log('ayanāṃśa Swiss SIDM_LAHIRI − own (both true): mean',m.toFixed(4)+'″  min',Math.min(...a).toFixed(4),' max',Math.max(...a).toFixed(4));
// node: fit d = c0 + c1 T + c2 T² (least squares), report the T² coefficient and what is left
const S=[0,0,0,0,0],Y=[0,0,0];for(const [t,d] of rows){const p=[1,t,t*t];for(let i=0;i<3;i++){Y[i]+=p[i]*d;}S[0]+=1;S[1]+=t;S[2]+=t*t;S[3]+=t**3;S[4]+=t**4;}
const A=[[S[0],S[1],S[2]],[S[1],S[2],S[3]],[S[2],S[3],S[4]]];const det=(M)=>M[0][0]*(M[1][1]*M[2][2]-M[1][2]*M[2][1])-M[0][1]*(M[1][0]*M[2][2]-M[1][2]*M[2][0])+M[0][2]*(M[1][0]*M[2][1]-M[1][1]*M[2][0]);
const c=[0,1,2].map(k=>det(A.map((r,i)=>r.map((x,j)=>j===k?Y[i]:x)))/det(A));const res=rows.map(([t,d])=>d-c[0]-c[1]*t-c[2]*t*t);
console.log('Rāhu bandha − Swiss = '+c[0].toFixed(3)+' + '+c[1].toFixed(3)+'·T + '+c[2].toFixed(3)+'·T² ″ (T centuries from J2000); left after that: rms',Math.sqrt(res.reduce((s,x)=>s+x*x,0)/res.length).toFixed(4)+'″');
