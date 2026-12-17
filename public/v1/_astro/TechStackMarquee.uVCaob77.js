import{j as g}from"./jsx-runtime.BjG_zV1W.js";import{r as Q}from"./index.CTbGshLK.js";var L={};function V(a){if(typeof window>"u")return;const r=document.createElement("style");return r.setAttribute("type","text/css"),r.innerHTML=a,document.head.appendChild(r),a}Object.defineProperty(L,"__esModule",{value:!0});var e=Q;function Z(a){return a&&typeof a=="object"&&"default"in a?a:{default:a}}var o=Z(e);V(`.rfm-marquee-container {
  overflow-x: hidden;
  display: flex;
  flex-direction: row;
  position: relative;
  width: var(--width);
  transform: var(--transform);
}
.rfm-marquee-container:hover div {
  animation-play-state: var(--pause-on-hover);
}
.rfm-marquee-container:active div {
  animation-play-state: var(--pause-on-click);
}

.rfm-overlay {
  position: absolute;
  width: 100%;
  height: 100%;
}
.rfm-overlay::before, .rfm-overlay::after {
  background: linear-gradient(to right, var(--gradient-color), rgba(255, 255, 255, 0));
  content: "";
  height: 100%;
  position: absolute;
  width: var(--gradient-width);
  z-index: 2;
  pointer-events: none;
  touch-action: none;
}
.rfm-overlay::after {
  right: 0;
  top: 0;
  transform: rotateZ(180deg);
}
.rfm-overlay::before {
  left: 0;
  top: 0;
}

.rfm-marquee {
  flex: 0 0 auto;
  min-width: var(--min-width);
  z-index: 1;
  display: flex;
  flex-direction: row;
  align-items: center;
  animation: scroll var(--duration) linear var(--delay) var(--iteration-count);
  animation-play-state: var(--play);
  animation-delay: var(--delay);
  animation-direction: var(--direction);
}
@keyframes scroll {
  0% {
    transform: translateX(0%);
  }
  100% {
    transform: translateX(-100%);
  }
}

.rfm-initial-child-container {
  flex: 0 0 auto;
  display: flex;
  min-width: auto;
  flex-direction: row;
  align-items: center;
}

.rfm-child {
  transform: var(--transform);
}`);const G=e.forwardRef(function({style:r={},className:T="",autoFill:s=!1,play:d=!0,pauseOnHover:x=!1,pauseOnClick:w=!1,direction:n="left",speed:f=50,delay:R=0,loop:b=0,gradient:W=!1,gradientColor:j="white",gradientWidth:v=200,onFinish:z,onCycleComplete:P,onMount:N,children:p},B){const[q,D]=e.useState(0),[h,H]=e.useState(0),[y,_]=e.useState(1),[S,I]=e.useState(!1),O=e.useRef(null),i=B||O,m=e.useRef(null),u=e.useCallback(()=>{if(m.current&&i.current){const t=i.current.getBoundingClientRect(),M=m.current.getBoundingClientRect();let c=t.width,l=M.width;(n==="up"||n==="down")&&(c=t.height,l=M.height),_(s&&c&&l&&l<c?Math.ceil(c/l):1),D(c),H(l)}},[s,i,n]);e.useEffect(()=>{if(S&&(u(),m.current&&i.current)){const t=new ResizeObserver(()=>u());return t.observe(i.current),t.observe(m.current),()=>{t&&t.disconnect()}}},[u,i,S]),e.useEffect(()=>{u()},[u,p]),e.useEffect(()=>{I(!0)},[]),e.useEffect(()=>{typeof N=="function"&&N()},[]);const k=e.useMemo(()=>s?h*y/f:h<q?q/f:h/f,[s,q,h,y,f]),X=e.useMemo(()=>Object.assign(Object.assign({},r),{"--pause-on-hover":!d||x?"paused":"running","--pause-on-click":!d||x&&!w||w?"paused":"running","--width":n==="up"||n==="down"?"100vh":"100%","--transform":n==="up"?"rotate(-90deg)":n==="down"?"rotate(90deg)":"none"}),[r,d,x,w,n]),J=e.useMemo(()=>({"--gradient-color":j,"--gradient-width":typeof v=="number"?`${v}px`:v}),[j,v]),C=e.useMemo(()=>({"--play":d?"running":"paused","--direction":n==="left"?"normal":"reverse","--duration":`${k}s`,"--delay":`${R}s`,"--iteration-count":b?`${b}`:"infinite","--min-width":s?"auto":"100%"}),[d,n,k,R,b,s]),E=e.useMemo(()=>({"--transform":n==="up"?"rotate(90deg)":n==="down"?"rotate(-90deg)":"none"}),[n]),$=e.useCallback(t=>[...Array(Number.isFinite(t)&&t>=0?t:0)].map((M,c)=>o.default.createElement(e.Fragment,{key:c},e.Children.map(p,l=>o.default.createElement("div",{style:E,className:"rfm-child"},l)))),[E,p]);return S?o.default.createElement("div",{ref:i,style:X,className:"rfm-marquee-container "+T},W&&o.default.createElement("div",{style:J,className:"rfm-overlay"}),o.default.createElement("div",{className:"rfm-marquee",style:C,onAnimationIteration:P,onAnimationEnd:z},o.default.createElement("div",{className:"rfm-initial-child-container",ref:m},e.Children.map(p,t=>o.default.createElement("div",{style:E,className:"rfm-child"},t))),$(y-1)),o.default.createElement("div",{className:"rfm-marquee",style:C},$(y))):null});var A=L.default=G;const K=A.default||A,U=[{name:"TypeScript",icon:"devicon-typescript-plain colored"},{name:"React",icon:"devicon-react-original colored"},{name:"Node.js",icon:"devicon-nodejs-plain colored"},{name:"Solidity",icon:"devicon-solidity-plain"},{name:"JavaScript",icon:"devicon-javascript-plain colored"},{name:"HTML5",icon:"devicon-html5-plain colored"},{name:"CSS3",icon:"devicon-css3-plain colored"},{name:"PostgreSQL",icon:"devicon-postgresql-plain colored"},{name:"Docker",icon:"devicon-docker-plain colored"},{name:"Redis",icon:"devicon-redis-plain colored"},{name:"Next.js",icon:"devicon-nextjs-plain"},{name:"Astro",icon:"devicon-astro-plain"},{name:"Laravel",icon:"devicon-laravel-original colored"},{name:"Hardhat",icon:"devicon-hardhat-plain colored"},{name:"Tailwind",icon:"devicon-tailwindcss-original colored"}];function ee(){const a=typeof document<"u"&&getComputedStyle(document.documentElement).getPropertyValue("--color-card").trim()||"#0a0a0a";return g.jsx(K,{gradient:!0,gradientColor:a,gradientWidth:80,speed:30,pauseOnHover:!0,children:U.map(r=>g.jsxs("div",{className:"flex flex-col items-center gap-2 md:gap-3 px-3 md:px-5 mr-2 md:mr-4",children:[g.jsx("i",{className:`${r.icon} text-2xl md:text-4xl leading-none`}),g.jsx("span",{className:"text-[10px] md:text-xs font-medium text-text-muted whitespace-nowrap",children:r.name})]},r.name))})}export{ee as default};
