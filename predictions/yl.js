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
.cdcap{position:relative;z-index:1;text-align:center;font-size:12px;color:rgba(255,255,255,.8);margin-bottom:2px}
/* §886: הרצועה - המשחק בצד הימני, התגית בצד השמאלי */
.ahead .match+.tag{margin-top:2px}
.match small{line-height:1.4}
.pts.bon{grid-template-columns:110px minmax(0,1fr) 46px}.pts.bon .tr i{background:var(--y)}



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
`;var He=`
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
/* §886: רצועת ה-hub מחדש - שורה עליונה (תווית + תגית בצד השמאלי), המשחק בגדול, מועד ומקום, שעון רק ביממה האחרונה */
.ylb{padding:14px 16px 16px}
.ylbt{display:flex;align-items:center;justify-content:space-between;position:relative;z-index:1;margin-bottom:6px}
.ylbt>span{font-size:12px;font-weight:800;color:var(--y);letter-spacing:.3px}
.ylbt .tag{font-size:13px;padding:6px 8px 5px}
.ylv{display:block;position:relative;z-index:1;font-size:22px;font-weight:900;line-height:1.2}
.ylv i{font-style:normal;color:var(--y)}
.ylw{position:relative;z-index:1;display:flex;flex-wrap:wrap;align-items:center;gap:4px;font-size:14px;color:rgba(255,255,255,.85);margin-top:4px}
.ylw svg{width:14px;height:14px;flex:none}
.ylb .ylcd{margin-top:12px}
/* §886: שם המשחק = תגית (נייבי לניחוש הצהוב, צהוב למבחן המכביסטים), הטקסט שבתוך הכרטיס רגיל */
.gn{display:inline-block;width:auto;font-size:12px;font-weight:800;line-height:1;padding:5px 10px 4px;border-radius:99px;background:#0A2A66;color:#FFD400;letter-spacing:.1px;white-space:nowrap}
.gn.q{background:#FFD400;color:#0A2A66}
.gn.lg{font-size:15px;padding:6px 12px 5px}
.lgc .hd b.gn{display:inline-block;font-size:15px;font-weight:900;line-height:1;margin-bottom:5px}
.lgc .hd span{display:block}
.lgc.pc{border:2px solid #0A2A66}
.lgc.qc{border:2px solid #E6C200}
.lgc+.lgc{margin-top:16px}
.ylsec{font-size:14px;font-weight:700;color:var(--ink2);margin:16px 2px -4px}
.lr .lt small.gn{display:inline-block;font-size:11px;font-weight:800;letter-spacing:.1px;color:#FFD400;margin-bottom:3px}
.lr .lt small.gn.q{color:#0A2A66}
.two-lg.st2>div{border:1.5px solid rgba(255,255,255,.28)}
.two-lg>div>b.gn{display:inline-block;font-size:13px;margin-bottom:5px;color:#0A2A66;background:#fff}
.two-lg>div>b.gn.q{background:#FFD400}
.ylinv .ih b.gn{display:inline-block;font-size:14px;margin:3px 0 4px;color:#0A2A66;background:#fff}
.ylinv .ih b.gn.q{background:#FFD400}
/* §886: הכותרת והתגית באותה שורה - התגית בצד השמאלי */
.qhh{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
.qhh h2{margin:0 0 6px}
.qhh .tag{margin-top:2px}
/* §886: איך זה עובד - שורה לכל דבר */
.hw{margin-top:8px}
.hw>div{display:flex;align-items:center;gap:12px;padding:9px 0;border-top:1px solid var(--line)}
.hw>div:first-child{border-top:0}
.hw .li{flex:none;width:40px;height:40px;border-radius:12px;background:#0A2A66;display:grid;place-items:center}
.hw .li.q{background:#FFD400}.hw .li.n{background:var(--lb)}
.hw .li img,.hw .li svg{width:24px;height:24px}
.hw p{font-size:15px;line-height:1.4;color:var(--ink)}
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
.cnt-dial{position:relative;width:min(280px,72vw);height:min(280px,72vw)} /* §886 (רמי): העיגול הצהוב גדול יותר */
.cnt-dial svg{width:100%;height:100%;transform:rotate(-90deg)}
.cnt-dial circle{fill:none;stroke-width:10}
.cnt-dial .bg{stroke:rgba(255,255,255,.15)}
.cnt-dial .fg{stroke:#FFD400;stroke-linecap:round;stroke-dasharray:327}
.cnt-dial .fg.run{animation:dial .8s linear forwards}
.cnt-dial b{position:absolute;inset:0;display:grid;place-items:center;font:900 150px/1 Rubik,system-ui,sans-serif;color:#FFD400;animation:pop .35s cubic-bezier(.3,1.6,.5,1)}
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
.qa summary div{flex:1;min-width:0;line-height:1.3}
.qa summary div small{display:block;font-size:12.5px;font-weight:600;color:var(--ink3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.qa summary div b{display:block;font-size:15px;font-weight:800}
.qa .chv{font-style:normal;flex:none;color:var(--ink3);font-weight:800;font-size:18px;transition:transform .2s}
.qa[open] .chv{transform:rotate(-90deg)}
.qa .qd .qfull{display:block;font-weight:700;color:var(--ink);margin-bottom:4px}
.qa .qd p{margin-top:6px}
.qa .qd .meta{display:block;margin-top:6px;font-size:12.5px;color:var(--ink3)}
.qhint{font-size:13px;color:var(--ink3);margin:-4px 0 6px}
.qa summary .ar{display:flex;align-items:center;flex-wrap:wrap;gap:6px;margin-top:3px}
.qa summary .ans{display:inline-block;background:#FFF4B8;border:1px solid #F2D64B;color:var(--ink);border-radius:8px;padding:2px 8px;font-size:14px;font-weight:800}
.qa summary .pc{font-size:12px;font-weight:700;color:var(--ink3)}
.qa .qd .qb{margin:6px 0 0;padding-inline-start:18px;list-style:disc}
.qa .qd .qb li{margin:2px 0}
.stand{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px;background:#0A2A66;color:#fff;border-radius:12px;padding:9px 12px;margin-top:10px}
.stand b{font-size:17px;font-weight:900;color:#FFD400}
.stand span{font-size:14px;font-weight:700}
/* §886: תיבת פרסים אחת */
.przall{background:#fff;border-radius:var(--r);box-shadow:var(--sh);padding:12px 14px;margin-top:12px;border:2px solid #F2D64B}
.przall .pah{display:flex;align-items:center;gap:8px;margin-bottom:8px}.przall .pah svg{width:28px;height:28px}.przall .pah b{font-size:17px;font-weight:900}
.przall .pr{display:block;width:100%;text-align:start;padding:8px 10px;border-radius:12px;margin-top:6px}
.przall .pr.hi{background:linear-gradient(135deg,#FFE14D,#FFD400);box-shadow:inset 0 -3px 0 var(--yd)}
.przall .pr b{display:block;font-size:15px;font-weight:900}
.przall .pr span{display:block;font-size:13px;color:var(--ink2);line-height:1.35}
.przall>small{display:block;font-size:11.5px;color:var(--ink3);margin-top:8px}.przall .pr small{display:block;font-size:11.5px;color:var(--ink3);margin-top:2px}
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
`;var qn="quiz-v1";function Re(p,u,j,{api:G,now:z=()=>Date.now()}={}){let _=l=>l==null?null:typeof l=="string"?Date.parse(l):l.toMillis?l.toMillis():+l,It=l=>/permission|PERMISSION_DENIED/i.test(String(l&&(l.code||l.message))),P=async(...l)=>{try{let x=await p.getDoc(p.doc(u,...l));return x.exists()?{id:x.id,...x.data()}:null}catch(x){if(It(x))return null;throw x}},xt=async l=>{try{return(await p.getDocs(l)).docs.map(x=>({id:x.id,...x.data()}))}catch(x){if(It(x))return[];throw x}},mt=(l,x=null)=>{try{return typeof l=="string"?JSON.parse(l):l??x}catch{return x}},Mt=0,lt=()=>z()+Mt,Et=l=>{if(l?.serverNow){let x=Date.parse(l.serverNow)-z();isNaN(x)||(Mt=x)}return l},b=()=>P("settings","quiz"),w=async()=>!!await P("predTesters",j),tt=()=>P("quizProfiles",j),Ut=async()=>(await P("gameProfiles",j))?.nickname||null,ht=l=>P("predMatches",l);async function Wt(l,x=21){let E=p.query(p.collection(u,"quizzes"),p.where("kickoff",">=",new Date(z()-x*864e5)));return(await xt(E)).filter(Q=>Q.seasonId===l).sort((Q,B)=>_(Q.lockAt)-_(B.lockAt))}async function pt(l){let x=p.query(p.collection(u,"quizzes"),p.where("seasonId","==",l),p.where("status","==","published"));return(await xt(x)).sort((E,Q)=>_(Q.lockAt)-_(E.lockAt))}let dt=async l=>(await xt(p.query(p.collection(u,"quizContests"),p.where("seasonId","==",l)))).sort((x,E)=>x.from<E.from?-1:1),J=l=>P("quizMe",`${l}_${j}`);async function f(l){let x=await P("quizResults",`${l}_${j}`);return x&&{...x,rows:mt(x.rows,[])}}async function Lt(l){let x=await P("quizReveal",l);return x?mt(x.questions,null):null}async function bt(l){let x=await P("quizCrowd",l);return x?{...x,pct:mt(x.pct,{})}:null}let vt=l=>P("quizRoundTables",l),ot=l=>P("quizStandings",l),D=(l,x)=>P("quizStandings",`${l}_${x}`),yt=l=>P("quizContestTables",l);async function O(l){await p.updateDoc(p.doc(u,"members",j),{birthDate:l})}let S=async l=>Et(await G(l)),Y=l=>S({action:"state",...l?{matchId:l}:{}}),M=({nickname:l,parentOk:x})=>S({action:"join",nickname:l,terms:qn,parentOk:x===!0}),kt=l=>S({action:"start",matchId:l}),Pt=l=>S({action:"resume",matchId:l}),Nt=l=>S({action:"go",matchId:l}),et=0;return{ms:_,serverNow:lt,sync:Et,nextSeq:(l=0)=>et=Math.max(et+1,Math.floor(lt()),l+1),settings:b,isTester:w,profile:tt,gameNick:Ut,match:ht,near:Wt,published:pt,contests:dt,me:J,result:f,reveal:Lt,crowd:bt,roundTable:vt,seasonTable:ot,monthTable:D,contestTable:yt,saveBirthDate:O,state:Y,join:M,start:kt,resume:Pt,go:Nt,select:(l,x,E,Q)=>S({action:"select",matchId:l,qid:x,value:E,seq:Q}),next:(l,x,E,Q)=>S({action:"next",matchId:l,qid:x,...E!==void 0?{value:E,seq:Q}:{}})}}function Dt(p,u){if(u==null)return!1;switch(p.type){case"mc":case"image":return Number.isInteger(u);case"year":return Number.isInteger(u)&&u>=p.range[0]&&u<=p.range[1];case"score":return Array.isArray(u)&&u.length===2&&u.every(j=>Number.isInteger(j)&&j>=0&&j<=15);case"typed":case"hints":return typeof u=="string"&&u.trim().length>0&&u.length<=60;case"order":return Array.isArray(u)&&u.length===p.items.length;default:return!1}}var rt=p=>String(p??"").replace(/[&<>"']/g,u=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[u]);function Qe(p,u){if(u==null||u==="")return null;switch(p.type){case"mc":case"image":return rt(p.options[u]);case"score":return`<bdi dir="ltr">${u[0]}:${u[1]}</bdi>`;case"order":return u.map((j,G)=>`${G+1}. ${rt(p.items.find(z=>z.id===j)?.t)}`).join(" · ");default:return rt(u)}}function Ue(p){switch(p.type){case"mc":case"image":return rt(p.options[p.answer]);case"score":return`<bdi dir="ltr">${p.answer[0]}:${p.answer[1]}</bdi>`;case"order":return p.items.map((u,j)=>`${j+1}. ${rt(u.t)}`).join(" · ");case"typed":case"hints":return rt(p.accept[0]);default:return rt(p.answer)}}var An=["זונה","שרמוטה","כוס","מניאק","בן זונה","fuck","shit","nazi","נאצי","admin","מנהל","yellowzone","הבית הצהוב"];function We(p){return String(p||"").trim().toLowerCase().replace(/[ךםןףץ]/g,u=>({ך:"כ",ם:"מ",ן:"נ",ף:"פ",ץ:"צ"})[u]).replace(/[^0-9a-zא-ת _]/g,"").replace(/[\s_]+/g,"_").replace(/^_|_$/g,"")}function Ve(p){let u=String(p||"").trim(),j=We(u);if(u.length<2)return"לפחות 2 תווים";if(u.length>20)return"עד 20 תווים";if(j.length<2)return"צריך לפחות 2 אותיות או ספרות";if(/[^0-9A-Za-zא-ת _.\-'"]/.test(u))return"רק אותיות, ספרות, רווח, נקודה, מקף";let G=j.replace(/_/g,"");return An.some(z=>G.includes(We(z).replace(/_/g,"")))?"השם הזה לא אפשרי":null}var Ge="Asia/Jerusalem",g=p=>String(p??"").replace(/[&<>"']/g,u=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[u]),Tt=p=>p==null?"-":String(Math.round(p)/10),V=p=>p?.pos==null?"-":`<bdi dir="ltr" style="white-space:nowrap">${p.shared?"=":""}${p.pos}</bdi>`,at=p=>p>0?`<em class="up" style="font-style:normal">▲${p}</em>`:p<0?`<em class="dn" style="font-style:normal">▼${-p}</em>`:"",St=(p,u='stroke-width="2.2"')=>`<svg viewBox="0 0 24 24" fill="none" stroke="#0A2A66" ${u} aria-hidden="true">${p}</svg>`,F={lock:'<svg viewBox="0 0 24 24" fill="#0A2A66" aria-hidden="true"><rect x="4" y="10" width="16" height="12" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="#0A2A66" stroke-width="2.4"/></svg>',check:St('<path d="m5 12 5 5 9-10"/>','stroke-width="3"'),cal:St('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>'),pin:'<svg viewBox="0 0 24 24" fill="none" stroke="#FFD400" stroke-width="2.4" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',home:St('<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/>'),info:St('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>'),off:St('<path d="M2 9a15 15 0 0 1 20 0M5 13a10 10 0 0 1 14 0M9 17a4 4 0 0 1 6 0"/><path d="M3 3l18 18"/>')},Qt='<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M12 6h16v8a8 8 0 0 1-16 0z" fill="#fff" stroke="#0A2A66" stroke-width="2"/><path d="M12 9H7a5 5 0 0 0 5 7M28 9h5a5 5 0 0 1-5 7" fill="none" stroke="#0A2A66" stroke-width="2"/><path d="M20 22v6M14 34h12l-2-6h-8z" fill="#0A2A66"/></svg>',Je=(p,u)=>`<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M32 10 44 6q6 8 12 0l12 4 22 16-10 16-10-6v56H30V36l-10 6L10 26z" fill="${p}" stroke="#0A2A66" stroke-width="3" stroke-linejoin="round"/><text x="50" y="50" dominant-baseline="central" text-anchor="middle" font-size="36" font-weight="900" fill="${p==="#FFD400"?"#0A2A66":"#fff"}" font-family="Rubik,Arial">${u}</text></svg>`,Dn={home:"מבחן המכביסטים",join:"הצטרפות למבחן המכביסטים",ready:"לפני החידון",q:"מבחן המכביסטים",done:"החידון הושלם",results:"תוצאות החידון",table:"הטבלאות",mine:"החידונים שלי",contests:"תחרויות"},Ze="אין חיבור. אפשר לנסות שוב";function On({card:p,F:u,db:j,uid:G,member:z={},pred:_=null,api:It,settings:P,assets:xt="/predictions/",termsUrl:mt="/predictions/quiz-terms.md",now:Mt=()=>Date.now(),hosts:lt=[],waitFor:Et=null}){let b=Re(u,j,G,{api:It,now:Mt}),w=b.ms,tt=P.seasonId,Ut=(t,e)=>{let n=/^qimg:([0-9a-f]{16})$/.exec(t||"");return n?`/quiz/img?m=${encodeURIComponent(e)}&i=${n[1]}`:t||""},ht=(t,e,n="",a=!1)=>{let i=Ut(t,e),s=i.startsWith("/");return`<img${n?` class="${n}"`:""} src="${g(s?(lt[0]||"")+i:i)}"${s?` data-qp="${g(i)}" data-qh="0"`:""} alt=""${a?' loading="lazy"':""}>`},Wt=t=>{let e=t.target;if(e?.tagName!=="IMG"||!e.dataset.qp)return;let n=+e.dataset.qh+1;n<lt.length&&(e.dataset.qh=n,e.src=lt[n]+e.dataset.qp)},pt=t=>`${xt}${t}`,dt=t=>pt(`bull-${t}.webp`),J={ball:`<img src="${pt("ball-yellow.webp")}" alt="">`,wreath:`<img src="${pt("wreath-navy.webp")}" alt="">`},f={ready:!1,profile:null,nick:null,quizzes:[],contests:[],me:null,att:{},res:{},pm:{},off:!1},Lt=!1,bt=t=>`yz_quiz_${G}_${t}`,vt=t=>{try{return JSON.parse(localStorage.getItem(bt(t)))}catch{return null}},ot=(t,e)=>{try{e==null?localStorage.removeItem(bt(t)):localStorage.setItem(bt(t),JSON.stringify(e))}catch{}},D=()=>b.serverNow(),yt=(t,e)=>new Intl.DateTimeFormat("he-IL",{timeZone:Ge,...e}).format(new Date(w(t))),O=t=>yt(t,{weekday:"long"}).replace("יום ",""),S=t=>yt(t,{hour:"2-digit",minute:"2-digit",hour12:!1}),Y=t=>yt(t,{day:"numeric",month:"numeric"}),M=t=>new Intl.DateTimeFormat("en-CA",{timeZone:Ge}).format(new Date(w(t))),kt=t=>t?new Intl.DateTimeFormat("he-IL",{month:"long",timeZone:"UTC"}).format(new Date(t+"-15T12:00:00Z")):"",Pt=t=>M(t)===M(D())?"היום":M(t)===M(D()+864e5)?"מחר":`ב${O(t)}`,Nt=t=>S(w(t)-1)==="23:59",et=t=>{if(!Nt(t)){let n=w(t);return`אפשר לשחק עד ${M(n)===M(D())?"היום":`${O(n)} ${Y(n)}`} ב-${S(n)}`}let e=w(t)-1;return M(e)===M(D())?"אפשר לשחק עד הלילה ב-23:59":`אפשר לשחק עד ${O(e)} ${Y(e)} ב-23:59`},_t=t=>`<bdi dir="ltr">${t.split("-").reverse().slice(0,2).map(Number).join(".")}</bdi>`,Ct=t=>`${_t(t.from)} עד ${_t(t.to)}`,le=t=>f.quizzes.find(e=>e.matchId===t)||null,l=null,x=0,E=()=>l||(l=Q().finally(()=>{l=null}));async function Q(){let[t,e,n,a]=await Promise.all([b.profile(),b.near(tt),b.contests(tt),b.gameNick().catch(()=>null)]);Object.assign(f,{profile:t,quizzes:e,contests:n,nick:a});let i=D(),s=e.filter(r=>["open","locked","published","cancelled","approved"].includes(r.status)&&w(r.lockAt)>i-4*864e5),d=await Promise.all(s.filter(r=>!(r.matchId in f.pm)).map(async r=>[r.matchId,await b.match(r.matchId).catch(()=>null)]));for(let[r,c]of d)f.pm[r]=c;t&&(f.me=await b.me(tt),await Promise.all(s.map(async r=>{if(r.status==="published"){(!(r.matchId in f.res)||!f.res[r.matchId])&&(f.res[r.matchId]=await b.result(r.matchId)||null);return}if(["open","locked"].includes(r.status)){if(vt("done_"+r.matchId)){f.att[r.matchId]={done:!0};return}try{let c=await b.state(r.matchId);f.att[r.matchId]=c.attempt||null,c.attempt?.done&&ot("done_"+r.matchId,1)}catch(c){c.code==="closed"?f.off=!0:f.att[r.matchId]=void 0}}}))),f.ready=!0,x=Date.now()}function B(){let t=D(),e=_?.snap?.(),n=!!(e&&e.on&&e.ready),a=v=>v&&{...f.pm[v.id||v.matchId]||{},...v,id:v.id||v.matchId},i=null,s="pause";if(n){let{open:v,last:$,next:h}=e;$?.status==="published"&&!v&&t-w($.publishedAt||$.kickoff)<24*36e5?(i=$,s="results"):v?(i=v,s="open"):$&&["open","locked","pending"].includes($.status)?(i=$,s="locked"):h&&(i=h,s="soon")}if(s==="soon"||s==="pause"){let v=f.quizzes.find(y=>y.status==="open"&&w(y.lockAt)>t),$=f.quizzes.filter(y=>(["locked","published"].includes(y.status)||y.status==="open"&&w(y.lockAt)<=t)&&t-w(y.lockAt)<2*864e5).pop(),h=f.quizzes.find(y=>y.status==="approved"&&w(y.lockAt)>t),m=v||$||!i&&h;if(m&&(!i||m.matchId!==i.id||v)){let y=f.pm[m.matchId];i={...e?.next?.id===m.matchId?e.next:{},...a({matchId:m.matchId,opponent:m.opponent,kickoff:y?.kickoff||m.kickoff})},s=y?.status==="cancelled"?"cancelled":m.status==="published"&&t-w(m.publishedAt)<24*36e5?"results":v?s==="soon"?"soon":"quiz":m===h?"soon":"locked"}}i=a(i);let d=i&&le(i.id),r=null;n&&(r={joined:e.joined,me:e.me,P:e},i?s==="cancelled"||i.status==="cancelled"?r.state="cancelled":e.open?.id===i.id?(r.n=e.n,r.total=e.total,r.state=e.n>=e.total?"full":e.n?"partial":"none",r.lockAt=e.open.lockAt):e.last?.id===i.id?r.state=i.status==="void"?"void":i.status==="published"?e.score?"results":"missed":e.lastPred?"locked":"missed":r.state="soon":r.state="pause",r.score=e.last?.id===i?.id?e.score:null);let c={joined:!!f.profile,me:f.me,qz:d};if(!i)c.state="pause";else if(!d||d.status==="skipped"||d.status==="draft")c.state=s==="soon"&&!d?"soon":"none";else if(d.status==="approved")c.state="soon";else if(d.status==="cancelled")c.state="cancelled";else if(d.status==="published")c.res=f.res[i.id],c.state=c.res?"results":"missed";else{let v=f.att[i.id],$=d.status==="open"&&t<w(d.lockAt);c.a=v,c.lockAt=d.lockAt,c.state=$?v?v.done?"done":"going":"todo":v?"done":"missed"}return c.joined&&f.off&&(c.state="pause"),{t,m:i,cycle:s,p:r,q:c,result:s==="results"&&e?.last?.id===i?.id?e.lastRes?.result:null}}let Ot=()=>f.contests.find(t=>t.prize&&t.to>=M(D()))||null,pe=()=>{let t=P.seasonPrize;return t&&t.title&&t.text?t:null},Ke=()=>{let t=pe();return t?`<div class="prz">${Qt}<div><b>${g(t.title)}</b><span>${g(t.text)}</span>${t.note?`<small>${g(t.note)}</small>`:""}</div></div>`:""},Tn=(t="")=>{let e=Ot();return e?`<div class="prz">${Qt}<div><b>תחרות עם פרסים</b><span>${g(e.name)} · ${g(e.prize)}</span><small>${Ct(e)} · התנאים מתפרסמים לפני שהתחרות מתחילה</small>${t}</div></div>`:""},Xe=()=>{let t=Ot(),e=pe();return!t&&!e?"":`<div class="przall"><div class="pah">${Qt}<b>הפרסים</b></div>${t?`<button class="pr hi" data-a="q:contests"><b>${g(t.name)}</b><span>${g(t.prize)} · ${Ct(t)}</span></button>`:""}${e?`<button class="pr" data-a="q:season"><b>${g(e.title)}</b><span>${g(e.text)}</span>${e.note?`<small>${g(e.note)}</small>`:""}</button>`:""}${t?"<small>התנאים מתפרסמים לפני שהתחרות מתחילה</small>":""}</div>`},Vt=()=>{let t=Ot();if(!t)return"";let e=String(t.name||"").trim();return`<div class="prz sm">${Qt}<div><b>פרס ${/^החודש/.test(e)?g(e):"החודש"} במבחן המכביסטים</b><span>${g(t.prize)}</span></div></div>`},Gt="8 ניחושים על המשחק הקרוב: תוצאה, כובשים ועוד. טבלה וליגות חברים.",Jt="5 שאלות על מכבי והיריבה לפני כל משחק. שעון לכל שאלה.",de=t=>`מכבי <i>נגד</i> ${g(t.opponent)}`,ce=t=>`${O(t.kickoff)} ${Y(t.kickoff)} · ${S(t.kickoff)} · ${F.pin}${g(t.home?"בלומפילד":t.stadium||"חוץ")}`,ge=t=>{let e=t.m,n=t.q.qz;return e?n?.movedTo?n.movedTo:e.movedFrom&&w(e.movedFrom)!==w(e.kickoff)?e.kickoff:null:null},fe=t=>`<b class="pp">המשחק נדחה</b> עכשיו ב${O(t)} ${Y(t)} · ${S(t)}`,Zt=(t,e,n)=>`<div class="trio"><div><b>${t[0]}</b><span>${t[1]}</span></div><div><b>${e[0]}</b><span>${e[1]}</span></div><div><b>${n[0]}</b><span>${n[1]}</span></div></div>`,ct=(t,e,n)=>`<div class="prow"><div class="pico">${t}</div><div class="ptxt"><b>${e}</b><span>${n}</span></div></div>`,ue=(t,e)=>{let n=document.createElement("div"),a=n.attachShadow({mode:"open"});return a.innerHTML=`<style>${Ye}${He}</style><div class="w">${e}</div>`,a.addEventListener("error",Wt,!0),t.append(n),{h:n,r:a,$:i=>a.querySelector(i)}},Kt=ue(p,'<div class="ylwrap" id="card"></div>');function tn(t,e){let n=t.p,a=t.m,i=(s,d,r,c)=>`<div class="lr ${e?"first":""}"><div class="li">${J.ball}</div><div class="lt"><small class="gn p">הניחוש הצהוב</small><b>${d}</b>${r?`<span>${r}</span>`:""}</div>${c||""}</div>`;if(n.P.offline&&["none","partial","full"].includes(n.state))return i(0,"נשמר במכשיר, עוד לא נקלט","יישלח לבד כשהחיבור יחזור",'<button class="go gh" data-a="p:predict">לניחוש</button>');switch(n.state){case"none":return i(0,"עוד לא ניחשת",`ננעל ${Pt(a.lockAt)} ב-${S(a.lockAt)}`,'<button class="go" data-a="p:predict">לנחש ›</button>');case"partial":return i(0,`מילאת ${n.n} מתוך ${n.total}`,"נשמר לבד. אפשר להמשיך",'<button class="go" data-a="p:predict">להמשיך ›</button>');case"full":return i(0,`ניחשת ${g(n.P.guess)}`,`אפשר לשנות עד ${M(a.lockAt)===M(t.t)?"":`${O(a.lockAt)} ${Y(a.lockAt)} `}${S(a.lockAt)}`,'<button class="go gh" data-a="p:predict">לשנות</button>');case"locked":return i(0,`ננעל${n.P.lastGuess?` · ניחשת ${g(n.P.lastGuess)}`:""}`,"הניקוד אחרי המשחק");case"results":return i(0,`${Tt(n.score.total)} נקודות במשחק`,`מקום ${V(n.me)} בעונה`,'<button class="go" data-a="p:reveal">לסיכום ›</button>');case"missed":return i(0,"הפעם לא ניחשת","במחזור הבא נחזור לנחש");case"void":return i(0,"המשחק לא נספר","אף אחד לא מקבל עליו נקודות");case"cancelled":return i(0,"המשחק בוטל","הניחושים למשחק הזה לא נספרים");case"soon":return i(0,"הניחושים ייפתחו בקרוב","");default:return i(0,"נתראה במחזור הבא","")}}function en(t,e){let n=t.q,a=(i,s,d)=>`<div class="lr ${e?"first":""}"><div class="li q">${J.wreath}</div><div class="lt"><small class="gn q">מבחן המכביסטים</small><b>${i}</b>${s?`<span>${s}</span>`:""}</div>${d||""}</div>`;switch(n.state){case"todo":return a("5 שאלות מחכות לך",et(n.lockAt).replace("אפשר לשחק ",""),'<button class="go" data-a="q:ready">לחידון ›</button>');case"going":return a("החידון באמצע",n.a?.waiting?"השאלה הבאה מחכה לך":"השעון של השאלה ממשיך לרוץ",'<button class="go" data-a="q:resume">חזרה ›</button>');case"done":return t.m&&vt("qn_"+t.m.id)!=null?a("החידון הושלם","נגמר בזמן שיצאת",'<button class="go" data-a="q:resume">לסיכום ›</button>'):a("החידון הושלם",t.cycle==="cancelled"?"החידון נספר. התוצאות למחרת ב-10:00":"התוצאות אחרי המשחק");case"results":return a(`${n.res.points}/${10} בחידון`,`מקום ${V(n.me)} בעונה`,'<button class="go" data-a="q:results">לתוצאות ›</button>');case"missed":return a("החידון נסגר","נתראה בחידון הבא");case"soon":return a("החידון ייפתח בקרוב","");case"cancelled":return a("המשחק בוטל","אין חידון במחזור הזה");case"none":return a("אין חידון במחזור הזה","נתראה בחידון הבא");default:return a("נתראה בחידון הבא","")}}let xe=(t,e,n,a,i,s="")=>`<div class="ylinv"><div class="ih"><div class="li ${e}">${t}</div><div><small>עוד משחק מחכה לך</small><b class="gn ${e||"p"}">${n}</b><span>${a}</span></div></div>${s}${z.approved===!1?"":`<button class="btn" data-a="${i}">להצטרף ל${n} ›</button>`}</div>`,me=(t,e)=>t?.joined&&!e.joined&&e.state!=="pause"?xe(J.wreath,"q","מבחן המכביסטים",Jt,"q:join",Vt()):e.joined&&t&&!t.joined&&["none","partial","full","soon","locked"].includes(t.state)?xe(J.ball,"","הניחוש הצהוב",Gt,"p:join"):"";function nn(){let t=B(),e=t.m,n=t.p,a=t.q,i=ge(t),s=h=>`<button class="ylh" data-a="hub"><div class="tag">Yellow<br>League</div><div class="ylm"><b>${e?de(e):"אין משחק בימים הקרובים"}</b><small>${h??(e?ce(e):"Yellow League חוזרת יחד עם מכבי")}</small></div><span class="chev">‹</span></button>`;if(!n?.joined&&!a.joined)return`<div class="yl"><div class="ylnew sm"><div><div class="tag" style="display:inline-block">Yellow<br>League</div><h3>${n?"שני משחקים. אפשר לשחק בשניהם.":"כמה אתם מכירים את מכבי?"}</h3><p>${e?`<b>המשחק הבא:</b> נגד ${g(e.opponent)} · ${O(e.kickoff)} ${Y(e.kickoff)} · ${S(e.kickoff)}`:"לפני כל משחק של מכבי"}</p></div><img src="${dt("welcome")}" alt=""></div>
      <div class="two-lg st2">${n?`<div><b class="gn p">הניחוש הצהוב</b><span>${Gt}</span></div>`:""}<div><b class="gn q">מבחן המכביסטים</b><span>${Jt}</span>${Vt()}</div></div>
      <button class="btn" data-a="hub">להצטרף ›</button></div>`;if(t.cycle==="results"){let h=t.result,m=n?.me,y=a.me,X=n?.state==="results"&&m?.change>0||a.state==="results"&&(y?.change>0||a.res.points>=8),W=(wn,$n,zn)=>`<div><b>${wn}</b><span>${$n} ${zn||""}</span></div>`,C=n?.state==="results"?W(Tt(n.score.total),`ניחושים · <span style="white-space:nowrap">מקום ${V(m)}</span>`,at(m?.change)):n?.joined&&n.state==="missed"?W("-","לא ניחשת"):n?.joined&&n.state==="locked"?W("-","ניחושים - בקרוב"):"",re=a.state==="results"?W(`${a.res.points}/${10}`,`מבחן · <span style="white-space:nowrap">מקום ${V(y)}</span>`,at(y?.change)):a.joined?W("-",a.state==="done"?"המבחן - בקרוב":"לא השתתפת"):"",jt=[n?.state==="results"&&'<button class="btn" data-a="p:reveal">סיכום הניחושים</button>',a.state==="results"&&`<button class="btn ${n?.state==="results"?"ghost":""}" data-a="q:results">תוצאות החידון</button>`].filter(Boolean);return`<div class="yl">${s(`${h?"תוצאה סופית":"התוצאות פורסמו"} · ${O(e.kickoff)} ${Y(e.kickoff)}`)}<div class="ylres">${h?`<div class="score">${h.m}:${h.o}</div>`:""}<div class="two2">${C}${re}</div>${X?`<img src="${dt("celebrate")}" alt="">`:""}</div>${jt.length?`<div class="ylcta" ${jt.length===1?'style="grid-template-columns:1fr"':""}>${jt.join("")}</div>`:""}${me(n,a)}</div>`}let d=n?.joined&&["none","partial"].includes(n.state),r=a.joined&&["todo","going"].includes(a.state),c=[n?.joined&&"p",a.joined&&"q"].filter(Boolean);d&&r?c=w(a.lockAt)<w(n.lockAt)?["q","p"]:["p","q"]:(r&&!d||a.state==="results")&&(c=c.sort(h=>h==="q"?-1:1));let v=c.map((h,m)=>h==="p"?tn(t,m===0&&(d||r)):en(t,m===0&&(d||r))).join(""),$=t.cycle==="cancelled"?a.state==="done"||a.state==="todo"||a.state==="going"?"המשחק בוטל · החידון נשאר ונספר":"המשחק בוטל":i?fe(i):null;return`<div class="yl">${s($)}${v}${me(n,a)}</div>`}function H(){if(Lt||!f.ready)return;let t=Kt.$("#card"),e=nn();t.dataset.h!==e&&(t.dataset.h=e,t.innerHTML=e),A()?.l==="hub"&&wt(R)&&ee(!0)}function he(t,e){let n=ue(document.body,`<div class="app" style="z-index:${e};display:none"><div class="top"><button class="ico back" data-a="back" aria-label="חזרה">›</button><h1 id="title">${t}</h1><button class="ico" data-a="exit" aria-label="מסך הבית">${F.home}</button></div><section class="scr" id="scr"></section></div><div class="toast" id="toast" role="status" style="z-index:5020"></div>`);return n.r.addEventListener("click",Be),n.r.addEventListener("input",vn),n.r.addEventListener("keydown",yn),n}let R=he("Yellow League",4990),k=he("מבחן המכביסטים",5001),wt=t=>t.$(".app").style.display!=="none",gt=(t,e)=>{t.$(".app").style.display=e?"":"none"},Bt=Math.random().toString(36).slice(2),q=[],A=()=>q[q.length-1]||null;function be(t,e){e&&q.length?(q[q.length-1]=t,history.replaceState({yl:q.length,run:Bt},"")):(q.push(t),history.pushState({yl:q.length,run:Bt},"")),Z()}function Z(){let t=A();if(!t){gt(R,!1),gt(k,!1),document.documentElement.style.overflow="",U(),ft(),H();return}if(document.documentElement.style.overflow="hidden",t.l==="hub"){gt(k,!1),gt(R,!0),U(),ee(),R.$(".app").scrollTop=0;return}gt(R,q.some(e=>e.l==="hub")),gt(k,!0),ft(),k.$("#title").textContent=Dn[t.id]||"מבחן המכביסטים",k.$(".app").scrollTop=0,k.$(".top .back").style.visibility="",k.$('[data-a="exit"]').style.visibility="",t.id!=="q"&&U(),Promise.resolve(I[t.id](t.p||{})).catch(e=>{console.error("yl screen",t.id,e),N(`<div class="card">${ct(F.off,"לא הצלחנו לטעון","כדאי לבדוק את החיבור ולנסות שוב")}<button class="btn" data-a="q:retry">לנסות שוב</button></div>`)})}function ve(t){let e=t.state;if(e?.run===Bt&&e.yl){if(A()?.id==="q"&&o?.q&&e.yl<q.length){history.pushState({yl:q.length,run:Bt},""),K("אין חזרה לשאלה שעברה. השעון ממשיך לרוץ",2600);return}e.yl<=q.length&&(q=q.slice(0,e.yl),Z());return}e?.yzPred||q.length&&(o&&Ne(),q=[],Z())}window.addEventListener("popstate",ve);let Xt=t=>new Promise(e=>{if(q.length<=t){e();return}let n=()=>{window.removeEventListener("popstate",n),setTimeout(e,0)};window.addEventListener("popstate",n),history.go(t-q.length)}),an=()=>{if(A()?.l==="hub")return Z();let t=q.findIndex(e=>e.l==="hub");if(t>=0)return Xt(t+1);be({l:"hub"})},L=(t,e={},n)=>be({l:"q",id:t,p:e},n),te=null,ft=()=>{clearInterval(te),te=null};function on(t){return t.q.state==="todo"||t.q.state==="going"?[w(t.q.lockAt),"עד סגירת החידון"]:t.p?.state&&["none","partial","full"].includes(t.p.state)?[w(t.p.lockAt),"עד נעילת הניחושים"]:null}function ye(t){let e=Math.max(0,t-D());return[[36e5,24,"שעות"],[6e4,60,"דק׳"],[1e3,60,"שנ׳"]].map(([a,i,s])=>`<div><b>${String(Math.floor(e/a)%i).padStart(2,"0")}</b><span>${s}</span></div>`).join("")}let ke=t=>!!t&&t[0]-D()<864e5,we="";function ee(t){let e=B(),n=e.m,a=e.p,i=e.q,s=on(e),d=ge(e),r=e.cycle==="cancelled"?'<b class="pp">המשחק בוטל</b>':d&&e.cycle!=="results"?fe(d):n?e.cycle==="results"&&e.result?`תוצאה סופית ${e.result.m}:${e.result.o}${n.competition?` · ${g(n.competition)}`:""}`:ce(n):"נתראה במחזור הבא",c=`<div class="yl ylb"><div class="ylbt"><span>${n?e.cycle==="results"?"המשחק האחרון":"המשחק הבא":""}</span><div class="tag">Yellow<br>League</div></div><b class="ylv">${n?de(n):"אין משחק בימים הקרובים"}</b><div class="ylw">${r}</div>${ke(s)?`<div class="ylcd" id="ylcd">${ye(s[0])}</div><div class="ylcap">${s[1]}</div>`:""}</div>`,v=e.cycle==="cancelled"&&i.qz&&["open","locked"].includes(i.qz.status)?`<div class="ylinfo">${F.info}<span><b>המשחק בוטל, אבל החידון נשאר ונספר.</b> ${i.state==="todo"||i.state==="going"?`${et(i.lockAt)}. `:""}התוצאות למחרת ב-10:00.</span></div>`:d&&e.cycle!=="results"?`<div class="ylinfo">${F.cal}<span><b>המשחק נדחה ל${O(d)} ${Y(d)} ב-${S(d)}.</b>${a?" הניחושים נשמרו ואפשר לשנות אותם עד המועד החדש.":""}${i.qz?.movedTo&&i.lockAt?` החידון נשאר במועד המקורי: עד ${O(w(i.lockAt)-1)} ${Y(w(i.lockAt)-1)} ב-23:59, ונספר כרגיל.`:""}</span></div>`:"",$="";if(a){let C={none:["עוד לא ניחשת",n&&a.lockAt?`ננעל ${Pt(a.lockAt)} ב-${S(a.lockAt)}`:"","לנחש ›","p:predict"],partial:[`מילאת ${a.n} מתוך ${a.total}`,"נשמר לבד. אפשר להמשיך","להמשיך ›","p:predict"],full:[`ניחשת ${g(a.P.guess)}`,"אפשר לשנות עד שריקת הפתיחה","לשנות את הניחוש","p:predict",1],locked:["הניחושים ננעלו","הניקוד יופיע כשהתוצאה תאושר","מה הצהובים חשבו ›","p:reveal",1],cancelled:["המשחק בוטל","הניחושים למשחק הזה לא נספרים"],void:["המשחק לא נספר","אף אחד לא מקבל עליו נקודות"],missed:["הפעם לא ניחשת","קורה לכולם. המחזור הבא כבר בדרך"],results:[`${Tt(a.score?.total)} נקודות במשחק`,`מקום ${V(a.me)} בעונה ${at(a.me?.change)}`,"לסיכום המשחק ›","p:reveal"],soon:["הניחושים ייפתחו בקרוב",n?`מול ${g(n.opponent)}, ${O(n.kickoff)} ${S(n.kickoff)}`:""],pause:["אין משחק בימים הקרובים","חוזרים יחד עם מכבי"]}[a.state]||[];$=`<div class="lgc pc"><div class="hd"><div class="li">${J.ball}</div><div><b class="gn p lg">הניחוש הצהוב</b><span>8 ניחושים · עד 10 נקודות במשחק</span></div>${a.joined?'<button data-a="p:league">כניסה ›</button>':""}</div>
        ${a.joined?`<div class="st"><b>${C[0]}</b>${C[1]||""}</div>${C[2]?`<button class="btn ${C[4]?"ghost":""}" data-a="${C[3]}">${C[2]}</button>`:""}
        ${Zt([V(a.me),`מקום ${at(a.me?.change)}`],[Tt(a.me?.total),"נקודות בעונה"],[a.me?.last?Tt(a.me.last.total):"-","במשחק האחרון"])}`:`<div class="st">${Gt}</div><button class="btn" data-a="p:join">להצטרף לניחוש הצהוב ›</button>`}</div>`}let h={todo:["5 שאלות מחכות לך",`${i.lockAt?et(i.lockAt):""} · שעון לכל שאלה · ניסיון אחד`,"לחידון ›","q:ready"],going:["החידון באמצע",i.a?.waiting?"השאלה הבאה מחכה לך":"השעון של השאלה ממשיך לרוץ","חזרה לחידון ›","q:resume"],done:["החידון הושלם",e.cycle==="cancelled"?"המשחק בוטל, החידון נספר. התוצאות למחרת ב-10:00":"עכשיו מחכים למכבי. התוצאות אחרי המשחק"],missed:["החידון נסגר","נתראה בחידון הבא"],results:[`${i.res?.points}/${10} בחידון`,`מקום ${V(i.me)} בעונה ${at(i.me?.change)}`,"לתוצאות החידון ›","q:results"],none:["אין חידון במחזור הזה","נתראה בחידון הבא"],cancelled:["המשחק בוטל","אין חידון במחזור הזה"],soon:["החידון ייפתח בקרוב",""],pause:["אין חידון בימים הקרובים",""]}[i.state]||[],m=`<div class="lgc qc"><div class="hd"><div class="li q">${J.wreath}</div><div><b class="gn q lg">מבחן המכביסטים</b><span>5 שאלות · 10 נקודות</span></div>${i.joined?'<button data-a="q:home">כניסה ›</button>':""}</div>
      ${i.joined?`<div class="st"><b>${h[0]}</b>${h[1]||""}</div>${h[2]?`<button class="btn" data-a="${h[3]}">${h[2]}</button>`:""}
      ${Zt([V(i.me),`מקום ${at(i.me?.change)}`],[i.me?.total??"-","נקודות בעונה"],[i.me?.last?`${i.me.last.points}/${10}`:"-","בחידון האחרון"])}`:`<div class="st">${Jt}</div>${Vt()}${z.approved===!1?'<button class="btn" disabled>להצטרף למבחן המכביסטים ›</button><p class="note">אפשר להצטרף מיד אחרי שהחשבון שלך יאושר</p>':'<button class="btn" data-a="q:join">להצטרף למבחן המכביסטים ›</button>'}`}</div>`,y=!a||i.joined&&!a.joined||(i.state==="todo"||i.state==="going")&&!["none","partial"].includes(a.state)?[m,$]:[$,m],X=a&&!(a.joined&&i.joined)?'<div class="ylsec">שני משחקים נפרדים - אפשר לשחק בשניהם</div>':"",W=`${c}${v}${X}${y.join("")}<div class="links"><button data-a="sheet:how">איך זה עובד</button><button data-a="sheet:terms">תקנון מבחן המכביסטים</button></div>`;(!t||W!==we)&&(we=W,R.$("#scr").innerHTML=W),ft(),s&&(te=setInterval(()=>{let C=R.$("#ylcd");if(!wt(R))return ft();if(!C){ke(s)&&ee(!0);return}C.innerHTML=ye(s[0]),s[0]<=D()&&(E().then(()=>{H()}).catch(()=>{}),ft())},1e3))}let I={},N=t=>{k.$("#scr").innerHTML=t},$e=()=>B().m;I.home=()=>{let t=B(),e=t.q,n=f.me,a=e.state==="todo"?`<div class="card"><div class="h2">החידון מול ${g(t.m.opponent)}</div><p class="empty">${et(e.lockAt)}${Nt(e.lockAt)?", היום שלפני המשחק":""}.</p><button class="btn" data-a="q:ready" style="margin-top:10px">לחידון ›</button></div>`:e.state==="going"?`<div class="card"><div class="h2">החידון באמצע</div><p class="empty">${e.a?.waiting?"השאלה הבאה מחכה לך. השעון שלה מתחיל רק כשלוחצים.":"השעון של השאלה הפתוחה ממשיך לרוץ גם כשיוצאים. השאלה הבאה תחכה לך."}</p><button class="btn" data-a="q:resume" style="margin-top:10px">חזרה לחידון ›</button></div>`:e.state==="done"?`<div class="card">${ct(F.check,"החידון הושלם","עכשיו מחכים למכבי. התוצאות אחרי המשחק, יחד עם הניחושים.")}</div>`:e.state==="results"?`<div class="card">${ct(F.check,`${e.res.points}/${10} מול ${g(t.m.opponent)}`,`${e.res.correct} תשובות נכונות`)}<button class="btn" data-a="q:results" style="margin-top:10px">לתוצאות ›</button></div>`:`<div class="card">${ct(F.cal,e.state==="missed"?"החידון נסגר":e.state==="none"||e.state==="cancelled"?"אין חידון במחזור הזה":"החידון הבא עוד לא נפתח","נתראה בחידון הבא")}</div>`,i=n?.month?`ב${kt(n.month)}`:"בחודש";N(`<div class="qhero"><div class="qhh"><h2>כמה אתם מכירים<br>את מכבי?</h2><div class="tag">Yellow<br>League</div></div><p>5 שאלות על מכבי והיריבה הקרובה, לפני כל משחק.</p><div class="facts"><div><b>5</b><span>שאלות</span></div><div><b>10</b><span>נקודות</span></div><div><b>2</b><span>דקות</span></div><div><b>1</b><span>ניסיון</span></div></div></div>
      ${a}
      <div class="card"><div class="h2">הדירוג שלי<button data-a="q:table">לטבלאות</button></div>${n?Zt([V(n),`בעונה ${at(n.change)}`],[n.monthPos!=null?(n.monthShared?"=":"")+n.monthPos:"-",i],[n.total,"נקודות בעונה"]):'<p class="empty">הנקודות והמקום הראשונים שלך יופיעו אחרי החידון הראשון.</p>'}</div>
      ${Xe()}<div class="lks"><button data-a="q:mine">החידונים שלי</button><button data-a="q:table">טבלאות</button><button data-a="q:contests">תחרויות</button><button data-a="sheet:terms">תקנון</button></div>`)};let T={nick:null,ok:!1,birth:"",parent:!1},sn=t=>{let[e,n,a]=String(t||"").split("-").map(Number);if(!a)return null;let i=new Date(D());return i.getFullYear()-e-((i.getMonth()+1)*100+i.getDate()<n*100+a?1:0)},rn=t=>{let e=t.replace(/\D/g,""),[n,a,i]=[+e.slice(0,2),+e.slice(2,4),+e.slice(4,8)],s=new Date(i,a-1,n);return e.length===8&&s.getFullYear()===i&&s.getMonth()===a-1&&s.getDate()===n&&i>1900&&s<=new Date(D())?`${e.slice(4,8)}-${e.slice(2,4)}-${e.slice(0,2)}`:""},ze=()=>z.birthDate||rn(T.birth),qe=()=>sn(ze()),Ae=()=>f.nick||[z.firstName,z.lastName?z.lastName[0]+".":""].filter(Boolean).join(" ").slice(0,20),je=()=>{let t=qe();return t===null||t>=18?"":t<13?`<div class="info"><span><b>מבחן המכביסטים הוא מגיל 13.</b> אפשר לשחק יחד עם הורה, דרך החשבון שלו.${z.birthDate?" התאריך אצלנו לא נכון? אפשר לתקן אותו בפרטים האישיים.":""}</span></div>`:z.parentOk?"":`<button class="ck ${T.parent?"on":""}" data-a="q:jpar" role="checkbox" aria-checked="${T.parent}"><i>${T.parent?"✓":""}</i><span>יש לי אישור מהורה להשתתף</span></button>`},$t=()=>{let t=k.$("#qn"),e=k.$("#qbd");t&&(T.nick=t.value),e&&(T.birth=e.value)};I.join=()=>{N(`<div class="qhero"><div class="qhh"><h2>ברוכים הבאים<br>למבחן המכביסטים</h2><div class="tag">Yellow<br>League</div></div><p>5 שאלות על מכבי והיריבה לפני כל משחק. צוברים נקודות לאורך העונה ומטפסים בטבלאות.${Ot()?" יש תחרות עם פרסים.":""}</p></div>
      <div class="card"><div class="fld" style="margin-top:0"><label for="qn">השם שלך בטבלאות</label><input type="text" id="qn" value="${g(T.nick??Ae())}" maxlength="20" autocomplete="off"><small>${f.nick?"אותו שם כמו בניחוש הצהוב, אפשר לבחור אחר.":"ככה תופיע בטבלאות של מבחן המכביסטים."}</small></div>
      ${z.birthDate?"":`<div class="fld"><label for="qbd">תאריך לידה</label><input type="text" id="qbd" value="${g(T.birth)}" placeholder="DD/MM/YYYY" inputmode="numeric" dir="ltr" maxlength="10" autocomplete="off" style="text-align:center"><small>נשמר בפרטים האישיים שלך, ולא מוצג לאחרים.</small></div>`}</div>
      <div id="qage">${je()}</div>
      <div style="display:flex;align-items:center;gap:6px"><button class="ck ${T.ok?"on":""}" data-a="q:jok" role="checkbox" aria-checked="${T.ok}" style="width:auto"><i>${T.ok?"✓":""}</i><span>קראתי ואני מסכים לתקנון מבחן המכביסטים</span></button><button data-a="sheet:terms" style="text-decoration:underline;margin-top:12px;min-height:44px">לתקנון</button></div>
      <div class="err" id="err"></div>${z.approved===!1?'<button class="btn" disabled>להצטרף למבחן המכביסטים</button><p class="note">אפשר להצטרף מיד אחרי שהחשבון שלך יאושר</p>':'<button class="btn" data-a="q:dojoin">להצטרף למבחן המכביסטים</button>'}`)};function ut(t){let e=k.$("#err");if(!e)return K(t,3e3);e.textContent=t,e.style.display="block"}async function De(){$t();let t=(T.nick??Ae()).trim(),e=Ve(t);if(e)return ut("השם: "+e);let n=qe();if(n===null)return ut("צריך למלא תאריך לידה מלא, למשל 25/03/1990");if(n<13)return ut("מבחן המכביסטים הוא מגיל 13. אפשר לשחק יחד עם הורה, דרך החשבון שלו");let a=n<18&&!z.parentOk;if(a&&!T.parent)return ut("מגיל 13 עד 17 צריך אישור של הורה כדי להשתתף");if(!T.ok)return ut("צריך לאשר את התקנון כדי להצטרף");try{if(!z.birthDate){let s=ze();await b.saveBirthDate(s),z.birthDate=s}await b.join({nickname:t,parentOk:a})}catch(s){return ut(s instanceof TypeError?Ze:s.message)}f.profile=await b.profile().catch(()=>f.profile)||{nickname:t},Object.assign(T,{nick:null,ok:!1}),await E().catch(()=>{}),H();let i=B();K("ברוך הבא למבחן המכביסטים",2400),L(i.q.state==="todo"?"ready":"home",{},!0)}I.ready=()=>{let t=B();if(t.q.state!=="todo")return L("home",{},!0);N(`<div class="qhero"><h2 style="margin-top:0">מוכנים?</h2><p>החידון מול ${g(t.m.opponent)}. ${et(t.q.lockAt)}.</p></div>
      <div class="card"><ul class="rules"><li><i>5</i><span><b>5 שאלות</b> · 2 נקודות לכל תשובה נכונה</span></li><li><i>⏱</i><span><b>שעון לכל שאלה</b> · 13 עד 25 שניות</span></li><li><i>1</i><span><b>ניסיון אחד</b> · בוחרים ומאשרים, בלי חזרה</span></li><li><i>!</i><span><b>יציאה לא עוצרת את השעון</b></span></li></ul></div>
      <button class="btn" data-a="q:start" style="margin-top:14px">יאללה, מתחילים</button><p class="note">בלי לחפש ובלי עזרה - כולם באותם תנאים. התשובות אחרי המשחק.</p>`)};let Te=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;async function ln(t){let e=document.createElement("div");e.className="cnt",k.r.append(e);for(let n of[3,2,1,0])e.innerHTML=`<div class="cnt-top"><div class="tag">Yellow<br>League</div><span>החידון מול ${g(t)}</span></div><div class="cnt-dial ${n?"":"go"}"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" class="bg"/><circle cx="60" cy="60" r="52" class="fg ${Te()?"":"run"}"/></svg>${n?`<b>${n}</b>`:`<img src="${pt("wreath-navy.webp")}" alt="">`}</div><div class="cnt-facts"><span><b>5</b> שאלות</span><span><b>2</b> דקות</span><span><b>1</b> ניסיון</span></div><p class="cnt-tip ${n?"":"go"}">${["יאללה!","עוד לא... עוד לא... עוד לא...","עוד לא... עוד לא...","עוד לא..."][n]}</p>`,n&&navigator.vibrate?.(20),await new Promise(a=>setTimeout(a,n?800:550));return e}let ne=!1;async function pn(){let t=B();if(ne||!t.m)return;ne=!0;let e=t.m.id,n=await ln(t.m.opponent);try{let a=await b.start(e);n.remove(),zt(e,a,null,!0)}catch(a){n.remove(),K(a instanceof TypeError?"אין חיבור. החידון לא התחיל, ואפשר לנסות שוב":a.message,3500),a.code==="closed"&&(await E().catch(()=>{}),H(),Z())}finally{ne=!1}}let o=null,ie=null,Ft=null,Se=null,ae=!1,Ie=t=>Array.isArray(t)?[...t]:t,oe=()=>o?.q?w(o.q.deadline)-1e3-D():0;function zt(t,e,n,a,i=!1){if(e.notStarted)return o=null,L("ready",{},!0);if(e.done)return o=null,f.att[t]={done:!0},ot("done_"+t,1),ot("qn_"+t,null),H(),L("done",{mid:t,answered:e.answered,away:i&&n!=null,missed:e.missed},!0);if(e.wait){U(),o={mid:t,wait:e.wait},f.att[t]={done:!1,waiting:!0},ot("qn_"+t,e.wait.n),H(),A()?.id!=="q"?L("q",{},a||A()?.id==="ready"):I.q();return}let s=o&&o.mid===t&&o.q?.id!==e.q.id;!o||s||o.mid!==t?o={mid:t,val:e.q.last??null,dirty:!1}:!o.dirty&&!o.inflight&&(o.val=e.q.last??o.val),Object.assign(o,{q:e.q,busy:!1}),f.att[t]={done:!1},ot("qn_"+t,e.q.n),n&&e.q.n>n&&(o.note=`הזמן לשאלה ${n} נגמר${i?" בזמן שיצאת":""}. ממשיכים לשאלה ${e.q.n}.${i?" בחירה שנקלטה לפני שיצאת נספרת.":""}`),A()?.id!=="q"?L("q",{},a||A()?.id==="ready"):I.q()}I.q=()=>{let t=o?.q;if(k.$(".top .back").style.visibility=t?"hidden":"",k.$('[data-a="exit"]').style.visibility=t?"hidden":"",o?.wait){let i=o.wait;return N(`<div class="qbar"><div class="n"><b>שאלה ${i.n} מתוך ${i.of}</b></div></div>
        <div class="prog">${Array.from({length:i.of},(s,d)=>`<i class="${d+1<i.n?"f":""}"></i>`).join("")}</div>
        ${i.missed?`<div class="qnote" role="status">הזמן לשאלה ${i.missed} נגמר בזמן שיצאת. בחירה שנקלטה בזמן נספרת.</div>`:""}
        <div class="qwait"><b>שאלה ${i.n} מחכה לך</b><span>השעון שלה מתחיל רק כשלוחצים.</span></div>
        <button class="btn" data-a="q:go" ${o.going?"disabled":""}>לשאלה ${i.n} ›</button><div id="netq"></div>`)}if(!t)return N('<p class="empty" style="text-align:center;margin-top:30px">חוזרים לחידון...</p>');let e=o.val,n=(t.options||[]).map(i=>`<button class="opt ${e===i.id?"on":""}" aria-pressed="${e===i.id}" data-a="v:${i.id}">${g(i.t)}</button>`).join(""),a="";if(t.type==="mc"&&(a=`<div class="big4">${n}</div>`),t.type==="image"&&(a=`<button class="qimg" data-a="zoom" aria-label="הגדלת התמונה">${ht(t.image,o.mid)}</button><div class="big4">${n}</div>`),t.type==="year"&&(a=`<div class="yr"><input id="qin" type="text" inputmode="numeric" maxlength="4" dir="ltr" placeholder="שנה" value="${e??""}" autocomplete="off" aria-label="שנה"></div><p class="qhint">שנה בין ${t.range[0]} ל-${t.range[1]}</p>`),(t.type==="typed"||t.type==="hints")&&(a=`${(t.clues||[]).map(i=>`<div class="clue">${g(i)}</div>`).join("")}<input class="tin" id="qin" type="text" placeholder="מקלידים שם" value="${g(e??"")}" maxlength="60" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="התשובה"><p class="note">בלי השלמה אוטומטית. מספיק שם משפחה, אם הוא חד-משמעי.</p>`),t.type==="score"){let[i,s]=e||["-","-"],d=(r,c)=>`<div class="stp"><button data-a="sc:${r}:1" aria-label="עוד שער" ${c!=="-"&&c>=15?'aria-disabled="true"':""}>+</button><button data-a="sc:${r}:-1" aria-label="פחות שער" ${c==="-"||!c?'aria-disabled="true"':""}>−</button></div>`;a=`<div class="jers" style="direction:rtl"><div class="jer">${Je("#FFD400",i)}<div class="nm">מכבי</div>${d(0,i)}</div><div class="colon">:</div><div class="jer">${Je("#1E4FB8",s)}<div class="nm">היריבה</div>${d(1,s)}</div></div>`}if(t.type==="order"){let i=e||[];a=`<p class="qs">לוחצים לפי הסדר: הראשון קודם. לחיצה שנייה מבטלת.</p><div class="ord">${t.items.map(s=>{let d=i.indexOf(s.id);return`<button class="${d>=0?"on":""}" data-a="or:${s.id}"><i>${d>=0?d+1:""}</i><span>${g(s.t)}</span></button>`}).join("")}</div>`}N(`<div class="qbar"><div class="n"><b>שאלה ${t.n} מתוך ${t.of}</b><span id="tot"></span></div><div class="ring" id="ring"><svg viewBox="0 0 64 64"><circle class="bg" cx="32" cy="32" r="27"/><circle class="fg" cx="32" cy="32" r="27" stroke-dasharray="169.6" stroke-dashoffset="0"/></svg><b id="sec"></b></div></div>
      <div class="prog">${Array.from({length:t.of},(i,s)=>`<i class="${s+1<t.n?"f":s+1===t.n?"c":""}"></i>`).join("")}</div>
      ${o.note?`<div class="qnote" role="status">${g(o.note)}</div>`:""}<div class="qtext">${g(t.text)}</div>${a}
      <div class="cfw"><button class="btn conf2" data-a="q:confirm">אישור תשובה</button></div><div id="netq"></div>`),se(),dn()};let se=()=>{let t=k.$('[data-a="q:confirm"]');if(!t||!o)return;let e=Dt(o.q,o.val)&&!o.busy;t.disabled=!e,t.style.opacity=e?"":".45"},Me=null;function dn(){U(),Me!==o?.q.id&&(ae=!1,Me=o?.q.id),ie=setInterval(Ee,200),Ee()}function U(){clearInterval(ie),ie=null}function Ee(){if(!o||A()?.id!=="q"||!o.q)return U();let t=oe(),e=Math.max(0,Math.ceil(t/1e3)),n=k.$(".ring .fg");if(!n)return;n.style.strokeDashoffset=String(169.6*(1-Math.max(0,Math.min(1,t/(o.q.time*1e3))))),k.$("#sec").textContent=e;let a=e<=3;a!==ae&&(ae=a,k.$("#ring").classList.toggle("hot",a),a&&navigator.vibrate?.(40)),t<=1500&&o.dirty&&!o.inflight&&nt(),t<=0&&!o.busy&&(U(),Le(!1))}function Yt(t){se(),!(!o||!Dt(o.q,o.val))&&(o.dirty=!0,clearTimeout(Ft),t||oe()<2e3?nt():Ft=setTimeout(nt,300))}async function nt(){if(clearTimeout(Ft),!o?.dirty)return;if(o.inflight){o.again=!0;return}let t=o,e=t.q,n=Ie(t.val),a=b.nextSeq(e.seq||0);t.dirty=!1,t.inflight=!0;try{let i=await b.select(t.mid,e.id,n,a);if(o!==t||o.q.id!==e.id)return;if(i.ok===!1){(i.why==="not_current"||i.why==="late")&&(i.done||i.q||i.wait)&&zt(t.mid,i,e.n);return}i.seq&&(e.seq=i.seq),st("")}catch(i){if(o!==t)return;i instanceof TypeError||i.code==="busy"?(t.dirty=!0,st("אין חיבור: הבחירה עוד לא נקלטה. השעון ממשיך לרוץ."),clearTimeout(Se),Se=setTimeout(()=>{o===t&&oe()>0&&nt()},1500)):i.code!=="bad_value"&&st(g(i.message))}finally{t.inflight=!1,t.again&&o===t&&(t.again=!1,nt())}}function st(t){let e=k.$("#netq");e&&(e.innerHTML=t?`<div class="netbad">${t}</div>`:"")}async function Le(t){if(!o?.q||o.busy)return;let e=o,n=e.q;e.busy=!0,U(),clearTimeout(Ft),se();let a=(t||e.dirty)&&Dt(n,e.val)?Ie(e.val):void 0;try{let i=await b.next(e.mid,n.id,a,a!==void 0?b.nextSeq(n.seq||0):void 0);o===e&&(e.dirty=!1,zt(e.mid,i,null))}catch(i){if(o!==e)return;e.busy=!1,i instanceof TypeError||i.code==="busy"?(st("אין חיבור. התשובות שכבר נקלטו שמורות. כשהחיבור יחזור ממשיכים מהשאלה הנוכחית, אם הזמן שלה עוד לא עבר."),Pe()):(K(i.message,3e3),At())}}let qt=null;function Pe(){clearInterval(qt),qt=setInterval(()=>{if(!o||A()?.id!=="q")return clearInterval(qt);navigator.onLine!==!1&&(clearInterval(qt),At())},2e3)}async function At(t){if(t||(t=o?.mid||$e()?.id),!t)return;let e=(o?.mid===t?o.q?.n:null)??vt("qn_"+t);try{let n=await b.resume(t);zt(t,n,e,!1,!0),st("")}catch(n){n instanceof TypeError?A()?.id==="q"?(st("אין חיבור. ננסה שוב לבד כשהחיבור יחזור."),Pe()):K(Ze,2600):K(n.message,3e3)}}function Ne(){o?.dirty&&nt(),U(),clearInterval(qt)}async function cn(){let t=o;if(!(!t?.wait||t.going)){t.going=!0,I.q();try{let e=await b.go(t.mid);o===t&&zt(t.mid,e,null)}catch(e){if(o!==t)return;t.going=!1,I.q(),st(e instanceof TypeError||e.code==="busy"?"אין חיבור. אפשר ללחוץ שוב כשהחיבור יחזור.":g(e.message))}}}I.done=({mid:t,answered:e=0,away:n=!1,missed:a=null})=>{let i=B(),s=5,d=s-e,r=i.p?.joined&&["none","partial"].includes(i.p.state);N(`${n?`<div class="qnote" role="status">${a?`הזמן לשאלה ${a} נגמר בזמן שיצאת`:"החידון ננעל בזמן שיצאת"}. התשובות שנקלטו בזמן נספרות.</div>`:""}<div class="qend"><img src="${dt("welcome")}" alt=""><h2>עשית את שלך!</h2><p>החידון הושלם. עכשיו מחכים למכבי.</p><div class="okline">${F.check}${e} מתוך ${s} תשובות נקלטו בשרת</div>${d>0?`<p class="empty" style="margin-top:8px">${d===1?"שאלה אחת נשארה":`${d} שאלות נשארו`} בלי תשובה: הזמן נגמר לפני שנקלטה תשובה.</p>`:""}
      <p class="empty" style="margin-top:14px">הניקוד והתשובות הנכונות יפורסמו אחרי המשחק, יחד עם תוצאות הניחושים.</p></div>
      ${r&&i.m?.id===t?`<button class="btn" data-a="p:predict" style="margin-top:16px">ועכשיו - הניחוש מול ${g(i.m.opponent)} ›</button>`:""}<button class="btn ghost" data-a="hub" style="margin-top:10px">חזרה ל-Yellow League</button>`)};let gn=t=>{if(!t)return"";let e=String(t).trim(),n=e.split(/\r?\n/).map(i=>i.replace(/^\s*[-•·*]\s*/,"").trim()).filter(Boolean);return`<ul class="qb">${(n.length>1?n:e.split(/(?<=[.!?])\s+/).slice(0,2)).slice(0,3).map(i=>i.length>80?`${i.slice(0,78).replace(/\s+\S*$/,"")}…`:i).map(i=>`<li>${g(i)}</li>`).join("")}</ul>`},fn=t=>{if(t.roundPos==null||!t.roundN)return"";let e=!t.roundShared&&t.roundN>1?Math.round((t.roundN-t.roundPos)/(t.roundN-1)*100):null;return`<div class="stand"><b>מקום <bdi dir="ltr">${t.roundShared?"=":""}${t.roundPos}</bdi> מתוך ${t.roundN}</b>${e!=null&&e>0?`<span>יותר טוב מ-${e}% מהמשתתפים</span>`:t.roundShared?"<span>בשוויון עם אחרים</span>":""}</div>`};I.results=async({mid:t})=>{t||(t=$e()?.id),N('<p class="empty" style="text-align:center;margin-top:30px">טוען...</p>');let e=f.quizzes.find(m=>m.matchId===t)||f.pub?.find(m=>m.matchId===t)||{opponent:""},[n,a,i]=await Promise.all([b.result(t),b.reveal(t),b.crowd(t)]);if(A()?.id!=="results")return;if(!a)return N(`<div class="card">${ct(F.cal,"התוצאות עוד לא פורסמו","הן יתפרסמו אחרי המשחק, יחד עם תוצאות הניחושים.")}</div>`);f.res[t]=n||null;let s=f.me,d=i?.pct||{},c=(n?n.rows:a.map(m=>({id:m.id,given:null,ok:!1,voided:m.voided,ms:null,pts:m.voided?2:0,none:!0}))).map(m=>{let y=a.find(jt=>jt.id===m.id);if(!y)return"";let X=m.voided||y.voided,W=Qe(y,m.given),C=m.ok&&m.ms!=null?`ענית ב-${(m.ms/1e3).toFixed(1)} שנ׳`:"",re=d[m.id]!=null&&!X?`<span class="pc">${d[m.id]}% צדקו</span>`:"";return`<details class="qa"><summary><span class="mk ${X?"vd":m.ok?"ok":""}">${X?"+":m.ok?"✓":"✗"}</span><div><small>${g(y.text)}</small><span class="ar"><b class="ans">${X?"השאלה נפסלה":`✓ ${Ue(y)}`}</b>${re}</span></div>${n?`<em>${m.pts}</em>`:""}<i class="chv" aria-hidden="true">‹</i></summary><div class="qd">${X?'<span class="vdn">השאלה נפסלה. כל מי שהתחיל את החידון מקבל עליה 2 נקודות.</span>':""}<span class="qfull">${g(y.text)}</span>${n&&!X&&!m.ok?`ענית: <b>${W??"לא ענית"}</b>`:""}${y.type==="image"&&(y.revealImage||y.image)?ht(y.revealImage||y.image,t,"rimg",!0):""}${gn(y.explain)}${C?`<small class="meta">${C}</small>`:""}</div></details>`}).join("");if(!n)return N(`<div class="card">${ct(F.cal,"לא השתתפת בחידון הזה","אלה היו השאלות והתשובות. נתראה בחידון הבא.")}</div><div class="card"><div class="h2">השאלות והתשובות</div>${c}</div><button class="btn ghost" data-a="q:table" style="margin-top:12px">לטבלאות</button>`);let v=n.points>=8,$=s?.change>0||i?.avg!=null&&n.points>i.avg,h=s?.month?`ב${kt(s.month)}`:"בחודש";N(`<div class="card rev"><div class="res10"><div><div class="lbl">החידון מול ${g(e.opponent)}</div><div class="big" dir="ltr">${n.points}<small>/${10}</small></div><div class="lbl">${n.correct} תשובות נכונות מתוך 5</div><p style="font-weight:800;margin-top:6px">${v?"רואים שאתה חי את מכבי":"במחזור הבא חוזרים חזקים"}</p></div><img src="${dt(v||$?"celebrate":"encourage")}" alt=""></div>
      ${fn(n)}<div class="rk3" style="grid-template-columns:1fr 1fr"><div><b>${V(s)} ${at(s?.change)}</b><span>בעונה</span></div><div><b>${s?.monthPos!=null?(s.monthShared?"=":"")+s.monthPos:"-"}</b><span>${h}</span></div></div></div>
      <div class="card"><div class="h2">שאלה אחרי שאלה</div><p class="qhint">לוחצים על שאלה להסבר קצר</p>${c}</div>
      <div class="two"><button class="btn ghost" data-a="q:share:${g(t)}">שיתוף התוצאה</button><button class="btn ghost" data-a="q:table">לטבלאות</button></div><p class="note">בשיתוף: ניקוד ומקום. בלי התשובות.</p>`),(v||$)&&mn()};let _e=(t,e)=>`<div class="trq ${e?"me":""}"><i class="rk ${t.pos<=3?"g":""}" style="font-style:normal">${V(t)}</i><span><bdi>${g(t.nickname||"אוהד")}</bdi>${e?" (אני)":""}</span><b>${t.total}</b></div>`,Ht=(t,e,n)=>{let a=(t||[]).slice(0,100),i=a.some(s=>s.uid===G);return a.length?a.map(s=>_e(s,s.uid===G)).join("")+(!i&&e?.pos?`<div class="dots">⋯</div>${_e({...e,nickname:f.profile?.nickname},!0)}`:""):`<div class="card"><p class="empty">${n}</p></div>`};I.table=async({t="round",c:e}={})=>{let n=f.me,a=n?.month||M(D()).slice(0,7),i=n?.matchId||f.quizzes.filter(r=>r.status==="published").pop()?.matchId,s=`<div class="tabs2 four">${[["round","מחזור"],["month",kt(a)],["season","עונה"],["contests","תחרויות"]].map(([r,c])=>`<button class="${t===r?"on":""}" data-a="q:tab:${r}">${c}</button>`).join("")}</div>`;N(`${s}<p class="empty" style="text-align:center;margin-top:20px">טוען...</p>`);let d="";if(t==="round"){let[r,c]=i?await Promise.all([b.roundTable(i),b.result(i)]):[null,null],v=f.quizzes.find($=>$.matchId===i);d=`${r&&v?`<p class="lbl" style="margin-bottom:8px">החידון מול ${g(v.opponent)} · ${r.n} משתתפים</p>`:""}${Ht(r?.top,c&&{pos:c.roundPos,shared:c.roundShared,total:c.points},"הטבלה של המחזור תופיע אחרי פרסום החידון.")}`}else if(t==="month"){let r=await b.monthTable(tt,a);d=`${Ht(r?.top,n?.month===a&&{pos:n.monthPos,shared:n.monthShared,total:n.monthTotal},"הטבלה החודשית תתמלא אחרי החידון הראשון בחודש.")}<p class="note">טבלה חודשית קבועה. כל חודש מתחיל מאפס.</p>`}else if(t==="season"){let r=await b.seasonTable(tt);d=Ke()+Ht(r?.top,n,"הטבלה תתמלא אחרי החידון הראשון.")}else{let r=f.contests;if(!r.length)d='<div class="card"><p class="empty">כרגע אין תחרות. כשתיפתח תחרות, התאריכים והתנאים יתפרסמו כאן מראש.</p></div>';else{let c=r.find(h=>h.id===e)||r.find(h=>h.from<=M(D())&&h.to>=M(D()))||r[r.length-1],v=await b.contestTable(c.id),$=(n?.contests||[]).find(h=>h.id===c.id);d=r.map(h=>`<button class="ctl ${h.id===c.id?"on":""}" data-a="q:ct:${g(h.id)}"><b>${g(h.name)}</b><span>${Ct(h)}</span>${h.prize?`<em>תחרות עם פרסים · ${g(h.prize)}</em>`:""}</button>`).join("")+`<div class="h2" style="margin:14px 0 8px">${g(c.name)}</div>${Ht(v?.top,$,c.from>M(D())?`התחרות מתחילה ב-${_t(c.from)}.`:"הטבלה תתמלא אחרי החידון הראשון בתחרות.")}`}}A()?.id==="table"&&N(`${s}${d}<p class="note">100 המובילים. השורה שלך מסומנת, ואם אינך ביניהם - היא למטה. בשוויון: יותר חידונים מושלמים (10 מתוך 10), ואז זמן כולל קצר יותר בתשובות הנכונות. אין הגרלה.</p>`)},I.contests=()=>L("table",{t:"contests"},!0),I.mine=async()=>{N('<p class="empty" style="text-align:center;margin-top:30px">טוען...</p>');let t=f.pub=(await b.published(tt)).slice(0,12),e=await Promise.all(t.map(n=>b.result(n.matchId)));A()?.id==="mine"&&N(t.length?t.map((n,a)=>`<button class="trq" style="width:100%" data-a="q:res:${g(n.matchId)}"><span>מול ${g(n.opponent)} · ${Y(n.kickoff)}</span><b>${e[a]?`${e[a].points}/${10}`:"-"}</b></button>`).join("")+'<p class="note">אין משחק חוזר על חידון שעבר. אפשר לראות את התשובות וההסברים אחרי הפרסום.</p>':'<div class="card"><p class="empty">עוד לא פורסם חידון.</p></div>')};let un=t=>g(t).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").split(/\r?\n\s*\r?\n/).map(e=>e.trim()).filter(e=>e&&e!=="---"&&!e.startsWith("&gt;")).map(e=>e.startsWith("## ")?`<h2>${e.slice(3)}</h2>`:e.startsWith("# ")?`<h1>${e.slice(2)}</h1>`:e.startsWith("- ")?`<ul>${e.split(`
`).map(n=>`<li>${n.replace(/^- /,"")}</li>`).join("")}</ul>`:`<p>${e}</p>`).join("");function xn(t){let e=wt(k)?k:R,n={how:`<b style="font-size:18px">איך זה עובד</b><div class="hw">${[_&&[J.ball,"","<b>הניחוש הצהוב:</b> 8 ניחושים על המשחק. אפשר לשנות עד שריקת הפתיחה."],[J.wreath,"q","<b>מבחן המכביסטים:</b> 5 שאלות. נסגר בחצות שלפני יום המשחק."],[F.check,"n",_?"לכל משחק ניקוד וטבלה משלו.":"טבלה למחזור, לחודש ולעונה."],[F.cal,"n","התוצאות מתפרסמות אחרי המשחק."]].filter(Boolean).map(([i,s,d])=>`<div><span class="li ${s}">${i}</span><p>${d}</p></div>`).join("")}</div>`,terms:'<div class="terms" id="terms"><p class="load">טוען את התקנון...</p></div>'}[t],a=document.createElement("div");a.innerHTML=`<div class="ov on vis" style="z-index:5300;display:flex;opacity:1"><div class="sheet" style="transform:none" role="dialog" aria-modal="true"><div class="grab"></div>${n}<button class="btn" data-x="1" style="margin-top:14px">סגירה</button></div></div>`,e.r.querySelector(".w").append(a),a.addEventListener("click",i=>{(i.target.closest("[data-x]")||i.target.classList.contains("ov"))&&a.remove()}),t==="terms"&&fetch(mt).then(i=>i.ok?i.text():Promise.reject(i.status)).then(i=>{let s=a.querySelector("#terms");s&&(s.innerHTML=un(i))}).catch(()=>{let i=a.querySelector("#terms");i&&(i.innerHTML="<p>התקנון לא נטען. אפשר לנסות שוב.</p>")})}let Ce;function K(t,e=2200){let a=(wt(k)?k:wt(R)?R:k).$("#toast");a.textContent=t,a.classList.add("on"),clearTimeout(Ce),Ce=setTimeout(()=>a.classList.remove("on"),e)}function mn(){if(Te())return;let t=document.createElement("div");t.className="conf",t.style.zIndex=5200,t.innerHTML=Array.from({length:40},(e,n)=>`<i style="left:${Math.random()*100}%;background:${["#FFD400","#0A2A66","#1E4FB8","#fff"][n%4]};animation-delay:${Math.random()*.4}s"></i>`).join(""),k.r.querySelector(".w").append(t),setTimeout(()=>t.remove(),1800)}async function hn(t){let e=f.res[t],n=f.quizzes.find(i=>i.matchId===t);if(!e)return;let a=`${e.points}/${10} במבחן המכביסטים של Yellow League${n?`, החידון מול ${n.opponent}`:""}. מקום ${e.roundShared?"=":""}${e.roundPos} במחזור מתוך ${e.roundN}.`;try{navigator.share?await navigator.share({text:a}):(await navigator.clipboard.writeText(a),K("הועתק"))}catch(i){i.name!=="AbortError"&&K(a,4e3)}}async function bn(t){if(!_)return;let e=B();o&&Ne(),o=null;let n=q.findIndex(a=>a.l==="hub");if(await Xt(n>=0?n+1:0),n<0&&(q=[],Z()),t==="predict")return _.go("predict");if(t==="join")return _.go("join");if(t==="league")return _.go("league");if(t==="reveal")return _.go("reveal",{id:e.m?.id})}let Oe={hub:()=>an(),back:()=>history.back(),exit:()=>{o&&A()?.id==="q"||Xt(0)},"q:retry":()=>Z(),"q:join":()=>L(f.profile?"home":"join"),"q:home":()=>L("home"),"q:ready":()=>L(f.profile?"ready":"join"),"q:resume":()=>{let t=B();return o=null,L("q"),At(t.m?.id)},"q:start":()=>pn(),"q:results":()=>L("results",{mid:B().m?.id}),"q:res":t=>L("results",{mid:t}),"q:table":()=>L("table",{t:"round"}),"q:mine":()=>L("mine"),"q:contests":()=>L("table",{t:"contests"}),"q:season":()=>L("table",{t:"season"}),"q:tab":t=>{A().p={t},Z()},"q:ct":t=>{A().p={t:"contests",c:t},Z()},"q:share":t=>hn(t),"q:jok":()=>{$t(),T.ok=!T.ok,I.join()},"q:jpar":()=>{$t(),T.parent=!T.parent,I.join()},"q:dojoin":()=>De(),"q:go":()=>cn(),"q:confirm":()=>{if(o&&Dt(o.q,o.val))return Le(!0)},sheet:t=>xn(t),zoom:()=>{let t=document.createElement("div");t.className="ov on",t.style.cssText="z-index:5400;display:grid;place-items:center;padding:20px;opacity:1",t.innerHTML=`<div class="zoomimg">${ht(o?.q.image,o?.mid)}</div>`,k.r.querySelector(".w").append(t),t.addEventListener("click",()=>t.remove())},v:t=>{!o||o.busy||(o.val=Number(t),k.r.querySelectorAll('.opt[data-a^="v:"]').forEach(e=>{let n=e.dataset.a===`v:${o.val}`;e.classList.toggle("on",n),e.setAttribute("aria-pressed",n)}),Yt(!0))},sc:(t,e)=>{if(!o||o.busy)return;t=+t,e=+e;let n=Array.isArray(o.val)?[...o.val]:["-","-"],a=n[t]==="-"?e>0?-1:0:n[t];n[t]=Math.max(0,Math.min(15,a+e)),n[1-t]==="-"&&(n[1-t]=0),o.val=n,I.q(),Yt(!0)},or:t=>{if(!o||o.busy)return;let e=[...o.val||[]],n=e.indexOf(t);n>=0?e.splice(n):e.push(t),o.val=e,I.q(),Yt(!0)}};async function Be(t){let e=t.target.closest("[data-a]");if(!e||e.dataset.busy||e.disabled)return;let n=e.dataset.a;if(n.startsWith("p:"))return bn(n.slice(2));let[a,...i]=n.startsWith("q:")?(()=>{let c=n.split(":");return[`q:${c[1]}`,...c.slice(2)]})():n.split(":"),s=Oe[a];if(!s)return;let d=s(...i);if(!d?.then)return;e.dataset.busy="1";let r=setTimeout(()=>{e.style.opacity=".5"},150);try{await d}catch(c){console.error("yl action",a,c),K("משהו השתבש. אפשר לנסות שוב",3e3)}finally{clearTimeout(r),delete e.dataset.busy,e.style.opacity=""}}Kt.r.addEventListener("click",Be);function vn(t){let e=t.target.id;if(e==="qn"&&$t(),e==="qbd"){let n=t.target.value.replace(/\D/g,"").slice(0,8);t.target.value=[n.slice(0,2),n.slice(2,4),n.slice(4)].filter(Boolean).join("/"),$t(),k.$("#qage").innerHTML=je();let a=k.$("#err");a&&(a.style.display="none")}if(e==="qin"&&o){if(o.q.type==="year"){let n=t.target.value.replace(/\D/g,"").slice(0,4);t.target.value=n,o.val=n?Number(n):null}else o.val=t.target.value;Yt(!1)}}function yn(t){t.key==="Enter"&&(t.target.id==="qin"&&(t.preventDefault(),Oe["q:confirm"]()),(t.target.id==="qn"||t.target.id==="qbd")&&(t.preventDefault(),De()))}let Fe=()=>{if(document.hidden){o?.dirty&&nt();return}if(o&&A()?.id==="q"){At();return}Date.now()-x>6e4&&E().then(()=>{H(),A()?.id==="home"&&Z()}).catch(()=>{})},Rt=()=>{o&&A()?.id==="q"&&navigator.onLine!==!1&&(At(),o?.dirty&&nt()),H()};document.addEventListener("visibilitychange",Fe),window.addEventListener("online",Rt),window.addEventListener("offline",Rt);let kn=setInterval(()=>{document.hidden||H()},3e4);return{ready:Promise.all([E(),Et]).then(()=>(H(),null)).catch(t=>(console.error("yl load",t),t)),redraw:()=>H(),refresh:async()=>{await E(),H()},destroy(){Lt=!0,U(),ft(),clearInterval(kn),window.removeEventListener("popstate",ve),document.removeEventListener("visibilitychange",Fe),window.removeEventListener("online",Rt),window.removeEventListener("offline",Rt),Kt.h.remove(),R.h.remove(),k.h.remove(),document.documentElement.style.overflow=""}}}export{On as mountYellowLeague};
