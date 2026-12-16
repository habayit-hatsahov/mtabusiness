// נבנה מ-predictions/src/client/yellow-league.mjs (node predictions/build.mjs) - לא לערוך כאן
var Oe=`*{box-sizing:border-box;min-width:0;margin:0;padding:0}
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
`;var Ye=`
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
.conf2{margin-top:16px;position:sticky;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2;box-shadow:0 6px 18px rgba(14,42,94,.18)}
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
`;var yn="quiz-v1";function Be(d,f,T,{api:V,now:q=()=>Date.now()}={}){let C=r=>r==null?null:typeof r=="string"?Date.parse(r):r.toMillis?r.toMillis():+r,St=r=>/permission|PERMISSION_DENIED/i.test(String(r&&(r.code||r.message))),N=async(...r)=>{try{let u=await d.getDoc(d.doc(f,...r));return u.exists()?{id:u.id,...u.data()}:null}catch(u){if(St(u))return null;throw u}},ut=async r=>{try{return(await d.getDocs(r)).docs.map(u=>({id:u.id,...u.data()}))}catch(u){if(St(u))return[];throw u}},xt=(r,u=null)=>{try{return typeof r=="string"?JSON.parse(r):r??u}catch{return u}},Dt=0,st=()=>q()+Dt,b=r=>{if(r?.serverNow){let u=Date.parse(r.serverNow)-q();isNaN(u)||(Dt=u)}return r},w=()=>N("settings","quiz"),F=async()=>!!await N("predTesters",T),Yt=()=>N("quizProfiles",T),mt=async()=>(await N("gameProfiles",T))?.nickname||null,Bt=r=>N("predMatches",r);async function rt(r,u=21){let z=d.query(d.collection(f,"quizzes"),d.where("kickoff",">=",new Date(q()-u*864e5)));return(await ut(z)).filter(O=>O.seasonId===r).sort((O,Et)=>C(O.lockAt)-C(Et.lockAt))}async function lt(r){let u=d.query(d.collection(f,"quizzes"),d.where("seasonId","==",r),d.where("status","==","published"));return(await ut(u)).sort((z,O)=>C(O.lockAt)-C(z.lockAt))}let K=async r=>(await ut(d.query(d.collection(f,"quizContests"),d.where("seasonId","==",r)))).sort((u,z)=>u.from<z.from?-1:1),g=r=>N("quizMe",`${r}_${T}`);async function It(r){let u=await N("quizResults",`${r}_${T}`);return u&&{...u,rows:xt(u.rows,[])}}async function ht(r){let u=await N("quizReveal",r);return u?xt(u.questions,null):null}async function bt(r){let u=await N("quizCrowd",r);return u?{...u,pct:xt(u.pct,{})}:null}let nt=r=>N("quizRoundTables",r),D=r=>N("quizStandings",r),vt=(r,u)=>N("quizStandings",`${r}_${u}`),Y=r=>N("quizContestTables",r);async function B(r){await d.updateDoc(d.doc(f,"members",T),{birthDate:r})}let I=async r=>b(await V(r)),L=r=>I({action:"state",...r?{matchId:r}:{}}),yt=({nickname:r,parentOk:u})=>I({action:"join",nickname:r,terms:yn,parentOk:u===!0}),Mt=r=>I({action:"start",matchId:r}),Lt=r=>I({action:"resume",matchId:r}),it=r=>I({action:"go",matchId:r}),dt=0;return{ms:C,serverNow:st,sync:b,nextSeq:(r=0)=>dt=Math.max(dt+1,Math.floor(st()),r+1),settings:w,isTester:F,profile:Yt,gameNick:mt,match:Bt,near:rt,published:lt,contests:K,me:g,result:It,reveal:ht,crowd:bt,roundTable:nt,seasonTable:D,monthTable:vt,contestTable:Y,saveBirthDate:B,state:L,join:yt,start:Mt,resume:Lt,go:it,select:(r,u,z,O)=>I({action:"select",matchId:r,qid:u,value:z,seq:O}),next:(r,u,z,O)=>I({action:"next",matchId:r,qid:u,...z!==void 0?{value:z,seq:O}:{}})}}function At(d,f){if(f==null)return!1;switch(d.type){case"mc":case"image":return Number.isInteger(f);case"year":return Number.isInteger(f)&&f>=d.range[0]&&f<=d.range[1];case"score":return Array.isArray(f)&&f.length===2&&f.every(T=>Number.isInteger(T)&&T>=0&&T<=15);case"typed":case"hints":return typeof f=="string"&&f.trim().length>0&&f.length<=60;case"order":return Array.isArray(f)&&f.length===d.items.length;default:return!1}}var ot=d=>String(d??"").replace(/[&<>"']/g,f=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[f]);function He(d,f){if(f==null||f==="")return null;switch(d.type){case"mc":case"image":return ot(d.options[f]);case"score":return`<bdi dir="ltr">${f[0]}:${f[1]}</bdi>`;case"order":return f.map((T,V)=>`${V+1}. ${ot(d.items.find(q=>q.id===T)?.t)}`).join(" · ");default:return ot(f)}}function Re(d){switch(d.type){case"mc":case"image":return ot(d.options[d.answer]);case"score":return`<bdi dir="ltr">${d.answer[0]}:${d.answer[1]}</bdi>`;case"order":return d.items.map((f,T)=>`${T+1}. ${ot(f.t)}`).join(" · ");case"typed":case"hints":return ot(d.accept[0]);default:return ot(d.answer)}}var kn=["זונה","שרמוטה","כוס","מניאק","בן זונה","fuck","shit","nazi","נאצי","admin","מנהל","yellowzone","הבית הצהוב"];function Qe(d){return String(d||"").trim().toLowerCase().replace(/[ךםןףץ]/g,f=>({ך:"כ",ם:"מ",ן:"נ",ף:"פ",ץ:"צ"})[f]).replace(/[^0-9a-zא-ת _]/g,"").replace(/[\s_]+/g,"_").replace(/^_|_$/g,"")}function Ue(d){let f=String(d||"").trim(),T=Qe(f);if(f.length<2)return"לפחות 2 תווים";if(f.length>20)return"עד 20 תווים";if(T.length<2)return"צריך לפחות 2 אותיות או ספרות";if(/[^0-9A-Za-zא-ת _.\-'"]/.test(f))return"רק אותיות, ספרות, רווח, נקודה, מקף";let V=T.replace(/_/g,"");return kn.some(q=>V.includes(Qe(q).replace(/_/g,"")))?"השם הזה לא אפשרי":null}var We="Asia/Jerusalem",x=d=>String(d??"").replace(/[&<>"']/g,f=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[f]),jt=d=>d==null?"-":String(Math.round(d)/10),W=d=>d?.pos==null?"-":(d.shared?"=":"")+d.pos,et=d=>d>0?`<em class="up" style="font-style:normal">▲${d}</em>`:d<0?`<em class="dn" style="font-style:normal">▼${-d}</em>`:"",Tt=(d,f='stroke-width="2.2"')=>`<svg viewBox="0 0 24 24" fill="none" stroke="#0A2A66" ${f} aria-hidden="true">${d}</svg>`,G={lock:'<svg viewBox="0 0 24 24" fill="#0A2A66" aria-hidden="true"><rect x="4" y="10" width="16" height="12" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="#0A2A66" stroke-width="2.4"/></svg>',check:Tt('<path d="m5 12 5 5 9-10"/>','stroke-width="3"'),cal:Tt('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>'),pin:'<svg viewBox="0 0 24 24" fill="none" stroke="#FFD400" stroke-width="2.4" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',home:Tt('<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/>'),info:Tt('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>'),off:Tt('<path d="M2 9a15 15 0 0 1 20 0M5 13a10 10 0 0 1 14 0M9 17a4 4 0 0 1 6 0"/><path d="M3 3l18 18"/>')},ne='<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M12 6h16v8a8 8 0 0 1-16 0z" fill="#fff" stroke="#0A2A66" stroke-width="2"/><path d="M12 9H7a5 5 0 0 0 5 7M28 9h5a5 5 0 0 1-5 7" fill="none" stroke="#0A2A66" stroke-width="2"/><path d="M20 22v6M14 34h12l-2-6h-8z" fill="#0A2A66"/></svg>',Ge=(d,f)=>`<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M32 10 44 6q6 8 12 0l12 4 22 16-10 16-10-6v56H30V36l-10 6L10 26z" fill="${d}" stroke="#0A2A66" stroke-width="3" stroke-linejoin="round"/><text x="50" y="50" dominant-baseline="central" text-anchor="middle" font-size="36" font-weight="900" fill="${d==="#FFD400"?"#0A2A66":"#fff"}" font-family="Rubik,Arial">${f}</text></svg>`,$n={home:"מבחן המכביסטים",join:"הצטרפות למבחן המכביסטים",ready:"לפני החידון",q:"מבחן המכביסטים",done:"החידון הושלם",results:"תוצאות החידון",table:"הטבלאות",mine:"החידונים שלי",contests:"תחרויות"},Ve="אין חיבור. אפשר לנסות שוב";function Ln({card:d,F:f,db:T,uid:V,member:q={},pred:C=null,api:St,settings:N,assets:ut="/predictions/",termsUrl:xt="/predictions/quiz-terms.md",now:Dt=()=>Date.now(),hosts:st=[]}){let b=Be(f,T,V,{api:St,now:Dt}),w=b.ms,F=N.seasonId,Yt=(t,e)=>{let n=/^qimg:([0-9a-f]{16})$/.exec(t||"");return n?`/quiz/img?m=${encodeURIComponent(e)}&i=${n[1]}`:t||""},mt=(t,e,n="",a=!1)=>{let i=Yt(t,e),s=i.startsWith("/");return`<img${n?` class="${n}"`:""} src="${x(s?(st[0]||"")+i:i)}"${s?` data-qp="${x(i)}" data-qh="0"`:""} alt=""${a?' loading="lazy"':""}>`},Bt=t=>{let e=t.target;if(e?.tagName!=="IMG"||!e.dataset.qp)return;let n=+e.dataset.qh+1;n<st.length&&(e.dataset.qh=n,e.src=st[n]+e.dataset.qp)},rt=t=>`${ut}${t}`,lt=t=>rt(`bull-${t}.webp`),K={ball:`<img src="${rt("ball-yellow.webp")}" alt="">`,wreath:`<img src="${rt("wreath-navy.webp")}" alt="">`},g={ready:!1,profile:null,nick:null,quizzes:[],contests:[],me:null,att:{},res:{},pm:{},off:!1},It=!1,ht=t=>`yz_quiz_${V}_${t}`,bt=t=>{try{return JSON.parse(localStorage.getItem(ht(t)))}catch{return null}},nt=(t,e)=>{try{e==null?localStorage.removeItem(ht(t)):localStorage.setItem(ht(t),JSON.stringify(e))}catch{}},D=()=>b.serverNow(),vt=(t,e)=>new Intl.DateTimeFormat("he-IL",{timeZone:We,...e}).format(new Date(w(t))),Y=t=>vt(t,{weekday:"long"}).replace("יום ",""),B=t=>vt(t,{hour:"2-digit",minute:"2-digit",hour12:!1}),I=t=>vt(t,{day:"numeric",month:"numeric"}),L=t=>new Intl.DateTimeFormat("en-CA",{timeZone:We}).format(new Date(w(t))),yt=t=>t?new Intl.DateTimeFormat("he-IL",{month:"long",timeZone:"UTC"}).format(new Date(t+"-15T12:00:00Z")):"",Mt=t=>L(t)===L(D())?"היום":L(t)===L(D()+864e5)?"מחר":`ב${Y(t)}`,Lt=t=>B(w(t)-1)==="23:59",it=t=>{if(!Lt(t)){let n=w(t);return`אפשר לשחק עד ${L(n)===L(D())?"היום":`${Y(n)} ${I(n)}`} ב-${B(n)}`}let e=w(t)-1;return L(e)===L(D())?"אפשר לשחק עד הלילה ב-23:59":`אפשר לשחק עד ${Y(e)} ${I(e)} ב-23:59`},dt=t=>`${t.from.split("-").reverse().slice(0,2).map(Number).join(".")}–${t.to.split("-").reverse().slice(0,2).map(Number).join(".")}`,ie=t=>g.quizzes.find(e=>e.matchId===t)||null,Ht=null,Rt=0,r=()=>Ht||(Ht=u().finally(()=>{Ht=null}));async function u(){let[t,e,n,a]=await Promise.all([b.profile(),b.near(F),b.contests(F),b.gameNick().catch(()=>null)]);Object.assign(g,{profile:t,quizzes:e,contests:n,nick:a});let i=D(),s=e.filter(l=>["open","locked","published","cancelled","approved"].includes(l.status)&&w(l.lockAt)>i-4*864e5),p=await Promise.all(s.filter(l=>!(l.matchId in g.pm)).map(async l=>[l.matchId,await b.match(l.matchId).catch(()=>null)]));for(let[l,c]of p)g.pm[l]=c;t&&(g.me=await b.me(F),await Promise.all(s.map(async l=>{if(l.status==="published"){(!(l.matchId in g.res)||!g.res[l.matchId])&&(g.res[l.matchId]=await b.result(l.matchId)||null);return}if(["open","locked"].includes(l.status)){if(bt("done_"+l.matchId)){g.att[l.matchId]={done:!0};return}try{let c=await b.state(l.matchId);g.att[l.matchId]=c.attempt||null,c.attempt?.done&&nt("done_"+l.matchId,1)}catch(c){c.code==="closed"?g.off=!0:g.att[l.matchId]=void 0}}}))),g.ready=!0,Rt=Date.now()}function z(){let t=D(),e=C?.snap?.(),n=!!(e&&e.on&&e.ready),a=v=>v&&{...g.pm[v.id||v.matchId]||{},...v,id:v.id||v.matchId},i=null,s="pause";if(n){let{open:v,last:$,next:h}=e;$?.status==="published"&&!v&&t-w($.publishedAt||$.kickoff)<24*36e5?(i=$,s="results"):v?(i=v,s="open"):$&&["open","locked","pending"].includes($.status)?(i=$,s="locked"):h&&(i=h,s="soon")}if(s==="soon"||s==="pause"){let v=g.quizzes.find(y=>y.status==="open"&&w(y.lockAt)>t),$=g.quizzes.filter(y=>(["locked","published"].includes(y.status)||y.status==="open"&&w(y.lockAt)<=t)&&t-w(y.lockAt)<2*864e5).pop(),h=g.quizzes.find(y=>y.status==="approved"&&w(y.lockAt)>t),m=v||$||!i&&h;if(m&&(!i||m.matchId!==i.id||v)){let y=g.pm[m.matchId];i={...e?.next?.id===m.matchId?e.next:{},...a({matchId:m.matchId,opponent:m.opponent,kickoff:y?.kickoff||m.kickoff})},s=y?.status==="cancelled"?"cancelled":m.status==="published"&&t-w(m.publishedAt)<24*36e5?"results":v?s==="soon"?"soon":"quiz":m===h?"soon":"locked"}}i=a(i);let p=i&&ie(i.id),l=null;n&&(l={joined:e.joined,me:e.me,P:e},i?s==="cancelled"||i.status==="cancelled"?l.state="cancelled":e.open?.id===i.id?(l.n=e.n,l.total=e.total,l.state=e.n>=e.total?"full":e.n?"partial":"none",l.lockAt=e.open.lockAt):e.last?.id===i.id?l.state=i.status==="void"?"void":i.status==="published"?e.score?"results":"missed":e.lastPred?"locked":"missed":l.state="soon":l.state="pause",l.score=e.last?.id===i?.id?e.score:null);let c={joined:!!g.profile,me:g.me,qz:p};if(!i)c.state="pause";else if(!p||p.status==="skipped"||p.status==="draft")c.state=s==="soon"&&!p?"soon":"none";else if(p.status==="approved")c.state="soon";else if(p.status==="cancelled")c.state="cancelled";else if(p.status==="published")c.res=g.res[i.id],c.state=c.res?"results":"missed";else{let v=g.att[i.id],$=p.status==="open"&&t<w(p.lockAt);c.a=v,c.lockAt=p.lockAt,c.state=$?v?v.done?"done":"going":"todo":v?"done":"missed"}return c.joined&&g.off&&(c.state="pause"),{t,m:i,cycle:s,p:l,q:c,result:s==="results"&&e?.last?.id===i?.id?e.lastRes?.result:null}}let O=()=>g.contests.find(t=>t.prize&&t.to>=L(D()))||null,Et=()=>{let t=N.seasonPrize;return t&&t.title&&t.text?t:null},ae=()=>{let t=Et();return t?`<div class="prz">${ne}<div><b>${x(t.title)}</b><span>${x(t.text)}</span>${t.note?`<small>${x(t.note)}</small>`:""}</div></div>`:""},Je=(t="")=>{let e=O();return e?`<div class="prz">${ne}<div><b>תחרות עם פרסים</b><span>${x(e.name)} · ${x(e.prize)}</span><small>${dt(e)} · התנאים מתפרסמים לפני שהתחרות מתחילה</small>${t}</div></div>`:""},Qt=()=>{let t=O();if(!t)return"";let e=String(t.name||"").trim();return`<div class="prz sm">${ne}<div><b>פרס ${/^החודש/.test(e)?x(e):"החודש"} במבחן המכביסטים</b><span>${x(t.prize)}</span></div></div>`},oe="מי מכיר את מכבי הכי טוב על הדשא",se="בואו נראה כמה אתם באמת מכביסטים",re=t=>`מכבי <i>נגד</i> ${x(t.opponent)}`,le=t=>`${Y(t.kickoff)} ${I(t.kickoff)} · ${B(t.kickoff)} · ${G.pin}${x(t.home?"בלומפילד":t.stadium||"חוץ")}`,de=t=>{let e=t.m,n=t.q.qz;return e?n?.movedTo?n.movedTo:e.movedFrom&&w(e.movedFrom)!==w(e.kickoff)?e.kickoff:null:null},pe=t=>`<b class="pp">המשחק נדחה</b> עכשיו ב${Y(t)} ${I(t)} · ${B(t)}`,Ut=(t,e,n)=>`<div class="trio"><div><b>${t[0]}</b><span>${t[1]}</span></div><div><b>${e[0]}</b><span>${e[1]}</span></div><div><b>${n[0]}</b><span>${n[1]}</span></div></div>`,pt=(t,e,n)=>`<div class="prow"><div class="pico">${t}</div><div class="ptxt"><b>${e}</b><span>${n}</span></div></div>`,ce=(t,e)=>{let n=document.createElement("div"),a=n.attachShadow({mode:"open"});return a.innerHTML=`<style>${Oe}${Ye}</style><div class="w">${e}</div>`,a.addEventListener("error",Bt,!0),t.append(n),{h:n,r:a,$:i=>a.querySelector(i)}},Wt=ce(d,'<div class="ylwrap" id="card"></div>');function Ze(t,e){let n=t.p,a=t.m,i=(s,p,l,c)=>`<div class="lr ${e?"first":""}"><div class="li">${K.ball}</div><div class="lt"><small>הניחוש הצהוב</small><b>${p}</b>${l?`<span>${l}</span>`:""}</div>${c||""}</div>`;if(n.P.offline&&["none","partial","full"].includes(n.state))return i(0,"נשמר במכשיר, עוד לא נקלט","יישלח לבד כשהחיבור יחזור",'<button class="go gh" data-a="p:predict">לניחוש</button>');switch(n.state){case"none":return i(0,"עוד לא ניחשת",`ננעל ${Mt(a.lockAt)} ב-${B(a.lockAt)}`,'<button class="go" data-a="p:predict">לנחש ›</button>');case"partial":return i(0,`מילאת ${n.n} מתוך ${n.total}`,"נשמר לבד. אפשר להמשיך",'<button class="go" data-a="p:predict">להמשיך ›</button>');case"full":return i(0,`ניחשת ${x(n.P.guess)}`,`אפשר לשנות עד ${L(a.lockAt)===L(t.t)?"":`${Y(a.lockAt)} ${I(a.lockAt)} `}${B(a.lockAt)}`,'<button class="go gh" data-a="p:predict">לשנות</button>');case"locked":return i(0,`ננעל${n.P.lastGuess?` · ניחשת ${x(n.P.lastGuess)}`:""}`,"הניקוד אחרי המשחק");case"results":return i(0,`${jt(n.score.total)} נקודות במשחק`,`מקום ${W(n.me)} בעונה`,'<button class="go" data-a="p:reveal">לסיכום ›</button>');case"missed":return i(0,"הפעם לא ניחשת","במחזור הבא נחזור לנחש");case"void":return i(0,"המשחק לא נספר","אף אחד לא מקבל עליו נקודות");case"cancelled":return i(0,"המשחק בוטל","הניחושים למשחק הזה לא נספרים");case"soon":return i(0,"הניחושים ייפתחו בקרוב","");default:return i(0,"נתראה במחזור הבא","")}}function Fe(t,e){let n=t.q,a=(i,s,p)=>`<div class="lr ${e?"first":""}"><div class="li q">${K.wreath}</div><div class="lt"><small>מבחן המכביסטים</small><b>${i}</b>${s?`<span>${s}</span>`:""}</div>${p||""}</div>`;switch(n.state){case"todo":return a("5 שאלות מחכות לך",it(n.lockAt).replace("אפשר לשחק ",""),'<button class="go" data-a="q:ready">לחידון ›</button>');case"going":return a("החידון באמצע",n.a?.waiting?"השאלה הבאה מחכה לך":"השעון של השאלה ממשיך לרוץ",'<button class="go" data-a="q:resume">חזרה ›</button>');case"done":return t.m&&bt("qn_"+t.m.id)!=null?a("החידון הושלם","נגמר בזמן שיצאת",'<button class="go" data-a="q:resume">לסיכום ›</button>'):a("החידון הושלם",t.cycle==="cancelled"?"החידון נספר. התוצאות למחרת ב-10:00":"התוצאות אחרי המשחק");case"results":return a(`${n.res.points}/${10} בחידון`,`מקום ${W(n.me)} בעונה`,'<button class="go" data-a="q:results">לתוצאות ›</button>');case"missed":return a("החידון נסגר","נתראה בחידון הבא");case"soon":return a("החידון ייפתח בקרוב","");case"cancelled":return a("המשחק בוטל","אין חידון במחזור הזה");case"none":return a("אין חידון במחזור הזה","נתראה בחידון הבא");default:return a("נתראה בחידון הבא","")}}let ge=(t,e,n,a,i,s,p="")=>`<div class="ylinv"><div class="ih"><div class="li ${e}">${t}</div><div><small>עוד משחק מחכה לך</small><b>${n}</b><span>${a}. ${i}</span></div></div>${p}${q.approved===!1?"":`<button class="btn" data-a="${s}">להצטרף ל${n} ›</button>`}</div>`,fe=(t,e)=>t?.joined&&!e.joined&&e.state!=="pause"?ge(K.wreath,"q","מבחן המכביסטים",se,"5 שאלות לפני כל משחק.","q:join",Qt()):e.joined&&t&&!t.joined&&["none","partial","full","soon","locked"].includes(t.state)?ge(K.ball,"","הניחוש הצהוב",oe,"8 שאלות על המשחק, טבלה וליגות חברים.","p:join"):"";function Ke(){let t=z(),e=t.m,n=t.p,a=t.q,i=de(t),s=h=>`<button class="ylh" data-a="hub"><div class="tag">Yellow<br>League</div><div class="ylm"><b>${e?re(e):"אין משחק בימים הקרובים"}</b><small>${h??(e?le(e):"Yellow League חוזרת יחד עם מכבי")}</small></div><span class="chev">‹</span></button>`;if(!n?.joined&&!a.joined)return`<div class="yl"><div class="ylnew sm"><div><div class="tag" style="display:inline-block">Yellow<br>League</div><h3>${n?"שני אתגרים. משחק אחד.":"כמה אתם מכירים את מכבי?"}</h3><p>${e?`<b>המשחק הבא:</b> נגד ${x(e.opponent)} · ${Y(e.kickoff)} ${I(e.kickoff)} · ${B(e.kickoff)}`:"לפני כל משחק של מכבי"}</p></div><img src="${lt("welcome")}" alt=""></div>
      <div class="two-lg st2">${n?`<div><b>הניחוש הצהוב</b><span>${oe}. 8 שאלות על המשחק, טבלה, תואר וליגות חברים.</span></div>`:""}<div><b>מבחן המכביסטים</b><span>${se}. 5 שאלות על מכבי והיריבה.</span>${Qt()}</div></div>
      <button class="btn" data-a="hub">להצטרף ›</button></div>`;if(t.cycle==="results"){let h=t.result,m=n?.me,y=a.me,U=n?.state==="results"&&m?.change>0||a.state==="results"&&(y?.change>0||a.res.points>=8),P=(hn,bn,vn)=>`<div><b>${hn}</b><span>${bn} ${vn||""}</span></div>`,te=n?.state==="results"?P(jt(n.score.total),`ניחושים · מקום ${W(m)}`,et(m?.change)):n?.joined&&n.state==="missed"?P("-","לא ניחשת"):n?.joined&&n.state==="locked"?P("-","ניחושים - בקרוב"):"",mn=a.state==="results"?P(`${a.res.points}/${10}`,`ידע · מקום ${W(y)}`,et(y?.change)):a.joined?P("-",a.state==="done"?"הידע - בקרוב":"לא השתתפת"):"",ee=[n?.state==="results"&&'<button class="btn" data-a="p:reveal">סיכום הניחושים</button>',a.state==="results"&&`<button class="btn ${n?.state==="results"?"ghost":""}" data-a="q:results">תוצאות החידון</button>`].filter(Boolean);return`<div class="yl">${s(`${h?"תוצאה סופית":"התוצאות פורסמו"} · ${Y(e.kickoff)} ${I(e.kickoff)}`)}<div class="ylres">${h?`<div class="score">${h.m}:${h.o}</div>`:""}<div class="two2">${te}${mn}</div>${U?`<img src="${lt("celebrate")}" alt="">`:""}</div>${ee.length?`<div class="ylcta" ${ee.length===1?'style="grid-template-columns:1fr"':""}>${ee.join("")}</div>`:""}${fe(n,a)}</div>`}let p=n?.joined&&["none","partial"].includes(n.state),l=a.joined&&["todo","going"].includes(a.state),c=[n?.joined&&"p",a.joined&&"q"].filter(Boolean);p&&l?c=w(a.lockAt)<w(n.lockAt)?["q","p"]:["p","q"]:(l&&!p||a.state==="results")&&(c=c.sort(h=>h==="q"?-1:1));let v=c.map((h,m)=>h==="p"?Ze(t,m===0&&(p||l)):Fe(t,m===0&&(p||l))).join(""),$=t.cycle==="cancelled"?a.state==="done"||a.state==="todo"||a.state==="going"?"המשחק בוטל · החידון נשאר ונספר":"המשחק בוטל":i?pe(i):null;return`<div class="yl">${s($)}${v}${fe(n,a)}</div>`}function H(){if(It||!g.ready)return;let t=Wt.$("#card"),e=Ke();t.dataset.h!==e&&(t.dataset.h=e,t.innerHTML=e),j()?.l==="hub"&&kt(R)&&ve(!0)}function ue(t,e){let n=ce(document.body,`<div class="app" style="z-index:${e};display:none"><div class="top"><button class="ico back" data-a="back" aria-label="חזרה">›</button><h1 id="title">${t}</h1><button class="ico" data-a="exit" aria-label="מסך הבית">${G.home}</button></div><section class="scr" id="scr"></section></div><div class="toast" id="toast" role="status" style="z-index:5020"></div>`);return n.r.addEventListener("click",_e),n.r.addEventListener("input",fn),n.r.addEventListener("keydown",un),n}let R=ue("Yellow League",4990),k=ue("מבחן המכביסטים",5001),kt=t=>t.$(".app").style.display!=="none",ct=(t,e)=>{t.$(".app").style.display=e?"":"none"},Pt=Math.random().toString(36).slice(2),A=[],j=()=>A[A.length-1]||null;function xe(t,e){e&&A.length?(A[A.length-1]=t,history.replaceState({yl:A.length,run:Pt},"")):(A.push(t),history.pushState({yl:A.length,run:Pt},"")),J()}function J(){let t=j();if(!t){ct(R,!1),ct(k,!1),document.documentElement.style.overflow="",Q(),gt(),H();return}if(document.documentElement.style.overflow="hidden",t.l==="hub"){ct(k,!1),ct(R,!0),Q(),ve(),R.$(".app").scrollTop=0;return}ct(R,A.some(e=>e.l==="hub")),ct(k,!0),gt(),k.$("#title").textContent=$n[t.id]||"מבחן המכביסטים",k.$(".app").scrollTop=0,k.$(".top .back").style.visibility="",k.$('[data-a="exit"]').style.visibility="",t.id!=="q"&&Q(),Promise.resolve(M[t.id](t.p||{})).catch(e=>{console.error("yl screen",t.id,e),_(`<div class="card">${pt(G.off,"לא הצלחנו לטעון","כדאי לבדוק את החיבור ולנסות שוב")}<button class="btn" data-a="q:retry">לנסות שוב</button></div>`)})}function me(t){let e=t.state;if(e?.run===Pt&&e.yl){if(j()?.id==="q"&&o?.q&&e.yl<A.length){history.pushState({yl:A.length,run:Pt},""),Z("אין חזרה לשאלה שעברה. השעון ממשיך לרוץ",2600);return}e.yl<=A.length&&(A=A.slice(0,e.yl),J());return}e?.yzPred||A.length&&(o&&Le(),A=[],J())}window.addEventListener("popstate",me);let Gt=t=>new Promise(e=>{if(A.length<=t){e();return}let n=()=>{window.removeEventListener("popstate",n),setTimeout(e,0)};window.addEventListener("popstate",n),history.go(t-A.length)}),Xe=()=>{if(j()?.l==="hub")return J();let t=A.findIndex(e=>e.l==="hub");if(t>=0)return Gt(t+1);xe({l:"hub"})},E=(t,e={},n)=>xe({l:"q",id:t,p:e},n),Vt=null,gt=()=>{clearInterval(Vt),Vt=null};function tn(t){return t.q.state==="todo"||t.q.state==="going"?[w(t.q.lockAt),"עד סגירת החידון"]:t.p?.state&&["none","partial","full"].includes(t.p.state)?[w(t.p.lockAt),"עד נעילת הניחושים"]:null}function he(t){let e=Math.max(0,t-D());return(e<864e5?[[36e5,24,"שעות"],[6e4,60,"דק׳"],[1e3,60,"שנ׳"]]:[[864e5,1e9,"ימים"],[36e5,24,"שעות"],[6e4,60,"דק׳"]]).map(([a,i,s])=>`<div><b>${String(Math.floor(e/a)%i).padStart(2,"0")}</b><span>${s}</span></div>`).join("")}let be="";function ve(t){let e=z(),n=e.m,a=e.p,i=e.q,s=tn(e),p=de(e),l=e.cycle==="cancelled"?'<b class="pp">המשחק בוטל</b>':p&&e.cycle!=="results"?pe(p):n?e.cycle==="results"&&e.result?`תוצאה סופית ${e.result.m}:${e.result.o}${n.competition?` · ${x(n.competition)}`:""}`:le(n):"נתראה במחזור הבא",c=`<div class="yl"><div class="ylh" style="margin-bottom:${s?8:0}px"><div class="tag">Yellow<br>League</div><div class="ylm"><b>${n?re(n):"אין משחק בימים הקרובים"}</b><small>${l}</small></div></div>${s?`<div class="ylcd" id="ylcd">${he(s[0])}</div><div class="ylcap">${s[1]}</div>`:""}</div>`,v=e.cycle==="cancelled"&&i.qz&&["open","locked"].includes(i.qz.status)?`<div class="ylinfo">${G.info}<span><b>המשחק בוטל, אבל החידון נשאר ונספר.</b> ${i.state==="todo"||i.state==="going"?`${it(i.lockAt)}. `:""}התוצאות למחרת ב-10:00.</span></div>`:p&&e.cycle!=="results"?`<div class="ylinfo">${G.cal}<span><b>המשחק נדחה ל${Y(p)} ${I(p)} ב-${B(p)}.</b>${a?" הניחושים נשמרו ואפשר לשנות אותם עד המועד החדש.":""}${i.qz?.movedTo&&i.lockAt?` החידון נשאר במועד המקורי: עד ${Y(w(i.lockAt)-1)} ${I(w(i.lockAt)-1)} ב-23:59, ונספר כרגיל.`:""}</span></div>`:"",$="";if(a){let P={none:["עוד לא ניחשת",n&&a.lockAt?`ננעל ${Mt(a.lockAt)} ב-${B(a.lockAt)}`:"","לנחש ›","p:predict"],partial:[`מילאת ${a.n} מתוך ${a.total}`,"נשמר לבד. אפשר להמשיך","להמשיך ›","p:predict"],full:[`ניחשת ${x(a.P.guess)}`,"אפשר לשנות עד שריקת הפתיחה","לשנות את הניחוש","p:predict",1],locked:["הניחושים ננעלו","הניקוד יופיע כשהתוצאה תאושר","מה הצהובים חשבו ›","p:reveal",1],cancelled:["המשחק בוטל","הניחושים למשחק הזה לא נספרים"],void:["המשחק לא נספר","אף אחד לא מקבל עליו נקודות"],missed:["הפעם לא ניחשת","קורה לכולם. המחזור הבא כבר בדרך"],results:[`${jt(a.score?.total)} נקודות במשחק`,`מקום ${W(a.me)} בעונה ${et(a.me?.change)}`,"לסיכום המשחק ›","p:reveal"],soon:["הניחושים ייפתחו בקרוב",n?`מול ${x(n.opponent)}, ${Y(n.kickoff)} ${B(n.kickoff)}`:""],pause:["אין משחק בימים הקרובים","חוזרים יחד עם מכבי"]}[a.state]||[];$=`<div class="lgc"><div class="hd"><div class="li">${K.ball}</div><div><b>הניחוש הצהוב</b><span>8 שאלות על המשחק · מתחרים על המקום הראשון</span></div>${a.joined?'<button data-a="p:league">כניסה ›</button>':""}</div>
        ${a.joined?`<div class="st"><b>${P[0]}</b>${P[1]||""}</div>${P[2]?`<button class="btn ${P[4]?"ghost":""}" data-a="${P[3]}">${P[2]}</button>`:""}
        ${Ut([W(a.me),`מקום ${et(a.me?.change)}`],[jt(a.me?.total),"נקודות בעונה"],[a.me?.last?jt(a.me.last.total):"-","במשחק האחרון"])}`:'<div class="st">מנחשים לפני כל משחק: תוצאה, כובשים, מבשל ועוד. טבלה כללית וליגות חברים.</div><button class="btn" data-a="p:join">להצטרף לניחוש הצהוב ›</button>'}</div>`}let h={todo:["5 שאלות מחכות לך",`${i.lockAt?it(i.lockAt):""} · שעון לכל שאלה · ניסיון אחד`,"לחידון ›","q:ready"],going:["החידון באמצע",i.a?.waiting?"השאלה הבאה מחכה לך":"השעון של השאלה ממשיך לרוץ","חזרה לחידון ›","q:resume"],done:["החידון הושלם",e.cycle==="cancelled"?"המשחק בוטל, החידון נספר. התוצאות למחרת ב-10:00":"עכשיו מחכים למכבי. התוצאות אחרי המשחק"],missed:["החידון נסגר","נתראה בחידון הבא"],results:[`${i.res?.points}/${10} בחידון`,`מקום ${W(i.me)} בעונה ${et(i.me?.change)}`,"לתוצאות החידון ›","q:results"],none:["אין חידון במחזור הזה","נתראה בחידון הבא"],cancelled:["המשחק בוטל","אין חידון במחזור הזה"],soon:["החידון ייפתח בקרוב",""],pause:["אין חידון בימים הקרובים",""]}[i.state]||[],m=`<div class="lgc"><div class="hd"><div class="li q">${K.wreath}</div><div><b>מבחן המכביסטים</b><span>5 שאלות על מכבי והיריבה · 10 נקודות</span></div>${i.joined?'<button data-a="q:home">כניסה ›</button>':""}</div>${i.joined?"":Qt()}
      ${i.joined?`<div class="st"><b>${h[0]}</b>${h[1]||""}</div>${h[2]?`<button class="btn" data-a="${h[3]}">${h[2]}</button>`:""}
      ${Ut([W(i.me),`מקום ${et(i.me?.change)}`],[i.me?.total??"-","נקודות בעונה"],[i.me?.last?`${i.me.last.points}/${10}`:"-","בחידון האחרון"])}`:`<div class="st">חידון קצר לפני כל משחק. שאלות זהות לכולם, שעון, ניסיון אחד.</div>${q.approved===!1?'<button class="btn" disabled>להצטרף למבחן המכביסטים ›</button><p class="note">אפשר להצטרף מיד אחרי שהחשבון שלך יאושר</p>':'<button class="btn" data-a="q:join">להצטרף למבחן המכביסטים ›</button>'}`}</div>`,y=!a||i.joined&&!a.joined||(i.state==="todo"||i.state==="going")&&!["none","partial"].includes(a.state)?[m,$]:[$,m],U=`${c}${v}${y.join("")}<div class="links"><button data-a="sheet:how">איך זה עובד</button><button data-a="sheet:terms">תקנון מבחן המכביסטים</button></div>`;(!t||U!==be)&&(be=U,R.$("#scr").innerHTML=U),gt(),s&&(Vt=setInterval(()=>{let P=R.$("#ylcd");if(!P||!kt(R))return gt();P.innerHTML=he(s[0]),s[0]<=D()&&(r().then(()=>{H()}).catch(()=>{}),gt())},1e3))}let M={},_=t=>{k.$("#scr").innerHTML=t},ye=()=>z().m;M.home=()=>{let t=z(),e=t.q,n=g.me,a=e.state==="todo"?`<div class="card"><div class="h2">החידון מול ${x(t.m.opponent)}</div><p class="empty">${it(e.lockAt)}${Lt(e.lockAt)?", היום שלפני המשחק":""}.</p><button class="btn" data-a="q:ready" style="margin-top:10px">לחידון ›</button></div>`:e.state==="going"?`<div class="card"><div class="h2">החידון באמצע</div><p class="empty">${e.a?.waiting?"השאלה הבאה מחכה לך. השעון שלה מתחיל רק כשלוחצים.":"השעון של השאלה הפתוחה ממשיך לרוץ גם כשיוצאים. השאלה הבאה תחכה לך."}</p><button class="btn" data-a="q:resume" style="margin-top:10px">חזרה לחידון ›</button></div>`:e.state==="done"?`<div class="card">${pt(G.check,"החידון הושלם","עכשיו מחכים למכבי. התוצאות אחרי המשחק, יחד עם הניחושים.")}</div>`:e.state==="results"?`<div class="card">${pt(G.check,`${e.res.points}/${10} מול ${x(t.m.opponent)}`,`${e.res.correct} תשובות נכונות`)}<button class="btn" data-a="q:results" style="margin-top:10px">לתוצאות ›</button></div>`:`<div class="card">${pt(G.cal,e.state==="missed"?"החידון נסגר":e.state==="none"||e.state==="cancelled"?"אין חידון במחזור הזה":"החידון הבא עוד לא נפתח","נתראה בחידון הבא")}</div>`,i=n?.month?`ב${yt(n.month)}`:"בחודש";_(`<div class="qhero"><div class="tag" style="display:inline-block">Yellow<br>League</div><h2>כמה אתם מכירים<br>את מכבי?</h2><p>5 שאלות על מכבי והיריבה הקרובה, לפני כל משחק.</p><div class="facts"><div><b>5</b><span>שאלות</span></div><div><b>10</b><span>נקודות</span></div><div><b>2</b><span>דקות</span></div><div><b>1</b><span>ניסיון</span></div></div></div>
      ${a}
      <div class="card"><div class="h2">הדירוג שלי<button data-a="q:table">לטבלאות</button></div>${n?Ut([W(n),`בעונה ${et(n.change)}`],[n.monthPos!=null?(n.monthShared?"=":"")+n.monthPos:"-",i],[n.total,"נקודות בעונה"]):'<p class="empty">הנקודות והמקום הראשונים שלך יופיעו אחרי החידון הראשון.</p>'}</div>
      ${O()?`<button class="przb" data-a="q:contests" aria-label="לטבלת התחרות">${Je()}</button>`:""}${Et()?`<button class="przb" data-a="q:season" aria-label="לטבלת העונה">${ae()}</button>`:""}<div class="lks"><button data-a="q:mine">החידונים שלי</button><button data-a="q:table">טבלאות</button><button data-a="q:contests">תחרויות</button><button data-a="sheet:terms">תקנון</button></div>`)};let S={nick:null,ok:!1,birth:"",parent:!1},en=t=>{let[e,n,a]=String(t||"").split("-").map(Number);if(!a)return null;let i=new Date(D());return i.getFullYear()-e-((i.getMonth()+1)*100+i.getDate()<n*100+a?1:0)},nn=t=>{let e=t.replace(/\D/g,""),[n,a,i]=[+e.slice(0,2),+e.slice(2,4),+e.slice(4,8)],s=new Date(i,a-1,n);return e.length===8&&s.getFullYear()===i&&s.getMonth()===a-1&&s.getDate()===n&&i>1900&&s<=new Date(D())?`${e.slice(4,8)}-${e.slice(2,4)}-${e.slice(0,2)}`:""},ke=()=>q.birthDate||nn(S.birth),we=()=>en(ke()),$e=()=>g.nick||[q.firstName,q.lastName?q.lastName[0]+".":""].filter(Boolean).join(" ").slice(0,20),ze=()=>{let t=we();return t===null||t>=18?"":t<13?`<div class="info"><span><b>מבחן המכביסטים הוא מגיל 13.</b> אפשר לשחק יחד עם הורה, דרך החשבון שלו.${q.birthDate?" התאריך אצלנו לא נכון? אפשר לתקן אותו בפרטים האישיים.":""}</span></div>`:q.parentOk?"":`<button class="ck ${S.parent?"on":""}" data-a="q:jpar" role="checkbox" aria-checked="${S.parent}"><i>${S.parent?"✓":""}</i><span>יש לי אישור מהורה להשתתף</span></button>`},wt=()=>{let t=k.$("#qn"),e=k.$("#qbd");t&&(S.nick=t.value),e&&(S.birth=e.value)};M.join=()=>{_(`<div class="qhero"><div class="tag" style="display:inline-block">Yellow<br>League</div><h2>ברוכים הבאים<br>למבחן המכביסטים</h2><p>בואו נראה כמה אתם באמת מכביסטים. 5 שאלות לפני כל משחק. צוברים נקודות לאורך העונה ומטפסים בטבלאות.${O()?" יש תחרות עם פרסים.":""}</p></div>
      <div class="card"><div class="fld" style="margin-top:0"><label for="qn">השם שלך בטבלאות</label><input type="text" id="qn" value="${x(S.nick??$e())}" maxlength="20" autocomplete="off"><small>${g.nick?"אותו שם כמו בניחוש הצהוב, אפשר לבחור אחר.":"ככה תופיע בטבלאות של מבחן המכביסטים."}</small></div>
      ${q.birthDate?"":`<div class="fld"><label for="qbd">תאריך לידה</label><input type="text" id="qbd" value="${x(S.birth)}" placeholder="DD/MM/YYYY" inputmode="numeric" dir="ltr" maxlength="10" autocomplete="off" style="text-align:center"><small>נשמר בפרטים האישיים שלך, ולא מוצג לאחרים.</small></div>`}</div>
      <div id="qage">${ze()}</div>
      <div style="display:flex;align-items:center;gap:6px"><button class="ck ${S.ok?"on":""}" data-a="q:jok" role="checkbox" aria-checked="${S.ok}" style="width:auto"><i>${S.ok?"✓":""}</i><span>קראתי ואני מסכים לתקנון מבחן המכביסטים</span></button><button data-a="sheet:terms" style="text-decoration:underline;margin-top:12px;min-height:44px">לתקנון</button></div>
      <div class="err" id="err"></div>${q.approved===!1?'<button class="btn" disabled>להצטרף למבחן המכביסטים</button><p class="note">אפשר להצטרף מיד אחרי שהחשבון שלך יאושר</p>':'<button class="btn" data-a="q:dojoin">להצטרף למבחן המכביסטים</button>'}`)};function ft(t){let e=k.$("#err");if(!e)return Z(t,3e3);e.textContent=t,e.style.display="block"}async function qe(){wt();let t=(S.nick??$e()).trim(),e=Ue(t);if(e)return ft("השם: "+e);let n=we();if(n===null)return ft("צריך למלא תאריך לידה מלא, למשל 25/03/1990");if(n<13)return ft("מבחן המכביסטים הוא מגיל 13. אפשר לשחק יחד עם הורה, דרך החשבון שלו");let a=n<18&&!q.parentOk;if(a&&!S.parent)return ft("מגיל 13 עד 17 צריך אישור של הורה כדי להשתתף");if(!S.ok)return ft("צריך לאשר את התקנון כדי להצטרף");try{if(!q.birthDate){let s=ke();await b.saveBirthDate(s),q.birthDate=s}await b.join({nickname:t,parentOk:a})}catch(s){return ft(s instanceof TypeError?Ve:s.message)}g.profile=await b.profile().catch(()=>g.profile)||{nickname:t},Object.assign(S,{nick:null,ok:!1}),await r().catch(()=>{}),H();let i=z();Z("ברוך הבא למבחן המכביסטים",2400),E(i.q.state==="todo"?"ready":"home",{},!0)}M.ready=()=>{let t=z();if(t.q.state!=="todo")return E("home",{},!0);_(`<div class="qhero"><h2 style="margin-top:0">מוכנים?</h2><p>החידון מול ${x(t.m.opponent)}. ${it(t.q.lockAt)}.</p></div>
      <div class="card"><ul class="rules"><li><i>5</i><span><b>5 שאלות</b>, 2 נקודות לכל תשובה נכונה. בלי ניקוד חלקי.</span></li><li><i>⏱</i><span><b>שעון לכל שאלה</b> (10 עד 20 שניות).</span></li><li><i>1</i><span><b>ניסיון אחד.</b> אין חזרה לשאלה שעברה.</span></li><li><i>!</i><span><b>יציאה לא עוצרת את השעון של השאלה הפתוחה.</b> גם שיחה נכנסת או מעבר לאפליקציה אחרת. השאלה הבאה מחכה לך.</span></li><li><i>✓</i><span>בוחרים, ואז <b>מאשרים</b>. נגמר הזמן? נספרת הבחירה האחרונה שנקלטה.</span></li><li><i>⚑</i><span>התשובות והניקוד - <b>רק אחרי המשחק</b>, יחד עם תוצאות הניחושים.</span></li></ul></div>
      <button class="btn" data-a="q:start" style="margin-top:14px">יאללה, מתחילים</button><p class="note">אסור לחפש תשובות או להיעזר באחרים. כך כולם מתחרים באותם תנאים.</p>`)};let Ae=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;async function an(t){let e=document.createElement("div");e.className="cnt",k.r.append(e);for(let n of[3,2,1,0])e.innerHTML=`<div class="cnt-top"><div class="tag">Yellow<br>League</div><span>החידון מול ${x(t)}</span></div><div class="cnt-dial ${n?"":"go"}"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" class="bg"/><circle cx="60" cy="60" r="52" class="fg ${Ae()?"":"run"}"/></svg>${n?`<b>${n}</b>`:`<img src="${rt("wreath-navy.webp")}" alt="">`}</div><div class="cnt-facts"><span><b>5</b> שאלות</span><span><b>2</b> דקות</span><span><b>1</b> ניסיון</span></div><p class="cnt-tip ${n?"":"go"}">${["יאללה!","עוד לא... עוד לא... עוד לא...","עוד לא... עוד לא...","עוד לא..."][n]}</p>`,n&&navigator.vibrate?.(20),await new Promise(a=>setTimeout(a,n?800:550));return e}let Jt=!1;async function on(){let t=z();if(Jt||!t.m)return;Jt=!0;let e=t.m.id,n=await an(t.m.opponent);try{let a=await b.start(e);n.remove(),$t(e,a,null,!0)}catch(a){n.remove(),Z(a instanceof TypeError?"אין חיבור. החידון לא התחיל, ואפשר לנסות שוב":a.message,3500),a.code==="closed"&&(await r().catch(()=>{}),H(),J())}finally{Jt=!1}}let o=null,Zt=null,Nt=null,je=null,Ft=!1,Te=t=>Array.isArray(t)?[...t]:t,Kt=()=>o?.q?w(o.q.deadline)-1e3-D():0;function $t(t,e,n,a,i=!1){if(e.notStarted)return o=null,E("ready",{},!0);if(e.done)return o=null,g.att[t]={done:!0},nt("done_"+t,1),nt("qn_"+t,null),H(),E("done",{mid:t,answered:e.answered,away:i&&n!=null,missed:e.missed},!0);if(e.wait){Q(),o={mid:t,wait:e.wait},g.att[t]={done:!1,waiting:!0},nt("qn_"+t,e.wait.n),H(),j()?.id!=="q"?E("q",{},a||j()?.id==="ready"):M.q();return}let s=o&&o.mid===t&&o.q?.id!==e.q.id;!o||s||o.mid!==t?o={mid:t,val:e.q.last??null,dirty:!1}:!o.dirty&&!o.inflight&&(o.val=e.q.last??o.val),Object.assign(o,{q:e.q,busy:!1}),g.att[t]={done:!1},nt("qn_"+t,e.q.n),n&&e.q.n>n&&(o.note=`הזמן לשאלה ${n} נגמר${i?" בזמן שיצאת":""}. ממשיכים לשאלה ${e.q.n}.${i?" בחירה שנקלטה לפני שיצאת נספרת.":""}`),j()?.id!=="q"?E("q",{},a||j()?.id==="ready"):M.q()}M.q=()=>{let t=o?.q;if(k.$(".top .back").style.visibility=t?"hidden":"",k.$('[data-a="exit"]').style.visibility=t?"hidden":"",o?.wait){let i=o.wait;return _(`<div class="qbar"><div class="n"><b>שאלה ${i.n} מתוך ${i.of}</b></div></div>
        <div class="prog">${Array.from({length:i.of},(s,p)=>`<i class="${p+1<i.n?"f":""}"></i>`).join("")}</div>
        ${i.missed?`<div class="qnote" role="status">הזמן לשאלה ${i.missed} נגמר בזמן שיצאת. בחירה שנקלטה בזמן נספרת.</div>`:""}
        <div class="qwait"><b>שאלה ${i.n} מחכה לך</b><span>השעון שלה מתחיל רק כשלוחצים.</span></div>
        <button class="btn" data-a="q:go" ${o.going?"disabled":""}>לשאלה ${i.n} ›</button><div id="netq"></div>`)}if(!t)return _('<p class="empty" style="text-align:center;margin-top:30px">חוזרים לחידון...</p>');let e=o.val,n=(t.options||[]).map(i=>`<button class="opt ${e===i.id?"on":""}" aria-pressed="${e===i.id}" data-a="v:${i.id}">${x(i.t)}</button>`).join(""),a="";if(t.type==="mc"&&(a=`<div class="big4">${n}</div>`),t.type==="image"&&(a=`<button class="qimg" data-a="zoom" aria-label="הגדלת התמונה">${mt(t.image,o.mid)}</button><div class="big4">${n}</div>`),t.type==="year"&&(a=`<div class="yr"><input id="qin" type="text" inputmode="numeric" maxlength="4" dir="ltr" placeholder="שנה" value="${e??""}" autocomplete="off" aria-label="שנה"></div><p class="qhint">שנה בין ${t.range[0]} ל-${t.range[1]}</p>`),(t.type==="typed"||t.type==="hints")&&(a=`${(t.clues||[]).map(i=>`<div class="clue">${x(i)}</div>`).join("")}<input class="tin" id="qin" type="text" placeholder="מקלידים שם" value="${x(e??"")}" maxlength="60" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="התשובה"><p class="note">בלי השלמה אוטומטית. מספיק שם משפחה, אם הוא חד-משמעי.</p>`),t.type==="score"){let[i,s]=e||["-","-"],p=(l,c)=>`<div class="stp"><button data-a="sc:${l}:1" aria-label="עוד שער" ${c!=="-"&&c>=15?'aria-disabled="true"':""}>+</button><button data-a="sc:${l}:-1" aria-label="פחות שער" ${c==="-"||!c?'aria-disabled="true"':""}>−</button></div>`;a=`<div class="jers" style="direction:rtl"><div class="jer">${Ge("#FFD400",i)}<div class="nm">מכבי</div>${p(0,i)}</div><div class="colon">:</div><div class="jer">${Ge("#1E4FB8",s)}<div class="nm">היריבה</div>${p(1,s)}</div></div>`}if(t.type==="order"){let i=e||[];a=`<p class="qs">לוחצים לפי הסדר: הראשון קודם. לחיצה שנייה מבטלת.</p><div class="ord">${t.items.map(s=>{let p=i.indexOf(s.id);return`<button class="${p>=0?"on":""}" data-a="or:${s.id}"><i>${p>=0?p+1:""}</i><span>${x(s.t)}</span></button>`}).join("")}</div>`}_(`<div class="qbar"><div class="n"><b>שאלה ${t.n} מתוך ${t.of}</b><span id="tot"></span></div><div class="ring" id="ring"><svg viewBox="0 0 64 64"><circle class="bg" cx="32" cy="32" r="27"/><circle class="fg" cx="32" cy="32" r="27" stroke-dasharray="169.6" stroke-dashoffset="0"/></svg><b id="sec"></b></div></div>
      <div class="prog">${Array.from({length:t.of},(i,s)=>`<i class="${s+1<t.n?"f":s+1===t.n?"c":""}"></i>`).join("")}</div>
      ${o.note?`<div class="qnote" role="status">${x(o.note)}</div>`:""}<div class="qtext">${x(t.text)}</div>${a}
      <button class="btn conf2" data-a="q:confirm">אישור תשובה</button><div id="netq"></div>`),Xt(),sn()};let Xt=()=>{let t=k.$('[data-a="q:confirm"]');if(!t||!o)return;let e=At(o.q,o.val)&&!o.busy;t.disabled=!e,t.style.opacity=e?"":".45"},Se=null;function sn(){Q(),Se!==o?.q.id&&(Ft=!1,Se=o?.q.id),Zt=setInterval(De,200),De()}function Q(){clearInterval(Zt),Zt=null}function De(){if(!o||j()?.id!=="q"||!o.q)return Q();let t=Kt(),e=Math.max(0,Math.ceil(t/1e3)),n=k.$(".ring .fg");if(!n)return;n.style.strokeDashoffset=String(169.6*(1-Math.max(0,Math.min(1,t/(o.q.time*1e3))))),k.$("#sec").textContent=e;let a=e<=3;a!==Ft&&(Ft=a,k.$("#ring").classList.toggle("hot",a),a&&navigator.vibrate?.(40)),t<=1500&&o.dirty&&!o.inflight&&X(),t<=0&&!o.busy&&(Q(),Ie(!1))}function _t(t){Xt(),!(!o||!At(o.q,o.val))&&(o.dirty=!0,clearTimeout(Nt),t||Kt()<2e3?X():Nt=setTimeout(X,300))}async function X(){if(clearTimeout(Nt),!o?.dirty)return;if(o.inflight){o.again=!0;return}let t=o,e=t.q,n=Te(t.val),a=b.nextSeq(e.seq||0);t.dirty=!1,t.inflight=!0;try{let i=await b.select(t.mid,e.id,n,a);if(o!==t||o.q.id!==e.id)return;if(i.ok===!1){(i.why==="not_current"||i.why==="late")&&(i.done||i.q||i.wait)&&$t(t.mid,i,e.n);return}i.seq&&(e.seq=i.seq),at("")}catch(i){if(o!==t)return;i instanceof TypeError||i.code==="busy"?(t.dirty=!0,at("אין חיבור: הבחירה עוד לא נקלטה. השעון ממשיך לרוץ."),clearTimeout(je),je=setTimeout(()=>{o===t&&Kt()>0&&X()},1500)):i.code!=="bad_value"&&at(x(i.message))}finally{t.inflight=!1,t.again&&o===t&&(t.again=!1,X())}}function at(t){let e=k.$("#netq");e&&(e.innerHTML=t?`<div class="netbad">${t}</div>`:"")}async function Ie(t){if(!o?.q||o.busy)return;let e=o,n=e.q;e.busy=!0,Q(),clearTimeout(Nt),Xt();let a=(t||e.dirty)&&At(n,e.val)?Te(e.val):void 0;try{let i=await b.next(e.mid,n.id,a,a!==void 0?b.nextSeq(n.seq||0):void 0);o===e&&(e.dirty=!1,$t(e.mid,i,null))}catch(i){if(o!==e)return;e.busy=!1,i instanceof TypeError||i.code==="busy"?(at("אין חיבור. התשובות שכבר נקלטו שמורות. כשהחיבור יחזור ממשיכים מהשאלה הנוכחית, אם הזמן שלה עוד לא עבר."),Me()):(Z(i.message,3e3),qt())}}let zt=null;function Me(){clearInterval(zt),zt=setInterval(()=>{if(!o||j()?.id!=="q")return clearInterval(zt);navigator.onLine!==!1&&(clearInterval(zt),qt())},2e3)}async function qt(t){if(t||(t=o?.mid||ye()?.id),!t)return;let e=(o?.mid===t?o.q?.n:null)??bt("qn_"+t);try{let n=await b.resume(t);$t(t,n,e,!1,!0),at("")}catch(n){n instanceof TypeError?j()?.id==="q"?(at("אין חיבור. ננסה שוב לבד כשהחיבור יחזור."),Me()):Z(Ve,2600):Z(n.message,3e3)}}function Le(){o?.dirty&&X(),Q(),clearInterval(zt)}async function rn(){let t=o;if(!(!t?.wait||t.going)){t.going=!0,M.q();try{let e=await b.go(t.mid);o===t&&$t(t.mid,e,null)}catch(e){if(o!==t)return;t.going=!1,M.q(),at(e instanceof TypeError||e.code==="busy"?"אין חיבור. אפשר ללחוץ שוב כשהחיבור יחזור.":x(e.message))}}}M.done=({mid:t,answered:e=0,away:n=!1,missed:a=null})=>{let i=z(),s=5,p=s-e,l=i.p?.joined&&["none","partial"].includes(i.p.state);_(`${n?`<div class="qnote" role="status">${a?`הזמן לשאלה ${a} נגמר בזמן שיצאת`:"החידון ננעל בזמן שיצאת"}. התשובות שנקלטו בזמן נספרות.</div>`:""}<div class="qend"><img src="${lt("welcome")}" alt=""><h2>עשית את שלך!</h2><p>החידון הושלם. עכשיו מחכים למכבי.</p><div class="okline">${G.check}${e} מתוך ${s} תשובות נקלטו בשרת</div>${p>0?`<p class="empty" style="margin-top:8px">${p===1?"שאלה אחת נשארה":`${p} שאלות נשארו`} בלי תשובה: הזמן נגמר לפני שנקלטה תשובה.</p>`:""}
      <p class="empty" style="margin-top:14px">הניקוד והתשובות הנכונות יפורסמו אחרי המשחק, יחד עם תוצאות הניחושים.</p></div>
      ${l&&i.m?.id===t?`<button class="btn" data-a="p:predict" style="margin-top:16px">ועכשיו - הניחוש מול ${x(i.m.opponent)} ›</button>`:""}<button class="btn ghost" data-a="hub" style="margin-top:10px">חזרה ל-Yellow League</button>`)},M.results=async({mid:t})=>{t||(t=ye()?.id),_('<p class="empty" style="text-align:center;margin-top:30px">טוען...</p>');let e=g.quizzes.find(m=>m.matchId===t)||g.pub?.find(m=>m.matchId===t)||{opponent:""},[n,a,i]=await Promise.all([b.result(t),b.reveal(t),b.crowd(t)]);if(j()?.id!=="results")return;if(!a)return _(`<div class="card">${pt(G.cal,"התוצאות עוד לא פורסמו","הן יתפרסמו אחרי המשחק, יחד עם תוצאות הניחושים.")}</div>`);g.res[t]=n||null;let s=g.me,p=i?.pct||{},c=(n?n.rows:a.map(m=>({id:m.id,given:null,ok:!1,voided:m.voided,ms:null,pts:m.voided?2:0,none:!0}))).map(m=>{let y=a.find(te=>te.id===m.id);if(!y)return"";let U=m.voided||y.voided,P=He(y,m.given);return`<details class="qa"><summary><span class="mk ${U?"vd":m.ok?"ok":""}">${U?"+":m.ok?"✓":"0"}</span><div>${x(y.text)}${U?'<br><small style="font-weight:600;color:var(--ink2)">השאלה נפסלה</small>':""}</div>${n?`<em>${m.pts}</em>`:""}</summary><div class="qd">${U?'<span class="vdn">השאלה נפסלה. כל מי שהתחיל את החידון מקבל עליה 2 נקודות.</span>':""}${n?`ענית: <b>${P??"לא ענית"}</b><br>`:""}התשובה הנכונה: <b>${Re(y)}</b>${y.type==="image"&&(y.revealImage||y.image)?mt(y.revealImage||y.image,t,"rimg",!0):""}${y.explain?`<br>${x(y.explain)}`:""}${p[m.id]!=null&&!U?`<br>${p[m.id]}% ענו נכון`:""}${m.ok&&m.ms!=null?` · ענית ב-${(m.ms/1e3).toFixed(1)} שניות`:""}</div></details>`}).join("");if(!n)return _(`<div class="card">${pt(G.cal,"לא השתתפת בחידון הזה","אלה היו השאלות והתשובות. נתראה בחידון הבא.")}</div><div class="card"><div class="h2">השאלות והתשובות</div>${c}</div><button class="btn ghost" data-a="q:table" style="margin-top:12px">לטבלאות</button>`);let v=n.points>=8,$=s?.change>0||i?.avg!=null&&n.points>i.avg,h=s?.month?`ב${yt(s.month)}`:"בחודש";_(`<div class="card rev"><div class="res10"><div><div class="lbl">החידון מול ${x(e.opponent)}</div><div class="big" dir="ltr">${n.points}<small>/${10}</small></div><div class="lbl">${n.correct} תשובות נכונות מתוך 5</div><p style="font-weight:800;margin-top:6px">${v?"רואים שאתה חי את מכבי":"במחזור הבא חוזרים חזקים"}</p></div><img src="${lt(v||$?"celebrate":"encourage")}" alt=""></div>
      <div class="rk3"><div><b>${n.roundShared?"=":""}${n.roundPos??"-"}</b><span>במחזור, מתוך ${n.roundN??"-"}</span></div><div><b>${W(s)} ${et(s?.change)}</b><span>בעונה</span></div><div><b>${s?.monthPos!=null?(s.monthShared?"=":"")+s.monthPos:"-"}</b><span>${h}</span></div></div></div>
      <div class="card"><div class="h2">שאלה אחרי שאלה</div>${c}</div>
      <div class="two"><button class="btn ghost" data-a="q:share:${x(t)}">שיתוף התוצאה</button><button class="btn ghost" data-a="q:table">לטבלאות</button></div><p class="note">בשיתוף: ניקוד ומקום. בלי התשובות.</p>`),(v||$)&&pn()};let Ee=(t,e)=>`<div class="trq ${e?"me":""}"><i class="rk ${t.pos<=3?"g":""}" style="font-style:normal">${W(t)}</i><span><bdi>${x(t.nickname||"אוהד")}</bdi>${e?" (אני)":""}</span><b>${t.total}</b></div>`,Ct=(t,e,n)=>{let a=(t||[]).slice(0,100),i=a.some(s=>s.uid===V);return a.length?a.map(s=>Ee(s,s.uid===V)).join("")+(!i&&e?.pos?`<div class="dots">⋯</div>${Ee({...e,nickname:g.profile?.nickname},!0)}`:""):`<div class="card"><p class="empty">${n}</p></div>`};M.table=async({t="round",c:e}={})=>{let n=g.me,a=n?.month||L(D()).slice(0,7),i=n?.matchId||g.quizzes.filter(l=>l.status==="published").pop()?.matchId,s=`<div class="tabs2 four">${[["round","מחזור"],["month",yt(a)],["season","עונה"],["contests","תחרויות"]].map(([l,c])=>`<button class="${t===l?"on":""}" data-a="q:tab:${l}">${c}</button>`).join("")}</div>`;_(`${s}<p class="empty" style="text-align:center;margin-top:20px">טוען...</p>`);let p="";if(t==="round"){let[l,c]=i?await Promise.all([b.roundTable(i),b.result(i)]):[null,null],v=g.quizzes.find($=>$.matchId===i);p=`${l&&v?`<p class="lbl" style="margin-bottom:8px">החידון מול ${x(v.opponent)} · ${l.n} משתתפים</p>`:""}${Ct(l?.top,c&&{pos:c.roundPos,shared:c.roundShared,total:c.points},"הטבלה של המחזור תופיע אחרי פרסום החידון.")}`}else if(t==="month"){let l=await b.monthTable(F,a);p=`${Ct(l?.top,n?.month===a&&{pos:n.monthPos,shared:n.monthShared,total:n.monthTotal},"הטבלה החודשית תתמלא אחרי החידון הראשון בחודש.")}<p class="note">טבלה חודשית קבועה. כל חודש מתחיל מאפס.</p>`}else if(t==="season"){let l=await b.seasonTable(F);p=ae()+Ct(l?.top,n,"הטבלה תתמלא אחרי החידון הראשון.")}else{let l=g.contests;if(!l.length)p='<div class="card"><p class="empty">כרגע אין תחרות. כשתיפתח תחרות, התאריכים והתנאים יתפרסמו כאן מראש.</p></div>';else{let c=l.find(h=>h.id===e)||l.find(h=>h.from<=L(D())&&h.to>=L(D()))||l[l.length-1],v=await b.contestTable(c.id),$=(n?.contests||[]).find(h=>h.id===c.id);p=l.map(h=>`<button class="ctl ${h.id===c.id?"on":""}" data-a="q:ct:${x(h.id)}"><b>${x(h.name)}</b><span>${dt(h)}</span>${h.prize?`<em>תחרות עם פרסים · ${x(h.prize)}</em>`:""}</button>`).join("")+`<div class="h2" style="margin:14px 0 8px">${x(c.name)}</div>${Ct(v?.top,$,c.from>L(D())?`התחרות מתחילה ב-${dt(c).split("–")[0]}.`:"הטבלה תתמלא אחרי החידון הראשון בתחרות.")}`}}j()?.id==="table"&&_(`${s}${p}<p class="note">100 המובילים, והשורה שלך תמיד למטה. בשוויון: יותר חידונים מושלמים (10 מתוך 10), ואז זמן כולל קצר יותר בתשובות הנכונות. אין הגרלה.</p>`)},M.contests=()=>E("table",{t:"contests"},!0),M.mine=async()=>{_('<p class="empty" style="text-align:center;margin-top:30px">טוען...</p>');let t=g.pub=(await b.published(F)).slice(0,12),e=await Promise.all(t.map(n=>b.result(n.matchId)));j()?.id==="mine"&&_(t.length?t.map((n,a)=>`<button class="trq" style="width:100%" data-a="q:res:${x(n.matchId)}"><span>מול ${x(n.opponent)} · ${I(n.kickoff)}</span><b>${e[a]?`${e[a].points}/${10}`:"-"}</b></button>`).join("")+'<p class="note">אין משחק חוזר על חידון שעבר. אפשר לראות את התשובות וההסברים אחרי הפרסום.</p>':'<div class="card"><p class="empty">עוד לא פורסם חידון.</p></div>')};let ln=t=>x(t).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").split(/\r?\n\s*\r?\n/).map(e=>e.trim()).filter(e=>e&&e!=="---"&&!e.startsWith("&gt;")).map(e=>e.startsWith("## ")?`<h2>${e.slice(3)}</h2>`:e.startsWith("# ")?`<h1>${e.slice(2)}</h1>`:e.startsWith("- ")?`<ul>${e.split(`
`).map(n=>`<li>${n.replace(/^- /,"")}</li>`).join("")}</ul>`:`<p>${e}</p>`).join("");function dn(t){let e=kt(k)?k:R,n={how:`<b>שני אתגרים נפרדים, חוויה אחת</b><p class="empty" style="margin-top:6px;line-height:1.55">${C?"הניחוש הצהוב: 8 שאלות על המשחק הקרוב. אפשר לשנות עד שריקת הפתיחה. עד 10 נקודות במשחק, ובונוס כשמעטים צדקו. טבלה וליגות חברים. בלי פרסים.<br><br>":""}מבחן המכביסטים: 5 שאלות על מכבי והיריבה. נסגרת בחצות, לפני יום המשחק. 10 נקודות, ניסיון אחד. טבלה לכל מחזור, טבלה חודשית וטבלת עונה. כשנפתחת תחרות עם פרסים, התנאים מתפרסמים מראש.<br><br>${C?"הניקוד והטבלאות נפרדים לגמרי. התוצאות של שתיהן מתפרסמות אחרי המשחק.":"התוצאות מתפרסמות אחרי המשחק."}</p>`,terms:'<div class="terms" id="terms"><p class="load">טוען את התקנון...</p></div>'}[t],a=document.createElement("div");a.innerHTML=`<div class="ov on vis" style="z-index:5300;display:flex;opacity:1"><div class="sheet" style="transform:none" role="dialog" aria-modal="true"><div class="grab"></div>${n}<button class="btn" data-x="1" style="margin-top:14px">סגירה</button></div></div>`,e.r.querySelector(".w").append(a),a.addEventListener("click",i=>{(i.target.closest("[data-x]")||i.target.classList.contains("ov"))&&a.remove()}),t==="terms"&&fetch(xt).then(i=>i.ok?i.text():Promise.reject(i.status)).then(i=>{let s=a.querySelector("#terms");s&&(s.innerHTML=ln(i))}).catch(()=>{let i=a.querySelector("#terms");i&&(i.innerHTML="<p>התקנון לא נטען. אפשר לנסות שוב.</p>")})}let Pe;function Z(t,e=2200){let a=(kt(k)?k:kt(R)?R:k).$("#toast");a.textContent=t,a.classList.add("on"),clearTimeout(Pe),Pe=setTimeout(()=>a.classList.remove("on"),e)}function pn(){if(Ae())return;let t=document.createElement("div");t.className="conf",t.style.zIndex=5200,t.innerHTML=Array.from({length:40},(e,n)=>`<i style="left:${Math.random()*100}%;background:${["#FFD400","#0A2A66","#1E4FB8","#fff"][n%4]};animation-delay:${Math.random()*.4}s"></i>`).join(""),k.r.querySelector(".w").append(t),setTimeout(()=>t.remove(),1800)}async function cn(t){let e=g.res[t],n=g.quizzes.find(i=>i.matchId===t);if(!e)return;let a=`${e.points}/${10} במבחן המכביסטים של Yellow League${n?`, החידון מול ${n.opponent}`:""}. מקום ${e.roundShared?"=":""}${e.roundPos} במחזור מתוך ${e.roundN}.`;try{navigator.share?await navigator.share({text:a}):(await navigator.clipboard.writeText(a),Z("הועתק"))}catch(i){i.name!=="AbortError"&&Z(a,4e3)}}async function gn(t){if(!C)return;let e=z();o&&Le(),o=null;let n=A.findIndex(a=>a.l==="hub");if(await Gt(n>=0?n+1:0),n<0&&(A=[],J()),t==="predict")return C.go("predict");if(t==="join")return C.go("join");if(t==="league")return C.go("league");if(t==="reveal")return C.go("reveal",{id:e.m?.id})}let Ne={hub:()=>Xe(),back:()=>history.back(),exit:()=>{o&&j()?.id==="q"||Gt(0)},"q:retry":()=>J(),"q:join":()=>E(g.profile?"home":"join"),"q:home":()=>E("home"),"q:ready":()=>E(g.profile?"ready":"join"),"q:resume":()=>{let t=z();return o=null,E("q"),qt(t.m?.id)},"q:start":()=>on(),"q:results":()=>E("results",{mid:z().m?.id}),"q:res":t=>E("results",{mid:t}),"q:table":()=>E("table",{t:"round"}),"q:mine":()=>E("mine"),"q:contests":()=>E("table",{t:"contests"}),"q:season":()=>E("table",{t:"season"}),"q:tab":t=>{j().p={t},J()},"q:ct":t=>{j().p={t:"contests",c:t},J()},"q:share":t=>cn(t),"q:jok":()=>{wt(),S.ok=!S.ok,M.join()},"q:jpar":()=>{wt(),S.parent=!S.parent,M.join()},"q:dojoin":()=>qe(),"q:go":()=>rn(),"q:confirm":()=>{if(o&&At(o.q,o.val))return Ie(!0)},sheet:t=>dn(t),zoom:()=>{let t=document.createElement("div");t.className="ov on",t.style.cssText="z-index:5400;display:grid;place-items:center;padding:20px;opacity:1",t.innerHTML=`<div class="zoomimg">${mt(o?.q.image,o?.mid)}</div>`,k.r.querySelector(".w").append(t),t.addEventListener("click",()=>t.remove())},v:t=>{!o||o.busy||(o.val=Number(t),k.r.querySelectorAll('.opt[data-a^="v:"]').forEach(e=>{let n=e.dataset.a===`v:${o.val}`;e.classList.toggle("on",n),e.setAttribute("aria-pressed",n)}),_t(!0))},sc:(t,e)=>{if(!o||o.busy)return;t=+t,e=+e;let n=Array.isArray(o.val)?[...o.val]:["-","-"],a=n[t]==="-"?e>0?-1:0:n[t];n[t]=Math.max(0,Math.min(15,a+e)),n[1-t]==="-"&&(n[1-t]=0),o.val=n,M.q(),_t(!0)},or:t=>{if(!o||o.busy)return;let e=[...o.val||[]],n=e.indexOf(t);n>=0?e.splice(n):e.push(t),o.val=e,M.q(),_t(!0)}};async function _e(t){let e=t.target.closest("[data-a]");if(!e||e.dataset.busy||e.disabled)return;let n=e.dataset.a;if(n.startsWith("p:"))return gn(n.slice(2));let[a,...i]=n.startsWith("q:")?(()=>{let c=n.split(":");return[`q:${c[1]}`,...c.slice(2)]})():n.split(":"),s=Ne[a];if(!s)return;let p=s(...i);if(!p?.then)return;e.dataset.busy="1";let l=setTimeout(()=>{e.style.opacity=".5"},150);try{await p}catch(c){console.error("yl action",a,c),Z("משהו השתבש. אפשר לנסות שוב",3e3)}finally{clearTimeout(l),delete e.dataset.busy,e.style.opacity=""}}Wt.r.addEventListener("click",_e);function fn(t){let e=t.target.id;if(e==="qn"&&wt(),e==="qbd"){let n=t.target.value.replace(/\D/g,"").slice(0,8);t.target.value=[n.slice(0,2),n.slice(2,4),n.slice(4)].filter(Boolean).join("/"),wt(),k.$("#qage").innerHTML=ze();let a=k.$("#err");a&&(a.style.display="none")}if(e==="qin"&&o){if(o.q.type==="year"){let n=t.target.value.replace(/\D/g,"").slice(0,4);t.target.value=n,o.val=n?Number(n):null}else o.val=t.target.value;_t(!1)}}function un(t){t.key==="Enter"&&(t.target.id==="qin"&&(t.preventDefault(),Ne["q:confirm"]()),(t.target.id==="qn"||t.target.id==="qbd")&&(t.preventDefault(),qe()))}let Ce=()=>{if(document.hidden){o?.dirty&&X();return}if(o&&j()?.id==="q"){qt();return}Date.now()-Rt>6e4&&r().then(()=>{H(),j()?.id==="home"&&J()}).catch(()=>{})},Ot=()=>{o&&j()?.id==="q"&&navigator.onLine!==!1&&(qt(),o?.dirty&&X()),H()};document.addEventListener("visibilitychange",Ce),window.addEventListener("online",Ot),window.addEventListener("offline",Ot);let xn=setInterval(()=>{document.hidden||H()},3e4);return{ready:r().then(()=>(H(),null)).catch(t=>(console.error("yl load",t),t)),redraw:()=>H(),refresh:async()=>{await r(),H()},destroy(){It=!0,Q(),gt(),clearInterval(xn),window.removeEventListener("popstate",me),document.removeEventListener("visibilitychange",Ce),window.removeEventListener("online",Ot),window.removeEventListener("offline",Ot),Wt.h.remove(),R.h.remove(),k.h.remove(),document.documentElement.style.overflow=""}}}export{Ln as mountYellowLeague};
