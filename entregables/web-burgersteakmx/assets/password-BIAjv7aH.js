import{c,j as a,I as d,a as i}from"./index-DllPqe-q.js";import{b as f}from"./react-C6yate2x.js";/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const h=c("EyeOff",[["path",{d:"M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49",key:"ct8e1f"}],["path",{d:"M14.084 14.158a3 3 0 0 1-4.242-4.242",key:"151rxh"}],["path",{d:"M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143",key:"13bj9a"}],["path",{d:"m2 2 20 20",key:"1ooewy"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const x=c("Eye",[["path",{d:"M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0",key:"1nclc0"}],["circle",{cx:"12",cy:"12",r:"3",key:"1v7zrd"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const b=c("MailCheck",[["path",{d:"M22 13V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v12c0 1.1.9 2 2 2h8",key:"12jkf8"}],["path",{d:"m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7",key:"1ocrg3"}],["path",{d:"m16 19 2 2 4-4",key:"1b14m6"}]]),k=/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;function E({value:e,onChange:s,autoComplete:t,...r}){const[n,o]=f.useState(!1);return a.jsx(d,{...r,type:n?"text":"password",autoComplete:t,value:e,onChange:s,suffix:a.jsx("button",{type:"button",onClick:()=>o(u=>!u),className:"grid size-8 place-items-center rounded-lg text-ink-3 hover:bg-sunken hover:text-ink","aria-label":n?"Ocultar contraseña":"Mostrar contraseña","aria-pressed":n,children:n?a.jsx(h,{className:"size-4"}):a.jsx(x,{className:"size-4"})})})}function l(e){let s=0;return e.length>=8&&s++,e.length>=12&&s++,/[A-Z]/.test(e)&&/[a-z]/.test(e)&&s++,/\d/.test(e)&&s++,/[^A-Za-z0-9]/.test(e)&&s++,Math.min(s,4)}const m=["Muy débil","Débil","Aceptable","Buena","Excelente"],p=["bg-danger","bg-danger","bg-warning","bg-success","bg-success"];function M({password:e,className:s}){if(!e)return null;const t=l(e);return a.jsxs("div",{className:i("flex items-center gap-2",s),"aria-live":"polite",children:[a.jsx("div",{className:"flex flex-1 gap-1",children:[0,1,2,3].map(r=>a.jsx("span",{className:i("h-1 flex-1 rounded-full",r<t?p[t]:"bg-line")},r))}),a.jsx("span",{className:"text-xs text-ink-3",children:m[t]})]})}function j(e){return e.length<8?"Usa al menos 8 caracteres.":l(e)<2?"Combina letras y números para hacerla más segura.":null}export{k as E,b as M,E as P,M as a,j as n,l as p};
