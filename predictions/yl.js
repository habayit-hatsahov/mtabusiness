// נבנה מ-predictions/src/client/yellow-league.mjs (node predictions/build.mjs) - לא לערוך כאן
var Ye=`*{box-sizing:border-box;min-width:0;margin:0;padding:0}
.w{color:var(--ink);font:16px/1.45 Rubik,system-ui,Arial,sans-serif;direction:rtl;text-align:right;-webkit-tap-highlight-color:transparent}
.app{position:fixed;inset:0;z-index:5000;background:var(--bg);overflow-y:auto;overscroll-behavior:contain}
.app .top{position:sticky;top:0;z-index:20;padding-top:calc(12px + env(safe-area-inset-top))}
.app .top,.scr{max-width:480px;margin-inline:auto}
.scr{padding:16px 16px 32px;min-height:calc(100% - 66px);animation:in .22s ease}
.hcard{max-width:480px;margin:0 auto}

:host{all:initial;display:block;color-scheme:light;--y:#FFD400;--yd:#E6C200;--ink:#0A2A66;--ink2:#3A4C7A;--ink3:#6B7A9B;--bg:#F6F6F2;--sf:#FFF;--line:#E7E7E0;--tint:rgba(255,212,0,.18);--lb:#EAF1FF;--r:16px;--sh:0 1px 2px rgba(10,42,102,.06),0 6px 18px rgba(10,42,102,.07)}
button,input{font:inherit;color:inherit}
button{background:none;border:0;cursor:pointer}
button:focus-visible,input:focus-visible{outline:3px solid var(--ink);outline-offset:2px}
img{max-width:100%;display:block}


.top{background:#fff;display:flex;align-items:center;gap:10px;padding:12px 16px;border-bottom:1px solid var(--line)}
.ico{width:40px;height:40px;border-radius:50%;background:var(--bg);display:grid;place-items:center}
.ico svg{width:20px;height:20px}
.back{font-size:22px;font-weight:700}
.top h1{font-size:18px;font-weight:800;flex:1}
@keyframes in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.note{font-size:13px;color:var(--ink3);text-align:center;margin-top:14px}

/* רצועת ARENA */
.arena{background:linear-gradient(160deg,#0A2A66 0%,#0F3A85 100%);border-radius:22px;padding:14px 14px 12px;color:#fff;position:relative;overflow:hidden;box-shadow:var(--sh)}
.arena::after{content:"";position:absolute;inset:auto -30px -40px auto;width:150px;height:150px;border-radius:50%;background:radial-gradient(circle,rgba(255,212,0,.25),transparent 70%)}
.ahead{display:flex;align-items:flex-start;gap:10px;margin-bottom:12px;position:relative;z-index:1}
.tag{flex:none;background:var(--y);color:var(--ink);font-weight:900;font-style:italic;font-size:15px;line-height:1;padding:7px 10px 6px;border-radius:4px 12px 4px 12px;transform:rotate(-4deg);letter-spacing:-.3px}
.match{flex:1;text-align:start}
.match b{display:block;font-size:20px;font-weight:900;line-height:1.15}
.match b i{font-style:normal;color:var(--y)}
.match small{display:block;font-size:13px;color:rgba(255,255,255,.8);margin-top:2px}
.duo{display:grid;grid-template-columns:3fr 2fr;gap:8px}
.duo .btn{padding-inline:6px;white-space:nowrap}
.duo .btn:only-child{grid-column:1/-1}
.panel{background:#fff;color:var(--ink);border-radius:16px;padding:14px;position:relative;z-index:1;border:3px solid var(--y)}
.prow{display:flex;align-items:center;gap:12px}
.pico{flex:none;width:48px;height:48px;border-radius:14px;background:var(--lb);display:grid;place-items:center}
.pico svg{width:26px;height:26px}
.ptxt{flex:1}
.ptxt b{display:block;font-size:19px;font-weight:800;line-height:1.2}
.ptxt span{font-size:14px;color:var(--ink2)}
.stat{flex:none;text-align:center;padding-inline-start:12px;border-inline-start:1px solid var(--line)}
.stat b{display:block;font-size:24px;font-weight:900;line-height:1}
.stat span{font-size:12px;color:var(--ink3)}
.up{color:var(--ink);background:var(--y);border-radius:6px;padding:0 5px;font-size:12px;font-weight:800;margin-inline-start:4px}
.dn{color:var(--ink3);font-size:12px;font-weight:700;margin-inline-start:4px}
.btn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:52px;border-radius:99px;background:var(--y);color:var(--ink);font-weight:800;font-size:17px;margin-top:12px;box-shadow:inset 0 -3px 0 var(--yd);transition:transform .12s}
.btn:active{transform:scale(.97)}
.btn.ghost{background:#fff;border:2px solid var(--line);box-shadow:none}
.btn.ink{background:var(--ink);color:#fff;box-shadow:none}
.score{background:var(--ink);color:var(--y);font-weight:900;font-size:30px;border-radius:12px;padding:4px 14px;line-height:1.1;direction:ltr}
.hbull{flex:none;width:84px;margin:-34px -6px -10px -10px;animation:pop .4s cubic-bezier(.3,1.6,.5,1)}
@keyframes pop{from{transform:scale(.4) translateY(20px);opacity:0}to{transform:none;opacity:1}}
.cd{display:flex;gap:6px;justify-content:center;direction:ltr;margin:8px 0 2px}
.cd div{background:rgba(255,255,255,.12);border-radius:10px;padding:5px 8px;text-align:center;min-width:52px}
.cd b{display:block;font-size:20px;font-weight:800;color:#fff}
.cd span{font-size:11px;color:rgba(255,255,255,.75)}



/* מסך הפתיחה למי שלא הצטרף */
.jhero{background:linear-gradient(160deg,#0A2A66,#0F3A85);border-radius:22px;color:#fff;padding:16px 16px 0;display:flex;align-items:flex-end;gap:4px;overflow:hidden}
.jhero>div{flex:1;padding-bottom:18px}
.jhero h2{font-size:27px;font-weight:900;line-height:1.1;margin:12px 0 8px}
.jhero p{font-size:15px;color:rgba(255,255,255,.88)}
.jhero img{flex:none;width:196px;margin:0 -34px 4px -30px}
.join .h2{justify-content:flex-start;gap:10px;font-size:22px;font-weight:900;line-height:1.2}
.join .h2::before{content:"";flex:none;width:7px;height:26px;border-radius:9px;background:var(--y)}
.nbull{flex:none;width:138px;margin:-48px -20px -22px -28px;animation:pop .4s cubic-bezier(.3,1.6,.5,1)}
.step{display:flex;gap:12px;align-items:flex-start;padding:9px 0}
.step i{flex:none;width:34px;height:34px;border-radius:50%;background:var(--y);font-style:normal;font-weight:900;display:grid;place-items:center}
.step b{display:block;font-size:16px}
.step span{font-size:14px;color:var(--ink2)}
.stick{position:sticky;bottom:0;margin:12px -16px -32px;padding:10px 16px calc(16px + env(safe-area-inset-bottom));background:linear-gradient(rgba(246,246,242,0),var(--bg) 22%);z-index:5}
.stick .btn{margin-top:0}
.stick small{display:block;text-align:center;font-size:13px;color:var(--ink2);margin-top:6px}
.tile{width:92px;height:100px;margin:9px auto;border-radius:22px;background:#fff;border:3px solid var(--line);display:grid;place-items:center;font-size:44px;font-weight:900}
.two{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}
.two .btn{margin:0;font-size:15px;min-height:48px;padding:0 6px}
.codein{width:100%;min-height:62px;border-radius:14px;border:2px solid var(--line);background:#fff;text-align:center;direction:ltr;font-size:28px;font-weight:900;letter-spacing:8px;text-transform:uppercase}
.codein::placeholder{color:#C9CEDA;font-weight:700}
.empty{font-size:15px;color:var(--ink2)}

/* כרטיסים כלליים */
.card{background:#fff;border-radius:var(--r);box-shadow:var(--sh);padding:16px;margin-top:12px}
.h2{display:flex;justify-content:space-between;align-items:center;font-size:17px;font-weight:800;margin-bottom:10px}
.h2 button{font-size:14px;font-weight:600;color:var(--ink2);text-decoration:underline;min-height:44px}
.trio{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));text-align:center}
.trio b{display:block;font-size:28px;font-weight:900;line-height:1.1}
.trio span{font-size:13px;color:var(--ink3)}
.trio>div+div{border-inline-start:1px solid var(--line)}
.prize{display:flex;gap:12px;align-items:center;padding:10px 0}
.prize+.prize{border-top:1px solid var(--line)}
.prize svg{flex:none;width:40px;height:40px}
.prize b{display:block;font-size:16px}
.prize span{font-size:14px;color:var(--ink2)}
.lg{display:flex;align-items:center;gap:12px;padding:12px 0;width:100%;text-align:start}
.lg+.lg{border-top:1px solid var(--line)}
.rk{flex:none;width:38px;height:38px;border-radius:50%;background:var(--tint);display:grid;place-items:center;font-weight:900}
.lg div{flex:1}
.lg b{display:block;font-size:16px}
.lg span{font-size:13px;color:var(--ink3)}
.links{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:12px}
.links button{background:#fff;border-radius:14px;box-shadow:var(--sh);min-height:52px;font-size:14px;font-weight:700}

/* שאלות */
.qtop{display:flex;justify-content:space-between;font-size:14px;color:var(--ink2);font-weight:600;margin-bottom:8px}
.prog{display:flex;gap:4px;margin-bottom:22px;direction:rtl}
.prog i{flex:1;height:7px;border-radius:9px;background:var(--line);transition:background .2s}
.prog i.f{background:var(--y)}
.prog i.c{background:var(--ink)}
.qt{font-size:24px;font-weight:800;text-align:center;line-height:1.2;margin-bottom:6px}
.qs{font-size:14px;color:var(--ink2);text-align:center;margin-bottom:18px}
.qbody{min-height:330px;animation:qin .22s ease}
@keyframes qin{from{opacity:0;transform:translateX(-14px)}to{opacity:1;transform:none}}
.opt{display:flex;align-items:center;justify-content:center;gap:12px;width:100%;min-height:64px;border-radius:99px;background:#fff;border:2px solid var(--line);font-size:21px;font-weight:800;margin-bottom:10px;transition:background .15s,border-color .15s,transform .12s}
.opt:active{transform:scale(.98)}
.opt.on{background:var(--y);border-color:var(--y);box-shadow:inset 0 -3px 0 var(--yd)}
.opt svg{width:38px;height:38px}
.yn{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.yn .opt{min-height:110px;border-radius:24px;font-size:30px}
.auto{background:var(--lb);border-radius:12px;padding:10px 12px;font-size:14px;color:var(--ink2);margin-top:8px;text-align:center}
.jers{display:flex;justify-content:center;align-items:center;gap:14px}
.jer{text-align:center}
.jer svg{width:118px;height:118px;display:block;margin:0 auto}
.jer svg text{transition:opacity .18s}
.jer .nm{font-weight:800;font-size:17px;margin:2px 0 8px}
.stp{display:flex;justify-content:center;gap:10px}
.stp button[aria-disabled]{opacity:.35}
button,a,input,label,[data-a]{touch-action:manipulation}
.stp button{width:48px;height:48px;border-radius:50%;background:#fff;border:2px solid var(--line);font-size:24px;font-weight:800;line-height:1}
.stp button:active{background:var(--tint)}
.colon{font-size:40px;font-weight:900;color:var(--ink3);padding-bottom:60px}
.bump{animation:bump .18s ease}
@keyframes bump{50%{transform:scale(1.12)}}
.srch{display:flex;align-items:center;gap:8px;background:#fff;border:2px solid var(--line);border-radius:99px;padding:0 14px;min-height:50px;margin-bottom:10px}
.srch input{border:0;outline:0;flex:1;font-size:16px;background:transparent;min-height:46px}
.srch svg{width:20px;height:20px;flex:none}
.plist{max-height:236px;overflow-y:auto;display:flex;flex-direction:column;gap:6px}
.pl{display:flex;align-items:center;gap:10px;background:#fff;border:2px solid var(--line);border-radius:14px;min-height:48px;padding:4px 12px;font-size:16px;font-weight:600;text-align:start;width:100%;transition:background .15s}
.pl svg{width:28px;height:28px;flex:none}
.pl span{flex:1}
.pl.on{background:var(--y);border-color:var(--y)}
.pl .rd{width:20px;height:20px;border-radius:50%;border:2px solid var(--ink3)}
.pl.on .rd{border:6px solid var(--ink)}
.slots{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;justify-content:center}
.slot{min-height:40px;border-radius:99px;padding:6px 14px;font-size:15px;font-weight:700;border:2px dashed var(--ink3);color:var(--ink3);display:flex;gap:8px;align-items:center;animation:pop .15s ease}
.slot.f{border:2px solid var(--y);background:var(--y);color:var(--ink)}
.slot.f button{font-size:18px;line-height:1;width:24px;height:24px;border-radius:50%;background:rgba(10,42,102,.12)}
.nav{display:grid;grid-template-columns:1fr 2fr;gap:10px;margin-top:16px}
.nav .btn{margin:0}
.nav .btn:only-child{grid-column:1/-1}
.sumr{width:100%;text-align:start;display:flex;align-items:center;gap:10px;background:#fff;border-radius:14px;box-shadow:var(--sh);padding:10px 12px;margin-bottom:8px}
.sumr i{flex:none;width:26px;height:26px;border-radius:50%;background:var(--y);font-style:normal;font-weight:800;font-size:14px;display:grid;place-items:center}
.sumr span{flex:1 1 42%;min-width:0;font-size:15px;font-weight:600}
.sumr b{flex:0 1 auto;max-width:50%;text-align:end;overflow-wrap:anywhere;font-size:15px}
.sumr b.e{color:var(--ink3);font-weight:500}
.sumr small{display:block;font-size:13px;font-weight:500;color:var(--ink3)}
.min{display:flex;justify-content:center;margin:18px 0 4px}
.min input{width:150px;height:84px;border-radius:18px;border:2px solid var(--line);background:#fff;text-align:center;font-size:40px;font-weight:800}
.sumr em{flex:none;width:40px;height:40px;border-radius:50%;background:var(--bg);display:grid;place-items:center}
.sumr em svg{width:18px;height:18px}
.mhead{background:var(--ink);color:#fff;border-radius:16px;text-align:center;padding:12px;margin-bottom:12px}
.mhead b{font-size:19px;display:block}
.mhead b i{font-style:normal;color:var(--y)}
.mhead span{font-size:13px;color:rgba(255,255,255,.8)}

/* חשיפת ניקוד */
.rev{position:relative;padding:14px 16px}
.rvg{display:flex;align-items:center;gap:6px}
.rvg>div{flex:1;text-align:start}
.rev.nob .rvg>div{text-align:center}
.rev .big{font-size:58px;font-weight:900;line-height:1}
.rev .lbl{font-size:15px;color:var(--ink2)}
.rbull{flex:none;width:136px;margin:-10px 0 -14px -12px;animation:pop .4s cubic-bezier(.3,1.6,.5,1)}
.rankline{display:inline-flex;gap:8px;align-items:center;background:var(--tint);border-radius:99px;padding:5px 12px;font-weight:700;font-size:15px;margin-top:8px}
.avg{font-size:13px;color:var(--ink3);margin-top:6px}
.qr{display:flex;gap:10px;align-items:center;padding:6px 0;border-top:1px solid var(--line);opacity:0;animation:rowin .3s ease forwards}
@keyframes rowin{to{opacity:1}}
.qr .mk{flex:none;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font-size:13px;font-weight:800;background:var(--line);color:var(--ink3)}
.qr .mk.ok{background:var(--y);color:var(--ink)}
.qr .mk.half{background:var(--lb);color:var(--ink)}
.qr div{flex:1;text-align:start}
.qr b{font-size:15px;display:block}
.qr span{font-size:13px;color:var(--ink2)}
.qr em{flex:none;font-style:normal;font-weight:800;font-size:15px;direction:ltr}
.qr em small{color:var(--ink3);font-weight:500}
.meter{margin-top:6px}
.mrow{display:grid;grid-template-columns:64px minmax(0,1fr) 44px;gap:8px;align-items:center;font-size:14px;margin:8px 0}
.mrow .tr{height:12px;background:var(--line);border-radius:9px;overflow:hidden}
.mrow .tr i{display:block;height:100%;width:0;background:var(--ink);border-radius:9px;transition:width .6s ease}
.mrow.me .tr i{background:var(--y)}
.mrow b{text-align:end;direction:ltr}
.conf{position:fixed;inset:0;pointer-events:none;z-index:80;overflow:hidden}
.conf i{position:absolute;top:-14px;width:9px;height:14px;border-radius:2px;animation:fall 1.5s cubic-bezier(.3,.6,.5,1) forwards}
@keyframes fall{to{transform:translateY(105vh) rotate(540deg);opacity:.7}}

/* טבלה */
.tabs{display:grid;grid-template-columns:1fr 1fr;background:#fff;border-radius:99px;padding:4px;box-shadow:var(--sh);margin-bottom:14px}
.tabs button{min-height:44px;border-radius:99px;font-weight:700;font-size:16px;color:var(--ink2)}
.tabs button.on{background:var(--y);color:var(--ink)}
.tr3{display:flex;align-items:center;gap:10px;background:#fff;border-radius:14px;box-shadow:var(--sh);padding:10px 12px;margin-bottom:7px}
.tr3 .rk{width:34px;height:34px;font-size:15px}
.tr3 .rk.g{background:var(--y)}
.tr3 span{flex:1;font-weight:600}
.tr3 b{font-size:18px;font-weight:800}
.tr3.me{background:var(--y);position:sticky;bottom:10px;box-shadow:0 6px 20px rgba(10,42,102,.2);transition:transform .3s}
.tr3.me .rk{background:#fff}
.dots{text-align:center;color:var(--ink3);font-size:22px;line-height:1;margin:2px 0 8px}

/* גיליון */
.ov{position:fixed;inset:0;background:rgba(10,42,102,.45);z-index:40;display:none;align-items:flex-end;opacity:0;transition:opacity .25s}
.ov.on{display:flex}
.ov.vis{opacity:1}
.sheet{background:var(--bg);width:100%;border-radius:24px 24px 0 0;padding:10px 16px 24px;max-width:480px;margin:0 auto;max-height:92%;overflow-y:auto;transform:translateY(100%);transition:transform .25s ease}
.ov.vis .sheet{transform:none}
.grab{width:44px;height:5px;border-radius:9px;background:var(--line);margin:0 auto 10px}
.shx{float:left;width:40px;height:40px;border-radius:50%;background:#fff;font-size:20px}
.hero{background:linear-gradient(160deg,#0A2A66,#0F3A85);border-radius:20px;color:#fff;padding:14px;position:relative;margin-top:44px;text-align:center}
.hero img{width:150px;margin:-78px auto -4px}
.hero h3{font-size:23px;font-weight:900;line-height:1.15}
.hero p{font-size:14px;color:rgba(255,255,255,.85);margin-top:4px}
.fld{margin-top:14px}
.fld label{display:block;font-weight:700;font-size:15px;margin-bottom:6px}
.fld input[type=text]{width:100%;min-height:50px;border-radius:14px;border:2px solid var(--line);background:#fff;padding:0 14px;font-size:17px;font-weight:600}
.fld small{display:block;font-size:13px;color:var(--ink3);margin-top:4px}
.tg{display:flex;align-items:center;gap:12px;background:#fff;border-radius:14px;padding:12px;margin-top:12px;box-shadow:var(--sh);width:100%;text-align:start}
.tg div{flex:1}
.tg b{display:block;font-size:15px}
.tg span{font-size:13px;color:var(--ink2)}
.sw{flex:none;width:52px;height:30px;border-radius:99px;background:var(--line);position:relative;transition:background .15s}
.sw::after{content:"";position:absolute;top:3px;right:3px;width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.2);transition:transform .15s}
.sw.on{background:var(--y)}
.sw.on::after{transform:translateX(-22px)}
.ck{display:flex;gap:10px;align-items:center;margin-top:12px;font-size:15px;min-height:44px;width:100%;text-align:start}
.ck i{flex:none;width:26px;height:26px;border-radius:8px;border:2px solid var(--ink3);display:grid;place-items:center;font-style:normal;font-weight:900}
.ck.on i{background:var(--ink);border-color:var(--ink);color:var(--y)}
.ck u{text-decoration:underline}
.btn[disabled]{opacity:.45}
.err{font-size:14px;color:var(--ink);background:var(--tint);border-radius:10px;padding:8px 10px;margin-top:8px;display:none;animation:qin .18s ease}
.pts{display:grid;grid-template-columns:110px minmax(0,1fr) 34px;gap:8px;align-items:center;font-size:14px;margin:7px 0}
.pts .tr{height:10px;background:var(--line);border-radius:9px;overflow:hidden}
.pts .tr i{display:block;height:100%;background:var(--ink);border-radius:9px}
.pts b{text-align:end}

/* ליגת חברים */
.code{display:flex;justify-content:center;gap:6px;direction:ltr;margin:10px 0}
.code span{width:42px;height:52px;border-radius:12px;background:#fff;border:2px solid var(--y);display:grid;place-items:center;font-size:24px;font-weight:900}
.cnt{display:flex;justify-content:space-between;font-size:14px;color:var(--ink2);margin-top:8px}
.cbar{height:8px;background:var(--line);border-radius:9px;overflow:hidden;margin-top:4px}
.cbar i{display:block;height:100%;background:var(--y);width:16%}
.nm{display:inline;text-align:start;font-weight:inherit;padding:9px 0;margin:-9px 0;max-width:100%;overflow-wrap:anywhere}
.lk{display:block;margin:2px auto 0;min-height:44px;padding:0 10px;font-size:13px;color:var(--ink2);text-decoration:underline}
.mem{display:flex;align-items:center;gap:10px;padding:10px 0}
.mem+.mem{border-top:1px solid var(--line)}
.av{flex:none;width:38px;height:38px;border-radius:50%;background:var(--lb);display:grid;place-items:center;font-weight:800}
.mem div{flex:1}
.mem b{display:block;font-size:15px}
.mem span{font-size:13px;color:var(--ink3)}
.mem button{font-size:14px;color:var(--ink2);text-decoration:underline;min-height:44px;padding:0 6px}
.toast{position:fixed;left:50%;bottom:28px;transform:translate(-50%,30px);background:var(--ink);color:#fff;font-weight:600;font-size:15px;border-radius:99px;padding:12px 20px;z-index:90;opacity:0;transition:.25s;pointer-events:none;max-width:90vw;text-align:center}
.toast.on{opacity:1;transform:translate(-50%,0)}

/* מצבים */
.ebull{width:120px;margin:-30px 0 -8px -6px;flex:none}
.info{display:flex;gap:10px;align-items:center;background:#FFF6CC;border-radius:12px;padding:10px 12px;font-size:14px;margin-top:10px}
.info svg{flex:none;width:22px;height:22px}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}

.btn:disabled,.opt:disabled{opacity:.5}
.sv{font-size:13px;color:var(--ink2);text-align:center;min-height:20px;margin-top:10px}
.load{padding:40px 0;text-align:center;color:var(--ink2)}
.t3{display:grid;grid-template-columns:repeat(3,1fr);background:#fff;border-radius:99px;padding:4px;box-shadow:var(--sh);margin:12px 0}.t3 button{min-height:44px;border-radius:99px;font-weight:700;font-size:14.5px;color:var(--ink2)}.t3 .on{background:var(--y);color:var(--ink)}
.tr3 span small{display:block;font-weight:400;font-size:13px;color:var(--ink3)}.tr3.mine{border:2px solid var(--y)}
.pill{flex:none;font-size:13px;font-weight:700;border-radius:99px;padding:4px 11px;background:var(--bg);color:var(--ink2)}.pill.y{background:var(--y);color:var(--ink)}
.terms h1{font-size:19px}.terms h2{font-size:16px;margin:16px 0 4px}.terms p,.terms li{font-size:14.5px;color:var(--ink2);margin:6px 0}.terms ul{padding-inline-start:18px}
bdi{unicode-bidi:isolate}
.toast{width:max-content;border-radius:26px}
`;var Be=`
button,a,input,label,[data-a]{touch-action:manipulation}
/* כרטיס משותף */
.yl{background:linear-gradient(160deg,#0A2A66 0%,#0F3A85 100%);border-radius:22px;padding:12px 12px 10px;color:#fff;position:relative;overflow:hidden;box-shadow:var(--sh)}
.yl::after{content:"";position:absolute;inset:auto -30px -40px auto;width:150px;height:150px;border-radius:50%;background:radial-gradient(circle,rgba(255,212,0,.22),transparent 70%);pointer-events:none}
.ylh{display:flex;align-items:center;gap:10px;position:relative;z-index:1;width:100%;text-align:start;color:#fff;margin-bottom:10px}
.ylh .tag{font-size:13px;padding:6px 8px 5px}
.ylm{flex:1;min-width:0}
.ylm b{display:block;font-size:18px;font-weight:900;line-height:1.15}
.ylm b i{font-style:normal;color:var(--y)}
.ylm small{display:flex;align-items:center;gap:4px;font-size:13px;color:rgba(255,255,255,.82);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ylm small svg{width:13px;height:13px;flex:none}
.ylh .chev{font-size:22px;color:var(--y);font-weight:800}
.lr{display:flex;align-items:center;gap:10px;background:#fff;color:var(--ink);border-radius:14px;padding:9px 10px;position:relative;z-index:1}
.lr+.lr{margin-top:6px}
.lr.first{border:3px solid var(--y);padding:7px 8px}
.lr .li{flex:none;width:38px;height:38px;border-radius:12px;background:var(--lb);display:grid;place-items:center}
.lr .li{background:#0A2A66}
.lr .li svg,.lr .li img{width:24px;height:24px}
.lgc .hd .li{background:#0A2A66!important}
.lgc .hd .li img{width:28px;height:28px}
.lgc .hd .li.q,.lr .li.q{background:#FFD400!important}
.pp{display:inline-block;background:var(--y);color:var(--ink);border-radius:6px;padding:0 6px;font-weight:800;margin-inline-end:2px}
.lr .lt{flex:1;min-width:0}
.lr .lt small{display:block;font-size:12px;font-weight:700;color:var(--ink3);letter-spacing:.2px}
.lr .lt b{display:block;font-size:16px;font-weight:800;line-height:1.2}
.lr .lt span{display:block;font-size:13px;color:var(--ink2)}
.lr .go{flex:none;min-height:40px;border-radius:99px;background:var(--y);font-weight:800;font-size:15px;padding:0 14px;box-shadow:inset 0 -3px 0 var(--yd)}
.lr .go.gh{background:#fff;border:2px solid var(--line);box-shadow:none;font-weight:700}
.lr .pt{flex:none;text-align:center;min-width:46px}
.lr .pt b{display:block;font-size:20px;font-weight:900;line-height:1}
.lr .pt span{font-size:11px;color:var(--ink3)}
.inv{display:flex;align-items:center;gap:8px;position:relative;z-index:1;margin-top:8px;font-size:14px;color:rgba(255,255,255,.9);width:100%;text-align:start;min-height:36px}
.inv b{color:var(--y)}
.ylres{display:flex;align-items:center;gap:10px;position:relative;z-index:1;background:#fff;color:var(--ink);border-radius:14px;padding:10px}
.ylres .score{font-size:26px;padding:3px 10px}
.ylres .two2{flex:1;display:grid;grid-template-columns:1fr 1fr;gap:4px;text-align:center}
.ylres .two2 b{display:block;font-size:20px;font-weight:900;line-height:1.1}
.ylres .two2 span{font-size:12px;color:var(--ink3)}
.ylres .two2 em{font-style:normal}
.ylres img{flex:none;width:58px;margin:-18px -4px -10px -6px}
.ylcta{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px;position:relative;z-index:1}
.ylcta .btn{min-height:44px;font-size:15px}
/* לא באף ליגה */
.ylnew{display:flex;gap:6px;align-items:flex-end;position:relative;z-index:1}
.ylnew>div{flex:1}
.ylnew h3{font-size:24px;font-weight:900;line-height:1.1;margin:2px 0 6px}
.ylnew p{font-size:14px;color:rgba(255,255,255,.88)}
.ylnew img{flex:none;width:120px;margin:-10px -18px -12px -14px}
.two-lg{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0;position:relative;z-index:1}
.two-lg>div{background:rgba(255,255,255,.1);border-radius:14px;padding:10px}
.two-lg>div>b{display:block;color:var(--y);font-size:16px;font-weight:900}
.two-lg.st2{grid-template-columns:1fr;gap:6px;margin:8px 0}.two-lg.st2>div{padding:8px 10px}.two-lg.st2 .prz{margin:6px 0 0}
.ylnew.sm{align-items:center}.ylnew.sm h3{font-size:20px;margin:4px 0 4px}.ylnew.sm p{font-size:12px;line-height:1.35}.ylnew.sm p b{color:var(--y)}.ylnew.sm img{width:64px;margin:-4px -8px -6px -8px}.ylnew.sm~.btn{min-height:46px}
.yl .prz.sm{padding:6px 10px;gap:8px;background:#fff;box-shadow:none;border:1px solid rgba(10,42,102,.12);color:#0A2A66}.lgc .prz.sm{background:var(--lb);box-shadow:none;border:1px solid rgba(10,42,102,.12);color:#0A2A66;padding:6px 10px;gap:8px;margin:0 0 10px}.prz.sm b{color:#0A2A66}.prz.sm span{color:#3A4A6B}.prz.sm svg{width:28px;height:28px}.prz.sm b{font-size:14px;line-height:1.25}.prz.sm span{font-size:12px;display:block}
.ylinv{position:relative;z-index:1;margin-top:8px;background:rgba(255,255,255,.1);border:2px solid rgba(255,212,0,.55);border-radius:16px;padding:10px}
.ylinv .ih{display:flex;gap:10px;align-items:center}.ylinv .ih .li{flex:none;width:44px;height:44px;border-radius:14px;display:grid;place-items:center;background:#0A2A66}.ylinv .ih .li.q{background:#FFD400}.ylinv .ih .li svg,.ylinv .ih .li img{width:26px;height:26px}.ylinv .ih>div:last-child{flex:1;min-width:0}
.ylinv .ih small{display:block;font-size:12px;font-weight:700;color:rgba(255,255,255,.75)}.ylinv .ih b{display:block;color:var(--y);font-size:18px;font-weight:900;line-height:1.2}.ylinv .ih span{display:block;font-size:13px;color:rgba(255,255,255,.9);line-height:1.35}
.yl .ylinv .prz{margin:8px 0 0}.ylinv .btn{margin-top:8px;min-height:46px}
.two-lg>div>span{font-size:13px;color:rgba(255,255,255,.88);line-height:1.35;display:block}
.yl .btn{position:relative;z-index:1}
/* בית Yellow League */
.lgc{background:#fff;border-radius:var(--r);box-shadow:var(--sh);padding:14px;margin-top:12px}
.lgc .hd{display:flex;align-items:center;gap:10px;margin-bottom:10px}
.lgc .hd .li{flex:none;width:44px;height:44px;border-radius:14px;background:var(--lb);display:grid;place-items:center}
.lgc .hd .li svg{width:26px;height:26px}
.lgc .hd div{flex:1}
.lgc .hd b{display:block;font-size:19px;font-weight:900;line-height:1.15}
.lgc .hd span{font-size:13px;color:var(--ink3)}
.lgc .hd button{font-size:14px;font-weight:700;text-decoration:underline;color:var(--ink2);min-height:44px}
.lgc .st{background:var(--bg);border-radius:12px;padding:10px 12px;font-size:15px;margin-bottom:10px}
.lgc .st b{display:block;font-size:17px}
.lgc .trio{margin:4px 0 10px}
.prz{display:flex;align-items:center;gap:10px;background:linear-gradient(135deg,#FFE14D,#FFD400 60%,#F2C200);border-radius:14px;padding:10px 12px;margin-bottom:10px;box-shadow:inset 0 -3px 0 var(--yd)}
.prz svg{flex:none;width:38px;height:38px}
.yl .prz{position:relative;z-index:1;margin:12px 0 0;color:var(--ink);text-align:start}
.ylnew~.prz{margin:12px 0 10px}
.przb{display:block;width:100%;text-align:start;margin-top:12px}
.przb .prz{margin:0}
.prz b{display:block;font-size:16px;font-weight:900}
.prz span{font-size:13px;color:var(--ink2)}
.prz small{display:block;font-size:11px;color:var(--ink2);margin-top:2px}
.prz .pz2{display:block;font-style:normal;font-size:12px;color:var(--ink);margin-top:6px;padding-top:6px;border-top:1px solid rgba(14,42,94,.15)}
.lks{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.lks button{flex:1 1 40%;background:var(--bg);border-radius:12px;min-height:44px;font-size:14px;font-weight:700}
.ylcd{display:flex;gap:6px;justify-content:center;direction:ltr;margin:4px 0 2px;position:relative;z-index:1}
.ylcd div{background:rgba(255,255,255,.12);border-radius:10px;padding:4px 8px;text-align:center;min-width:50px}
.ylcd b{display:block;font-size:19px;font-weight:800;color:#fff}
.ylcd span{font-size:11px;color:rgba(255,255,255,.75)}
.ylcap{position:relative;z-index:1;text-align:center;font-size:12px;color:rgba(255,255,255,.8)}
/* מבחן המכביסטים */
.qhero{background:linear-gradient(160deg,#0A2A66,#0F3A85);border-radius:22px;color:#fff;padding:16px;position:relative;overflow:hidden}
.qhero h2{font-size:25px;font-weight:900;line-height:1.1;margin:10px 0 6px}
.qhero p{font-size:15px;color:rgba(255,255,255,.88)}
.facts{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:12px}
.facts div{background:rgba(255,255,255,.12);border-radius:12px;text-align:center;padding:8px 2px}
.facts b{display:block;color:var(--y);font-size:20px;font-weight:900;line-height:1.1}
.facts span{font-size:11.5px;color:rgba(255,255,255,.85)}
.rules{list-style:none}
.rules li{display:flex;gap:10px;align-items:flex-start;padding:8px 0;font-size:16px}
.rules li+li{border-top:1px solid var(--line)}
.rules li i{flex:none;width:30px;height:30px;border-radius:50%;background:var(--y);display:grid;place-items:center;font-style:normal;font-weight:900;font-size:14px}
.cnt{position:fixed;inset:0;z-index:5100;background:linear-gradient(160deg,#0A2A66,#0F3A85);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px;padding:24px;text-align:center}
.cnt-top{display:flex;flex-direction:column;align-items:center;gap:12px}
.cnt-top span{font-size:20px;font-weight:800}
.cnt-dial{position:relative;width:210px;height:210px}
.cnt-dial svg{width:100%;height:100%;transform:rotate(-90deg)}
.cnt-dial circle{fill:none;stroke-width:9}
.cnt-dial .bg{stroke:rgba(255,255,255,.15)}
.cnt-dial .fg{stroke:#FFD400;stroke-linecap:round;stroke-dasharray:327}
.cnt-dial .fg.run{animation:dial .8s linear forwards}
.cnt-dial b{position:absolute;inset:0;display:grid;place-items:center;font:900 104px/1 Rubik,system-ui,sans-serif;color:#FFD400;animation:pop .35s cubic-bezier(.3,1.6,.5,1)}
.cnt-dial.go{animation:pop .35s cubic-bezier(.3,1.6,.5,1)}
.cnt-dial.go img{position:absolute;inset:21%;width:58%;height:58%}
.cnt-dial.go .fg{animation:none;stroke-dashoffset:0}
@keyframes dial{from{stroke-dashoffset:0}to{stroke-dashoffset:327}}
.cnt-facts{display:flex;gap:8px}
.cnt-facts span{background:rgba(255,255,255,.12);border-radius:99px;padding:7px 14px;font-size:15px}
.cnt-facts b{color:#FFD400;font-weight:900}
.cnt-tip{font-size:19px;font-weight:700;color:rgba(255,255,255,.85);margin:0;min-height:30px}
.cnt-tip.go{font-size:34px;font-weight:900;color:#FFD400;animation:pop .35s cubic-bezier(.3,1.6,.5,1)}
@media (prefers-reduced-motion:reduce){.cnt-dial b{animation:none}}
.qq{max-width:480px;margin:0 auto;padding:12px 16px 24px}
.qbar{display:flex;align-items:center;gap:12px;margin-bottom:10px}
.qbar .n{flex:1}
.qbar .n b{display:block;font-size:15px;font-weight:800}
.qbar .n span{font-size:13px;color:var(--ink3)}
.ring{position:relative;width:64px;height:64px;flex:none}
.ring svg{width:64px;height:64px;transform:rotate(-90deg)}
.ring circle{fill:none;stroke-width:7}
.ring .bg{stroke:var(--line)}
.ring .fg{stroke:var(--y);stroke-linecap:round;transition:stroke-dashoffset .25s linear}
.ring b{position:absolute;inset:0;display:grid;place-items:center;font-size:22px;font-weight:900;direction:ltr}
.ring.hot .fg{stroke:var(--ink)}
.ring.hot b{animation:bump .5s ease infinite}
.qtext{font-size:23px;font-weight:800;line-height:1.25;text-align:center;margin:14px 0 18px}
.qimg{display:block;width:100%;max-width:280px;margin:0 auto 12px;border-radius:16px;overflow:hidden;border:2px solid var(--line)}
.qimg svg{display:block;width:100%;height:auto}
.big4{display:grid;gap:10px}
.big4 .opt{min-height:60px;font-size:18px}
.yr{display:flex;justify-content:center}
.yr input,.tin{width:100%;max-width:320px;min-height:68px;border-radius:18px;border:2px solid var(--line);background:#fff;text-align:center;font-size:30px;font-weight:800;color:var(--ink)}
.tin{font-size:22px;max-width:none}
.yr input:focus,.tin:focus{border-color:var(--ink);outline:0}
.clue{background:var(--lb);border-radius:12px;padding:8px 12px;margin-bottom:6px;font-size:15px;font-weight:600}
.ord{display:grid;gap:8px}
.ord button{display:flex;align-items:center;gap:12px;min-height:58px;border-radius:16px;background:#fff;border:2px solid var(--line);padding:6px 12px;font-size:16px;font-weight:700;text-align:start}
.ord button i{flex:none;width:34px;height:34px;border-radius:50%;border:2px dashed var(--ink3);display:grid;place-items:center;font-style:normal;font-weight:900}
.ord button.on{border-color:var(--y);background:var(--tint)}
.ord button.on i{border:0;background:var(--y)}
/* §885: פס צף עם רקע הדף (במקום כפתור צף לבד שכיסה את התשובה האחרונה), וגלילה עד הסוף משאירה מקום מלא מתחתיו */
.cfw{position:sticky;bottom:0;z-index:2;margin:12px -16px 0;padding:14px 16px calc(12px + env(safe-area-inset-bottom));background:linear-gradient(to top,var(--bg) 78%,rgba(246,246,242,0))}
.conf2{margin:0;box-shadow:0 6px 18px rgba(14,42,94,.18)}
.qq{scroll-padding-bottom:calc(84px + env(safe-area-inset-bottom))}
.qnote{background:var(--lb);color:var(--ink);border-radius:12px;padding:10px 12px;font-size:14px;font-weight:700;line-height:1.45;margin:10px 0 2px;box-shadow:inset 0 -3px 0 var(--yd)}
.qwait{background:var(--sf);box-shadow:var(--sh);border-radius:14px;padding:16px;margin:12px 0 14px;text-align:center;display:flex;flex-direction:column;gap:4px}.qwait b{font-size:18px;color:var(--ink)}.qwait span{font-size:14px;color:var(--ink3)}
.netbad{background:var(--ink);color:#fff;border-radius:12px;padding:10px 12px;font-size:14px;margin-top:10px;text-align:center}
.qend{text-align:center}
.qend h2{font-size:28px;font-weight:900;margin:8px 0 4px}
.qend p{font-size:16px;color:var(--ink2)}
.qend img{width:170px;margin:0 auto -6px}
.okline{display:inline-flex;align-items:center;gap:6px;background:var(--lb);border-radius:99px;padding:6px 12px;font-size:14px;font-weight:700;margin-top:10px}
.okline svg{width:16px;height:16px}
.res10{display:flex;align-items:center;gap:10px}
.res10 .big{font-size:58px;font-weight:900;line-height:1;direction:ltr}
.res10 .big small{font-size:24px;color:var(--ink3)}
.res10>div{flex:1}
.res10 img{flex:none;width:118px;margin:-14px -8px -14px -10px}
.rk3{display:grid;grid-template-columns:repeat(3,1fr);text-align:center;margin-top:10px;background:var(--bg);border-radius:12px;padding:8px 0}
.rk3 b{display:block;font-size:21px;font-weight:900}
.rk3 span{font-size:12px;color:var(--ink3)}
.qa{border-top:1px solid var(--line)}
.qa summary{list-style:none;display:flex;align-items:center;gap:10px;padding:12px 0;cursor:pointer}
.qa summary::-webkit-details-marker{display:none}
.qa summary .mk{flex:none;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-weight:900;background:var(--line);color:var(--ink3)}
.qa summary .mk.ok{background:var(--y);color:var(--ink)}
.qa summary .mk.vd{background:var(--lb);color:var(--ink)}
.qa summary div{flex:1;font-size:15px;font-weight:700;line-height:1.3}
.qa summary em{font-style:normal;font-weight:900}
.qa .qd{padding:0 40px 12px 0;font-size:14px;color:var(--ink2);line-height:1.5}
.qa .qd b{color:var(--ink)}
.tabs2{display:flex;gap:6px;margin-bottom:12px}
.tabs2 button{flex:1;min-height:44px;border-radius:99px;background:#fff;border:2px solid var(--line);font-weight:700}
.tabs2 button.on{background:var(--ink);color:#fff;border-color:var(--ink)}
.trq{display:flex;align-items:center;gap:10px;background:#fff;border-radius:14px;padding:8px 12px;margin-bottom:6px;box-shadow:var(--sh)}
.trq span{flex:1;font-weight:600}
.trq b{font-size:18px;font-weight:900}
.trq.me{border:3px solid var(--y)}
/* §874 - תוספות לחיבור לשרת */
.ylwrap{max-width:480px;margin:0 auto}
.qimg{background:var(--lb);min-height:120px}
.qimg img{display:block;width:100%;height:auto}
.zoomimg{width:min(92vw,420px);background:#fff;border-radius:18px;overflow:hidden}
.zoomimg img{display:block;width:100%;height:auto}
.qhint{font-size:13px;color:var(--ink3);text-align:center;margin-top:6px}
.ylinfo{display:flex;gap:8px;align-items:flex-start;background:var(--lb);border-radius:14px;padding:10px 12px;margin-top:10px;font-size:14px;line-height:1.45}
.ylinfo svg{flex:none;width:20px;height:20px}
.ctl{background:#fff;border-radius:14px;box-shadow:var(--sh);padding:10px 12px;margin-bottom:8px;width:100%;text-align:start;display:block}
.ctl b{display:block;font-size:16px;font-weight:800}
.ctl span{display:block;font-size:13px;color:var(--ink2)}
.ctl em{display:inline-block;font-style:normal;background:var(--y);border-radius:99px;padding:1px 9px;font-size:12.5px;font-weight:800;margin-top:4px}
.ctl.on{border:3px solid var(--y)}
.tabs2.four button{font-size:14px;padding:0 4px}
.qa .qd .rimg{display:block;width:100%;max-width:280px;height:auto;margin:8px 0 4px;border-radius:12px;border:2px solid var(--line)}
.qa .qd .vdn{display:block;font-weight:700;color:var(--ink);margin-bottom:4px}
.lbl{font-size:13px;color:var(--ink3)}
.stp button[aria-disabled]{opacity:.35}
`;var kn="quiz-v1";function He(d,u,T,{api:V,now:z=()=>Date.now()}={}){let C=l=>l==null?null:typeof l=="string"?Date.parse(l):l.toMillis?l.toMillis():+l,Dt=l=>/permission|PERMISSION_DENIED/i.test(String(l&&(l.code||l.message))),N=async(...l)=>{try{let g=await d.getDoc(d.doc(u,...l));return g.exists()?{id:g.id,...g.data()}:null}catch(g){if(Dt(g))return null;throw g}},xt=async l=>{try{return(await d.getDocs(l)).docs.map(g=>({id:g.id,...g.data()}))}catch(g){if(Dt(g))return[];throw g}},mt=(l,g=null)=>{try{return typeof l=="string"?JSON.parse(l):l??g}catch{return g}},It=0,st=()=>z()+It,h=l=>{if(l?.serverNow){let g=Date.parse(l.serverNow)-z();isNaN(g)||(It=g)}return l},w=()=>N("settings","quiz"),F=async()=>!!await N("predTesters",T),Yt=()=>N("quizProfiles",T),bt=async()=>(await N("gameProfiles",T))?.nickname||null,Bt=l=>N("predMatches",l);async function rt(l,g=21){let B=d.query(d.collection(u,"quizzes"),d.where("kickoff",">=",new Date(z()-g*864e5)));return(await xt(B)).filter(q=>q.seasonId===l).sort((q,pt)=>C(q.lockAt)-C(pt.lockAt))}async function lt(l){let g=d.query(d.collection(u,"quizzes"),d.where("seasonId","==",l),d.where("status","==","published"));return(await xt(g)).sort((B,q)=>C(q.lockAt)-C(B.lockAt))}let K=async l=>(await xt(d.query(d.collection(u,"quizContests"),d.where("seasonId","==",l)))).sort((g,B)=>g.from<B.from?-1:1),f=l=>N("quizMe",`${l}_${T}`);async function Mt(l){let g=await N("quizResults",`${l}_${T}`);return g&&{...g,rows:mt(g.rows,[])}}async function ht(l){let g=await N("quizReveal",l);return g?mt(g.questions,null):null}async function vt(l){let g=await N("quizCrowd",l);return g?{...g,pct:mt(g.pct,{})}:null}let nt=l=>N("quizRoundTables",l),D=l=>N("quizStandings",l),yt=(l,g)=>N("quizStandings",`${l}_${g}`),O=l=>N("quizContestTables",l);async function Y(l){await d.updateDoc(d.doc(u,"members",T),{birthDate:l})}let I=async l=>h(await V(l)),L=l=>I({action:"state",...l?{matchId:l}:{}}),kt=({nickname:l,parentOk:g})=>I({action:"join",nickname:l,terms:kn,parentOk:g===!0}),Lt=l=>I({action:"start",matchId:l}),Et=l=>I({action:"resume",matchId:l}),it=l=>I({action:"go",matchId:l}),dt=0;return{ms:C,serverNow:st,sync:h,nextSeq:(l=0)=>dt=Math.max(dt+1,Math.floor(st()),l+1),settings:w,isTester:F,profile:Yt,gameNick:bt,match:Bt,near:rt,published:lt,contests:K,me:f,result:Mt,reveal:ht,crowd:vt,roundTable:nt,seasonTable:D,monthTable:yt,contestTable:O,saveBirthDate:Y,state:L,join:kt,start:Lt,resume:Et,go:it,select:(l,g,B,q)=>I({action:"select",matchId:l,qid:g,value:B,seq:q}),next:(l,g,B,q)=>I({action:"next",matchId:l,qid:g,...B!==void 0?{value:B,seq:q}:{}})}}function jt(d,u){if(u==null)return!1;switch(d.type){case"mc":case"image":return Number.isInteger(u);case"year":return Number.isInteger(u)&&u>=d.range[0]&&u<=d.range[1];case"score":return Array.isArray(u)&&u.length===2&&u.every(T=>Number.isInteger(T)&&T>=0&&T<=15);case"typed":case"hints":return typeof u=="string"&&u.trim().length>0&&u.length<=60;case"order":return Array.isArray(u)&&u.length===d.items.length;default:return!1}}var ot=d=>String(d??"").replace(/[&<>"']/g,u=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[u]);function Re(d,u){if(u==null||u==="")return null;switch(d.type){case"mc":case"image":return ot(d.options[u]);case"score":return`<bdi dir="ltr">${u[0]}:${u[1]}</bdi>`;case"order":return u.map((T,V)=>`${V+1}. ${ot(d.items.find(z=>z.id===T)?.t)}`).join(" · ");default:return ot(u)}}function Qe(d){switch(d.type){case"mc":case"image":return ot(d.options[d.answer]);case"score":return`<bdi dir="ltr">${d.answer[0]}:${d.answer[1]}</bdi>`;case"order":return d.items.map((u,T)=>`${T+1}. ${ot(u.t)}`).join(" · ");case"typed":case"hints":return ot(d.accept[0]);default:return ot(d.answer)}}var wn=["זונה","שרמוטה","כוס","מניאק","בן זונה","fuck","shit","nazi","נאצי","admin","מנהל","yellowzone","הבית הצהוב"];function Ue(d){return String(d||"").trim().toLowerCase().replace(/[ךםןףץ]/g,u=>({ך:"כ",ם:"מ",ן:"נ",ף:"פ",ץ:"צ"})[u]).replace(/[^0-9a-zא-ת _]/g,"").replace(/[\s_]+/g,"_").replace(/^_|_$/g,"")}function We(d){let u=String(d||"").trim(),T=Ue(u);if(u.length<2)return"לפחות 2 תווים";if(u.length>20)return"עד 20 תווים";if(T.length<2)return"צריך לפחות 2 אותיות או ספרות";if(/[^0-9A-Za-zא-ת _.\-'"]/.test(u))return"רק אותיות, ספרות, רווח, נקודה, מקף";let V=T.replace(/_/g,"");return wn.some(z=>V.includes(Ue(z).replace(/_/g,"")))?"השם הזה לא אפשרי":null}var Ge="Asia/Jerusalem",x=d=>String(d??"").replace(/[&<>"']/g,u=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[u]),Tt=d=>d==null?"-":String(Math.round(d)/10),W=d=>d?.pos==null?"-":`<bdi dir="ltr" style="white-space:nowrap">${d.shared?"=":""}${d.pos}</bdi>`,et=d=>d>0?`<em class="up" style="font-style:normal">▲${d}</em>`:d<0?`<em class="dn" style="font-style:normal">▼${-d}</em>`:"",St=(d,u='stroke-width="2.2"')=>`<svg viewBox="0 0 24 24" fill="none" stroke="#0A2A66" ${u} aria-hidden="true">${d}</svg>`,G={lock:'<svg viewBox="0 0 24 24" fill="#0A2A66" aria-hidden="true"><rect x="4" y="10" width="16" height="12" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="#0A2A66" stroke-width="2.4"/></svg>',check:St('<path d="m5 12 5 5 9-10"/>','stroke-width="3"'),cal:St('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>'),pin:'<svg viewBox="0 0 24 24" fill="none" stroke="#FFD400" stroke-width="2.4" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',home:St('<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/>'),info:St('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>'),off:St('<path d="M2 9a15 15 0 0 1 20 0M5 13a10 10 0 0 1 14 0M9 17a4 4 0 0 1 6 0"/><path d="M3 3l18 18"/>')},ne='<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M12 6h16v8a8 8 0 0 1-16 0z" fill="#fff" stroke="#0A2A66" stroke-width="2"/><path d="M12 9H7a5 5 0 0 0 5 7M28 9h5a5 5 0 0 1-5 7" fill="none" stroke="#0A2A66" stroke-width="2"/><path d="M20 22v6M14 34h12l-2-6h-8z" fill="#0A2A66"/></svg>',Ve=(d,u)=>`<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M32 10 44 6q6 8 12 0l12 4 22 16-10 16-10-6v56H30V36l-10 6L10 26z" fill="${d}" stroke="#0A2A66" stroke-width="3" stroke-linejoin="round"/><text x="50" y="50" dominant-baseline="central" text-anchor="middle" font-size="36" font-weight="900" fill="${d==="#FFD400"?"#0A2A66":"#fff"}" font-family="Rubik,Arial">${u}</text></svg>`,zn={home:"מבחן המכביסטים",join:"הצטרפות למבחן המכביסטים",ready:"לפני החידון",q:"מבחן המכביסטים",done:"החידון הושלם",results:"תוצאות החידון",table:"הטבלאות",mine:"החידונים שלי",contests:"תחרויות"},Je="אין חיבור. אפשר לנסות שוב";function En({card:d,F:u,db:T,uid:V,member:z={},pred:C=null,api:Dt,settings:N,assets:xt="/predictions/",termsUrl:mt="/predictions/quiz-terms.md",now:It=()=>Date.now(),hosts:st=[]}){let h=He(u,T,V,{api:Dt,now:It}),w=h.ms,F=N.seasonId,Yt=(t,e)=>{let n=/^qimg:([0-9a-f]{16})$/.exec(t||"");return n?`/quiz/img?m=${encodeURIComponent(e)}&i=${n[1]}`:t||""},bt=(t,e,n="",a=!1)=>{let i=Yt(t,e),s=i.startsWith("/");return`<img${n?` class="${n}"`:""} src="${x(s?(st[0]||"")+i:i)}"${s?` data-qp="${x(i)}" data-qh="0"`:""} alt=""${a?' loading="lazy"':""}>`},Bt=t=>{let e=t.target;if(e?.tagName!=="IMG"||!e.dataset.qp)return;let n=+e.dataset.qh+1;n<st.length&&(e.dataset.qh=n,e.src=st[n]+e.dataset.qp)},rt=t=>`${xt}${t}`,lt=t=>rt(`bull-${t}.webp`),K={ball:`<img src="${rt("ball-yellow.webp")}" alt="">`,wreath:`<img src="${rt("wreath-navy.webp")}" alt="">`},f={ready:!1,profile:null,nick:null,quizzes:[],contests:[],me:null,att:{},res:{},pm:{},off:!1},Mt=!1,ht=t=>`yz_quiz_${V}_${t}`,vt=t=>{try{return JSON.parse(localStorage.getItem(ht(t)))}catch{return null}},nt=(t,e)=>{try{e==null?localStorage.removeItem(ht(t)):localStorage.setItem(ht(t),JSON.stringify(e))}catch{}},D=()=>h.serverNow(),yt=(t,e)=>new Intl.DateTimeFormat("he-IL",{timeZone:Ge,...e}).format(new Date(w(t))),O=t=>yt(t,{weekday:"long"}).replace("יום ",""),Y=t=>yt(t,{hour:"2-digit",minute:"2-digit",hour12:!1}),I=t=>yt(t,{day:"numeric",month:"numeric"}),L=t=>new Intl.DateTimeFormat("en-CA",{timeZone:Ge}).format(new Date(w(t))),kt=t=>t?new Intl.DateTimeFormat("he-IL",{month:"long",timeZone:"UTC"}).format(new Date(t+"-15T12:00:00Z")):"",Lt=t=>L(t)===L(D())?"היום":L(t)===L(D()+864e5)?"מחר":`ב${O(t)}`,Et=t=>Y(w(t)-1)==="23:59",it=t=>{if(!Et(t)){let n=w(t);return`אפשר לשחק עד ${L(n)===L(D())?"היום":`${O(n)} ${I(n)}`} ב-${Y(n)}`}let e=w(t)-1;return L(e)===L(D())?"אפשר לשחק עד הלילה ב-23:59":`אפשר לשחק עד ${O(e)} ${I(e)} ב-23:59`},dt=t=>`<bdi dir="ltr">${t.split("-").reverse().slice(0,2).map(Number).join(".")}</bdi>`,Ht=t=>`${dt(t.from)} עד ${dt(t.to)}`,ie=t=>f.quizzes.find(e=>e.matchId===t)||null,Rt=null,l=0,g=()=>Rt||(Rt=B().finally(()=>{Rt=null}));async function B(){let[t,e,n,a]=await Promise.all([h.profile(),h.near(F),h.contests(F),h.gameNick().catch(()=>null)]);Object.assign(f,{profile:t,quizzes:e,contests:n,nick:a});let i=D(),s=e.filter(r=>["open","locked","published","cancelled","approved"].includes(r.status)&&w(r.lockAt)>i-4*864e5),p=await Promise.all(s.filter(r=>!(r.matchId in f.pm)).map(async r=>[r.matchId,await h.match(r.matchId).catch(()=>null)]));for(let[r,c]of p)f.pm[r]=c;t&&(f.me=await h.me(F),await Promise.all(s.map(async r=>{if(r.status==="published"){(!(r.matchId in f.res)||!f.res[r.matchId])&&(f.res[r.matchId]=await h.result(r.matchId)||null);return}if(["open","locked"].includes(r.status)){if(vt("done_"+r.matchId)){f.att[r.matchId]={done:!0};return}try{let c=await h.state(r.matchId);f.att[r.matchId]=c.attempt||null,c.attempt?.done&&nt("done_"+r.matchId,1)}catch(c){c.code==="closed"?f.off=!0:f.att[r.matchId]=void 0}}}))),f.ready=!0,l=Date.now()}function q(){let t=D(),e=C?.snap?.(),n=!!(e&&e.on&&e.ready),a=v=>v&&{...f.pm[v.id||v.matchId]||{},...v,id:v.id||v.matchId},i=null,s="pause";if(n){let{open:v,last:$,next:b}=e;$?.status==="published"&&!v&&t-w($.publishedAt||$.kickoff)<24*36e5?(i=$,s="results"):v?(i=v,s="open"):$&&["open","locked","pending"].includes($.status)?(i=$,s="locked"):b&&(i=b,s="soon")}if(s==="soon"||s==="pause"){let v=f.quizzes.find(y=>y.status==="open"&&w(y.lockAt)>t),$=f.quizzes.filter(y=>(["locked","published"].includes(y.status)||y.status==="open"&&w(y.lockAt)<=t)&&t-w(y.lockAt)<2*864e5).pop(),b=f.quizzes.find(y=>y.status==="approved"&&w(y.lockAt)>t),m=v||$||!i&&b;if(m&&(!i||m.matchId!==i.id||v)){let y=f.pm[m.matchId];i={...e?.next?.id===m.matchId?e.next:{},...a({matchId:m.matchId,opponent:m.opponent,kickoff:y?.kickoff||m.kickoff})},s=y?.status==="cancelled"?"cancelled":m.status==="published"&&t-w(m.publishedAt)<24*36e5?"results":v?s==="soon"?"soon":"quiz":m===b?"soon":"locked"}}i=a(i);let p=i&&ie(i.id),r=null;n&&(r={joined:e.joined,me:e.me,P:e},i?s==="cancelled"||i.status==="cancelled"?r.state="cancelled":e.open?.id===i.id?(r.n=e.n,r.total=e.total,r.state=e.n>=e.total?"full":e.n?"partial":"none",r.lockAt=e.open.lockAt):e.last?.id===i.id?r.state=i.status==="void"?"void":i.status==="published"?e.score?"results":"missed":e.lastPred?"locked":"missed":r.state="soon":r.state="pause",r.score=e.last?.id===i?.id?e.score:null);let c={joined:!!f.profile,me:f.me,qz:p};if(!i)c.state="pause";else if(!p||p.status==="skipped"||p.status==="draft")c.state=s==="soon"&&!p?"soon":"none";else if(p.status==="approved")c.state="soon";else if(p.status==="cancelled")c.state="cancelled";else if(p.status==="published")c.res=f.res[i.id],c.state=c.res?"results":"missed";else{let v=f.att[i.id],$=p.status==="open"&&t<w(p.lockAt);c.a=v,c.lockAt=p.lockAt,c.state=$?v?v.done?"done":"going":"todo":v?"done":"missed"}return c.joined&&f.off&&(c.state="pause"),{t,m:i,cycle:s,p:r,q:c,result:s==="results"&&e?.last?.id===i?.id?e.lastRes?.result:null}}let pt=()=>f.contests.find(t=>t.prize&&t.to>=L(D()))||null,ae=()=>{let t=N.seasonPrize;return t&&t.title&&t.text?t:null},oe=()=>{let t=ae();return t?`<div class="prz">${ne}<div><b>${x(t.title)}</b><span>${x(t.text)}</span>${t.note?`<small>${x(t.note)}</small>`:""}</div></div>`:""},Ze=(t="")=>{let e=pt();return e?`<div class="prz">${ne}<div><b>תחרות עם פרסים</b><span>${x(e.name)} · ${x(e.prize)}</span><small>${Ht(e)} · התנאים מתפרסמים לפני שהתחרות מתחילה</small>${t}</div></div>`:""},Qt=()=>{let t=pt();if(!t)return"";let e=String(t.name||"").trim();return`<div class="prz sm">${ne}<div><b>פרס ${/^החודש/.test(e)?x(e):"החודש"} במבחן המכביסטים</b><span>${x(t.prize)}</span></div></div>`},se="מי מכיר את מכבי הכי טוב על הדשא",re="בואו נראה כמה אתם באמת מכביסטים",le=t=>`מכבי <i>נגד</i> ${x(t.opponent)}`,de=t=>`${O(t.kickoff)} ${I(t.kickoff)} · ${Y(t.kickoff)} · ${G.pin}${x(t.home?"בלומפילד":t.stadium||"חוץ")}`,pe=t=>{let e=t.m,n=t.q.qz;return e?n?.movedTo?n.movedTo:e.movedFrom&&w(e.movedFrom)!==w(e.kickoff)?e.kickoff:null:null},ce=t=>`<b class="pp">המשחק נדחה</b> עכשיו ב${O(t)} ${I(t)} · ${Y(t)}`,Ut=(t,e,n)=>`<div class="trio"><div><b>${t[0]}</b><span>${t[1]}</span></div><div><b>${e[0]}</b><span>${e[1]}</span></div><div><b>${n[0]}</b><span>${n[1]}</span></div></div>`,ct=(t,e,n)=>`<div class="prow"><div class="pico">${t}</div><div class="ptxt"><b>${e}</b><span>${n}</span></div></div>`,ge=(t,e)=>{let n=document.createElement("div"),a=n.attachShadow({mode:"open"});return a.innerHTML=`<style>${Ye}${Be}</style><div class="w">${e}</div>`,a.addEventListener("error",Bt,!0),t.append(n),{h:n,r:a,$:i=>a.querySelector(i)}},Wt=ge(d,'<div class="ylwrap" id="card"></div>');function Fe(t,e){let n=t.p,a=t.m,i=(s,p,r,c)=>`<div class="lr ${e?"first":""}"><div class="li">${K.ball}</div><div class="lt"><small>הניחוש הצהוב</small><b>${p}</b>${r?`<span>${r}</span>`:""}</div>${c||""}</div>`;if(n.P.offline&&["none","partial","full"].includes(n.state))return i(0,"נשמר במכשיר, עוד לא נקלט","יישלח לבד כשהחיבור יחזור",'<button class="go gh" data-a="p:predict">לניחוש</button>');switch(n.state){case"none":return i(0,"עוד לא ניחשת",`ננעל ${Lt(a.lockAt)} ב-${Y(a.lockAt)}`,'<button class="go" data-a="p:predict">לנחש ›</button>');case"partial":return i(0,`מילאת ${n.n} מתוך ${n.total}`,"נשמר לבד. אפשר להמשיך",'<button class="go" data-a="p:predict">להמשיך ›</button>');case"full":return i(0,`ניחשת ${x(n.P.guess)}`,`אפשר לשנות עד ${L(a.lockAt)===L(t.t)?"":`${O(a.lockAt)} ${I(a.lockAt)} `}${Y(a.lockAt)}`,'<button class="go gh" data-a="p:predict">לשנות</button>');case"locked":return i(0,`ננעל${n.P.lastGuess?` · ניחשת ${x(n.P.lastGuess)}`:""}`,"הניקוד אחרי המשחק");case"results":return i(0,`${Tt(n.score.total)} נקודות במשחק`,`מקום ${W(n.me)} בעונה`,'<button class="go" data-a="p:reveal">לסיכום ›</button>');case"missed":return i(0,"הפעם לא ניחשת","במחזור הבא נחזור לנחש");case"void":return i(0,"המשחק לא נספר","אף אחד לא מקבל עליו נקודות");case"cancelled":return i(0,"המשחק בוטל","הניחושים למשחק הזה לא נספרים");case"soon":return i(0,"הניחושים ייפתחו בקרוב","");default:return i(0,"נתראה במחזור הבא","")}}function Ke(t,e){let n=t.q,a=(i,s,p)=>`<div class="lr ${e?"first":""}"><div class="li q">${K.wreath}</div><div class="lt"><small>מבחן המכביסטים</small><b>${i}</b>${s?`<span>${s}</span>`:""}</div>${p||""}</div>`;switch(n.state){case"todo":return a("5 שאלות מחכות לך",it(n.lockAt).replace("אפשר לשחק ",""),'<button class="go" data-a="q:ready">לחידון ›</button>');case"going":return a("החידון באמצע",n.a?.waiting?"השאלה הבאה מחכה לך":"השעון של השאלה ממשיך לרוץ",'<button class="go" data-a="q:resume">חזרה ›</button>');case"done":return t.m&&vt("qn_"+t.m.id)!=null?a("החידון הושלם","נגמר בזמן שיצאת",'<button class="go" data-a="q:resume">לסיכום ›</button>'):a("החידון הושלם",t.cycle==="cancelled"?"החידון נספר. התוצאות למחרת ב-10:00":"התוצאות אחרי המשחק");case"results":return a(`${n.res.points}/${10} בחידון`,`מקום ${W(n.me)} בעונה`,'<button class="go" data-a="q:results">לתוצאות ›</button>');case"missed":return a("החידון נסגר","נתראה בחידון הבא");case"soon":return a("החידון ייפתח בקרוב","");case"cancelled":return a("המשחק בוטל","אין חידון במחזור הזה");case"none":return a("אין חידון במחזור הזה","נתראה בחידון הבא");default:return a("נתראה בחידון הבא","")}}let fe=(t,e,n,a,i,s,p="")=>`<div class="ylinv"><div class="ih"><div class="li ${e}">${t}</div><div><small>עוד משחק מחכה לך</small><b>${n}</b><span>${a}. ${i}</span></div></div>${p}${z.approved===!1?"":`<button class="btn" data-a="${s}">להצטרף ל${n} ›</button>`}</div>`,ue=(t,e)=>t?.joined&&!e.joined&&e.state!=="pause"?fe(K.wreath,"q","מבחן המכביסטים",re,"5 שאלות לפני כל משחק.","q:join",Qt()):e.joined&&t&&!t.joined&&["none","partial","full","soon","locked"].includes(t.state)?fe(K.ball,"","הניחוש הצהוב",se,"8 שאלות על המשחק, טבלה וליגות חברים.","p:join"):"";function Xe(){let t=q(),e=t.m,n=t.p,a=t.q,i=pe(t),s=b=>`<button class="ylh" data-a="hub"><div class="tag">Yellow<br>League</div><div class="ylm"><b>${e?le(e):"אין משחק בימים הקרובים"}</b><small>${b??(e?de(e):"Yellow League חוזרת יחד עם מכבי")}</small></div><span class="chev">‹</span></button>`;if(!n?.joined&&!a.joined)return`<div class="yl"><div class="ylnew sm"><div><div class="tag" style="display:inline-block">Yellow<br>League</div><h3>${n?"שני אתגרים. משחק אחד.":"כמה אתם מכירים את מכבי?"}</h3><p>${e?`<b>המשחק הבא:</b> נגד ${x(e.opponent)} · ${O(e.kickoff)} ${I(e.kickoff)} · ${Y(e.kickoff)}`:"לפני כל משחק של מכבי"}</p></div><img src="${lt("welcome")}" alt=""></div>
      <div class="two-lg st2">${n?`<div><b>הניחוש הצהוב</b><span>${se}. 8 שאלות על המשחק, טבלה, תואר וליגות חברים.</span></div>`:""}<div><b>מבחן המכביסטים</b><span>${re}. 5 שאלות על מכבי והיריבה.</span>${Qt()}</div></div>
      <button class="btn" data-a="hub">להצטרף ›</button></div>`;if(t.cycle==="results"){let b=t.result,m=n?.me,y=a.me,U=n?.state==="results"&&m?.change>0||a.state==="results"&&(y?.change>0||a.res.points>=8),P=(hn,vn,yn)=>`<div><b>${hn}</b><span>${vn} ${yn||""}</span></div>`,te=n?.state==="results"?P(Tt(n.score.total),`ניחושים · <span style="white-space:nowrap">מקום ${W(m)}</span>`,et(m?.change)):n?.joined&&n.state==="missed"?P("-","לא ניחשת"):n?.joined&&n.state==="locked"?P("-","ניחושים - בקרוב"):"",bn=a.state==="results"?P(`${a.res.points}/${10}`,`מבחן · <span style="white-space:nowrap">מקום ${W(y)}</span>`,et(y?.change)):a.joined?P("-",a.state==="done"?"המבחן - בקרוב":"לא השתתפת"):"",ee=[n?.state==="results"&&'<button class="btn" data-a="p:reveal">סיכום הניחושים</button>',a.state==="results"&&`<button class="btn ${n?.state==="results"?"ghost":""}" data-a="q:results">תוצאות החידון</button>`].filter(Boolean);return`<div class="yl">${s(`${b?"תוצאה סופית":"התוצאות פורסמו"} · ${O(e.kickoff)} ${I(e.kickoff)}`)}<div class="ylres">${b?`<div class="score">${b.m}:${b.o}</div>`:""}<div class="two2">${te}${bn}</div>${U?`<img src="${lt("celebrate")}" alt="">`:""}</div>${ee.length?`<div class="ylcta" ${ee.length===1?'style="grid-template-columns:1fr"':""}>${ee.join("")}</div>`:""}${ue(n,a)}</div>`}let p=n?.joined&&["none","partial"].includes(n.state),r=a.joined&&["todo","going"].includes(a.state),c=[n?.joined&&"p",a.joined&&"q"].filter(Boolean);p&&r?c=w(a.lockAt)<w(n.lockAt)?["q","p"]:["p","q"]:(r&&!p||a.state==="results")&&(c=c.sort(b=>b==="q"?-1:1));let v=c.map((b,m)=>b==="p"?Fe(t,m===0&&(p||r)):Ke(t,m===0&&(p||r))).join(""),$=t.cycle==="cancelled"?a.state==="done"||a.state==="todo"||a.state==="going"?"המשחק בוטל · החידון נשאר ונספר":"המשחק בוטל":i?ce(i):null;return`<div class="yl">${s($)}${v}${ue(n,a)}</div>`}function H(){if(Mt||!f.ready)return;let t=Wt.$("#card"),e=Xe();t.dataset.h!==e&&(t.dataset.h=e,t.innerHTML=e),j()?.l==="hub"&&wt(R)&&ye(!0)}function xe(t,e){let n=ge(document.body,`<div class="app" style="z-index:${e};display:none"><div class="top"><button class="ico back" data-a="back" aria-label="חזרה">›</button><h1 id="title">${t}</h1><button class="ico" data-a="exit" aria-label="מסך הבית">${G.home}</button></div><section class="scr" id="scr"></section></div><div class="toast" id="toast" role="status" style="z-index:5020"></div>`);return n.r.addEventListener("click",Ce),n.r.addEventListener("input",un),n.r.addEventListener("keydown",xn),n}let R=xe("Yellow League",4990),k=xe("מבחן המכביסטים",5001),wt=t=>t.$(".app").style.display!=="none",gt=(t,e)=>{t.$(".app").style.display=e?"":"none"},Pt=Math.random().toString(36).slice(2),A=[],j=()=>A[A.length-1]||null;function me(t,e){e&&A.length?(A[A.length-1]=t,history.replaceState({yl:A.length,run:Pt},"")):(A.push(t),history.pushState({yl:A.length,run:Pt},"")),J()}function J(){let t=j();if(!t){gt(R,!1),gt(k,!1),document.documentElement.style.overflow="",Q(),ft(),H();return}if(document.documentElement.style.overflow="hidden",t.l==="hub"){gt(k,!1),gt(R,!0),Q(),ye(),R.$(".app").scrollTop=0;return}gt(R,A.some(e=>e.l==="hub")),gt(k,!0),ft(),k.$("#title").textContent=zn[t.id]||"מבחן המכביסטים",k.$(".app").scrollTop=0,k.$(".top .back").style.visibility="",k.$('[data-a="exit"]').style.visibility="",t.id!=="q"&&Q(),Promise.resolve(M[t.id](t.p||{})).catch(e=>{console.error("yl screen",t.id,e),_(`<div class="card">${ct(G.off,"לא הצלחנו לטעון","כדאי לבדוק את החיבור ולנסות שוב")}<button class="btn" data-a="q:retry">לנסות שוב</button></div>`)})}function be(t){let e=t.state;if(e?.run===Pt&&e.yl){if(j()?.id==="q"&&o?.q&&e.yl<A.length){history.pushState({yl:A.length,run:Pt},""),Z("אין חזרה לשאלה שעברה. השעון ממשיך לרוץ",2600);return}e.yl<=A.length&&(A=A.slice(0,e.yl),J());return}e?.yzPred||A.length&&(o&&Ee(),A=[],J())}window.addEventListener("popstate",be);let Gt=t=>new Promise(e=>{if(A.length<=t){e();return}let n=()=>{window.removeEventListener("popstate",n),setTimeout(e,0)};window.addEventListener("popstate",n),history.go(t-A.length)}),tn=()=>{if(j()?.l==="hub")return J();let t=A.findIndex(e=>e.l==="hub");if(t>=0)return Gt(t+1);me({l:"hub"})},E=(t,e={},n)=>me({l:"q",id:t,p:e},n),Vt=null,ft=()=>{clearInterval(Vt),Vt=null};function en(t){return t.q.state==="todo"||t.q.state==="going"?[w(t.q.lockAt),"עד סגירת החידון"]:t.p?.state&&["none","partial","full"].includes(t.p.state)?[w(t.p.lockAt),"עד נעילת הניחושים"]:null}function he(t){let e=Math.max(0,t-D());return(e<864e5?[[36e5,24,"שעות"],[6e4,60,"דק׳"],[1e3,60,"שנ׳"]]:[[864e5,1e9,"ימים"],[36e5,24,"שעות"],[6e4,60,"דק׳"]]).map(([a,i,s])=>`<div><b>${String(Math.floor(e/a)%i).padStart(2,"0")}</b><span>${s}</span></div>`).join("")}let ve="";function ye(t){let e=q(),n=e.m,a=e.p,i=e.q,s=en(e),p=pe(e),r=e.cycle==="cancelled"?'<b class="pp">המשחק בוטל</b>':p&&e.cycle!=="results"?ce(p):n?e.cycle==="results"&&e.result?`תוצאה סופית ${e.result.m}:${e.result.o}${n.competition?` · ${x(n.competition)}`:""}`:de(n):"נתראה במחזור הבא",c=`<div class="yl"><div class="ylh" style="margin-bottom:${s?8:0}px"><div class="tag">Yellow<br>League</div><div class="ylm"><b>${n?le(n):"אין משחק בימים הקרובים"}</b><small>${r}</small></div></div>${s?`<div class="ylcd" id="ylcd">${he(s[0])}</div><div class="ylcap">${s[1]}</div>`:""}</div>`,v=e.cycle==="cancelled"&&i.qz&&["open","locked"].includes(i.qz.status)?`<div class="ylinfo">${G.info}<span><b>המשחק בוטל, אבל החידון נשאר ונספר.</b> ${i.state==="todo"||i.state==="going"?`${it(i.lockAt)}. `:""}התוצאות למחרת ב-10:00.</span></div>`:p&&e.cycle!=="results"?`<div class="ylinfo">${G.cal}<span><b>המשחק נדחה ל${O(p)} ${I(p)} ב-${Y(p)}.</b>${a?" הניחושים נשמרו ואפשר לשנות אותם עד המועד החדש.":""}${i.qz?.movedTo&&i.lockAt?` החידון נשאר במועד המקורי: עד ${O(w(i.lockAt)-1)} ${I(w(i.lockAt)-1)} ב-23:59, ונספר כרגיל.`:""}</span></div>`:"",$="";if(a){let P={none:["עוד לא ניחשת",n&&a.lockAt?`ננעל ${Lt(a.lockAt)} ב-${Y(a.lockAt)}`:"","לנחש ›","p:predict"],partial:[`מילאת ${a.n} מתוך ${a.total}`,"נשמר לבד. אפשר להמשיך","להמשיך ›","p:predict"],full:[`ניחשת ${x(a.P.guess)}`,"אפשר לשנות עד שריקת הפתיחה","לשנות את הניחוש","p:predict",1],locked:["הניחושים ננעלו","הניקוד יופיע כשהתוצאה תאושר","מה הצהובים חשבו ›","p:reveal",1],cancelled:["המשחק בוטל","הניחושים למשחק הזה לא נספרים"],void:["המשחק לא נספר","אף אחד לא מקבל עליו נקודות"],missed:["הפעם לא ניחשת","קורה לכולם. המחזור הבא כבר בדרך"],results:[`${Tt(a.score?.total)} נקודות במשחק`,`מקום ${W(a.me)} בעונה ${et(a.me?.change)}`,"לסיכום המשחק ›","p:reveal"],soon:["הניחושים ייפתחו בקרוב",n?`מול ${x(n.opponent)}, ${O(n.kickoff)} ${Y(n.kickoff)}`:""],pause:["אין משחק בימים הקרובים","חוזרים יחד עם מכבי"]}[a.state]||[];$=`<div class="lgc"><div class="hd"><div class="li">${K.ball}</div><div><b>הניחוש הצהוב</b><span>8 שאלות על המשחק · מתחרים על המקום הראשון</span></div>${a.joined?'<button data-a="p:league">כניסה ›</button>':""}</div>
        ${a.joined?`<div class="st"><b>${P[0]}</b>${P[1]||""}</div>${P[2]?`<button class="btn ${P[4]?"ghost":""}" data-a="${P[3]}">${P[2]}</button>`:""}
        ${Ut([W(a.me),`מקום ${et(a.me?.change)}`],[Tt(a.me?.total),"נקודות בעונה"],[a.me?.last?Tt(a.me.last.total):"-","במשחק האחרון"])}`:'<div class="st">מנחשים לפני כל משחק: תוצאה, כובשים, מבשל ועוד. טבלה כללית וליגות חברים.</div><button class="btn" data-a="p:join">להצטרף לניחוש הצהוב ›</button>'}</div>`}let b={todo:["5 שאלות מחכות לך",`${i.lockAt?it(i.lockAt):""} · שעון לכל שאלה · ניסיון אחד`,"לחידון ›","q:ready"],going:["החידון באמצע",i.a?.waiting?"השאלה הבאה מחכה לך":"השעון של השאלה ממשיך לרוץ","חזרה לחידון ›","q:resume"],done:["החידון הושלם",e.cycle==="cancelled"?"המשחק בוטל, החידון נספר. התוצאות למחרת ב-10:00":"עכשיו מחכים למכבי. התוצאות אחרי המשחק"],missed:["החידון נסגר","נתראה בחידון הבא"],results:[`${i.res?.points}/${10} בחידון`,`מקום ${W(i.me)} בעונה ${et(i.me?.change)}`,"לתוצאות החידון ›","q:results"],none:["אין חידון במחזור הזה","נתראה בחידון הבא"],cancelled:["המשחק בוטל","אין חידון במחזור הזה"],soon:["החידון ייפתח בקרוב",""],pause:["אין חידון בימים הקרובים",""]}[i.state]||[],m=`<div class="lgc"><div class="hd"><div class="li q">${K.wreath}</div><div><b>מבחן המכביסטים</b><span>5 שאלות על מכבי והיריבה · 10 נקודות</span></div>${i.joined?'<button data-a="q:home">כניסה ›</button>':""}</div>${i.joined?"":Qt()}
      ${i.joined?`<div class="st"><b>${b[0]}</b>${b[1]||""}</div>${b[2]?`<button class="btn" data-a="${b[3]}">${b[2]}</button>`:""}
      ${Ut([W(i.me),`מקום ${et(i.me?.change)}`],[i.me?.total??"-","נקודות בעונה"],[i.me?.last?`${i.me.last.points}/${10}`:"-","בחידון האחרון"])}`:`<div class="st">חידון קצר לפני כל משחק. שאלות זהות לכולם, שעון, ניסיון אחד.</div>${z.approved===!1?'<button class="btn" disabled>להצטרף למבחן המכביסטים ›</button><p class="note">אפשר להצטרף מיד אחרי שהחשבון שלך יאושר</p>':'<button class="btn" data-a="q:join">להצטרף למבחן המכביסטים ›</button>'}`}</div>`,y=!a||i.joined&&!a.joined||(i.state==="todo"||i.state==="going")&&!["none","partial"].includes(a.state)?[m,$]:[$,m],U=`${c}${v}${y.join("")}<div class="links"><button data-a="sheet:how">איך זה עובד</button><button data-a="sheet:terms">תקנון מבחן המכביסטים</button></div>`;(!t||U!==ve)&&(ve=U,R.$("#scr").innerHTML=U),ft(),s&&(Vt=setInterval(()=>{let P=R.$("#ylcd");if(!P||!wt(R))return ft();P.innerHTML=he(s[0]),s[0]<=D()&&(g().then(()=>{H()}).catch(()=>{}),ft())},1e3))}let M={},_=t=>{k.$("#scr").innerHTML=t},ke=()=>q().m;M.home=()=>{let t=q(),e=t.q,n=f.me,a=e.state==="todo"?`<div class="card"><div class="h2">החידון מול ${x(t.m.opponent)}</div><p class="empty">${it(e.lockAt)}${Et(e.lockAt)?", היום שלפני המשחק":""}.</p><button class="btn" data-a="q:ready" style="margin-top:10px">לחידון ›</button></div>`:e.state==="going"?`<div class="card"><div class="h2">החידון באמצע</div><p class="empty">${e.a?.waiting?"השאלה הבאה מחכה לך. השעון שלה מתחיל רק כשלוחצים.":"השעון של השאלה הפתוחה ממשיך לרוץ גם כשיוצאים. השאלה הבאה תחכה לך."}</p><button class="btn" data-a="q:resume" style="margin-top:10px">חזרה לחידון ›</button></div>`:e.state==="done"?`<div class="card">${ct(G.check,"החידון הושלם","עכשיו מחכים למכבי. התוצאות אחרי המשחק, יחד עם הניחושים.")}</div>`:e.state==="results"?`<div class="card">${ct(G.check,`${e.res.points}/${10} מול ${x(t.m.opponent)}`,`${e.res.correct} תשובות נכונות`)}<button class="btn" data-a="q:results" style="margin-top:10px">לתוצאות ›</button></div>`:`<div class="card">${ct(G.cal,e.state==="missed"?"החידון נסגר":e.state==="none"||e.state==="cancelled"?"אין חידון במחזור הזה":"החידון הבא עוד לא נפתח","נתראה בחידון הבא")}</div>`,i=n?.month?`ב${kt(n.month)}`:"בחודש";_(`<div class="qhero"><div class="tag" style="display:inline-block">Yellow<br>League</div><h2>כמה אתם מכירים<br>את מכבי?</h2><p>5 שאלות על מכבי והיריבה הקרובה, לפני כל משחק.</p><div class="facts"><div><b>5</b><span>שאלות</span></div><div><b>10</b><span>נקודות</span></div><div><b>2</b><span>דקות</span></div><div><b>1</b><span>ניסיון</span></div></div></div>
      ${a}
      <div class="card"><div class="h2">הדירוג שלי<button data-a="q:table">לטבלאות</button></div>${n?Ut([W(n),`בעונה ${et(n.change)}`],[n.monthPos!=null?(n.monthShared?"=":"")+n.monthPos:"-",i],[n.total,"נקודות בעונה"]):'<p class="empty">הנקודות והמקום הראשונים שלך יופיעו אחרי החידון הראשון.</p>'}</div>
      ${pt()?`<button class="przb" data-a="q:contests" aria-label="לטבלת התחרות">${Ze()}</button>`:""}${ae()?`<button class="przb" data-a="q:season" aria-label="לטבלת העונה">${oe()}</button>`:""}<div class="lks"><button data-a="q:mine">החידונים שלי</button><button data-a="q:table">טבלאות</button><button data-a="q:contests">תחרויות</button><button data-a="sheet:terms">תקנון</button></div>`)};let S={nick:null,ok:!1,birth:"",parent:!1},nn=t=>{let[e,n,a]=String(t||"").split("-").map(Number);if(!a)return null;let i=new Date(D());return i.getFullYear()-e-((i.getMonth()+1)*100+i.getDate()<n*100+a?1:0)},an=t=>{let e=t.replace(/\D/g,""),[n,a,i]=[+e.slice(0,2),+e.slice(2,4),+e.slice(4,8)],s=new Date(i,a-1,n);return e.length===8&&s.getFullYear()===i&&s.getMonth()===a-1&&s.getDate()===n&&i>1900&&s<=new Date(D())?`${e.slice(4,8)}-${e.slice(2,4)}-${e.slice(0,2)}`:""},we=()=>z.birthDate||an(S.birth),$e=()=>nn(we()),ze=()=>f.nick||[z.firstName,z.lastName?z.lastName[0]+".":""].filter(Boolean).join(" ").slice(0,20),qe=()=>{let t=$e();return t===null||t>=18?"":t<13?`<div class="info"><span><b>מבחן המכביסטים הוא מגיל 13.</b> אפשר לשחק יחד עם הורה, דרך החשבון שלו.${z.birthDate?" התאריך אצלנו לא נכון? אפשר לתקן אותו בפרטים האישיים.":""}</span></div>`:z.parentOk?"":`<button class="ck ${S.parent?"on":""}" data-a="q:jpar" role="checkbox" aria-checked="${S.parent}"><i>${S.parent?"✓":""}</i><span>יש לי אישור מהורה להשתתף</span></button>`},$t=()=>{let t=k.$("#qn"),e=k.$("#qbd");t&&(S.nick=t.value),e&&(S.birth=e.value)};M.join=()=>{_(`<div class="qhero"><div class="tag" style="display:inline-block">Yellow<br>League</div><h2>ברוכים הבאים<br>למבחן המכביסטים</h2><p>בואו נראה כמה אתם באמת מכביסטים. 5 שאלות לפני כל משחק. צוברים נקודות לאורך העונה ומטפסים בטבלאות.${pt()?" יש תחרות עם פרסים.":""}</p></div>
      <div class="card"><div class="fld" style="margin-top:0"><label for="qn">השם שלך בטבלאות</label><input type="text" id="qn" value="${x(S.nick??ze())}" maxlength="20" autocomplete="off"><small>${f.nick?"אותו שם כמו בניחוש הצהוב, אפשר לבחור אחר.":"ככה תופיע בטבלאות של מבחן המכביסטים."}</small></div>
      ${z.birthDate?"":`<div class="fld"><label for="qbd">תאריך לידה</label><input type="text" id="qbd" value="${x(S.birth)}" placeholder="DD/MM/YYYY" inputmode="numeric" dir="ltr" maxlength="10" autocomplete="off" style="text-align:center"><small>נשמר בפרטים האישיים שלך, ולא מוצג לאחרים.</small></div>`}</div>
      <div id="qage">${qe()}</div>
      <div style="display:flex;align-items:center;gap:6px"><button class="ck ${S.ok?"on":""}" data-a="q:jok" role="checkbox" aria-checked="${S.ok}" style="width:auto"><i>${S.ok?"✓":""}</i><span>קראתי ואני מסכים לתקנון מבחן המכביסטים</span></button><button data-a="sheet:terms" style="text-decoration:underline;margin-top:12px;min-height:44px">לתקנון</button></div>
      <div class="err" id="err"></div>${z.approved===!1?'<button class="btn" disabled>להצטרף למבחן המכביסטים</button><p class="note">אפשר להצטרף מיד אחרי שהחשבון שלך יאושר</p>':'<button class="btn" data-a="q:dojoin">להצטרף למבחן המכביסטים</button>'}`)};function ut(t){let e=k.$("#err");if(!e)return Z(t,3e3);e.textContent=t,e.style.display="block"}async function Ae(){$t();let t=(S.nick??ze()).trim(),e=We(t);if(e)return ut("השם: "+e);let n=$e();if(n===null)return ut("צריך למלא תאריך לידה מלא, למשל 25/03/1990");if(n<13)return ut("מבחן המכביסטים הוא מגיל 13. אפשר לשחק יחד עם הורה, דרך החשבון שלו");let a=n<18&&!z.parentOk;if(a&&!S.parent)return ut("מגיל 13 עד 17 צריך אישור של הורה כדי להשתתף");if(!S.ok)return ut("צריך לאשר את התקנון כדי להצטרף");try{if(!z.birthDate){let s=we();await h.saveBirthDate(s),z.birthDate=s}await h.join({nickname:t,parentOk:a})}catch(s){return ut(s instanceof TypeError?Je:s.message)}f.profile=await h.profile().catch(()=>f.profile)||{nickname:t},Object.assign(S,{nick:null,ok:!1}),await g().catch(()=>{}),H();let i=q();Z("ברוך הבא למבחן המכביסטים",2400),E(i.q.state==="todo"?"ready":"home",{},!0)}M.ready=()=>{let t=q();if(t.q.state!=="todo")return E("home",{},!0);_(`<div class="qhero"><h2 style="margin-top:0">מוכנים?</h2><p>החידון מול ${x(t.m.opponent)}. ${it(t.q.lockAt)}.</p></div>
      <div class="card"><ul class="rules"><li><i>5</i><span><b>5 שאלות</b>, 2 נקודות לכל תשובה נכונה. בלי ניקוד חלקי.</span></li><li><i>⏱</i><span><b>שעון לכל שאלה</b> (13 עד 25 שניות).</span></li><li><i>1</i><span><b>ניסיון אחד.</b> אין חזרה לשאלה שעברה.</span></li><li><i>!</i><span><b>יציאה לא עוצרת את השעון של השאלה הפתוחה.</b> גם שיחה נכנסת או מעבר לאפליקציה אחרת. השאלה הבאה מחכה לך.</span></li><li><i>✓</i><span>בוחרים, ואז <b>מאשרים</b>. נגמר הזמן? נספרת הבחירה האחרונה שנקלטה.</span></li><li><i>⚑</i><span>התשובות והניקוד - <b>רק אחרי המשחק</b>, יחד עם תוצאות הניחושים.</span></li></ul></div>
      <button class="btn" data-a="q:start" style="margin-top:14px">יאללה, מתחילים</button><p class="note">אסור לחפש תשובות או להיעזר באחרים. כך כולם מתחרים באותם תנאים.</p>`)};let je=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;async function on(t){let e=document.createElement("div");e.className="cnt",k.r.append(e);for(let n of[3,2,1,0])e.innerHTML=`<div class="cnt-top"><div class="tag">Yellow<br>League</div><span>החידון מול ${x(t)}</span></div><div class="cnt-dial ${n?"":"go"}"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" class="bg"/><circle cx="60" cy="60" r="52" class="fg ${je()?"":"run"}"/></svg>${n?`<b>${n}</b>`:`<img src="${rt("wreath-navy.webp")}" alt="">`}</div><div class="cnt-facts"><span><b>5</b> שאלות</span><span><b>2</b> דקות</span><span><b>1</b> ניסיון</span></div><p class="cnt-tip ${n?"":"go"}">${["יאללה!","עוד לא... עוד לא... עוד לא...","עוד לא... עוד לא...","עוד לא..."][n]}</p>`,n&&navigator.vibrate?.(20),await new Promise(a=>setTimeout(a,n?800:550));return e}let Jt=!1;async function sn(){let t=q();if(Jt||!t.m)return;Jt=!0;let e=t.m.id,n=await on(t.m.opponent);try{let a=await h.start(e);n.remove(),zt(e,a,null,!0)}catch(a){n.remove(),Z(a instanceof TypeError?"אין חיבור. החידון לא התחיל, ואפשר לנסות שוב":a.message,3500),a.code==="closed"&&(await g().catch(()=>{}),H(),J())}finally{Jt=!1}}let o=null,Zt=null,Nt=null,Te=null,Ft=!1,Se=t=>Array.isArray(t)?[...t]:t,Kt=()=>o?.q?w(o.q.deadline)-1e3-D():0;function zt(t,e,n,a,i=!1){if(e.notStarted)return o=null,E("ready",{},!0);if(e.done)return o=null,f.att[t]={done:!0},nt("done_"+t,1),nt("qn_"+t,null),H(),E("done",{mid:t,answered:e.answered,away:i&&n!=null,missed:e.missed},!0);if(e.wait){Q(),o={mid:t,wait:e.wait},f.att[t]={done:!1,waiting:!0},nt("qn_"+t,e.wait.n),H(),j()?.id!=="q"?E("q",{},a||j()?.id==="ready"):M.q();return}let s=o&&o.mid===t&&o.q?.id!==e.q.id;!o||s||o.mid!==t?o={mid:t,val:e.q.last??null,dirty:!1}:!o.dirty&&!o.inflight&&(o.val=e.q.last??o.val),Object.assign(o,{q:e.q,busy:!1}),f.att[t]={done:!1},nt("qn_"+t,e.q.n),n&&e.q.n>n&&(o.note=`הזמן לשאלה ${n} נגמר${i?" בזמן שיצאת":""}. ממשיכים לשאלה ${e.q.n}.${i?" בחירה שנקלטה לפני שיצאת נספרת.":""}`),j()?.id!=="q"?E("q",{},a||j()?.id==="ready"):M.q()}M.q=()=>{let t=o?.q;if(k.$(".top .back").style.visibility=t?"hidden":"",k.$('[data-a="exit"]').style.visibility=t?"hidden":"",o?.wait){let i=o.wait;return _(`<div class="qbar"><div class="n"><b>שאלה ${i.n} מתוך ${i.of}</b></div></div>
        <div class="prog">${Array.from({length:i.of},(s,p)=>`<i class="${p+1<i.n?"f":""}"></i>`).join("")}</div>
        ${i.missed?`<div class="qnote" role="status">הזמן לשאלה ${i.missed} נגמר בזמן שיצאת. בחירה שנקלטה בזמן נספרת.</div>`:""}
        <div class="qwait"><b>שאלה ${i.n} מחכה לך</b><span>השעון שלה מתחיל רק כשלוחצים.</span></div>
        <button class="btn" data-a="q:go" ${o.going?"disabled":""}>לשאלה ${i.n} ›</button><div id="netq"></div>`)}if(!t)return _('<p class="empty" style="text-align:center;margin-top:30px">חוזרים לחידון...</p>');let e=o.val,n=(t.options||[]).map(i=>`<button class="opt ${e===i.id?"on":""}" aria-pressed="${e===i.id}" data-a="v:${i.id}">${x(i.t)}</button>`).join(""),a="";if(t.type==="mc"&&(a=`<div class="big4">${n}</div>`),t.type==="image"&&(a=`<button class="qimg" data-a="zoom" aria-label="הגדלת התמונה">${bt(t.image,o.mid)}</button><div class="big4">${n}</div>`),t.type==="year"&&(a=`<div class="yr"><input id="qin" type="text" inputmode="numeric" maxlength="4" dir="ltr" placeholder="שנה" value="${e??""}" autocomplete="off" aria-label="שנה"></div><p class="qhint">שנה בין ${t.range[0]} ל-${t.range[1]}</p>`),(t.type==="typed"||t.type==="hints")&&(a=`${(t.clues||[]).map(i=>`<div class="clue">${x(i)}</div>`).join("")}<input class="tin" id="qin" type="text" placeholder="מקלידים שם" value="${x(e??"")}" maxlength="60" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="התשובה"><p class="note">בלי השלמה אוטומטית. מספיק שם משפחה, אם הוא חד-משמעי.</p>`),t.type==="score"){let[i,s]=e||["-","-"],p=(r,c)=>`<div class="stp"><button data-a="sc:${r}:1" aria-label="עוד שער" ${c!=="-"&&c>=15?'aria-disabled="true"':""}>+</button><button data-a="sc:${r}:-1" aria-label="פחות שער" ${c==="-"||!c?'aria-disabled="true"':""}>−</button></div>`;a=`<div class="jers" style="direction:rtl"><div class="jer">${Ve("#FFD400",i)}<div class="nm">מכבי</div>${p(0,i)}</div><div class="colon">:</div><div class="jer">${Ve("#1E4FB8",s)}<div class="nm">היריבה</div>${p(1,s)}</div></div>`}if(t.type==="order"){let i=e||[];a=`<p class="qs">לוחצים לפי הסדר: הראשון קודם. לחיצה שנייה מבטלת.</p><div class="ord">${t.items.map(s=>{let p=i.indexOf(s.id);return`<button class="${p>=0?"on":""}" data-a="or:${s.id}"><i>${p>=0?p+1:""}</i><span>${x(s.t)}</span></button>`}).join("")}</div>`}_(`<div class="qbar"><div class="n"><b>שאלה ${t.n} מתוך ${t.of}</b><span id="tot"></span></div><div class="ring" id="ring"><svg viewBox="0 0 64 64"><circle class="bg" cx="32" cy="32" r="27"/><circle class="fg" cx="32" cy="32" r="27" stroke-dasharray="169.6" stroke-dashoffset="0"/></svg><b id="sec"></b></div></div>
      <div class="prog">${Array.from({length:t.of},(i,s)=>`<i class="${s+1<t.n?"f":s+1===t.n?"c":""}"></i>`).join("")}</div>
      ${o.note?`<div class="qnote" role="status">${x(o.note)}</div>`:""}<div class="qtext">${x(t.text)}</div>${a}
      <div class="cfw"><button class="btn conf2" data-a="q:confirm">אישור תשובה</button></div><div id="netq"></div>`),Xt(),rn()};let Xt=()=>{let t=k.$('[data-a="q:confirm"]');if(!t||!o)return;let e=jt(o.q,o.val)&&!o.busy;t.disabled=!e,t.style.opacity=e?"":".45"},De=null;function rn(){Q(),De!==o?.q.id&&(Ft=!1,De=o?.q.id),Zt=setInterval(Ie,200),Ie()}function Q(){clearInterval(Zt),Zt=null}function Ie(){if(!o||j()?.id!=="q"||!o.q)return Q();let t=Kt(),e=Math.max(0,Math.ceil(t/1e3)),n=k.$(".ring .fg");if(!n)return;n.style.strokeDashoffset=String(169.6*(1-Math.max(0,Math.min(1,t/(o.q.time*1e3))))),k.$("#sec").textContent=e;let a=e<=3;a!==Ft&&(Ft=a,k.$("#ring").classList.toggle("hot",a),a&&navigator.vibrate?.(40)),t<=1500&&o.dirty&&!o.inflight&&X(),t<=0&&!o.busy&&(Q(),Me(!1))}function _t(t){Xt(),!(!o||!jt(o.q,o.val))&&(o.dirty=!0,clearTimeout(Nt),t||Kt()<2e3?X():Nt=setTimeout(X,300))}async function X(){if(clearTimeout(Nt),!o?.dirty)return;if(o.inflight){o.again=!0;return}let t=o,e=t.q,n=Se(t.val),a=h.nextSeq(e.seq||0);t.dirty=!1,t.inflight=!0;try{let i=await h.select(t.mid,e.id,n,a);if(o!==t||o.q.id!==e.id)return;if(i.ok===!1){(i.why==="not_current"||i.why==="late")&&(i.done||i.q||i.wait)&&zt(t.mid,i,e.n);return}i.seq&&(e.seq=i.seq),at("")}catch(i){if(o!==t)return;i instanceof TypeError||i.code==="busy"?(t.dirty=!0,at("אין חיבור: הבחירה עוד לא נקלטה. השעון ממשיך לרוץ."),clearTimeout(Te),Te=setTimeout(()=>{o===t&&Kt()>0&&X()},1500)):i.code!=="bad_value"&&at(x(i.message))}finally{t.inflight=!1,t.again&&o===t&&(t.again=!1,X())}}function at(t){let e=k.$("#netq");e&&(e.innerHTML=t?`<div class="netbad">${t}</div>`:"")}async function Me(t){if(!o?.q||o.busy)return;let e=o,n=e.q;e.busy=!0,Q(),clearTimeout(Nt),Xt();let a=(t||e.dirty)&&jt(n,e.val)?Se(e.val):void 0;try{let i=await h.next(e.mid,n.id,a,a!==void 0?h.nextSeq(n.seq||0):void 0);o===e&&(e.dirty=!1,zt(e.mid,i,null))}catch(i){if(o!==e)return;e.busy=!1,i instanceof TypeError||i.code==="busy"?(at("אין חיבור. התשובות שכבר נקלטו שמורות. כשהחיבור יחזור ממשיכים מהשאלה הנוכחית, אם הזמן שלה עוד לא עבר."),Le()):(Z(i.message,3e3),At())}}let qt=null;function Le(){clearInterval(qt),qt=setInterval(()=>{if(!o||j()?.id!=="q")return clearInterval(qt);navigator.onLine!==!1&&(clearInterval(qt),At())},2e3)}async function At(t){if(t||(t=o?.mid||ke()?.id),!t)return;let e=(o?.mid===t?o.q?.n:null)??vt("qn_"+t);try{let n=await h.resume(t);zt(t,n,e,!1,!0),at("")}catch(n){n instanceof TypeError?j()?.id==="q"?(at("אין חיבור. ננסה שוב לבד כשהחיבור יחזור."),Le()):Z(Je,2600):Z(n.message,3e3)}}function Ee(){o?.dirty&&X(),Q(),clearInterval(qt)}async function ln(){let t=o;if(!(!t?.wait||t.going)){t.going=!0,M.q();try{let e=await h.go(t.mid);o===t&&zt(t.mid,e,null)}catch(e){if(o!==t)return;t.going=!1,M.q(),at(e instanceof TypeError||e.code==="busy"?"אין חיבור. אפשר ללחוץ שוב כשהחיבור יחזור.":x(e.message))}}}M.done=({mid:t,answered:e=0,away:n=!1,missed:a=null})=>{let i=q(),s=5,p=s-e,r=i.p?.joined&&["none","partial"].includes(i.p.state);_(`${n?`<div class="qnote" role="status">${a?`הזמן לשאלה ${a} נגמר בזמן שיצאת`:"החידון ננעל בזמן שיצאת"}. התשובות שנקלטו בזמן נספרות.</div>`:""}<div class="qend"><img src="${lt("welcome")}" alt=""><h2>עשית את שלך!</h2><p>החידון הושלם. עכשיו מחכים למכבי.</p><div class="okline">${G.check}${e} מתוך ${s} תשובות נקלטו בשרת</div>${p>0?`<p class="empty" style="margin-top:8px">${p===1?"שאלה אחת נשארה":`${p} שאלות נשארו`} בלי תשובה: הזמן נגמר לפני שנקלטה תשובה.</p>`:""}
      <p class="empty" style="margin-top:14px">הניקוד והתשובות הנכונות יפורסמו אחרי המשחק, יחד עם תוצאות הניחושים.</p></div>
      ${r&&i.m?.id===t?`<button class="btn" data-a="p:predict" style="margin-top:16px">ועכשיו - הניחוש מול ${x(i.m.opponent)} ›</button>`:""}<button class="btn ghost" data-a="hub" style="margin-top:10px">חזרה ל-Yellow League</button>`)},M.results=async({mid:t})=>{t||(t=ke()?.id),_('<p class="empty" style="text-align:center;margin-top:30px">טוען...</p>');let e=f.quizzes.find(m=>m.matchId===t)||f.pub?.find(m=>m.matchId===t)||{opponent:""},[n,a,i]=await Promise.all([h.result(t),h.reveal(t),h.crowd(t)]);if(j()?.id!=="results")return;if(!a)return _(`<div class="card">${ct(G.cal,"התוצאות עוד לא פורסמו","הן יתפרסמו אחרי המשחק, יחד עם תוצאות הניחושים.")}</div>`);f.res[t]=n||null;let s=f.me,p=i?.pct||{},c=(n?n.rows:a.map(m=>({id:m.id,given:null,ok:!1,voided:m.voided,ms:null,pts:m.voided?2:0,none:!0}))).map(m=>{let y=a.find(te=>te.id===m.id);if(!y)return"";let U=m.voided||y.voided,P=Re(y,m.given);return`<details class="qa"><summary><span class="mk ${U?"vd":m.ok?"ok":""}">${U?"+":m.ok?"✓":"0"}</span><div>${x(y.text)}${U?'<br><small style="font-weight:600;color:var(--ink2)">השאלה נפסלה</small>':""}</div>${n?`<em>${m.pts}</em>`:""}</summary><div class="qd">${U?'<span class="vdn">השאלה נפסלה. כל מי שהתחיל את החידון מקבל עליה 2 נקודות.</span>':""}${n?`ענית: <b>${P??"לא ענית"}</b><br>`:""}התשובה הנכונה: <b>${Qe(y)}</b>${y.type==="image"&&(y.revealImage||y.image)?bt(y.revealImage||y.image,t,"rimg",!0):""}${y.explain?`<br>${x(y.explain)}`:""}${p[m.id]!=null&&!U?`<br>${p[m.id]}% ענו נכון`:""}${m.ok&&m.ms!=null?` · ענית ב-${(m.ms/1e3).toFixed(1)} שניות`:""}</div></details>`}).join("");if(!n)return _(`<div class="card">${ct(G.cal,"לא השתתפת בחידון הזה","אלה היו השאלות והתשובות. נתראה בחידון הבא.")}</div><div class="card"><div class="h2">השאלות והתשובות</div>${c}</div><button class="btn ghost" data-a="q:table" style="margin-top:12px">לטבלאות</button>`);let v=n.points>=8,$=s?.change>0||i?.avg!=null&&n.points>i.avg,b=s?.month?`ב${kt(s.month)}`:"בחודש";_(`<div class="card rev"><div class="res10"><div><div class="lbl">החידון מול ${x(e.opponent)}</div><div class="big" dir="ltr">${n.points}<small>/${10}</small></div><div class="lbl">${n.correct} תשובות נכונות מתוך 5</div><p style="font-weight:800;margin-top:6px">${v?"רואים שאתה חי את מכבי":"במחזור הבא חוזרים חזקים"}</p></div><img src="${lt(v||$?"celebrate":"encourage")}" alt=""></div>
      <div class="rk3"><div><b>${n.roundShared?"=":""}${n.roundPos??"-"}</b><span>במחזור, מתוך ${n.roundN??"-"}</span></div><div><b>${W(s)} ${et(s?.change)}</b><span>בעונה</span></div><div><b>${s?.monthPos!=null?(s.monthShared?"=":"")+s.monthPos:"-"}</b><span>${b}</span></div></div></div>
      <div class="card"><div class="h2">שאלה אחרי שאלה</div>${c}</div>
      <div class="two"><button class="btn ghost" data-a="q:share:${x(t)}">שיתוף התוצאה</button><button class="btn ghost" data-a="q:table">לטבלאות</button></div><p class="note">בשיתוף: ניקוד ומקום. בלי התשובות.</p>`),(v||$)&&cn()};let Pe=(t,e)=>`<div class="trq ${e?"me":""}"><i class="rk ${t.pos<=3?"g":""}" style="font-style:normal">${W(t)}</i><span><bdi>${x(t.nickname||"אוהד")}</bdi>${e?" (אני)":""}</span><b>${t.total}</b></div>`,Ct=(t,e,n)=>{let a=(t||[]).slice(0,100),i=a.some(s=>s.uid===V);return a.length?a.map(s=>Pe(s,s.uid===V)).join("")+(!i&&e?.pos?`<div class="dots">⋯</div>${Pe({...e,nickname:f.profile?.nickname},!0)}`:""):`<div class="card"><p class="empty">${n}</p></div>`};M.table=async({t="round",c:e}={})=>{let n=f.me,a=n?.month||L(D()).slice(0,7),i=n?.matchId||f.quizzes.filter(r=>r.status==="published").pop()?.matchId,s=`<div class="tabs2 four">${[["round","מחזור"],["month",kt(a)],["season","עונה"],["contests","תחרויות"]].map(([r,c])=>`<button class="${t===r?"on":""}" data-a="q:tab:${r}">${c}</button>`).join("")}</div>`;_(`${s}<p class="empty" style="text-align:center;margin-top:20px">טוען...</p>`);let p="";if(t==="round"){let[r,c]=i?await Promise.all([h.roundTable(i),h.result(i)]):[null,null],v=f.quizzes.find($=>$.matchId===i);p=`${r&&v?`<p class="lbl" style="margin-bottom:8px">החידון מול ${x(v.opponent)} · ${r.n} משתתפים</p>`:""}${Ct(r?.top,c&&{pos:c.roundPos,shared:c.roundShared,total:c.points},"הטבלה של המחזור תופיע אחרי פרסום החידון.")}`}else if(t==="month"){let r=await h.monthTable(F,a);p=`${Ct(r?.top,n?.month===a&&{pos:n.monthPos,shared:n.monthShared,total:n.monthTotal},"הטבלה החודשית תתמלא אחרי החידון הראשון בחודש.")}<p class="note">טבלה חודשית קבועה. כל חודש מתחיל מאפס.</p>`}else if(t==="season"){let r=await h.seasonTable(F);p=oe()+Ct(r?.top,n,"הטבלה תתמלא אחרי החידון הראשון.")}else{let r=f.contests;if(!r.length)p='<div class="card"><p class="empty">כרגע אין תחרות. כשתיפתח תחרות, התאריכים והתנאים יתפרסמו כאן מראש.</p></div>';else{let c=r.find(b=>b.id===e)||r.find(b=>b.from<=L(D())&&b.to>=L(D()))||r[r.length-1],v=await h.contestTable(c.id),$=(n?.contests||[]).find(b=>b.id===c.id);p=r.map(b=>`<button class="ctl ${b.id===c.id?"on":""}" data-a="q:ct:${x(b.id)}"><b>${x(b.name)}</b><span>${Ht(b)}</span>${b.prize?`<em>תחרות עם פרסים · ${x(b.prize)}</em>`:""}</button>`).join("")+`<div class="h2" style="margin:14px 0 8px">${x(c.name)}</div>${Ct(v?.top,$,c.from>L(D())?`התחרות מתחילה ב-${dt(c.from)}.`:"הטבלה תתמלא אחרי החידון הראשון בתחרות.")}`}}j()?.id==="table"&&_(`${s}${p}<p class="note">100 המובילים. השורה שלך מסומנת, ואם אינך ביניהם - היא למטה. בשוויון: יותר חידונים מושלמים (10 מתוך 10), ואז זמן כולל קצר יותר בתשובות הנכונות. אין הגרלה.</p>`)},M.contests=()=>E("table",{t:"contests"},!0),M.mine=async()=>{_('<p class="empty" style="text-align:center;margin-top:30px">טוען...</p>');let t=f.pub=(await h.published(F)).slice(0,12),e=await Promise.all(t.map(n=>h.result(n.matchId)));j()?.id==="mine"&&_(t.length?t.map((n,a)=>`<button class="trq" style="width:100%" data-a="q:res:${x(n.matchId)}"><span>מול ${x(n.opponent)} · ${I(n.kickoff)}</span><b>${e[a]?`${e[a].points}/${10}`:"-"}</b></button>`).join("")+'<p class="note">אין משחק חוזר על חידון שעבר. אפשר לראות את התשובות וההסברים אחרי הפרסום.</p>':'<div class="card"><p class="empty">עוד לא פורסם חידון.</p></div>')};let dn=t=>x(t).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").split(/\r?\n\s*\r?\n/).map(e=>e.trim()).filter(e=>e&&e!=="---"&&!e.startsWith("&gt;")).map(e=>e.startsWith("## ")?`<h2>${e.slice(3)}</h2>`:e.startsWith("# ")?`<h1>${e.slice(2)}</h1>`:e.startsWith("- ")?`<ul>${e.split(`
`).map(n=>`<li>${n.replace(/^- /,"")}</li>`).join("")}</ul>`:`<p>${e}</p>`).join("");function pn(t){let e=wt(k)?k:R,n={how:`<b>שני אתגרים נפרדים, חוויה אחת</b><p class="empty" style="margin-top:6px;line-height:1.55">${C?"הניחוש הצהוב: 8 שאלות על המשחק הקרוב. אפשר לשנות עד שריקת הפתיחה. עד 10 נקודות במשחק, ובונוס כשמעטים צדקו. טבלה וליגות חברים. בלי פרסים.<br><br>":""}מבחן המכביסטים: 5 שאלות על מכבי והיריבה. נסגרת בחצות, לפני יום המשחק. 10 נקודות, ניסיון אחד. טבלה לכל מחזור, טבלה חודשית וטבלת עונה. כשנפתחת תחרות עם פרסים, התנאים מתפרסמים מראש.<br><br>${C?"הניקוד והטבלאות נפרדים לגמרי. התוצאות של שתיהן מתפרסמות אחרי המשחק.":"התוצאות מתפרסמות אחרי המשחק."}</p>`,terms:'<div class="terms" id="terms"><p class="load">טוען את התקנון...</p></div>'}[t],a=document.createElement("div");a.innerHTML=`<div class="ov on vis" style="z-index:5300;display:flex;opacity:1"><div class="sheet" style="transform:none" role="dialog" aria-modal="true"><div class="grab"></div>${n}<button class="btn" data-x="1" style="margin-top:14px">סגירה</button></div></div>`,e.r.querySelector(".w").append(a),a.addEventListener("click",i=>{(i.target.closest("[data-x]")||i.target.classList.contains("ov"))&&a.remove()}),t==="terms"&&fetch(mt).then(i=>i.ok?i.text():Promise.reject(i.status)).then(i=>{let s=a.querySelector("#terms");s&&(s.innerHTML=dn(i))}).catch(()=>{let i=a.querySelector("#terms");i&&(i.innerHTML="<p>התקנון לא נטען. אפשר לנסות שוב.</p>")})}let Ne;function Z(t,e=2200){let a=(wt(k)?k:wt(R)?R:k).$("#toast");a.textContent=t,a.classList.add("on"),clearTimeout(Ne),Ne=setTimeout(()=>a.classList.remove("on"),e)}function cn(){if(je())return;let t=document.createElement("div");t.className="conf",t.style.zIndex=5200,t.innerHTML=Array.from({length:40},(e,n)=>`<i style="left:${Math.random()*100}%;background:${["#FFD400","#0A2A66","#1E4FB8","#fff"][n%4]};animation-delay:${Math.random()*.4}s"></i>`).join(""),k.r.querySelector(".w").append(t),setTimeout(()=>t.remove(),1800)}async function gn(t){let e=f.res[t],n=f.quizzes.find(i=>i.matchId===t);if(!e)return;let a=`${e.points}/${10} במבחן המכביסטים של Yellow League${n?`, החידון מול ${n.opponent}`:""}. מקום ${e.roundShared?"=":""}${e.roundPos} במחזור מתוך ${e.roundN}.`;try{navigator.share?await navigator.share({text:a}):(await navigator.clipboard.writeText(a),Z("הועתק"))}catch(i){i.name!=="AbortError"&&Z(a,4e3)}}async function fn(t){if(!C)return;let e=q();o&&Ee(),o=null;let n=A.findIndex(a=>a.l==="hub");if(await Gt(n>=0?n+1:0),n<0&&(A=[],J()),t==="predict")return C.go("predict");if(t==="join")return C.go("join");if(t==="league")return C.go("league");if(t==="reveal")return C.go("reveal",{id:e.m?.id})}let _e={hub:()=>tn(),back:()=>history.back(),exit:()=>{o&&j()?.id==="q"||Gt(0)},"q:retry":()=>J(),"q:join":()=>E(f.profile?"home":"join"),"q:home":()=>E("home"),"q:ready":()=>E(f.profile?"ready":"join"),"q:resume":()=>{let t=q();return o=null,E("q"),At(t.m?.id)},"q:start":()=>sn(),"q:results":()=>E("results",{mid:q().m?.id}),"q:res":t=>E("results",{mid:t}),"q:table":()=>E("table",{t:"round"}),"q:mine":()=>E("mine"),"q:contests":()=>E("table",{t:"contests"}),"q:season":()=>E("table",{t:"season"}),"q:tab":t=>{j().p={t},J()},"q:ct":t=>{j().p={t:"contests",c:t},J()},"q:share":t=>gn(t),"q:jok":()=>{$t(),S.ok=!S.ok,M.join()},"q:jpar":()=>{$t(),S.parent=!S.parent,M.join()},"q:dojoin":()=>Ae(),"q:go":()=>ln(),"q:confirm":()=>{if(o&&jt(o.q,o.val))return Me(!0)},sheet:t=>pn(t),zoom:()=>{let t=document.createElement("div");t.className="ov on",t.style.cssText="z-index:5400;display:grid;place-items:center;padding:20px;opacity:1",t.innerHTML=`<div class="zoomimg">${bt(o?.q.image,o?.mid)}</div>`,k.r.querySelector(".w").append(t),t.addEventListener("click",()=>t.remove())},v:t=>{!o||o.busy||(o.val=Number(t),k.r.querySelectorAll('.opt[data-a^="v:"]').forEach(e=>{let n=e.dataset.a===`v:${o.val}`;e.classList.toggle("on",n),e.setAttribute("aria-pressed",n)}),_t(!0))},sc:(t,e)=>{if(!o||o.busy)return;t=+t,e=+e;let n=Array.isArray(o.val)?[...o.val]:["-","-"],a=n[t]==="-"?e>0?-1:0:n[t];n[t]=Math.max(0,Math.min(15,a+e)),n[1-t]==="-"&&(n[1-t]=0),o.val=n,M.q(),_t(!0)},or:t=>{if(!o||o.busy)return;let e=[...o.val||[]],n=e.indexOf(t);n>=0?e.splice(n):e.push(t),o.val=e,M.q(),_t(!0)}};async function Ce(t){let e=t.target.closest("[data-a]");if(!e||e.dataset.busy||e.disabled)return;let n=e.dataset.a;if(n.startsWith("p:"))return fn(n.slice(2));let[a,...i]=n.startsWith("q:")?(()=>{let c=n.split(":");return[`q:${c[1]}`,...c.slice(2)]})():n.split(":"),s=_e[a];if(!s)return;let p=s(...i);if(!p?.then)return;e.dataset.busy="1";let r=setTimeout(()=>{e.style.opacity=".5"},150);try{await p}catch(c){console.error("yl action",a,c),Z("משהו השתבש. אפשר לנסות שוב",3e3)}finally{clearTimeout(r),delete e.dataset.busy,e.style.opacity=""}}Wt.r.addEventListener("click",Ce);function un(t){let e=t.target.id;if(e==="qn"&&$t(),e==="qbd"){let n=t.target.value.replace(/\D/g,"").slice(0,8);t.target.value=[n.slice(0,2),n.slice(2,4),n.slice(4)].filter(Boolean).join("/"),$t(),k.$("#qage").innerHTML=qe();let a=k.$("#err");a&&(a.style.display="none")}if(e==="qin"&&o){if(o.q.type==="year"){let n=t.target.value.replace(/\D/g,"").slice(0,4);t.target.value=n,o.val=n?Number(n):null}else o.val=t.target.value;_t(!1)}}function xn(t){t.key==="Enter"&&(t.target.id==="qin"&&(t.preventDefault(),_e["q:confirm"]()),(t.target.id==="qn"||t.target.id==="qbd")&&(t.preventDefault(),Ae()))}let Oe=()=>{if(document.hidden){o?.dirty&&X();return}if(o&&j()?.id==="q"){At();return}Date.now()-l>6e4&&g().then(()=>{H(),j()?.id==="home"&&J()}).catch(()=>{})},Ot=()=>{o&&j()?.id==="q"&&navigator.onLine!==!1&&(At(),o?.dirty&&X()),H()};document.addEventListener("visibilitychange",Oe),window.addEventListener("online",Ot),window.addEventListener("offline",Ot);let mn=setInterval(()=>{document.hidden||H()},3e4);return{ready:g().then(()=>(H(),null)).catch(t=>(console.error("yl load",t),t)),redraw:()=>H(),refresh:async()=>{await g(),H()},destroy(){Mt=!0,Q(),ft(),clearInterval(mn),window.removeEventListener("popstate",be),document.removeEventListener("visibilitychange",Oe),window.removeEventListener("online",Ot),window.removeEventListener("offline",Ot),Wt.h.remove(),R.h.remove(),k.h.remove(),document.documentElement.style.overflow=""}}}export{En as mountYellowLeague};
