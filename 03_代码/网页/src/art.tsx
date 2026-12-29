export function BrandMark() {
  return <svg viewBox="0 0 36 36" width="34" height="34" aria-hidden="true" className="brand-mark">
    <defs>
      <linearGradient id="cMark" x1="0" y1="0" x2="1" y2="1">
        <stop stopColor="#9983ff"/><stop offset=".56" stopColor="#7056ed"/><stop offset="1" stopColor="#4e39d2"/>
      </linearGradient>
    </defs>
    <rect fill="url(#cMark)" x=".5" y=".5" width="35" height="35" rx="10.5"/>
    <path fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" d="M23 11.4a8.65 8.65 0 1 0 0 13.2"/>
    <path fill="none" stroke="#eeeaff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" d="m24.1 15.2 3.3 2.8-3.3 2.8"/>
  </svg>
}

export function Mascot(){
  return <svg viewBox="0 0 224 164" className="mascot" fill="none" aria-hidden="true">
    <defs>
      <radialGradient id="aura">
        <stop stopColor="#a88aff" stopOpacity=".34"/><stop offset="1" stopColor="#c5bcff" stopOpacity="0"/>
      </radialGradient>
      <linearGradient id="case" x1=".26" y1=".13" x2=".72" y2="1">
        <stop stopColor="#fff"/><stop offset=".53" stopColor="#f6f6ff"/>
        <stop offset=".79" stopColor="#dfdcff"/><stop offset="1" stopColor="#a99ceb"/>
      </linearGradient>
      <linearGradient id="glass" x1=".33" y1="0" x2=".63" y2="1">
        <stop stopColor="#53517f"/><stop offset=".47" stopColor="#282551"/><stop offset="1" stopColor="#393275"/>
      </linearGradient>
      <linearGradient id="ear" x1=".2" y1="0" x2=".68" y2="1">
        <stop stopColor="#b0a4ff"/><stop offset=".52" stopColor="#8270fa"/><stop offset="1" stopColor="#5344cb"/>
      </linearGradient>
      <linearGradient id="led" x1="0" y1="0" x2=".2" y2="1">
        <stop stopColor="#fff"/><stop offset="1" stopColor="#91edff"/>
      </linearGradient>
      <filter id="halo" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="3"/></filter>
      <path id="star4" d="M0-10C1-3 3-1 10 0 3 1 1 3 0 10-1 3-3 1-10 0-3-1-1-3 0-10"/>
    </defs>
    <ellipse cx="109" cy="77" rx="105" ry="76" fill="url(#aura)"/>
    <ellipse cx="111" cy="82" rx="93" ry="35" transform="rotate(-22 111 82)" stroke="#9482f8" strokeOpacity=".36" strokeDasharray="3 5"/>
    <ellipse cx="108" cy="148" rx="36" ry="5.5" fill="#8068eb" opacity=".16" filter="url(#halo)"/>
    <use href="#star4" transform="translate(44 43) scale(.88)" fill="#9d89fc"/>
    <use href="#star4" transform="translate(165 26) scale(1.05)" fill="#8171f5"/>
    <use href="#star4" transform="translate(190 74) scale(.54)" fill="#b29dff"/>
    <use href="#star4" transform="translate(38 109) scale(.55)" fill="#6d61ef"/>
    <circle cx="61" cy="24" r="2" fill="#baabff"/><circle cx="172" cy="126" r="2.7" fill="#c6b7ff"/>
    <g transform="rotate(-6 107 82)">
      <path d="M105 39q0-11-8-17" stroke="#8776e6" strokeWidth="3.2" strokeLinecap="round"/>
      <circle cx="96" cy="20" r="6" fill="url(#ear)"/><ellipse cx="94" cy="18" rx="2.3" ry="1.3" fill="#dcd7ff"/>
      <path d="M89 93c-9 6-11 17-8 26 3 12 13 19 23 19s21-11 25-23c2-6-3-16-9-21" stroke="#c3bbf4" strokeWidth="1" fill="url(#case)"/>
      <path d="M88 106q15 9 34 0" stroke="#cec7fb" strokeWidth="3"/>
      <path d="m99 116-4 3 4 3m9-6 4 3-4 3m-3-8-3 10" stroke="#8472ee" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"/>
      <ellipse cx="72" cy="113" rx="8.4" ry="15.1" transform="rotate(34 72 113)" fill="url(#case)" stroke="#c2bbf1"/>
      <path d="M131 111c7 4 15 1 20-6 6-8 7-12 3-16-4-4-10 0-13 5-4 4-12 4-14 10" fill="url(#case)" stroke="#bbb2fa" strokeWidth="1.2"/>
      <rect x="49" y="59" width="19" height="30" rx="9.5" fill="url(#ear)"/>
      <rect x="143" y="59" width="18" height="30" rx="9" fill="url(#ear)"/>
      <path d="M57 76c-2-27 13-41 48-41s50 14 48 41c-2 23-21 30-48 30s-46-7-48-30Z" fill="url(#case)" stroke="#bcb3f3" strokeWidth="1.2"/>
      <path d="M67 59c5-14 22-20 41-19" stroke="white" strokeOpacity=".96" strokeWidth="3" strokeLinecap="round"/>
      <rect x="65" y="51" width="80" height="45" rx="22.5" fill="#a9a0e9"/>
      <rect x="66.5" y="52.8" width="77" height="41.5" rx="20.75" fill="url(#glass)"/>
      <path d="M77 62q8-10 33-6" stroke="#fff" opacity=".34" strokeWidth="2.2" strokeLinecap="round"/>
      <g filter="url(#halo)" fill="#8deaff"><rect x="84" y="65" width="8" height="15" rx="4"/><rect x="117" y="65" width="8" height="15" rx="4"/></g>
      <rect x="84.5" y="65.5" width="7" height="14" rx="3.5" fill="url(#led)"/><rect x="117.5" y="65.5" width="7" height="14" rx="3.5" fill="url(#led)"/>
      <path d="M100 78q5 6.5 10 0" stroke="#c0f5ff" strokeWidth="2" strokeLinecap="round"/>
      <path d="M79 81h4m43 0h4" stroke="#e1a8ff" strokeWidth="2.6" opacity=".75" strokeLinecap="round"/>
    </g>
  </svg>
}
export function Progress({value, size=15, width=2}:{value:number; size?:number; width?:number}){
  return <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true" fill="none" className="ring">
    <circle cx="10" cy="10" r="8" stroke="var(--ring)" strokeWidth={width}/>
    {value>0 && <circle cx="10" cy="10" r="8" transform="rotate(-90 10 10)" stroke="var(--accent)" strokeLinecap="round" strokeWidth={width} pathLength={100} strokeDasharray={Math.min(100,value*100)+' 100'}/>}
  </svg>
}
