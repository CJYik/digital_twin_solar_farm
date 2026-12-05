import{a as E,b as q,c as H,d as _,e as dt,f as V,g as F,h as W,i as A,j as lt,k as Y,l as gt,m as mt,n as bt}from"./chunk-SKKUV3QU.js";import{b as ct,c as X}from"./chunk-R2DNM6ET.js";var xt=`:root{--bg:#0b120e;--pn:rgba(12,21,16,.86);--ln:rgba(255,255,255,.09);--ink:#eaf1ec;--mut:#9aaba1;--lime:#c6ef7a;--gold:#d4a93a;--ok:#3ccf6e;--warn:#f4b223;--bad:#ef5b4c;--info:#7cc4ff;--bh:262px}\r
body{background:var(--bg)!important;color:var(--ink);font:14px/1.45 Inter,system-ui,-apple-system,"Segoe UI",sans-serif!important;overflow:hidden}\r
#label{display:none!important}\r
#dock :where(button),#top :where(button),#notes :where(button),#modal :where(button),#hero :where(button){font:inherit;color:inherit;border:0;background:none;padding:0;cursor:pointer;border-radius:0}\r
#dock button:focus-visible,#top button:focus-visible,#notes button:focus-visible,#modal button:focus-visible,#askq:focus-visible{outline:2px solid var(--lime);outline-offset:2px}\r
.num{font-variant-numeric:tabular-nums}\r
#vig{position:fixed;inset:0;pointer-events:none;background:linear-gradient(90deg,rgba(6,12,8,.72),rgba(6,12,8,0) 34%),linear-gradient(0deg,rgba(6,12,8,.55),rgba(6,12,8,0) 38%),linear-gradient(180deg,rgba(6,12,8,.5),rgba(6,12,8,0) 18%);z-index:1}\r
#markers{z-index:2}\r
.pin{background:rgba(10,18,13,.82)!important;color:var(--ink)!important;border:1px solid rgba(255,255,255,.16)!important;border-radius:9px!important;padding:6px 11px!important;font:600 12.5px Inter,system-ui,sans-serif!important;backdrop-filter:blur(8px);box-shadow:0 6px 16px rgba(0,0,0,.3)}\r
.pin[data-tone=warn]{border-color:var(--warn)!important;box-shadow:0 0 0 1px var(--warn),0 6px 16px rgba(0,0,0,.3)}\r
.pin[data-tone=ok]{border-color:var(--ok)!important}.pin[data-tone=selected]{background:var(--lime)!important;color:#142006!important;border-color:var(--lime)!important}\r
#top{position:fixed;left:0;right:0;top:0;height:64px;display:flex;align-items:center;gap:16px;padding:0 20px;background:rgba(6,11,8,.92);border-bottom:1px solid var(--ln);z-index:6}\r
.logo{display:flex;align-items:center;gap:8px;font-weight:700;font-size:20px;letter-spacing:.01em}\r
#tabs{display:flex;gap:8px;margin:0 auto}\r
#tabs button{padding:9px 18px!important;border-radius:999px!important;border:1px solid var(--ln)!important;background:rgba(255,255,255,.03)!important;font-weight:500;font-size:14px;white-space:nowrap}\r
#tabs button:hover{background:rgba(255,255,255,.08)!important}\r
#tabs button[aria-current=page]{background:rgba(212,169,58,.3)!important;border-color:var(--gold)!important;color:#ffe3a1!important}\r
#bell{position:relative;width:40px;height:40px;border-radius:50%!important;border:1px solid var(--ln)!important;display:grid;place-items:center}\r
#bell[data-n]:not([data-n=""])::after{content:attr(data-n);position:absolute;top:-3px;right:-3px;min-width:18px;height:18px;border-radius:9px;background:var(--bad);color:#fff;font:700 11px/18px system-ui;text-align:center;padding:0 4px}\r
.user{display:flex;align-items:center;gap:10px;padding:6px 14px 6px 6px;border:1px solid var(--ln);border-radius:999px}\r
.user .a{width:34px;height:34px;border-radius:50%;background:#1f8f4e;display:grid;place-items:center;font-weight:700}\r
.user b{display:block;font-size:14px;font-weight:600;line-height:1.2}.user small{color:var(--mut);font-size:12px}\r
#hero{position:fixed;left:32px;top:96px;z-index:3;pointer-events:none;max-width:400px}\r
#hero h1{margin:0;font-size:clamp(40px,4.6vw,64px);line-height:1;font-weight:600;letter-spacing:-.02em}\r
#hero p{margin:14px 0 8px;color:#cfdad3;font-size:15px}\r
.sim{display:flex;align-items:center;gap:8px;color:var(--lime);font-size:13.5px;font-weight:500;pointer-events:auto;flex-wrap:wrap}\r
.sim i{width:8px;height:8px;border-radius:50%;background:var(--lime);box-shadow:0 0 0 4px rgba(198,239,122,.15)}\r
#scen{display:flex;gap:2px;padding:2px;border-radius:9px;background:rgba(255,255,255,.06);margin-left:6px}\r
#scen button{padding:4px 10px!important;border-radius:7px!important;color:var(--mut)!important;font-size:12.5px}\r
#scen button[aria-pressed=true]{background:rgba(255,255,255,.14)!important;color:var(--ink)!important}\r
.card{background:var(--pn);border:1px solid var(--ln);border-radius:18px;padding:16px 18px;backdrop-filter:blur(16px);box-shadow:0 18px 40px rgba(0,0,0,.35);pointer-events:auto;min-width:0}\r
#rcol{position:fixed;right:16px;top:80px;width:380px;bottom:calc(var(--bh) + 28px);display:flex;flex-direction:column;gap:12px;z-index:3;overflow-y:auto;scrollbar-width:thin}\r
#brow{position:fixed;left:16px;right:16px;bottom:16px;height:var(--bh);display:grid;grid-template-columns:minmax(240px,300px) 1fr 380px;gap:12px;z-index:3}\r
#brow .card{overflow:auto;scrollbar-width:thin}#agent{display:flex;flex-direction:column;overflow:hidden!important}.abody{flex:1;min-height:0;overflow-y:auto;scrollbar-width:thin}.acts{flex:none;padding-top:8px}\r
#rcol>.card{flex:none}.dr{margin-top:10px}\r
.msg.withimg{display:flex;gap:12px;align-items:center}.mini{flex:none;border-radius:8px!important;overflow:hidden;border:1px solid var(--ln)!important}.mini img{display:block;width:96px;height:54px;object-fit:cover}.mini:hover{outline:2px solid var(--lime)}\r
#page{position:fixed;right:16px;top:80px;bottom:16px;width:min(540px,42vw);z-index:3;overflow-y:auto;display:none}\r
body[data-tab=overview] #page{display:none}body:not([data-tab=overview]) #page{display:block}\r
body:not([data-tab=overview]) #rcol,body:not([data-tab=overview]) #brow{display:none}\r
nav{position:fixed!important;z-index:4;right:412px!important;bottom:calc(var(--bh) + 30px)!important;gap:8px!important}\r
body:not([data-tab=overview]) nav{right:calc(min(540px,42vw) + 32px)!important;bottom:16px!important}\r
nav button{background:rgba(10,18,13,.85)!important;color:var(--ink)!important;border:1px solid var(--ln)!important;border-radius:999px!important;min-width:44px;height:44px;padding:0 16px!important;font-size:15px}\r
.hd{display:flex;align-items:center;gap:10px;font-weight:600;font-size:16px;margin-bottom:6px}.hd .chip,.hd .invsw{margin-left:auto}\r
.ic{color:var(--ink);font-size:12px}.spark{color:var(--lime)}\r
.big{margin:4px 0 10px;font-size:22px;font-weight:600;letter-spacing:-.01em}\r
.kv{display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-top:1px solid var(--ln);font-size:14px}.kv span{color:#c3cec7}\r
.t-ok{color:var(--ok)!important}.t-warn{color:var(--warn)!important}.t-bad{color:var(--bad)!important}\r
.chip{border:1px solid var(--ln)!important;border-radius:999px!important;padding:6px 14px!important;font-size:13px;background:rgba(255,255,255,.03)!important}\r
.chip:hover{background:rgba(255,255,255,.1)!important}.chip.sm{padding:4px 11px!important;font-size:12.5px}\r
.by{font-size:13.5px;font-weight:500;margin-bottom:10px;display:flex;align-items:center;gap:8px;flex-wrap:wrap}\r
.st,.badge{display:inline-flex;align-items:center;padding:2px 9px;border-radius:999px;font-size:11.5px;font-weight:600;border:1px solid;white-space:nowrap}\r
[data-t=ok]{--tc:var(--ok)}[data-t=warn]{--tc:var(--warn)}[data-t=bad]{--tc:var(--bad)}[data-t=info]{--tc:var(--info)}[data-t=idle]{--tc:var(--mut)}\r
.st,.badge{color:var(--tc);border-color:color-mix(in srgb,var(--tc) 55%,transparent);background:color-mix(in srgb,var(--tc) 12%,transparent)}\r
.msg{padding:12px 16px;border-radius:12px;border:1px solid var(--ln);background:rgba(255,255,255,.04);font-size:14.5px;margin-bottom:10px}\r
.row{display:flex;gap:8px;flex-wrap:wrap}\r
.btn{padding:9px 18px!important;border-radius:999px!important;border:1px solid rgba(255,255,255,.14)!important;font-weight:500;font-size:14px;white-space:nowrap}\r
.btn:hover:not(:disabled){background:rgba(255,255,255,.08)!important}.btn:disabled{opacity:.45;cursor:default!important}\r
.btn.pri{background:var(--lime)!important;color:#142006!important;border-color:var(--lime)!important;font-weight:600}.btn.pri:hover:not(:disabled){background:#d6f79a!important}\r
.btn.ok{background:var(--ok)!important;color:#05210f!important;border-color:var(--ok)!important;font-weight:600}\r
.appr{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:10px 12px;border-radius:12px;border:1px solid var(--warn);background:rgba(244,178,35,.08);margin-bottom:10px}.appr div{margin-right:auto;font-size:13.5px}\r
.book{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:10px}.book div{padding:8px 10px;border-radius:10px;background:rgba(255,255,255,.04)}.book small{display:block;color:var(--mut);font-size:11.5px}.book b{font-size:13.5px}\r
.thumb{display:flex!important;align-items:center;gap:10px;padding:6px!important;border-radius:12px!important;border:1px solid var(--ln)!important;margin-bottom:10px;width:100%;text-align:left;font-size:13px}\r
.thumb img{width:84px;height:48px;object-fit:cover;border-radius:7px}.thumb:hover{background:rgba(255,255,255,.06)!important}.thumb.wide{margin:12px 0 0}\r
.invsw{display:flex;align-items:center;gap:6px;font-size:13px}\r
.lg{display:flex;align-items:center;gap:6px;font-size:12.5px;color:#c3cec7;margin-bottom:10px;flex-wrap:wrap}.lg i{width:9px;height:9px;border-radius:2px;background:var(--d);margin-left:6px}.lg i:first-child{margin-left:0}\r
.mx{display:grid;grid-template-columns:repeat(6,1fr);gap:6px}\r
.cell{height:28px;border-radius:6px!important;font:600 12px ui-monospace,Menlo,monospace!important;color:#06230f!important}\r
.cell[data-k=ok]{background:var(--ok)!important}.cell[data-k=rev]{background:var(--warn)!important;color:#2a1c00!important}.cell[data-k=bad]{background:var(--bad)!important;color:#2b0603!important}\r
.cell[aria-pressed=true]{box-shadow:0 0 0 2px #fff}\r
.fine{font-size:12px;color:var(--mut);margin-top:8px}\r
.eb{font-size:12.5px;letter-spacing:.06em;text-transform:uppercase;color:var(--lime);font-weight:600}\r
.lt{display:flex;align-items:center;justify-content:space-between;gap:10px}.lt .big{margin:6px 0 12px}\r
.ba{display:grid;grid-template-columns:1fr 1fr;gap:10px}\r
.tl{padding:10px 12px;border-radius:12px;border:1px solid var(--ln);background:rgba(255,255,255,.03)}.tl small{display:block;color:#c3cec7;font-size:12.5px}.tl b{display:block;font-size:15px}\r
.tl .tz{font-size:12px;color:var(--mut)}.tl hr{border:0;border-top:1px solid var(--ln);margin:10px 0}.big2{font-size:22px!important;margin-bottom:2px}\r
.tl.pend{border-style:dashed;opacity:.7}\r
.al{display:flex!important;align-items:center;gap:12px;width:100%;text-align:left;padding:6px 0!important}.al b{display:block;font-size:15px}.al small{color:#c3cec7;font-size:13px}.al .go{margin-left:auto;font-size:18px}\r
.ai{width:34px;height:34px;border-radius:9px;display:grid;place-items:center;font-weight:800;color:#fff;background:var(--tc);flex:none}\r
.seg{display:flex;gap:4px;margin-top:12px}.seg i{flex:1;height:9px;border-radius:2px;background:rgba(255,255,255,.1)}.seg i.y{background:var(--warn)}.seg i.g{background:var(--ok)}\r
.av{border-radius:9px;display:inline-grid;place-items:center;font:700 11px system-ui;color:#0b120e;background:var(--ac);flex:none}\r
h2{margin:4px 0 14px;font-size:24px;font-weight:600}\r
.tiles{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:12px}.tiles.three{grid-template-columns:repeat(3,1fr)}\r
.tile{padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.04);border:1px solid var(--ln)}.tile small{display:block;color:var(--mut);font-size:12px}.tile b{font-size:20px}.tile em{font-style:normal;font-size:12px;color:var(--mut)}\r
.box{padding:12px 14px;border-radius:14px;background:rgba(255,255,255,.035);border:1px solid var(--ln);margin-bottom:12px}\r
.hd2{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600;color:#c3cec7;margin-bottom:8px;flex-wrap:wrap}.hd2>span:not(.av){margin-left:auto;display:flex;gap:10px;font-weight:500;font-size:12px}\r
.hd2 em{font-style:normal;display:inline-flex;align-items:center;gap:5px}.hd2 em::before{content:"";width:10px;height:3px;border-radius:2px;background:var(--sc)}\r
svg{display:block;width:100%;height:auto}svg .ax{fill:#7f9187;font:10px ui-monospace,Menlo,monospace}svg .gl{stroke:rgba(255,255,255,.06)}svg .cur{stroke:rgba(255,255,255,.4);stroke-dasharray:2 3}\r
.p{margin:0 0 6px;font-size:14px}\r
.hm{display:flex;flex-direction:column;gap:3px}.hr{display:flex;align-items:center;gap:3px}.hr .chip{width:70px;flex:none;margin-right:4px;font-size:11.5px!important;padding:2px 6px!important;text-align:center}\r
.hc{flex:1;height:18px;border-radius:3px!important}.hc[data-k=ok]{background:rgba(60,207,110,.75)!important}.hc[data-k=rev]{background:var(--warn)!important}.hc[data-k=bad]{background:var(--bad)!important}.hc:hover{outline:2px solid #fff}\r
.as{display:flex;align-items:center;gap:10px;padding:9px 0;border-top:1px solid var(--ln)}.as:first-child{border:0}.as small{display:block;color:var(--mut);font-size:12px}.as .st{margin-left:auto}\r
.ir{display:grid!important;grid-template-columns:62px 1fr 74px 40px;gap:10px;align-items:center;width:100%;padding:6px 4px!important;font-size:13px;text-align:left;border-radius:8px!important}.ir:hover{background:rgba(255,255,255,.05)!important}\r
.bar{height:7px;border-radius:4px;background:rgba(255,255,255,.08);overflow:hidden}.bar i{display:block;height:100%;border-radius:4px}\r
.agents{display:flex;flex-direction:column;gap:8px;margin-bottom:12px}\r
.ag{display:flex;gap:12px;align-items:flex-start;padding:12px;border-radius:14px;background:rgba(255,255,255,.035);border:1px solid var(--ln);border-left:3px solid var(--ac)}.ag ul{margin:4px 0 0;padding-left:16px;color:#c3cec7;font-size:12.5px}.ag .st{margin-left:auto}\r
.chat{max-height:220px;overflow-y:auto;display:flex;flex-direction:column;gap:6px;margin-bottom:8px}\r
.bub{align-self:flex-start;max-width:85%;padding:8px 12px;border-radius:12px 12px 12px 4px;background:rgba(167,139,250,.14);font-size:13.5px}.bub.me{align-self:flex-end;background:rgba(198,239,122,.16);border-radius:12px 12px 4px 12px}\r
.qs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px}\r
.ask{display:flex;gap:8px}.ask input{flex:1;min-width:0;padding:9px 14px;border-radius:999px;border:1px solid var(--ln);background:rgba(0,0,0,.25);color:var(--ink);font:inherit}\r
.hist{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px}.hist li{padding-left:12px;border-left:2px solid var(--ac)}.hist p{margin:3px 0 0;font-size:13px;color:#d6dfd9}\r
.meta{display:flex;align-items:center;gap:8px;font-size:12px;flex-wrap:wrap}.meta time{color:var(--mut)}\r
#notes{position:fixed;top:72px;right:16px;width:min(380px,calc(100% - 32px));max-height:70vh;overflow-y:auto;z-index:8}\r
.nt{padding:10px 0;border-top:1px solid var(--ln)}.nt p{margin:3px 0 8px;font-size:13px;color:#c3cec7}.nt[data-k=approval]>b{color:var(--warn)}\r
#modal{position:fixed;inset:0;z-index:9;background:rgba(0,0,0,.6);display:grid;place-items:center;padding:16px}\r
.mcard{width:min(720px,100%);max-height:calc(100vh - 32px);overflow:auto;background:#0f1913;border:1px solid var(--ln);border-radius:18px;padding:18px}\r
.mh{display:flex;justify-content:space-between;gap:12px;margin-bottom:12px}.mh h3{margin:2px 0 0;font-size:20px}.x{width:40px;height:40px;border-radius:10px!important;background:rgba(255,255,255,.07)!important}\r
.mcard img{width:100%;border-radius:10px;display:block}\r
.det{width:100%;border-collapse:collapse;margin-top:12px;font-size:13.5px}.det th{text-align:left;color:var(--mut);font-weight:500;font-size:12px;padding:6px 4px}.det td{padding:8px 4px;border-top:1px solid var(--ln)}\r
.dot{display:inline-block;width:9px;height:9px;border-radius:50%;background:var(--d);margin-right:8px}\r
#toasts{position:fixed;top:76px;left:50%;transform:translateX(-50%);z-index:10;display:flex;flex-direction:column;gap:8px;align-items:center;pointer-events:none}\r
.toast{padding:10px 16px;border-radius:12px;background:rgba(10,18,13,.94);border:1px solid var(--info);font-size:13.5px;font-weight:500;transition:opacity .4s,transform .4s;box-shadow:0 10px 24px rgba(0,0,0,.4)}\r
.toast[data-t=warn]{border-color:var(--warn)}.toast[data-t=ok]{border-color:var(--ok)}.toast.out{opacity:0;transform:translateY(-6px)}\r
@media (max-width:1280px){#tabs button{padding:8px 12px!important;font-size:13px}.user div{display:none}.user{padding:4px}#brow{grid-template-columns:240px 1fr 330px}#rcol{width:330px}nav{right:362px!important}}\r
@media (max-height:820px){:root{--bh:236px}#hero h1{font-size:44px}}\r
@media (max-width:899px){\r
 body{overflow:hidden}#top{padding:0 10px;gap:8px}.logo span{display:none}#tabs{overflow-x:auto;scrollbar-width:none;margin:0;flex:1}.user{display:none}\r
 #scene,#fallback,#markers,#vig{top:64px!important;bottom:auto!important;height:40vh!important}\r
 #hero{display:none}\r
 nav{top:calc(64px + 40vh - 56px)!important;bottom:auto!important;right:10px!important}\r
 #dock{position:fixed;left:0;right:0;top:calc(64px + 40vh);bottom:0;overflow-y:auto;padding:10px;display:flex;flex-direction:column;gap:10px;z-index:3}\r
 #rcol,#brow,#page{position:static!important;width:auto!important;height:auto!important;display:flex;flex-direction:column;gap:10px;overflow:visible}\r
 body:not([data-tab=overview]) #page{display:block}\r
 #mscen{display:flex!important}\r
 .tiles{grid-template-columns:1fr 1fr}\r
}\r
#mscen{display:none;align-items:center;gap:8px;color:var(--lime);font-size:13px}\r
.chip[aria-pressed=true]{background:rgba(198,239,122,.18)!important;border-color:var(--lime)!important;color:var(--lime)}\r
@media (max-width:899px){#rcol,#brow{display:contents!important}#mscen{order:0}#agent{order:1;overflow:visible!important}#agent .abody{overflow:visible}#alert{order:2}#log{order:3}#zone{order:4}#matrix{order:5}body:not([data-tab=overview]) #rcol>*,body:not([data-tab=overview]) #brow>*{display:none}}\r
@media (prefers-reduced-motion:reduce){.toast{transition:none}}\r
\r
/* PV module turntable (Assets page) */\r
.turntable{display:flex;flex-direction:column;gap:6px}\r
.object-stage{height:170px;border-radius:10px;background:radial-gradient(ellipse at 50% 60%,rgba(198,239,122,.08),transparent 70%);cursor:grab;touch-action:none;position:relative;overflow:hidden}\r
.object-stage:active{cursor:grabbing}.object-stage:focus-visible{outline:2px solid var(--lime);outline-offset:2px}\r
.object-stage canvas{display:block;width:100%!important;height:100%!important}\r
.css-module{position:absolute;inset:30px 60px;background-size:cover;border-radius:4px}\r
.turn-controls{display:flex;align-items:center;justify-content:center;gap:10px;font-size:13px;color:var(--mut)}\r
.turn-controls button{width:36px;height:36px;border-radius:50%!important;border:1px solid var(--ln)!important;font-size:16px}\r
.turn-controls button:hover{background:rgba(255,255,255,.08)!important}\r
.turn-controls output{min-width:40px;text-align:center;font-variant-numeric:tabular-nums}\r
\r
/* Demo mode: only the live 3D farm (plus a slim control bar) while the case runs; cards fly in at the end */\r
#hero,#log,#alert,#zone,#agent,#matrix{transition:opacity .6s ease,transform .7s cubic-bezier(.2,.8,.2,1),visibility 0s}\r
body.stage :is(#hero,#log,#alert,#zone,#agent,#matrix){opacity:0;transform:translateY(22px) scale(.96);visibility:hidden;pointer-events:none;transition:opacity .35s ease,transform .35s ease,visibility 0s .35s}\r
body.stage nav{right:16px!important;bottom:16px!important}\r
body.reveal #hero{transition-delay:0s}body.reveal #log{transition-delay:.1s}body.reveal #alert{transition-delay:.2s}body.reveal #zone{transition-delay:.3s}body.reveal #agent{transition-delay:.4s}body.reveal #matrix{transition-delay:.5s}\r
body.reveal :is(#log,#alert,#zone,#agent,#matrix){animation:cardflash 1.8s ease-out both}\r
body.reveal #alert{animation-delay:.2s}body.reveal #zone{animation-delay:.3s}body.reveal #agent{animation-delay:.4s}body.reveal #matrix{animation-delay:.5s}\r
@keyframes cardflash{0%,15%{box-shadow:0 0 0 0 rgba(198,239,122,0),0 18px 40px rgba(0,0,0,.35)}35%{box-shadow:0 0 0 2px rgba(198,239,122,.85),0 0 46px rgba(198,239,122,.4)}100%{box-shadow:0 0 0 0 rgba(198,239,122,0),0 18px 40px rgba(0,0,0,.35)}}\r
#dbar{position:fixed;left:50%;bottom:16px;transform:translate(-50%,20px);z-index:5;display:flex;align-items:center;gap:10px;max-width:calc(100% - 32px);padding:8px 8px 8px 16px;border-radius:999px;background:rgba(10,18,13,.82);border:1px solid var(--ln);backdrop-filter:blur(14px);box-shadow:0 14px 34px rgba(0,0,0,.4);color:var(--ink);font-size:13.5px;opacity:0;visibility:hidden;pointer-events:none;transition:opacity .35s,transform .35s,visibility 0s .35s}\r
body.stage[data-tab=overview] #dbar{opacity:1;visibility:visible;pointer-events:auto;transform:translate(-50%,0);transition:opacity .35s,transform .35s,visibility 0s}\r
#dbar .dd{width:9px;height:9px;border-radius:50%;background:var(--ac);box-shadow:0 0 0 4px color-mix(in srgb,var(--ac) 25%,transparent);flex:none}\r
#dbar .dt{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}#dbar .dt b{color:var(--mut);font-weight:500;margin-right:4px}\r
#dbar .dn{color:var(--mut);font-size:12px;flex:none}\r
#dbar :where(button){font:inherit;color:inherit;border:0;background:none;cursor:pointer}\r
#dbar .btn{flex:none;padding:7px 16px!important;font-size:13px}\r
#dbar button:focus-visible{outline:2px solid var(--lime);outline-offset:2px}\r
.demo-tgl{margin-left:6px;padding:4px 10px!important;border-radius:7px!important;font-size:12.5px;color:var(--mut)!important;border:1px solid var(--ln)!important;pointer-events:auto}\r
.demo-tgl[aria-pressed=true]{color:var(--lime)!important;border-color:rgba(198,239,122,.5)!important;background:rgba(198,239,122,.1)!important}\r
@media (max-width:899px){body.stage :is(#log,#alert,#zone,#agent,#matrix){display:none}#dbar{bottom:10px}#dbar .dn{display:none}}\r
@media (prefers-reduced-motion:reduce){body.reveal :is(#log,#alert,#zone,#agent,#matrix){animation:none}:is(#hero,#log,#alert,#zone,#agent,#matrix,#dbar){transition:none!important}}\r
#dbar .btn.ghost{border-color:transparent!important;color:var(--mut)}#dbar .btn.ghost:hover{color:var(--ink)}\r
@media (max-width:899px){\r
 body.stage[data-tab=overview] :is(#scene,#fallback,#markers,#vig){height:calc(100dvh - 64px)!important}\r
 body.stage[data-tab=overview] #dock{display:none}\r
 body.stage[data-tab=overview] nav{top:auto!important;bottom:78px!important}\r
 #dbar .btn.ghost{padding:7px 10px!important}\r
}\r
\r
/* Escalation report */\r
.chip.hot{border-color:var(--warn)!important;color:#ffd27a}\r
.thumb.rep{margin:0 0 10px;border-color:rgba(244,178,35,.55)!important;background:rgba(244,178,35,.08)!important}\r
.thumb.rep small{color:var(--mut)}\r
.ri{width:44px;height:44px;border-radius:9px;display:grid;place-items:center;font-weight:800;background:var(--warn);color:#2a1c00;flex:none}\r
.mcard.wide{width:min(900px,100%)}\r
.report{background:#f7f8f5;color:#16201a;border-radius:12px;padding:22px 24px;font-size:14px;line-height:1.55}\r
.report header{display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap;border-bottom:2px solid #d7dccf;padding-bottom:12px;margin-bottom:6px}\r
.report h2{margin:2px 0;font-size:22px;color:#16201a}.report h3{margin:16px 0 6px;font-size:15px}\r
.report .eb{color:#3b6d11}.report p{margin:4px 0}.report .fine{color:#5d6a62}\r
.report dl{margin:0;display:grid;gap:4px}.report dt{font-size:11.5px;color:#5d6a62}.report dd{margin:0;font-weight:600}\r
.report table{width:100%;border-collapse:collapse;font-size:13px;font-variant-numeric:tabular-nums}\r
.report th,.report td{text-align:left;padding:5px 6px;border-bottom:1px solid #dfe3da}.report th{color:#5d6a62;font-weight:500}\r
.report ul,.report ol{margin:4px 0;padding-left:20px}.report li{margin:2px 0}\r
.report .rimg img{width:100%;max-width:520px;border-radius:8px;display:block}\r
.report .rtl{font-size:13px}.report footer{margin-top:16px;font-size:12px;color:#5d6a62}\r
@media print{\r
 body>*:not(#modal){display:none!important}\r
 #modal{position:static!important;background:none!important;padding:0!important;display:block!important}\r
 .mcard{max-height:none!important;overflow:visible!important;background:#fff!important;border:0!important;padding:0!important;box-shadow:none!important}\r
 .noprint{display:none!important}.report{background:#fff;padding:0}\r
}\r
.btn.hotbtn{border-color:var(--warn)!important;color:#ffd27a;background:rgba(244,178,35,.1)!important}\r
\r
/* Alert rule progress (6 samples below 85%) */\r
.rule{display:flex;align-items:center;gap:8px;margin-top:8px;font-size:12px;color:var(--mut)}\r
.rd{display:flex;gap:3px}.rd i{width:7px;height:7px;border-radius:50%;background:rgba(255,255,255,.12)}\r
.rd i.y{background:var(--warn)}.rd i.r{background:var(--bad)}\r
\r
/* Label riding above the drone / robot during the chase camera */\r
.pin.chase{pointer-events:none!important;background:rgba(10,18,13,.88)!important;border-color:var(--lime)!important;color:var(--lime)!important;box-shadow:0 0 0 3px rgba(198,239,122,.18),0 6px 16px rgba(0,0,0,.35)}\r
\r
/* Strings repaired in the current case */\r
.cell[data-k=fixed]{background:var(--ok)!important;box-shadow:inset 0 0 0 2px #fff;color:#06230f!important}\r
.hc[data-k=fixed]{background:var(--ok)!important;box-shadow:inset 0 0 0 2px #fff}\r
.lg i.fx{background:var(--ok);box-shadow:inset 0 0 0 2px #fff}\r
/* keep long titles and numbers on one line */\r
.lt .big{font-size:20px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}\r
.kv b{white-space:nowrap}\r
.lg .li{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}.lg .li i{margin-left:6px}\r
.chip.after{display:inline-flex;margin-left:6px;border-color:rgba(60,207,110,.55)!important;color:var(--ok)}\r
.rd i.g{background:var(--ok)}\r
.ag small.role{color:var(--mut);font-size:12px;font-weight:500;margin-left:4px}\r
\r
/* Live agents: bubble above each character in the 3D farm */\r
.agb{position:absolute;left:0;top:0;pointer-events:none;display:flex;flex-direction:column;align-items:center;gap:4px;width:max-content;max-width:280px;will-change:transform}\r
.agb b{font:600 12px/1 Inter,system-ui,sans-serif;padding:5px 10px;border-radius:999px;background:rgba(10,18,13,.82);border:1px solid color-mix(in srgb,var(--ac) 70%,transparent);color:var(--ink);white-space:nowrap}\r
.agb.on b{background:var(--ac);color:#0b120e;border-color:var(--ac)}\r
.agb .say{display:none}\r
.agb.on .say{display:block;max-width:280px;padding:8px 12px;border-radius:12px;background:rgba(10,18,13,.92);border:1px solid var(--ac);color:var(--ink);font:500 12.5px/1.4 Inter,system-ui,sans-serif;text-align:center;box-shadow:0 8px 20px rgba(0,0,0,.35);animation:agpop .35s ease-out}\r
.agb .hand:empty{display:none}\r
@keyframes agpop{from{opacity:0;transform:translateY(6px) scale(.96)}to{opacity:1;transform:none}}\r
@media (max-width:899px){.agb.on .say{max-width:200px;font-size:11.5px}}\r
@media (prefers-reduced-motion:reduce){.agb.on .say{animation:none}}\r
\r
\r
\r
/* ---------- Collapsible sidebar (desktop) ---------- */\r
#sbtog,.bl{display:none}\r
@media (min-width:900px){\r
 :root{--sbw:224px}\r
 body.sbc{--sbw:72px}\r
 #top{right:auto;bottom:0;height:auto;width:var(--sbw);flex-direction:column;align-items:stretch;gap:4px;padding:16px 12px;border-bottom:0;border-right:1px solid var(--ln);transition:width .22s ease;overflow:hidden}\r
 #top .logo{padding:2px 6px 0;min-height:40px;white-space:nowrap}\r
 #top svg{display:block;width:20px;height:20px;flex:none}\r
 #top .logo svg{width:28px;height:28px}\r
 #sbtog svg{width:18px;height:18px}\r
 #sbtog{display:grid;place-items:center;position:absolute;top:22px;right:12px;width:30px;height:30px;border-radius:8px!important;color:var(--mut)!important}\r
 #sbtog:hover{background:rgba(255,255,255,.08)!important;color:var(--ink)!important}\r
 body.sbc #sbtog{position:static;margin:2px auto 6px}\r
 body.sbc #sbtog svg{transform:scaleX(-1)}\r
 #tabs{flex-direction:column;gap:4px;margin:14px 0 0}\r
 #tabs button{display:flex!important;align-items:center;gap:12px;width:100%;padding:10px 12px!important;border-radius:10px!important;border:1px solid transparent!important;background:transparent!important;text-align:left;font-size:14px;white-space:nowrap}\r
 #tabs button:hover{background:rgba(255,255,255,.07)!important}\r
 #tabs .ic{flex:none}\r
 #bell{margin-top:auto;width:100%;height:42px;border-radius:10px!important;border:1px solid transparent!important;display:flex;align-items:center;gap:12px;padding:0 12px!important;justify-content:flex-start;white-space:nowrap}\r
 #bell:hover{background:rgba(255,255,255,.07)!important}\r
 #bell .bl{display:inline;font-size:14px}\r
 #bell[data-n]:not([data-n=""])::after{top:6px;right:auto;left:26px}\r
 #top .user{width:100%;border-radius:12px;padding:6px;margin-top:6px;overflow:hidden}\r
 #top .user div{display:block;white-space:nowrap}\r
 body.sbc #top .logo span,body.sbc #tabs span,body.sbc #bell .bl,body.sbc #top .user div{display:none}\r
 body.sbc #top .logo{justify-content:center;padding:2px 0 0}\r
 body.sbc #tabs button,body.sbc #bell{justify-content:center;padding:10px 0!important}\r
 body.sbc #top .user{justify-content:center;border-color:transparent}\r
 /* everything else starts beside the sidebar */\r
 #scene,#fallback,#markers,#vig{left:var(--sbw)!important;width:auto!important;right:0!important}\r
 #hero{left:calc(var(--sbw) + 32px);top:28px}\r
 #brow{left:calc(var(--sbw) + 16px)}\r
 #rcol,#page{top:16px}\r
 #toasts{top:16px;left:calc(50% + var(--sbw) / 2)}\r
 #notes{top:auto;bottom:16px;right:auto;left:calc(var(--sbw) + 12px)}\r
 #dbar{left:calc(50% + var(--sbw) / 2)}\r
}\r
@media (max-width:899px){#tabs .ic{display:none}}\r
@media (prefers-reduced-motion:reduce){#top{transition:none}}\r
\r
/* ---------- agent hand-off without connector lines ---------- */\r
.agb .hand{display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:999px;background:rgba(10,18,13,.85);color:var(--ink);font:600 11px/1 Inter,system-ui,sans-serif;font-style:normal}\r
.agb .hand::before{content:"";width:7px;height:7px;border-radius:50%;background:var(--fc)}\r
.agb .pass{display:none;font:600 11px/1 Inter,system-ui,sans-serif;font-style:normal;color:var(--fc);padding:3px 8px;border-radius:999px;background:rgba(10,18,13,.85);border:1px solid color-mix(in srgb,var(--fc) 60%,transparent)}\r
.agb.passing .pass{display:block}\r
\r
/* ======================= Design refresh (mockup 3 Dec) ======================= */\r
:root{--pn:rgba(13,20,16,.9);--card-r:18px}\r
.card{border-radius:var(--card-r);background:var(--pn);border-color:rgba(255,255,255,.08)}\r
#hero h1{font-weight:500;font-size:clamp(38px,3.4vw,48px);line-height:1.06;letter-spacing:-.015em}\r
#hero p{font-size:14px;color:#aab8ae;margin:12px 0 18px}\r
#hero .sim{margin:0}\r
/* scenario segmented control */\r
.segc{display:inline-flex!important;gap:2px;padding:4px;border-radius:12px;background:rgba(10,16,12,.78);border:1px solid rgba(255,255,255,.08);margin:0!important;backdrop-filter:blur(10px)}\r
.segc button{padding:8px 16px!important;border-radius:9px!important;font-size:13px;color:#a5b2a9!important}\r
.segc button:hover{color:var(--ink)!important}\r
.segc button[aria-pressed=true]{background:rgba(255,255,255,.12)!important;color:var(--ink)!important}\r
.segc button[data-cs=fault]{color:#e8c25a!important}\r
/* top-right bar */\r
#topbar{position:fixed;top:20px;right:32px;z-index:7;display:flex;align-items:center;gap:10px}\r
#topbar :where(button){font:inherit;color:inherit;border:0;background:none;padding:0;cursor:pointer}\r
.simpill{display:flex;align-items:center;gap:10px;padding:6px 6px 6px 16px;border-radius:999px;background:rgba(10,16,12,.85);border:1px solid rgba(255,255,255,.1);font-size:13px;color:#cfd9d2;backdrop-filter:blur(10px)}\r
.simpill>i{width:8px;height:8px;border-radius:50%;background:var(--lime);box-shadow:0 0 0 3px rgba(198,239,122,.18)}\r
.simpill .demo-tgl{display:inline-flex;align-items:center;gap:7px;margin:0;padding:5px 10px!important;border-radius:999px!important;background:rgba(255,255,255,.08)!important;border:0!important;color:#cfd9d2!important;font-size:12px}\r
.demo-tgl .sw{width:22px;height:12px;border-radius:6px;background:rgba(255,255,255,.2);position:relative}\r
.demo-tgl .sw::after{content:"";position:absolute;top:2px;left:2px;width:8px;height:8px;border-radius:50%;background:#dfe7e1;transition:transform .2s}\r
.demo-tgl[aria-pressed=true] .sw{background:var(--lime)}\r
.demo-tgl[aria-pressed=true] .sw::after{transform:translateX(10px);background:#142006}\r
#topbar #bell{width:40px;height:40px;border-radius:50%!important;background:rgba(10,16,12,.85)!important;border:1px solid rgba(255,255,255,.1)!important;display:grid;place-items:center;position:relative}\r
#topbar #bell svg{width:18px;height:18px}\r
#topbar #bell[data-n]:not([data-n=""])::after{content:"";min-width:0;width:8px;height:8px;top:9px;right:10px;left:auto;border-radius:50%;padding:0;font-size:0}\r
.uav{width:40px;height:40px;border-radius:50%;background:#1f9d55;display:grid;place-items:center;font-weight:700;color:#fff}\r
/* sidebar plant card */\r
.plant{margin-top:auto;display:flex;align-items:center;gap:10px;padding:12px;border-radius:12px;border:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.03);white-space:nowrap;overflow:hidden}\r
.plant>i{width:8px;height:8px;border-radius:50%;background:var(--ok);flex:none}\r
.plant b{display:block;font-size:13px;font-weight:600}.plant small{color:var(--mut);font-size:12px}\r
body.sbc .plant{justify-content:center;border-color:transparent;background:none}\r
body.sbc .plant div{display:none}\r
/* camera controls as one pill */\r
nav:not(#tabs){gap:0!important;padding:4px;border-radius:12px;background:rgba(10,16,12,.85);border:1px solid rgba(255,255,255,.1);backdrop-filter:blur(10px)}\r
nav:not(#tabs) button{background:none!important;border:0!important;border-radius:8px!important;height:32px!important;min-width:32px!important;padding:0 12px!important;font-size:13px!important}\r
nav:not(#tabs) button:hover{background:rgba(255,255,255,.08)!important}\r
nav:not(#tabs) button+button{border-left:1px solid rgba(255,255,255,.1)!important;border-radius:0!important}\r
/* case pin on the map: dot + leader line */\r
.pin[data-tone=warn],.pin[data-tone=ok]{display:inline-flex;align-items:center;gap:8px;box-shadow:0 6px 16px rgba(0,0,0,.35)!important;border-width:1.5px!important;overflow:visible}\r
.pin[data-tone=warn]{border-color:var(--warn)!important}\r
.pin[data-tone=warn]::before,.pin[data-tone=ok]::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--warn);flex:none}\r
.pin[data-tone=ok]::before{background:var(--ok)}\r
.pin[data-tone=warn]::after,.pin[data-tone=ok]::after{content:"";position:absolute;left:calc(50% - 6px);top:100%;width:12px;height:30px;pointer-events:none;\r
 background:linear-gradient(var(--warn),var(--warn)) center 0/1.5px 24px no-repeat,radial-gradient(circle at 50% 24px,#fff 0 2.5px,var(--warn) 3px 5px,transparent 5.5px)}\r
.pin[data-tone=ok]::after{background:linear-gradient(var(--ok),var(--ok)) center 0/1.5px 24px no-repeat,radial-gradient(circle at 50% 24px,#fff 0 2.5px,var(--ok) 3px 5px,transparent 5.5px)}\r
/* active zone */\r
.zh{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:500;color:#cfd9d2}\r
.zd{width:8px;height:8px;border-radius:50%;background:var(--tc)}\r
.zh .tag{margin-left:auto;padding:3px 10px;border-radius:7px;font-size:11.5px;font-weight:600;color:#ffd66b;background:rgba(244,178,35,.14);border:1px solid rgba(244,178,35,.45)}\r
#zone .big{margin:12px 0 2px;font-size:21px;font-weight:500}\r
.zsub{font-size:12.5px;color:var(--mut);margin-bottom:8px}\r
#zone .kv{font-size:13.5px;padding:9px 0}\r
#zone .kv em{font-style:normal;color:#c9a53c}\r
/* agent card */\r
.ahd{display:flex;align-items:center;gap:10px;margin-bottom:12px}\r
.aic{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;color:var(--ok);background:rgba(60,207,110,.12);border:1px solid rgba(60,207,110,.4);font-size:14px;flex:none}\r
.att b{display:block;font-size:15px;font-weight:600;line-height:1.2}\r
.att small{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--mut)}\r
.att small i{width:6px;height:6px;border-radius:50%;background:var(--ac)}\r
.ahd .st{margin-left:auto;padding:5px 12px;border-radius:999px;font-size:12px}\r
.ahd .chip{padding:5px 12px!important}\r
#agent .msg{padding:14px 16px;border-radius:12px;background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.07);font-size:14px;line-height:1.5;margin-bottom:10px}\r
#agent .msg p{margin:0}\r
.mtx{display:flex;gap:12px;align-items:center}\r
.hlw{font-style:normal;color:#f4c84a}\r
.aline{display:flex;align-items:center;gap:7px;margin-top:10px;font-size:12.5px;color:#5fd38a}\r
.aline i{width:6px;height:6px;border-radius:50%;background:#5fd38a;flex:none}\r
#agent .acts{align-items:center}\r
#agent .acts .btn{padding:10px 20px!important}\r
.lnk{margin-left:auto;font-size:12.5px;color:var(--mut)!important;padding:8px 4px!important}\r
.lnk:hover{color:var(--ink)!important}\r
/* the alert card's content now lives in the agent card */\r
#alert{display:none!important}\r
/* maintenance log */\r
#log .lt{align-items:center;margin-bottom:4px}\r
#log .eb{font-size:11.5px;color:#9be37a}\r
#log .big.lg2{margin:6px 0 14px;font-size:22px;font-weight:500}\r
#log .badge{padding:4px 10px;border-radius:7px}\r
#log .tl{border-radius:14px;padding:12px 14px}\r
#log .tl small{font-size:12px;color:#9fada4}\r
#log .tl b{font-weight:500}\r
#log .tl .tz{display:block;margin-top:1px}\r
#log .tl.pend{opacity:.85}\r
/* string health matrix */\r
.invsw{gap:0!important;padding:2px 4px;border-radius:999px;border:1px solid rgba(255,255,255,.12)}\r
.invsw .chip{border:0!important;background:none!important;padding:3px 7px!important}\r
#matrix .lg i{border-radius:50%}\r
#matrix .cell{height:34px;border-radius:9px!important;font:500 13px Inter,system-ui,sans-serif!important}\r
#matrix .cell[data-k=ok],#matrix .cell[data-k=fixed]{background:#1e9a4c!important;color:#eafff0!important}\r
#matrix .cell[data-k=rev]{background:#e9b524!important;color:#2a1c00!important;box-shadow:inset 0 0 0 2px #ffe08a}\r
#matrix .cell[data-k=bad]{background:#d9483b!important;color:#fff!important}\r
#matrix .cell[data-k=fixed]{box-shadow:inset 0 0 0 2px #fff}\r
#matrix .fine{font-size:12px}\r
/* desktop placement around the new top bar */\r
@media (min-width:900px){\r
 #rcol,#page{top:80px}\r
 #notes{top:72px!important;bottom:auto!important;right:32px!important;left:auto!important}\r
}\r
@media (max-width:899px){\r
 #top{padding-right:64px!important}\r
 #topbar{top:12px;right:10px}\r
 .simpill,.uav,.plant{display:none}\r
 #mscen .demo-tgl .sw{display:none}\r
}\r
/* fit the bottom row like the mockup */\r
@media (min-width:900px){:root{--bh:282px}}\r
#agent .msg p{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}\r
#agent .acts{flex-wrap:nowrap}\r
#agent .acts .btn{padding:9px 18px!important;font-size:13.5px}\r
.att{min-width:0}.att small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\r
.att small i{flex:none}\r
#zone .kv{padding:8px 0}\r
#zone .big{margin-top:10px}\r
@media (max-width:1280px){#agent .acts .btn{padding:8px 13px!important}.ahd .chip{display:none}}\r
@media (max-width:899px){#agent .acts{flex-wrap:wrap}#agent .msg p{-webkit-line-clamp:unset;display:block}.lnk{margin-left:0}}\r
\r
/* performance: no live blur behind panels (re-blurring the moving 3D view every frame is expensive);\r
   the panels are already almost opaque, so they look the same */\r
.card,#dbar,.simpill,#topbar #bell,nav:not(#tabs),.segc,.pin,.toast,.agb .say,#notes,#modal{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}\r
.segc,nav:not(#tabs),.simpill,#topbar #bell{background:rgba(10,16,12,.92)!important}\r
.pin{background:rgba(10,18,13,.92)!important}\r
\r
/* ======================= Collapsible sidebar ======================= */\r
.sbl,#scen3,.chev,.ib{display:none}\r
@media (min-width:900px){\r
 :root,body.sbc{--sbw:0px}               /* the sidebar floats over the farm, so nothing else moves */\r
 #top{width:280px!important;padding:0!important;gap:0!important;background:#1b1c1c!important;border-right:1px solid rgba(255,255,255,.07);\r
  box-shadow:24px 0 60px rgba(0,0,0,.45);transform:translateX(-102%);transition:transform .26s cubic-bezier(.2,.8,.2,1)!important;z-index:9;overflow-y:auto!important}\r
 body.sbo #top{transform:none}\r
 /* header */\r
 #top .logo{min-height:84px;padding:0 20px!important;gap:12px;border-bottom:1px solid rgba(255,255,255,.07);font-size:19px;font-weight:600}\r
 #top .logo svg{width:24px!important;height:24px!important;padding:8px;box-sizing:content-box;border-radius:11px;background:linear-gradient(#3a3b3b,#262727);box-shadow:inset 0 1px 0 rgba(255,255,255,.08),0 4px 10px rgba(0,0,0,.35)}\r
 body.sbc #top .logo span,body.sbc #tabs span,body.sbc .plant div{display:revert}\r
 /* toggle: always visible at the top left; sits in the sidebar header when open */\r
 #sbtog{position:fixed!important;top:22px;left:20px;z-index:10;width:40px!important;height:40px!important;margin:0!important;border-radius:11px!important;\r
  background:rgba(27,28,28,.92)!important;border:1px solid rgba(255,255,255,.1)!important;color:#d8dcd9!important;transition:left .26s cubic-bezier(.2,.8,.2,1)}\r
 #sbtog svg{transform:scaleX(-1)}\r
 body.sbo #sbtog{left:226px;background:transparent!important;border-color:transparent!important}\r
 body.sbo #sbtog svg{transform:none}\r
 /* sections */\r
 .sbsec{padding:22px 16px 18px;border-bottom:1px solid rgba(255,255,255,.07)}\r
 .sbl{display:block;padding:0 8px 12px;font-size:12px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:#8d918e}\r
 #tabs{margin:0!important;gap:6px!important}\r
 #tabs button{position:relative;gap:12px!important;padding:8px 10px!important;border-radius:14px!important;font-size:15px;color:#c9cdca}\r
 #tabs button:hover{background:rgba(255,255,255,.04)!important}\r
 .ib{display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:rgba(255,255,255,.05);flex:none}\r
 .ib svg{width:18px!important;height:18px!important}\r
 #tabs .tx{flex:1}\r
 .chev{display:none;color:#c9cdca}\r
 #tabs button[aria-current=page]{color:#fff!important;border:1px solid rgba(255,255,255,.08)!important;\r
  background:linear-gradient(100deg,rgba(150,220,60,.22) 0%,rgba(60,62,62,.55) 38%,rgba(44,45,45,.9) 100%)!important;box-shadow:0 8px 20px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.06)}\r
 #tabs button[aria-current=page] .ib{border-radius:10px;background:rgba(0,0,0,.25)}\r
 #tabs button[aria-current=page] .chev{display:block}\r
 #tabs button[aria-current=page]::before{content:"";position:absolute;left:-17px;top:50%;width:6px;height:34px;transform:translateY(-50%);border-radius:0 6px 6px 0;background:#8fe33a;box-shadow:0 0 14px rgba(143,227,58,.6)}\r
 #scen3{display:flex;flex-direction:column;gap:2px}\r
 #scen3 button{display:flex;align-items:center;gap:12px;width:100%;padding:9px 10px;border-radius:10px;font:inherit;font-size:15px;color:#c9cdca;background:none;border:0;cursor:pointer;text-align:left}\r
 #scen3 button:hover{background:rgba(255,255,255,.04)}\r
 #scen3 button[aria-pressed=true]{color:#fff}\r
 #scen3 button[aria-pressed=true] svg{color:#8fe33a}\r
 #scen3 svg{width:18px;height:18px;flex:none}\r
 #top .plant{margin:auto 16px 16px!important}\r
 /* content keeps the full width; leave room for the toggle */\r
 #hero{left:84px!important}\r
}\r
@media (prefers-reduced-motion:reduce){#top,#sbtog{transition:none!important}}\r
\r
#tabs .chev{display:none!important}\r
@media (min-width:900px){#tabs button[aria-current=page] .chev{display:block!important;width:16px;height:16px}}\r
#sbtog{font:inherit;cursor:pointer;padding:0;display:grid;place-items:center}\r
#sbtog svg{display:block;width:18px;height:18px}\r
@media (max-width:899px){#sbtog{display:none!important}}\r
\r
/* ======================= Declutter (3 layers) ======================= */\r
/* Layer 1: one case card at the bottom; maintenance log + string matrix behind "Details" */\r
#cstats,.cstats{display:grid;grid-template-columns:1.3fr 1fr 1fr 1fr;gap:1px;margin:0 0 12px;border-radius:12px;overflow:hidden;background:rgba(255,255,255,.06)}\r
.cstats div{padding:9px 12px;background:rgba(13,20,16,.96);min-width:0}\r
.cstats small{display:block;font-size:11.5px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\r
.cstats b{font-size:16px;font-weight:600;white-space:nowrap}\r
.cstats em{font-style:normal;font-size:12px;color:#c9a53c;font-weight:500}\r
.btn.dtl[aria-expanded=true]{background:rgba(255,255,255,.1)!important}\r
@media (min-width:900px){\r
 #zone{display:none!important}\r
 #brow{display:block!important;height:auto!important;left:50%!important;right:auto!important;width:min(680px,calc(100% - 48px));transform:translateX(-50%);transition:left .3s ease}\r
 body.details #brow{left:calc((100% - 412px)/2)!important;width:min(640px,calc(100% - 460px))}\r
 #agent{height:auto!important}\r
 #agent .abody{overflow:visible}\r
 #rcol{bottom:16px!important;top:80px!important;transition:transform .3s cubic-bezier(.2,.8,.2,1),opacity .25s}\r
 body:not(.details) #rcol{transform:translateX(calc(100% + 32px));opacity:0;pointer-events:none}\r
 #rcol>#matrix{flex:none}\r
 nav:not(#tabs){right:16px!important;bottom:16px!important}\r
 body.details nav:not(#tabs){right:412px!important}\r
 body[data-tab=overview]:not(.stage) nav:not(#tabs){bottom:16px!important}\r
}\r
/* Layer 2: fewer labels in 3D: only the speaking agent shows a name and bubble; the others are a dot (name on hover) */\r
.agb:not(.on) b{pointer-events:auto;font-size:0;width:12px;height:12px;padding:0;border-radius:50%;background:var(--ac);border:2px solid rgba(10,18,13,.85);box-shadow:0 0 0 3px color-mix(in srgb,var(--ac) 25%,transparent);transition:all .15s;cursor:default}\r
.agb:not(.on) b:hover{font-size:12px;width:auto;height:auto;padding:5px 10px;border-radius:999px;background:rgba(10,18,13,.9);color:var(--ink);border:1px solid var(--ac)}\r
.agb .pass{display:none!important}\r
/* Layer 3: the big title becomes one small line at the top left */\r
@media (min-width:900px){\r
 #hero{display:none!important}\r
 #crumb{position:fixed;top:30px;left:76px;z-index:6;display:flex;align-items:center;gap:8px;font-size:14px;color:#c9d2cc;pointer-events:none;\r
  padding:6px 14px;border-radius:999px;background:rgba(10,16,12,.78);border:1px solid rgba(255,255,255,.08)}\r
 #crumb b{color:#fff;font-weight:600}#crumb span{color:#6f7a73}#crumb em{font-style:normal;color:var(--lime)}\r
 body.sbo #crumb{opacity:0}\r
 #page{top:80px!important}\r
}\r
@media (max-width:899px){#crumb{display:none}}\r
\r
/* once the case card is showing, the 3D bubble would repeat the card's text: keep only the name and hand-off tag */\r
@media (min-width:900px){body[data-tab=overview]:not(.stage) .agb.on .say{display:none}}\r
@media (max-width:899px){.cstats{grid-template-columns:1fr 1fr}.cstats b{font-size:15px}}\r
\r
\r
/* ---------- Dashboard page (Generation, Panel health, Assets, Agent in one grid) ---------- */\r
body[data-tab=dashboard] :is(#scene,#fallback,#markers,#vig,#hero){display:none!important}\r
body[data-tab=dashboard] nav{display:none!important}\r
body[data-tab=dashboard] #page{left:16px;right:16px;top:72px;bottom:0;width:auto;padding:0 0 28px;background:none;border:0;box-shadow:none;backdrop-filter:none;border-radius:0;scrollbar-width:thin}\r
body[data-tab=dashboard]{background:radial-gradient(1200px 600px at 20% -10%,rgba(143,227,58,.08),transparent 60%),#121413}\r
.dtop{display:grid;grid-template-columns:5fr 4fr 3fr;gap:14px;margin-bottom:14px;align-items:stretch}\r
.dcols{display:grid;grid-template-columns:7fr 5fr;gap:14px;align-items:start}\r
.dcol{display:flex;flex-direction:column;gap:14px;min-width:0}\r
.dc{background:var(--pn);border:1px solid rgba(255,255,255,.08);border-radius:var(--card-r,18px);padding:16px 18px;box-shadow:0 18px 40px rgba(0,0,0,.3);min-width:0}\r
.dch{display:flex;align-items:center;gap:10px;margin-bottom:12px}\r
.dch h3{margin:0;font-size:14.5px;font-weight:600;color:#eef3ef;display:flex;align-items:center;gap:8px}\r
.dch>span{margin-left:auto;font-size:12px;color:var(--mut);text-align:right}\r
.dc .tiles.two{grid-template-columns:1fr 1fr}\r
.dc .tile.hot{border-color:rgba(244,178,35,.45);background:rgba(244,178,35,.08)}\r
.dc .tile small+small{margin-top:2px}\r
.dc svg{max-width:100%}\r
.gauge{display:block;width:min(260px,100%);margin:-6px auto 6px}\r
.gauge path{fill:none;stroke-width:14;stroke-linecap:round}.gauge .gt{stroke:rgba(255,255,255,.08)}.gauge .gv{stroke:#8fe33a}\r
.gauge .g1{font:700 30px Inter,system-ui,sans-serif;fill:#fff}.gauge .g2{font-size:10.5px;fill:#9aa39d}.gauge .g3{font-size:10px;fill:#6f7a73}\r
.dimg{display:block;width:100%;padding:0;border:0;background:none;cursor:zoom-in;border-radius:12px;overflow:hidden}\r
.dimg img{display:block;width:100%;height:150px;object-fit:cover}\r
#dDrone .det{margin-top:8px;font-size:12.5px}\r
.dempty{height:150px;display:flex;align-items:center;justify-content:center;text-align:center;padding:0 18px;border-radius:12px;background:rgba(0,0,0,.25);color:var(--mut);font-size:13px}\r
#dAlarm .al{margin-top:2px}\r
#dInv .ir{background:none;border:0;color:inherit;cursor:pointer}\r
.dcrew{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:10px}\r
.dag{display:flex;flex-direction:column;align-items:center;gap:4px;padding:14px 8px;border-radius:14px;background:rgba(255,255,255,.035);border:1px solid var(--ln);border-top:3px solid var(--ac);text-align:center}\r
.dag small{color:var(--mut);font-size:12px}.dag .st{margin-top:4px}\r
.duties{margin-bottom:12px}.duties summary{cursor:pointer;color:var(--mut);font-size:12.5px;padding:4px 0}.duties .ag{margin-top:8px}\r
#dAgents .hist{max-height:520px;overflow-y:auto;scrollbar-width:thin;padding-right:4px}\r
#dChat .chat{max-height:260px;min-height:120px}\r
#dPv #ttslot{height:200px}\r
@media (max-width:1199px){.dtop{grid-template-columns:1fr 1fr}#dChart{grid-column:1/-1}.dcols{grid-template-columns:1fr 1fr}}\r
@media (max-width:899px){.dtop,.dcols{grid-template-columns:1fr}#dChart{grid-column:auto}body[data-tab=dashboard] #page{padding:0}}\r
/* the overview's demo bar and case cards stay on the overview */\r
body[data-tab=dashboard] :is(#dbar,#rcol,#brow,#mscen){display:none!important}\r
@media (max-width:899px){body[data-tab=dashboard] #dock{top:64px!important}}\r
.mtx .tech{display:block;margin-top:8px;font-size:12.5px;line-height:1.45;color:var(--mut)}\r
/* agent name tag: name + role (the role scales with the tag, so it hides with the dot) */\r
.agb b small{font-size:.86em;font-weight:500;margin-left:.45em;padding-left:.45em;border-left:1px solid currentColor;opacity:.75}\r
.agb:not(.on) b:not(:hover) small{display:none}\r
/* live Dashboard: the team's Command Centre in an iframe (served by the gateway) */\r
#tdash{position:fixed;inset:0;width:100%;height:100%;border:0;z-index:5;display:none;background:#0d1117}\r
body[data-tab=dashboard] #tdash{display:block}\r
/* live mode: the Overview is the live 3D farm (iframe); the scripted story's scene, cards, clock and scenarios are hidden */\r
#tfarm{position:fixed;inset:0;width:100%;height:100%;border:0;z-index:5;display:none;background:#0b120e}\r
body.live[data-tab=overview] #tfarm,body.live[data-tab=story] #tfarm{display:block}\r
body.live :is(#scene,#fallback,#markers,#vig,#hero,#crumb,#dock,#dbar,#topbar,#notes){display:none!important}\r
body.live .sbsec:has(#scen3){display:none}\r
body[data-tab=dashboard] :is(#dock,#topbar,#crumb,#page){display:none!important}\r
.dbanner{margin-bottom:14px;padding:10px 14px;border-radius:12px;border:1px solid rgba(244,178,35,.35);background:rgba(244,178,35,.08);color:#e9dcc0;font-size:13px}\r
.dbanner code{font-size:12px;color:#fff}\r
\r
/* ======================= Storylines in the sidebar ======================= */\r
#stories{display:flex;flex-direction:column;gap:6px}\r
#stories button{position:relative;display:flex!important;align-items:center;gap:12px;width:100%;padding:8px 10px!important;border-radius:14px!important;\r
 border:1px solid transparent!important;background:transparent!important;text-align:left;font:inherit;font-size:15px;color:#c9cdca;cursor:pointer;white-space:nowrap}\r
#stories button:hover{background:rgba(255,255,255,.04)!important}\r
#stories .tx{flex:1;overflow:hidden;text-overflow:ellipsis}\r
#stories .ib{display:grid}\r
#stories small{font-size:11.5px;color:#8d918e}\r
#stories button[aria-current=page]{color:#fff!important;border:1px solid rgba(255,255,255,.08)!important;\r
 background:linear-gradient(100deg,rgba(150,220,60,.22) 0%,rgba(60,62,62,.55) 38%,rgba(44,45,45,.9) 100%)!important;box-shadow:0 8px 20px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.06)}\r
#stories button[aria-current=page]::before{content:"";position:absolute;left:-17px;top:50%;width:6px;height:34px;transform:translateY(-50%);border-radius:0 6px 6px 0;background:#8fe33a;box-shadow:0 0 14px rgba(143,227,58,.6)}\r
#stories button:focus-visible{outline:2px solid var(--lime);outline-offset:2px}\r
#stories #playAllStories{justify-content:space-between;color:var(--lime)!important}\r
@media (max-width:899px){#stories{display:none}}\r
#storyMenu,#storyNotice{color:#eef1f4;font:14px/1.4 Inter,system-ui,sans-serif;background:#222630;border:1px solid #484d56;border-radius:11px;box-shadow:0 4px 16px #0003;width:min(300px,90vw);padding:14px}\r
#storyMenu{margin:auto}\r
#storyMenu::backdrop{background:#10131866}\r
#storyNotice{position:fixed;bottom:16px;left:50%;transform:translateX(-50%);margin:0;z-index:12}\r
#storyMenu h2{font-size:16px;margin:0}\r
#storyMenu p{font-size:13px;margin:6px 0 10px;color:#bac1cd}\r
#storyMenu button{display:block;text-align:left;width:100%;padding:9px;border:0;border-radius:6px;background:transparent;font:inherit;color:inherit;cursor:pointer}\r
#storyMenu button:hover,#storyMenu button:focus-visible{background:#393e48}\r
`;var ft=`.rm-trigger {\r
  position:fixed; z-index:9999; width:56px; height:56px; display:grid; place-items:center;\r
  padding:0; border-radius:15px; border:1px solid #ffffff30;\r
  background:rgba(14,18,24,.8); color:#ffd28a; box-shadow:0 5px 18px #1013184d;\r
  backdrop-filter:blur(14px); touch-action:none; cursor:grab; transition:opacity .2s;\r
}\r
.rm-trigger svg {width:25px;height:25px}\r
.rm-trigger.idle:not(:hover):not(:focus-visible) {opacity:.55}\r
.rm-trigger:focus-visible {outline:2px solid #ffc266;outline-offset:3px}\r
.rm-dialog {\r
  --signal:#ffc266; --ink:#eef1f4; --muted:#b9c3ce;\r
  position:fixed; inset:0; width:100%; height:100%; max-width:none; max-height:none;\r
  margin:0; border:0; padding:0; background:transparent; color:var(--ink); overflow:hidden;\r
}\r
.rm-dialog[open] {display:grid;place-items:center}\r
.rm-dialog::backdrop {background:rgba(14,18,24,.38);backdrop-filter:blur(3px)}\r
.rm-wheel {\r
  width:min(96vw,88dvh,490px); aspect-ratio:1; position:relative;\r
  user-select:none;touch-action:none;animation:rm-open .18s ease-out both;\r
}\r
.rm-wheel>svg {width:100%;height:100%;overflow:visible;display:block}\r
.rm-bezel {fill:none;stroke:#dacdb188;pointer-events:none}\r
.rm-wheel {filter:drop-shadow(0 9px 16px #11191466)}\r
.rm-segment {cursor:pointer;animation:rm-in .16s backwards;animation-delay:var(--delay)}\r
.rm-tile {transition:transform .12s ease-out}\r
.rm-card {fill:url(#rm-metal);stroke:#68706d;stroke-width:.8}\r
.rm-lip {fill:#adb6b4;opacity:.28;pointer-events:none}\r
.rm-current {fill:#ffbf55;pointer-events:none}\r
.rm-segment[aria-current=page] .rm-lip {fill:#e6a948;opacity:.85}\r
.rm-segment text {fill:#edf0e9;font:600 14px Inter,system-ui,sans-serif;text-anchor:middle}\r
.rm-segment svg {width:25px;height:25px;color:#dae0da}\r
.rm-selected .rm-tile {transform:translate(var(--x),var(--y))}\r
.rm-selected .rm-card {fill:url(#rm-amber);stroke:var(--signal);stroke-width:1.5}\r
.rm-selected .rm-lip {fill:#ffca65;opacity:1}\r
.rm-selected svg {color:#ffcf79}\r
.rm-segment[aria-disabled=true] {cursor:default}\r
.rm-segment[aria-disabled=true] text {fill:#b3bcba}\r
.rm-segment[aria-disabled=true] svg {color:#97a39f}\r
.rm-segment[aria-disabled=true] .rm-lip {fill:#94a5a1;opacity:.22}\r
.rm-segment[aria-disabled=true].rm-selected .rm-card {fill:#303839;stroke:#b5c1bc}\r
.rm-hub {\r
  position:absolute;inset:30%;display:grid;align-content:center;justify-items:center;gap:3%;\r
  border-radius:50%;border:1px solid #bdb39b88;pointer-events:none;\r
  color:#f5b72a;background:radial-gradient(ellipse at 42% 29%,#343b39,#1c2527 60%,#141b1e);\r
  box-shadow:inset 0 0 0 4px #141b1e,inset 0 0 0 5px #929b902e;\r
}\r
.rm-hub svg {width:42%;height:auto;filter:drop-shadow(0 2px 5px #e9a53e30)}\r
.rm-hub b {color:#efece1;font:650 clamp(13px,2.5vmin,20px)/1.2 Inter,system-ui,sans-serif;letter-spacing:.17em;text-transform:uppercase;padding-left:.17em}\r
.rm-indicator {transform-origin:0 0;transition:transform .12s ease-out;fill:var(--signal);pointer-events:none}\r
.rm-dialog.closing .rm-wheel {opacity:0;transition:opacity .09s;animation:none}\r
@keyframes rm-open {from{opacity:0;transform:scale(.93)}}\r
@keyframes rm-in {from{opacity:0}}\r
@media(prefers-reduced-motion:reduce){.rm-dialog *,.rm-trigger{animation:none!important;transition:none!important}}\r
`;var Ot=Math.PI*2;function ut(t,e,o,i,a=-1,c=.06){if(Math.hypot(t,e)<=i)return-1;let m=Ot/o,x=Math.atan2(t,-e);if(a>=0){let u=x-a*m;if(Math.abs(Math.atan2(Math.sin(u),Math.cos(u)))<=m/2+c)return a}return(Math.round(x/m)+o)%o}var v=(t,e)=>[t*Math.sin(e),-t*Math.cos(e)];function G(t,e,o){let c=o-2.6/e,m=o-2.6/t;return[`M ${v(e,-c+3.5/e)}`,`A ${e} ${e} 0 0 1 ${v(e,c-3.5/e)}`,`L ${v(e-3.5,c)} L ${v(t+3.5,m)} L ${v(t,m-3.5/t)}`,`A ${t} ${t} 0 0 0 ${v(t,-m+3.5/t)}`,`L ${v(t+3.5,-m)} L ${v(e-3.5,-c)} Z`].join(" ")}var B="Tab",Pt=!1,ht="helio.quickMenu.position",N=(t,e,o)=>Math.max(e,Math.min(t,o)),jt={overview:"M3 15l4-9h12l2 9H3zm4-5h13M11 6l-2 9m7-9-1 9m-3 0v4m-4 0h8",dashboard:"M3 20h18M6 16v-5m6 5V4m6 12V8",agents:"M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm-5 8v-2a5 5 0 0 1 10 0v2m2-13a3 3 0 0 1 0 6m1 2a5 5 0 0 1 5 5",story:"M4 5h12a3 3 0 0 1 3 3v12H7a3 3 0 0 1-3-3V5zm0 11h15M8 5v7l2-1.5 2 1.5V5",home:"M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0"},J=(t,e="")=>`<svg ${e} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${jt[t]}"/></svg>`;function vt(t,e){return[...[{id:"overview",label:"Overview",description:"Explore the 3D farm"},{id:"dashboard",label:"Dashboard",description:"View plant performance"},{id:"agents",label:"Agents",description:"Meet the operations team"}].map(i=>({...i,icon:J(i.id),action:()=>t(i.id)})),...e.map(i=>({...i,icon:J("story")}))]}function Ut(t,e){let o="right",i=.89,a,c=!1,m;try{let p=JSON.parse(localStorage.getItem(ht));p&&["left","right"].includes(p.side)&&Number.isFinite(p.height)&&(o=p.side,i=N(p.height,0,1))}catch{}let x=()=>Math.max(1,innerHeight-76);function u(){t.style.left=(o==="right"?Math.max(0,innerWidth-66):10)+"px",t.style.top=10+i*x()+"px"}function k(){t.classList.remove("idle"),clearTimeout(m),m=setTimeout(()=>t.classList.add("idle"),3e3)}u(),k(),addEventListener("resize",u),t.addEventListener("pointerenter",k),document.addEventListener("pointermove",p=>{if(!t.classList.contains("idle"))return;let z=t.getBoundingClientRect();Math.hypot(p.clientX-z.x-28,p.clientY-z.y-28)<85&&k()},{passive:!0}),t.onpointerdown=p=>{!p.isPrimary||p.button!==0||(k(),c=!1,a={x:p.clientX,y:p.clientY,left:t.offsetLeft,top:t.offsetTop},t.setPointerCapture(p.pointerId))},t.onpointermove=p=>{if(!a||!p.isPrimary)return;let z=p.clientX-a.x,L=p.clientY-a.y;Math.hypot(z,L)>5&&(c=!0),c&&(t.style.left=N(a.left+z,0,innerWidth-56)+"px",t.style.top=N(a.top+L,10,x()+10)+"px")},t.onpointerup=p=>{if(!(!a||!p.isPrimary)){if(c){o=t.offsetLeft+28<innerWidth/2?"left":"right",i=N((t.offsetTop-10)/x(),0,1);try{localStorage.setItem(ht,JSON.stringify({side:o,height:i}))}catch{}}a=null,u(),k()}},t.onpointercancel=()=>{a=null,u()},t.onclick=p=>{(!c||!p.detail)&&e(),c=!1}}function yt(t,e){let o=document.createElement("style");o.textContent=ft,document.head.append(o);let i=document.createElement("button");i.className="rm-trigger",i.type="button",i.setAttribute("aria-label","Open quick menu"),i.setAttribute("aria-haspopup","dialog"),i.title="Quick menu ("+B+")",i.innerHTML=J("home");let a=document.createElement("dialog");a.className="rm-dialog",a.setAttribute("aria-label","Helio quick menu"),a.tabIndex=-1,a.innerHTML=`<div class="rm-wheel">
    <svg viewBox="-225 -225 450 450" role="group" aria-label="Destinations"></svg>
    <div class="rm-hub" aria-label="Helio">
      <svg viewBox="0 0 60 60" aria-hidden="true"><g stroke="currentColor" stroke-width="4" stroke-linecap="round">
        <path d="M30 5v8M30 47v8M5 30h8M47 30h8M12.3 12.3l5.7 5.7M42 42l5.7 5.7M12.3 47.7l5.7-5.7M42 18l5.7-5.7"/>
      </g><circle cx="30" cy="30" r="11" fill="currentColor"/></svg>
      <b>Helio</b>
    </div></div>`,document.body.append(i,a);let c=a.firstElementChild,m=c.firstElementChild,x=t.length,u=360/x,k=Math.PI/x,p=G(98,205,k),z=G(196,201,k),L=Array.from({length:x*10},(d,r)=>{let g=r%5===0;return`<path transform="rotate(${r*u/10})" d="M0 -212v${g?-7:-3}" stroke-width="${g?1.8:1}"/>`}).join(""),M=-1,T=null,j=0,C=!1,w,nt;function Et(){let d=t.map((r,g)=>{let y=g*u*Math.PI/180,[h,$]=v(150,y),[Dt,At]=v(3,y),U=e()===r.id;return`<g class="rm-segment" role="button" data-index="${g}"
        aria-label="${r.label}${U?", current":""}" aria-current="${U?"page":"false"}"
        aria-description="${r.description}" aria-disabled="${r.available?.()===!1}"
        style="--delay:${g*16}ms;--x:${Dt}px;--y:${At}px">
        <title>${r.description}</title><g class="rm-tile"><g transform="rotate(${g*u})">
          <path class="rm-card" d="${p}"/><path class="rm-lip" d="${z}"/>
          ${U?'<path class="rm-current" d="M-5 -189l5 5 5-5z"/>':""}
        </g><g transform="translate(${h} ${$})">
          ${r.icon.replace("<svg ",'<svg x="-12.5" y="-22" width="25" height="25" ')}
          <text y="23">${r.label}</text>
        </g></g></g>`});m.innerHTML=`<defs>
      <radialGradient id="rm-metal" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="205">
        <stop offset=".47" stop-color="#161e21"/><stop offset=".75" stop-color="#252e30"/><stop offset="1" stop-color="#192023"/>
      </radialGradient>
      <radialGradient id="rm-amber" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="205">
        <stop offset=".48" stop-color="#322c22"/><stop offset=".8" stop-color="#453d2c"/><stop offset="1" stop-color="#614d30"/>
      </radialGradient>
    </defs><g class="rm-bezel" aria-hidden="true"><circle r="210"/><circle r="94"/>${L}</g>`+d.join("")+'<path class="rm-indicator" d="M-5 -92 L0 -97 L5 -92 Z"/>'}function D(d,r=!1){M=d;let g=t[d],y=m.lastElementChild;for(let h of m.querySelectorAll(".rm-segment"))h.classList.toggle("rm-selected",Number(h.dataset.index)===d);if(y.style.opacity=g?"1":"0",g&&(j+=((d*u-j)%360+540)%360-180,y.style.transform=`rotate(${j}deg)`),!r&&g&&w?.state==="running"){let h=w.createOscillator(),$=w.createGain();h.frequency.value=720,$.gain.setValueAtTime(.025,w.currentTime),$.gain.exponentialRampToValueAtTime(.001,w.currentTime+.025),h.connect($),$.connect(w.destination),h.start(),h.stop(w.currentTime+.03)}}function st(){a.open||(Pt&&window.AudioContext&&(w??=new AudioContext,w.resume().catch(()=>{})),nt=document.activeElement,Et(),D(-1,!0),a.showModal(),a.focus())}function I(d=!1){if(!a.open||C)return;let r=d?t[M]:null;T=null,C=!0,a.classList.add("closing"),setTimeout(()=>{a.close(),a.classList.remove("closing"),C=!1,nt?.focus({preventScroll:!0}),r&&r.id!==e()&&r.available?.()!==!1&&r.action?.()},matchMedia("(prefers-reduced-motion: reduce)").matches?0:90)}function Lt(d){let r=c.getBoundingClientRect();return ut(d.clientX-r.left-r.width/2,d.clientY-r.top-r.height/2,x,41*r.width/450,M)}a.onpointermove=d=>{if(!C){let r=Lt(d);r!==M&&D(r)}},a.onclick=d=>{if(!d.target.closest(".rm-segment")){I();return}let r=Number(d.target.closest(".rm-segment").dataset.index);D(r,!0),t[r].available?.()!==!1&&I(!0)},a.oncancel=d=>{d.preventDefault(),I()};function pt(d){d.addEventListener("keydown",r=>{if(r.isComposing||r.ctrlKey||r.metaKey||r.altKey||r.target?.isContentEditable||r.target?.closest?.("input,textarea,select,dialog:not(.rm-dialog)"))return;let g=r.key.toLowerCase();if(r.key===B&&!r.shiftKey)r.preventDefault(),r.stopImmediatePropagation(),!r.repeat&&!C&&(st(),T=performance.now());else if(a.open&&!C){let y=["arrowright","d","arrowdown","s"].includes(g),h=["arrowleft","a","arrowup","w"].includes(g);if(!y&&!h&&!["escape","enter"].includes(g))return;r.preventDefault(),r.stopImmediatePropagation(),y||h?D(M<0?y?0:x-1:(M+x+(y?1:-1))%x):(g==="escape"||t[M]?.action)&&I(g==="enter")}},!0),d.addEventListener("keyup",r=>{if(r.key!==B||T===null)return;r.preventDefault(),r.stopImmediatePropagation();let g=performance.now()-T>=200;T=null,g&&I(!0)},!0)}return pt(document),addEventListener("blur",()=>{a.open&&T!==null&&I()}),Ut(i,st),pt}var oe=8*3600*1e3,n={baseSim:null,baseReal:0,speed:1,paused:!0,branch:null,ok:!1,lastError:null};function qt(t){if(!t)return null;let e=null;if(typeof t.time_ms=="number"?e=t.time_ms:t.sim_now?e=Date.parse(t.sim_now):t.now?e=Date.parse(t.now):t.time&&(e=Date.parse(t.time)),e==null||Number.isNaN(e))return null;let o=t.paused!=null?!!t.paused:t.running!=null?!t.running:!1;return{ms:e,speed:Number(t.speed)||1,paused:o,branch:t.branch||null}}var b={get ready(){return n.ok},get speed(){return n.speed},get paused(){return n.paused},get branch(){return n.branch},get error(){return n.lastError},nowMs(){return n.baseSim==null?null:n.paused?n.baseSim:n.baseSim+(performance.now()-n.baseReal)*n.speed},apply(t){let e=qt(t);if(!e)return;let o=e.paused!==n.paused||e.speed!==n.speed||e.branch!==n.branch;n.baseSim=e.ms,n.baseReal=performance.now(),n.speed=e.speed,n.paused=e.paused,n.branch=e.branch,n.ok=!0,n.lastError=null,o&&E.emit("clock:mode",{speed:n.speed,paused:n.paused,branch:n.branch})},nudge(t){let e=Date.parse(t);if(Number.isNaN(e)||n.baseSim==null)return;let o=b.nowMs();e>o&&(n.baseSim=e,n.baseReal=performance.now())},async sync(){try{b.apply(await _.simState())}catch(t){n.lastError=t,E.emit("clock:error",t)}},async control(t){if(t.action||t.speed){let e=b.nowMs();e!=null&&(n.baseSim=e,n.baseReal=performance.now()),t.action&&(n.paused=t.action==="pause"),t.speed&&(n.speed=Number(t.speed)),E.emit("clock:mode",{speed:n.speed,paused:n.paused,branch:n.branch})}try{b.apply(await _.simClock(t))}catch(e){E.emit("toast",{text:dt(e,"The farm clock could not be updated. Please try again."),tone:"warn"})}await b.sync()},start(){b.sync(),setInterval(b.sync,q.clockSyncMs)}};var Ht={plant:null,realtime:null,inverters:{},strings:{},emi:null,meter:null,ess:null,acd:null,weather:null,forecast:[],alarms:[],incidents:[],agents:[],tickets:[],approvals:[],hotspots:[],assets:[],tasks:{},errors:{},lastTickAt:0,asOf:null},K=null,ue=new Proxy(Ht,{get(t,e){return K&&e in K?K[e]:t[e]}});var wt=t=>{let e=String(t||"").toLowerCase();return e.startsWith("pe")||e.includes("platform")||e.includes("wei")||e.includes("engineer")?"pe":e.startsWith("ops")||e.includes("field")||e.includes("ravi")?"ops":e.startsWith("mgr")||e.includes("manager")||e.includes("aisyah")?"mgr":null};var f=t=>document.getElementById(t),tt=window.__boot||{step(){},done(){}},kt=new URLSearchParams(location.search).get("view"),Z=["agents","dashboard","overview"].includes(kt)?kt:null,s={tab:Z||"overview",story:X[0],live:!1},Vt;function St(){return Vt??=bt()}var et=location.origin==="null"?"*":location.origin,Tt=document.createElement("style");Tt.textContent=xt;document.head.append(Tt);var Ct=gt();function It(t){t.contentDocument?.body?.classList.toggle("story",s.tab==="story")}function $t(t){s.story=t,s.tab="story",at()}function zt(t,e,o,i){if(f(t))return f(t);let a=document.createElement("iframe");return a.id=t,a.title=o,a.src=e,a.addEventListener("load",()=>{try{let c=a.contentDocument.createElement("style");c.textContent=i,a.contentDocument.head.append(c),Yt(a.contentDocument),t==="tfarm"&&It(a)}catch{}}),document.body.append(a),a}var S,O,Mt=!1,R=0;async function at(){let t=++R;if(f("viewStatus").hidden=!0,document.body.dataset.tab=s.tab,f("offline").hidden=s.live,!!s.live){if(s.tab!=="story"&&O?.leaveStory(),s.tab==="overview"||s.tab==="story"){let e=zt("tfarm","index.html","Live 3D solar farm","#dashCard,#dashView,body.story #ctrl{display:none!important}");It(e)}try{if(s.tab==="story"){if(O??=await import("./stories-ZLUNXJJ5.js"),t!==R)return;O.showStory(s.story)}if(s.tab==="agents"){let[e,o]=await Promise.all([import("./agents-D35QR6XF.js"),St()]);if(t!==R)return;S=e,o&&!Mt&&(S.enableStoryChat(o),Mt=!0,f("storyNotice").hidden=!0,f("storyHeading").textContent="Start a story \xB7 Current: "+Y[o.story]),S.setAgentContext(l,b.nowMs()),S.mountAgents();let i=f("storyButton");i.textContent=o?Y[o.story]+" \u25BE":"Choose a story",i.onclick=Ct}}catch{t===R&&(f("viewStatus").hidden=!1);return}if(s.tab==="dashboard"){let e=!!f("tdash"),o=zt("tdash","dashboard.html","Command Centre dashboard","");if(e)try{o.contentWindow.postMessage({type:"vsf:dashboard-open"},et)}catch{}}}}var l=null,Q=0,_t=null;function rt(t){for(let e of s.tab==="story"?["tdash"]:["tfarm","tdash"])f(e)?.contentWindow?.postMessage({type:"vsf:map",...t},et)}function ot(t){Q++,l=t,rt({select:t,silent:!0}),S?.setAgentContext(t,b.nowMs())}function Ft(){let t=b.nowMs();t==null||Math.floor(t/6e4)===_t||(_t=Math.floor(t/6e4),rt({farmTime:t}),S?.setAgentContext(l,t))}async function it(t){let e=Q;if(t)try{let o;if(t.incidentId){let i=await _.incident(t.incidentId);if(i?.incident_id!==t.incidentId)return;o=W(i,t.type==="incident"?null:V(F(t)))}else if(F(t)){let i=H(await _.incidents({status:"open"}));if(o=A(t,i),!o.incidentId)return}e===Q&&o&&JSON.stringify(o)!==JSON.stringify(t)&&ot(o)}catch{}}addEventListener("message",async t=>{if(t.origin!==location.origin||!t.data)return;let e=f("tfarm")?.contentWindow,o=f("tdash")?.contentWindow;if(!(t.source!==e&&t.source!==o)&&!(s.tab==="story"&&t.source===e)){if(t.data.type==="vsf:map-ready"){t.source.postMessage({type:"vsf:map",select:l,silent:!0,farmTime:b.nowMs()},et);return}if(t.data.type==="vsf:map-select"){let i=t.data.info;if(i&&!i.incidentId&&l?.incidentId){let a={incident_id:l.incidentId,targets:l.targets,status:l.status,assignee:l.assignee};i=A(i,[a],l.incidentId)}ot(i),it(i);return}if(t.data.type==="vsf:dashboard-close"&&P("overview"),t.data.type==="vsf:ask-agent"&&s.live){if(await P("agents"),s.tab!=="agents")return;S?.askAgent(wt(l?.assignee)||t.data.agent||"pe",t.data.text||"What is happening with "+lt(l)+"?")}}});document.addEventListener("click",t=>{let e=t.target.closest("button");if(e){if(e.dataset.caseRef){let o=e.dataset.caseRef,i=V(o);P(i&&!["ess","meter"].includes(i.type)?"overview":"dashboard");let a=l?.incidentId?[{incident_id:l.incidentId,targets:l.targets,status:l.status,assignee:l.assignee}]:[];ot(i?A(i,a,l?.incidentId):W({incident_id:o})),it(l);return}(e.dataset.resetStory||e.dataset.chatStory)&&mt(e.dataset.resetStory||e.dataset.chatStory),s.live&&e.id==="playAllStories"&&O?.playAllStories($t)}});f("retryView").onclick=()=>location.reload();function P(t){if(s.tab===t)return;let e=s.tab==="story";s.tab=t;let o=at();return e&&rt({select:l,silent:!0,farmTime:b.nowMs()}),o}var Wt=X.map((t,e)=>({id:t,label:"Story "+(e+1),description:ct[t].title,action:()=>$t(t),available:()=>s.live})),Xt=vt(P,[...Wt,{id:"live-stories",label:"Start a story",description:"Choose a live investigation",action:Ct}]),Yt=yt(Xt,()=>s.tab==="story"?s.story:s.tab);function Gt(){if(!/^https?:$/.test(location.protocol))return Promise.resolve(!1);let t=new Promise(e=>setTimeout(()=>e(null),1500));return Promise.race([fetch("/health",{cache:"no-store"}).then(e=>e.ok?e.json():null).catch(()=>null),t]).then(e=>!!(e&&e.playback))}tt.step(.6,"Connecting to your farm");(!Z||Z==="agents")&&await St()&&(s.tab="agents");s.live=await Gt();s.live&&(b.start(),setInterval(Ft,300),setInterval(()=>it(l),5e3));document.body.classList.toggle("live",s.live);tt.step(.9,s.live?"Waking the agents":"The agents are offline");await at();tt.done();
