// נבנה מ-predictions/src/client/yellow-league.mjs (node predictions/build.mjs) - לא לערוך כאן
var un=`*{box-sizing:border-box;min-width:0;margin:0;padding:0}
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
.sumv{min-height:0}.qtop+.prog{margin-bottom:14px}.mhead.sm{display:flex;align-items:baseline;justify-content:space-between;gap:8px;flex-wrap:wrap;text-align:start;padding:9px 12px;margin-bottom:10px}.mhead.sm b{font-size:16px;display:inline}.mhead.sm span{font-size:12px}
.sumg{display:grid;grid-template-columns:1fr 1fr;gap:8px}.sumt{position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:3px;min-height:58px;text-align:start;background:#fff;border-radius:14px;box-shadow:var(--sh);padding:8px 10px 8px 30px;min-width:0}
.sumt .l{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:600;color:var(--ink2);line-height:1.25}.sumt .l i{flex:none;width:20px;height:20px;border-radius:50%;background:var(--y);font-style:normal;font-weight:800;font-size:11.5px;display:grid;place-items:center;color:var(--ink)}
.sumt b{font-size:15px;line-height:1.25;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.sumt b.e{color:var(--ink3);font-weight:500}.sumt small{font-size:11.5px;color:var(--ink3)}
.sumt em{position:absolute;inset-inline-end:8px;top:9px;width:22px;height:22px;display:grid;place-items:center;opacity:.7}.sumt em svg{width:15px;height:15px}.sumt.fx{background:transparent;box-shadow:none;border:1.5px dashed var(--line)}
.sumf{position:sticky;bottom:0;z-index:2;margin:10px -16px 0;padding:10px 16px calc(10px + env(safe-area-inset-bottom));background:linear-gradient(to top,var(--bg) 80%,rgba(246,246,242,0))}.sumf .btn{margin-top:0}.sumi{display:flex;gap:6px;align-items:center;justify-content:center;font-size:12px;color:var(--ink3);margin-top:7px}.sumi svg{width:14px;height:14px;flex:none}
.zn{padding:10px 14px;margin-top:10px}.zn summary{cursor:pointer;font-size:14px;list-style-position:inside}.zn p{font-size:14px}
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
.nmrow{display:flex;align-items:center;gap:10px;margin-top:14px;background:var(--bg);border-radius:12px;padding:8px 12px}.nmrow>div{flex:1;min-width:0}.nmrow small{display:block;font-size:12.5px;color:var(--ink3)}.nmrow b{font-size:16px;font-weight:800;overflow-wrap:anywhere}.nmrow button{min-height:44px;font-weight:700;font-size:14px;text-decoration:underline}
`;var mn=`.ylround{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;margin:14px 2px 2px}.ylround b{flex:0 1 auto;font-size:14px;color:var(--ink)}.ylround span{display:inline-flex;align-items:center;gap:6px;min-height:30px;padding:3px 12px;border-radius:99px;background:#fff;border:1.5px dashed var(--ink3);color:var(--ink2);font-weight:700;font-size:13px}.ylround span i{width:12px;height:12px;border-radius:50%;border:1.5px solid var(--ink3)}.ylround span svg{width:14px;height:14px}.ylround span.on{border:1.5px solid var(--ink);background:var(--ink);color:#fff}.ylround:not(.sm) span.on svg path{stroke:#fff}.ylround.sm{position:relative;z-index:1;margin:8px 0 4px}.ylround.sm b{font-size:13px;color:inherit}.ylround.sm span{min-height:26px;font-size:12px;padding:2px 10px;background:rgba(255,255,255,.08);color:#fff;border-color:rgba(255,255,255,.55)}.ylround.sm span i{border-color:#fff}.ylround.sm span.on{background:var(--y);color:var(--ink);border:1.5px solid var(--y)}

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
.lr.slim{padding:6px 8px}.lr.slim.first{padding:4px 6px}.lr.slim .li{width:30px;height:30px;border-radius:10px}.lr.slim .li img,.lr.slim .li svg{width:20px;height:20px}.lr.slim .lt b{font-size:14px;line-height:1.25}.lr.slim .go{min-height:36px;padding:0 10px}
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
/* §918: מד לכל אתגר במקום התגיות עם ה-✓ */
.ylmt{display:flex!important;align-items:center;gap:7px;margin-top:6px;max-width:230px}.ylmt>span{flex:1!important;display:flex!important;gap:3px}.ylmt i{flex:1;height:6px;border-radius:99px;background:#DDE3EF}.ylmt i.f{background:#FFD400;box-shadow:inset 0 0 0 1px #E6C200}
.lq .ylmt i.f,.qc .ylmt i.f{background:#0A2A66;box-shadow:none}.ylmt bdi{flex:none;font-size:12px;font-weight:800;color:var(--ink2);line-height:1}
.lgc .hd[data-a]{cursor:pointer}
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
.ylbt>span{font-size:12px;font-weight:800;color:#fff;letter-spacing:.2px;background:rgba(255,255,255,.14);border:1px solid rgba(255,212,0,.6);border-radius:99px;padding:4px 10px 3px}.ylbt>span:empty{display:none}
.ylbt .tag{font-size:13px;padding:6px 8px 5px}
.ylv{display:block;position:relative;z-index:1;font-size:22px;font-weight:900;line-height:1.2}
.ylv i{font-style:normal;color:var(--y)}
.ylw{position:relative;z-index:1;display:flex;flex-wrap:wrap;align-items:center;gap:4px;font-size:14px;color:rgba(255,255,255,.85);margin-top:4px}
.ylw svg{width:14px;height:14px;flex:none}
.ylb .ylcd{margin-top:12px}
/* §886: שם המשחק = תגית (נייבי לניחוש הצהוב, צהוב לחידון המכביסטים), הטקסט שבתוך הכרטיס רגיל */
.gn{display:inline-block;width:auto;font-size:12px;font-weight:800;line-height:1;padding:5px 10px 4px;border-radius:99px;background:#FFD400;color:#0A2A66;letter-spacing:.1px;white-space:nowrap}
/* §892 (רמי): זהות אחת לכל משחק - הניחוש הצהוב כולו צהוב, חידון המכביסטים כולו נייבי (תגית, מסגרת, כפתור). התגיות הלבנות בכרטיס הכחול נשארות */
.gn.q{background:#0A2A66;color:#fff}
.gn.lg{font-size:15px;padding:6px 12px 5px}
.lgc .hd b.gn{display:inline-block;font-size:15px;font-weight:900;line-height:1;margin-bottom:5px}
.lgc .hd span{display:block}
.lgc.pc{border:2px solid #E6C200}
.lgc.qc{border:2px solid #0A2A66}
.lr.lq .go:not(.gh){background:#0A2A66;color:#fff;box-shadow:inset 0 -3px 0 #061a40}
.lgc+.lgc{margin-top:16px}
.ylsec{font-size:14px;font-weight:700;color:var(--ink2);margin:16px 2px -4px}
.lr .lt small.gn{display:inline-block;font-size:11px;font-weight:800;letter-spacing:.1px;color:#0A2A66;margin-bottom:3px}
.lr .lt small.gn.q{color:#fff}
.two-lg.st2>div{border:1.5px solid rgba(255,255,255,.28)}
.two-lg>div>b.gn{display:inline-block;font-size:13px;margin-bottom:5px;color:#0A2A66;background:#fff}

.ylinv .ih b.gn{display:inline-block;font-size:14px;margin:3px 0 4px;color:#0A2A66;background:#fff}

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
/* חידון המכביסטים */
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
/* §916 כשתיבת המשוב נפתחת - השור והכותרת מתכווצים, שהשליחה והחזרה יישארו במסך */
.scr:has(#fbt) .qend img{height:58px!important;width:auto!important;margin-bottom:-2px}.scr:has(#fbt) .qend h2{font-size:21px;margin:4px 0 2px}.scr:has(#fbt) .ylround{display:none}
/* §917 (רמי): בסוף אתגר, כשהאתגר השני מחכה (.nxt) - הכרטיס שלו ראשון, והשור ושורת "השלמת 1 מתוך 2" מתקצרים כדי שגם המשוב והחזרה יישארו במסך */
.scr:has(.nxt) .ylround{display:none}.scr:has(.nxt) .qend img{height:64px!important;width:auto!important;margin-bottom:-2px}.scr:has(.nxt) .qend h2{font-size:21px;margin:4px 0 2px}.scr:has(.nxt) .nxt{margin-top:10px;padding-top:12px;padding-bottom:12px}.scr:has(.nxt) .nxt .btn{margin-top:8px!important}.scr:has(.nxt) .nxt .empty{margin-top:2px}.scr:has(.nxt) .fbk{padding-top:12px;padding-bottom:12px}.scr:has(.nxt) .qend{padding-bottom:0!important}.scr:has(.nxt){padding-bottom:12px}.scr:has(.nxt):has(#fbt) .qend img{display:none}.scr:has(.nxt):has(#fbt) .okline{display:none}
.fbk{border:1.5px dashed #C9D3EA;box-shadow:none;background:#FBFCFF}.fbk .h2{font-size:17px;margin-bottom:0}.fbs{font-size:13px;color:var(--ink3);margin-top:2px}
.fbst{display:flex;gap:6px;justify-content:center;margin:12px 0 2px}.fbst button{width:46px;height:46px;display:grid;place-items:center}.fbst svg{width:38px;height:38px}.fbst path{fill:#fff;stroke:var(--ink3);stroke-width:1.6}.fbst .on path{fill:var(--y);stroke:var(--yd)}
.fbl{text-align:center;font-size:13px;font-weight:700;color:var(--ink2);min-height:18px}.fbk textarea{width:100%;margin-top:10px;border:1.5px solid var(--line);border-radius:12px;padding:10px;font:inherit;font-size:15px;resize:none;background:#fff;color:var(--ink)}.fbc{font-size:11.5px;color:var(--ink3);text-align:left;margin-top:3px}
.fbt{display:flex;gap:10px;align-items:center}.fbt>i{flex:0 0 36px;height:36px;border-radius:50%;background:#E8F5EE;color:#1E7A4C;display:grid;place-items:center;font-style:normal;font-weight:900}.fbt b{font-weight:800;font-size:15px}.fbt span{display:block;font-size:13px;color:var(--ink3);margin-top:2px}.fbt button{text-decoration:underline;color:var(--ink2);min-height:32px}.fbt span.fbm{display:inline;color:var(--yd);letter-spacing:1px;margin:0}.fbm u{color:#C9CFDB;text-decoration:none}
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
.stand .sav{flex-basis:100%;font-weight:600;color:rgba(255,255,255,.9)}.stand .sav b{font-size:14px;color:#FFD400}
.qa summary .qm{display:block;background:#FFF4B8;border-inline-start:3px solid #FFD400;border-radius:6px;padding:3px 8px;margin-top:5px;font-size:12.5px;font-weight:700;line-height:1.35;color:var(--ink)}
/* §886: תיבת פרסים אחת */
.przall{background:#fff;border-radius:var(--r);box-shadow:var(--sh);padding:12px 14px;margin-top:12px;border:2px solid #F2D64B}
.przall .pah{display:flex;align-items:center;gap:8px;margin-bottom:8px}.przall .pah svg{width:28px;height:28px}.przall .pah b{font-size:17px;font-weight:900}
.przall .pr{display:block;width:100%;text-align:start;padding:8px 10px;border-radius:12px;margin-top:6px}
.przall .pr:not(.hi){border:2px solid #F2D64B}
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
/* §916 (רמי: "הכל במסך אחד תמיד במשחק"): התמונה מוגבלת בגובה כך שהתשובות והכפתור נשארים במסך. בטלפון נמוך - הכול קצת יותר צפוף */
.qimg{width:fit-content;max-width:min(100%,280px)}.qimg img{width:auto;max-width:100%;max-height:min(30vh,260px);margin:0 auto;object-fit:contain}
@media (max-height:760px){.qtext{font-size:20px;margin:8px 0 12px}.big4{gap:8px}.big4 .opt{min-height:48px;font-size:16.5px}.qimg{margin-bottom:10px}.qimg img{max-height:min(22vh,200px)}.qimg+.big4{grid-template-columns:1fr 1fr}.qimg+.big4 .opt{min-height:58px;font-size:15px;line-height:1.2;padding:6px 10px;border-radius:18px;margin:0}.qend img{width:110px}.qend h2{font-size:24px}}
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
.fbk{display:block;width:100%;margin-top:10px;min-height:48px;border-radius:14px;background:transparent;border:2px dashed var(--line);color:var(--ink);font:inherit;font-size:15px;font-weight:700}
/* §920 מסך הליגה המוקטן */
.strip{display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;background:linear-gradient(160deg,#0A2A66,#0F3A85);color:#fff;border-radius:18px;padding:11px 14px}
.strip .sx{flex:1;min-width:0}.strip .sx>b{display:block;font-size:18px;font-weight:900;line-height:1.2}.strip .sx>b i{font-style:normal;color:var(--y)}.strip small{display:block;font-size:13px;color:rgba(255,255,255,.88);line-height:1.35;margin-top:2px}.strip small svg{width:13px;height:13px;vertical-align:-2px}.strip .tag{flex:none;font-size:13px;padding:6px 8px 5px}
.strip .scd{flex:0 0 100%;display:flex;align-items:center;justify-content:space-between;gap:8px;border-top:1px solid rgba(255,255,255,.18);padding-top:8px}.strip .ylcd{margin:0}.strip .ylcap{font-size:13px;text-align:start}
.duo2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:10px}.duo2.one{grid-template-columns:1fr}
.tl{display:flex;flex-direction:column;align-items:stretch;background:#fff;border-radius:18px;padding:12px;box-shadow:var(--sh);text-align:start;border:2px solid #E6C200;width:100%;min-width:0}.tl.q{border-color:#0A2A66}
.tl .ic{flex:none;width:40px;height:40px;border-radius:12px;background:#0A2A66;display:grid;place-items:center}.tl.q .ic{background:#FFD400}.tl .ic img,.tl .ic svg{width:26px;height:26px;object-fit:contain}
.tl .hd2{display:flex;align-items:center;gap:8px}.tl .hd2 strong{font-size:15px;font-weight:900;line-height:1.1}
.tl .s{font-size:16px;font-weight:800;line-height:1.2;margin-top:10px}.tl .d{font-size:13px;color:var(--ink2);line-height:1.3;margin-top:2px;min-height:34px}
.tl .ylmt{max-width:none;margin-top:8px}.tl.q .ylmt i.f{background:#0A2A66;box-shadow:none}.tl .sp{flex:1}
.tl .cta{display:flex;align-items:center;justify-content:center;min-height:44px;border-radius:99px;background:var(--y);font-weight:800;font-size:15px;margin-top:10px;box-shadow:inset 0 -3px 0 var(--yd)}.tl.q .cta{background:#0A2A66;color:#fff;box-shadow:none}.tl .cta.gh{background:#fff;color:var(--ink);border:2px solid var(--line);box-shadow:none}
.tl .ft{font-size:13px;color:var(--ink2);text-align:center;margin-top:8px}.tl .ft b{color:var(--ink);font-weight:800}
.tl.fin{background:#DCE2EE;border-color:#9AA8C6;box-shadow:none}.tl.fin .ic{background:#F3DC6B}.tl.fin .ylmt i{background:#C3CCDF}.tl.fin .ylmt i.f{background:#0A2A66}.tl.fin .cta.ok{background:transparent;color:var(--ink);border:2px solid #9AA8C6;box-shadow:none;gap:6px}.tl .cta.ok svg{width:20px;height:20px}
.duo2+.prz.sm{margin:10px 0 0;background:#fff;border:2px solid #F2D64B;box-shadow:none;padding:8px 12px}.strip~.ylsec{margin:12px 2px 0}.strip~.btn{margin-top:8px}
.box{background:#fff;border-radius:18px;box-shadow:var(--sh);margin-top:10px;overflow:hidden}
.fh{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 14px 2px}.fh b{font-size:16px;font-weight:900}.fh button{min-height:44px;font-size:14px;font-weight:700;text-decoration:underline;color:var(--ink2)}
.rw{display:flex;align-items:center;gap:10px;width:100%;min-height:46px;padding:6px 14px;text-align:start;font-size:15px;font-weight:600;border-top:1px solid var(--line)}.rw:first-child{border-top:0}.rw>span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.rw em{flex:none;max-width:50%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-style:normal;font-size:13px;color:var(--ink2);font-weight:500}.rw u{text-decoration:none;color:var(--ink3);font-size:18px;font-weight:800}.rw .rk{width:32px;height:32px;font-size:15px;font-style:normal}.rw .rk.g{background:var(--y)}.rw.more{justify-content:center;font-size:14px;color:var(--ink2);text-decoration:underline}
.box+.przall,.duo2+.przall{margin-top:10px;border-radius:18px;padding:10px 12px}.box+.przall .pah,.duo2+.przall .pah{margin-bottom:4px}.box+.przall .pah b,.duo2+.przall .pah b{font-size:16px}
.nolg{padding:2px 14px 12px;font-size:14px;color:var(--ink2)}.tabs2.gm{background:#fff;border-radius:99px;padding:4px;box-shadow:var(--sh);gap:4px}.tabs2.gm button{border:0;font-size:14px}
`;var hn="quiz-v1";function bn(g,h,I,{api:Q,now:A=()=>Date.now()}={}){let j=p=>p==null?null:typeof p=="string"?Date.parse(p):p.toMillis?p.toMillis():+p,Nt=p=>/permission|PERMISSION_DENIED/i.test(String(p&&(p.code||p.message))),F=async(...p)=>{try{let u=await g.getDoc(g.doc(h,...p));return u.exists()?{id:u.id,...u.data()}:null}catch(u){if(Nt(u))return null;throw u}},ft=async p=>{try{return(await g.getDocs(p)).docs.map(u=>({id:u.id,...u.data()}))}catch(u){if(Nt(u))return[];throw u}},at=(p,u=null)=>{try{return typeof p=="string"?JSON.parse(p):p??u}catch{return u}},Mt=0,xt=()=>A()+Mt,Ot=p=>{if(p?.serverNow){let u=Date.parse(p.serverNow)-A();isNaN(u)||(Mt=u)}return p},v=()=>F("settings","quiz"),S=async()=>!!await F("predTesters",I),et=()=>F("quizProfiles",I),ie=async()=>(await F("gameProfiles",I))?.nickname||null,zt=p=>F("predMatches",p);async function ae(p,u=21){let w=g.query(g.collection(h,"quizzes"),g.where("kickoff",">=",new Date(A()-u*864e5)));return(await ft(w)).filter(B=>B.seasonId===p).sort((B,Yt)=>j(B.lockAt)-j(Yt.lockAt))}async function ut(p){let u=g.query(g.collection(h,"quizzes"),g.where("seasonId","==",p),g.where("status","==","published"));return(await ft(u)).sort((w,B)=>j(B.lockAt)-j(w.lockAt))}let nt=async p=>(await ft(g.query(g.collection(h,"quizContests"),g.where("seasonId","==",p)))).sort((u,w)=>u.from<w.from?-1:1),V=p=>F("quizMe",`${p}_${I}`);async function d(p){let u=await F("quizResults",`${p}_${I}`);return u&&{...u,rows:at(u.rows,[])}}async function mt(p){let u=await F("quizReveal",p);return u?at(u.questions,null):null}async function qt(p){let u=await F("quizCrowd",p);return u?{...u,pct:at(u.pct,{})}:null}let ot=p=>F("quizRoundTables",p),st=p=>F("quizStandings",p),E=(p,u)=>F("quizStandings",`${p}_${u}`),At=p=>F("quizContestTables",p);async function R(p){await g.updateDoc(g.doc(h,"members",I),{birthDate:p})}let T=async(p,u)=>Ot(await Q(p,u)),W=p=>T({action:"state",...p?{matchId:p}:{}},{ms:4e3}),M=({nickname:p,parentOk:u})=>T({action:"join",nickname:p,terms:hn,parentOk:u===!0}),jt=({nickname:p,pushOptIn:u,parentOk:w})=>T({action:"joinLeague",nickname:p,terms:hn,pushOptIn:u===!0,parentOk:w===!0}),St=p=>T({action:"start",matchId:p}),rt=p=>T({action:"resume",matchId:p}),oe=p=>T({action:"go",matchId:p}),J=0;return{ms:j,serverNow:xt,sync:Ot,nextSeq:(p=0)=>J=Math.max(J+1,Math.floor(xt()),p+1),settings:v,isTester:S,profile:et,gameNick:ie,match:zt,near:ae,published:ut,contests:nt,me:V,result:d,reveal:mt,crowd:qt,roundTable:ot,seasonTable:st,monthTable:E,contestTable:At,saveBirthDate:R,state:W,join:M,joinLeague:jt,start:St,resume:rt,go:oe,select:(p,u,w,B)=>T({action:"select",matchId:p,qid:u,value:w,seq:B}),next:(p,u,w,B)=>T({action:"next",matchId:p,qid:u,...w!==void 0?{value:w,seq:B}:{}}),feedback:({game:p,matchId:u,stars:w,text:B})=>T({action:"feedback",game:p,matchId:u,stars:w,text:B}),fbState:p=>T({action:"fbState",matchId:p})}}function _t(g,h){if(h==null)return!1;switch(g.type){case"mc":case"image":return Number.isInteger(h);case"year":return Number.isInteger(h)&&h>=g.range[0]&&h<=g.range[1];case"score":return Array.isArray(h)&&h.length===2&&h.every(I=>Number.isInteger(I)&&I>=0&&I<=15);case"typed":case"hints":return typeof h=="string"&&h.trim().length>0&&h.length<=60;case"order":return Array.isArray(h)&&h.length===g.items.length;default:return!1}}var ct=g=>String(g??"").replace(/[&<>"']/g,h=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[h]);function vn(g,h){if(h==null||h==="")return null;switch(g.type){case"mc":case"image":return ct(g.options[h]);case"score":return`<bdi dir="ltr">${h[0]}:${h[1]}</bdi>`;case"order":return h.map((I,Q)=>`${Q+1}. ${ct(g.items.find(A=>A.id===I)?.t)}`).join(" · ");default:return ct(h)}}function yn(g){switch(g.type){case"mc":case"image":return ct(g.options[g.answer]);case"score":return`<bdi dir="ltr">${g.answer[0]}:${g.answer[1]}</bdi>`;case"order":return g.items.map((h,I)=>`${I+1}. ${ct(h.t)}`).join(" · ");case"typed":case"hints":return ct(g.accept[0]);default:return ct(g.answer)}}var li=["זונה","שרמוטה","כוס","מניאק","בן זונה","fuck","shit","nazi","נאצי","admin","מנהל","yellowzone","הבית הצהוב"];function wn(g){return String(g||"").trim().toLowerCase().replace(/[ךםןףץ]/g,h=>({ך:"כ",ם:"מ",ן:"נ",ף:"פ",ץ:"צ"})[h]).replace(/[^0-9a-zא-ת _]/g,"").replace(/[\s_]+/g,"_").replace(/^_|_$/g,"")}function kn(g){let h=String(g||"").trim(),I=wn(h);if(h.length<2)return"לפחות 2 תווים";if(h.length>20)return"עד 20 תווים";if(I.length<2)return"צריך לפחות 2 אותיות או ספרות";if(/[^0-9A-Za-zא-ת _.\-'"]/.test(h))return"רק אותיות, ספרות, רווח, נקודה, מקף";let Q=I.replace(/_/g,"");return li.some(A=>Q.includes(wn(A).replace(/_/g,"")))?"השם הזה לא אפשרי":null}var $n="Asia/Jerusalem",c=g=>String(g??"").replace(/[&<>"']/g,h=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[h]),gt=g=>g==null?"-":String(Math.round(g)/10),G=g=>g?.pos==null?"-":`<bdi dir="ltr" style="white-space:nowrap">${g.shared?"=":""}${g.pos}</bdi>`,kt=g=>g>0?`<em class="up" style="font-style:normal">▲${g}</em>`:g<0?`<em class="dn" style="font-style:normal">▼${-g}</em>`:"",$t=(g,h='stroke-width="2.2"')=>`<svg viewBox="0 0 24 24" fill="none" stroke="#0A2A66" ${h} aria-hidden="true">${g}</svg>`,H={lock:'<svg viewBox="0 0 24 24" fill="#0A2A66" aria-hidden="true"><rect x="4" y="10" width="16" height="12" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="#0A2A66" stroke-width="2.4"/></svg>',check:$t('<path d="m5 12 5 5 9-10"/>','stroke-width="3"'),people:$t('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16.5 14.2c2.9.2 5 2.2 5 5"/>'),cal:$t('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>'),pin:'<svg viewBox="0 0 24 24" fill="none" stroke="#FFD400" stroke-width="2.4" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',home:$t('<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/>'),info:$t('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>'),off:$t('<path d="M2 9a15 15 0 0 1 20 0M5 13a10 10 0 0 1 14 0M9 17a4 4 0 0 1 6 0"/><path d="M3 3l18 18"/>')},ne='<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M12 6h16v8a8 8 0 0 1-16 0z" fill="#fff" stroke="#0A2A66" stroke-width="2"/><path d="M12 9H7a5 5 0 0 0 5 7M28 9h5a5 5 0 0 1-5 7" fill="none" stroke="#0A2A66" stroke-width="2"/><path d="M20 22v6M14 34h12l-2-6h-8z" fill="#0A2A66"/></svg>',zn=(g,h)=>`<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M32 10 44 6q6 8 12 0l12 4 22 16-10 16-10-6v56H30V36l-10 6L10 26z" fill="${g}" stroke="#0A2A66" stroke-width="3" stroke-linejoin="round"/><text x="50" y="50" dominant-baseline="central" text-anchor="middle" font-size="36" font-weight="900" fill="${g==="#FFD400"?"#0A2A66":"#fff"}" font-family="Rubik,Arial">${h}</text></svg>`,di={next:"הניחוש נשמר",join:"הצטרפות לחידון המכביסטים",ready:"לפני החידון",q:"חידון המכביסטים",done:"החידון הושלם",results:"תוצאות החידון",table:"טבלאות ודירוג",mine:"החידונים הקודמים",contests:"תחרויות"},qn="אין חיבור. אפשר לנסות שוב";function wi({card:g,F:h,db:I,uid:Q,member:A={},pred:j=null,api:Nt,settings:F,assets:ft="/predictions/",termsUrl:at="/predictions/quiz-terms.md",now:Mt=()=>Date.now(),hosts:xt=[],waitFor:Ot=null}){let v=bn(h,I,Q,{api:Nt,now:Mt}),S=v.ms,et=F.seasonId,ie=(t,e)=>{let n=/^qimg:([0-9a-f]{16})$/.exec(t||"");return n?`/quiz/img?m=${encodeURIComponent(e)}&i=${n[1]}`:t||""},zt=(t,e,n="",i=!1)=>{let a=ie(t,e),o=a.startsWith("/");return`<img${n?` class="${n}"`:""} src="${c(o?(xt[0]||"")+a:a)}"${o?` data-qp="${c(a)}" data-qh="0"`:""} alt=""${i?' loading="lazy"':""}>`},ae=t=>{let e=t.target;if(e?.tagName!=="IMG"||!e.dataset.qp)return;let n=+e.dataset.qh+1;n<xt.length&&(e.dataset.qh=n,e.src=xt[n]+e.dataset.qp)},ut=t=>`${ft}${t}`,nt=t=>ut(`bull-${t}.webp`),V={ball:`<img src="${ut("ball-yellow.webp")}" alt="">`,wreath:`<img src="${ut("wreath-navy.webp")}" alt="">`},d={ready:!1,profile:null,nick:null,quizzes:[],contests:[],me:null,att:{},res:{},pm:{},off:!1,fb:{}},mt=!1,qt=t=>`yz_quiz_${Q}_${t}`,ot=t=>{try{return JSON.parse(localStorage.getItem(qt(t)))}catch{return null}},st=(t,e)=>{try{e==null?localStorage.removeItem(qt(t)):localStorage.setItem(qt(t),JSON.stringify(e))}catch{}},E=()=>v.serverNow(),At=(t,e)=>new Intl.DateTimeFormat("he-IL",{timeZone:$n,...e}).format(new Date(S(t))),R=t=>At(t,{weekday:"long"}).replace("יום ",""),T=t=>At(t,{hour:"2-digit",minute:"2-digit",hour12:!1}),W=t=>At(t,{day:"numeric",month:"numeric"}),M=t=>new Intl.DateTimeFormat("en-CA",{timeZone:$n}).format(new Date(S(t))),jt=t=>t?new Intl.DateTimeFormat("he-IL",{month:"long",timeZone:"UTC"}).format(new Date(t+"-15T12:00:00Z")):"",St=t=>M(t)===M(E())?"היום":M(t)===M(E()+864e5)?"מחר":`ב${R(t)}`,rt=t=>M(t)===M(E())?`היום ב-${T(t)}`:`${R(t)} ${W(t)} ב-${T(t)}`,oe=t=>T(S(t)-1)==="23:59",J=t=>{if(!oe(t)){let n=S(t);return`אפשר לשחק עד ${M(n)===M(E())?"היום":`${R(n)} ${W(n)}`} ב-${T(n)}`}let e=S(t)-1;return M(e)===M(E())?"אפשר לשחק עד הלילה ב-23:59":`אפשר לשחק עד ${R(e)} ${W(e)} ב-23:59`},Ft=t=>`<bdi dir="ltr">${t.split("-").reverse().slice(0,2).map(Number).join(".")}</bdi>`,Bt=t=>`${Ft(t.from)} עד ${Ft(t.to)}`,qe=t=>d.quizzes.find(e=>e.matchId===t)||null,se=null,re=0,p=()=>se||(se=u().finally(()=>{se=null}));async function u(){let[t,e,n,i]=await Promise.all([v.profile(),v.near(et),v.contests(et),v.gameNick().catch(()=>null)]);Object.assign(d,{profile:t,quizzes:e,contests:n,nick:i});let a=E(),o=e.filter(l=>["open","locked","published","cancelled","approved"].includes(l.status)&&S(l.lockAt)>a-4*864e5),r=Promise.all(o.filter(l=>!(l.matchId in d.pm)).map(async l=>{d.pm[l.matchId]=await v.match(l.matchId).catch(()=>null)}));t&&await Promise.all([v.me(et).then(l=>{d.me=l}),...o.map(async l=>{if(l.status==="published"){(!(l.matchId in d.res)||!d.res[l.matchId])&&(d.res[l.matchId]=await v.result(l.matchId)||null);return}if(!["open","locked"].includes(l.status))return;if(ot("done_"+l.matchId)){d.att[l.matchId]={done:!0};return}let f=v.state(l.matchId).then(k=>{d.att[l.matchId]=k.attempt||null,k.attempt?.done&&st("done_"+l.matchId,1)},k=>{var y,x;k.code==="closed"?d.off=!0:(y=d.att)[x=l.matchId]??(y[x]=void 0)}),m=!1;await Promise.race([f,new Promise(k=>setTimeout(()=>{m=!0,k()},2500))]),m&&f.then(()=>{mt||Y()})})]),await r,d.ready=!0,re=Date.now();try{let l=w().m;l&&(t||w().p?.joined)&&pn(l.id)}catch{}_n()}function w(){let t=E(),e=j?.snap?.(),n=!!(e&&e.on&&e.ready),i=m=>m&&{...d.pm[m.id||m.matchId]||{},...m,id:m.id||m.matchId},a=null,o="pause";if(n){let{open:m,last:k,next:y}=e;k?.status==="published"&&!m&&t-S(k.publishedAt||k.kickoff)<24*36e5?(a=k,o="results"):m?(a=m,o="open"):k&&["open","locked","pending"].includes(k.status)?(a=k,o="locked"):y&&(a=y,o="soon")}if(o==="soon"||o==="pause"){let m=d.quizzes.find(b=>b.status==="open"&&S(b.lockAt)>t),k=d.quizzes.filter(b=>(["locked","published"].includes(b.status)||b.status==="open"&&S(b.lockAt)<=t)&&t-S(b.lockAt)<2*864e5).pop(),y=d.quizzes.find(b=>b.status==="approved"&&S(b.lockAt)>t),x=m||k||!a&&y;if(x&&(!a||x.matchId!==a.id||m)){let b=d.pm[x.matchId];a={...e?.next?.id===x.matchId?e.next:{},...i({matchId:x.matchId,opponent:x.opponent,kickoff:b?.kickoff||x.kickoff})},o=b?.status==="cancelled"?"cancelled":x.status==="published"&&t-S(x.publishedAt)<24*36e5?"results":m?o==="soon"?"soon":"quiz":x===y?"soon":"locked"}}a=i(a);let r=a&&qe(a.id),l=null;n&&(l={joined:e.joined,me:e.me,P:e},a?o==="cancelled"||a.status==="cancelled"?l.state="cancelled":e.open?.id===a.id?(l.n=e.n,l.total=e.total,l.state=e.n>=e.total?"full":e.n?"partial":"none",l.lockAt=e.open.lockAt):e.last?.id===a.id?l.state=a.status==="void"?"void":a.status==="published"?e.score?"results":"missed":e.lastPred?"locked":"missed":l.state="soon":l.state="pause",l.score=e.last?.id===a?.id?e.score:null);let f={joined:!!d.profile,me:d.me,qz:r};if(!a)f.state="pause";else if(!r||r.status==="skipped"||r.status==="draft")f.state=o==="soon"&&!r?"soon":"none";else if(r.status==="approved")f.state="soon";else if(r.status==="cancelled")f.state="cancelled";else if(r.status==="published")f.res=d.res[a.id],f.state=f.res?"results":"missed";else{let m=d.att[a.id],k=r.status==="open"&&t<S(r.lockAt);f.a=m,f.lockAt=r.lockAt,f.state=k?m?m.done?"done":"going":"todo":m?"done":"missed"}return f.joined&&d.off&&(f.state="pause"),{t,m:a,cycle:o,p:l,q:f,result:o==="results"&&e?.last?.id===a?.id?e.lastRes?.result:null}}let B=()=>d.contests.find(t=>t.prize&&t.to>=M(E()))||null,Yt=()=>{let t=F.seasonPrize;return t&&t.title&&t.text?t:null},An=()=>{let t=Yt();return t?`<div class="prz">${ne}<div><b>${c(t.title)}</b><span>${c(t.text)}</span>${t.note?`<small>${c(t.note)}</small>`:""}</div></div>`:""},ci=(t="")=>{let e=B();return e?`<div class="prz">${ne}<div><b>תחרות עם פרסים</b><span>${c(e.name)} · ${c(e.prize)}</span><small>${Bt(e)} · התנאים מתפרסמים לפני שהתחרות מתחילה</small>${t}</div></div>`:""},Ae=()=>{let t=B(),e=Yt();return!t&&!e?"":`<div class="przall"><div class="pah">${ne}<b>הפרסים</b></div>${t?`<button class="pr hi" data-a="q:contests"><b>${c(t.name)}</b><span>${c(t.prize)} · ${Bt(t)}</span></button>`:""}${e?`<button class="pr" data-a="q:season"><b>${c(e.title)}</b><span>${c(e.text)}</span>${e.note?`<small>${c(e.note)}</small>`:""}</button>`:""}${t?"<small>התנאים מתפרסמים לפני שהתחרות מתחילה</small>":""}</div>`},Ht=()=>{let t=B();if(!t)return"";let e=String(t.name||"").trim();return`<div class="prz sm">${ne}<div><b>פרס ${/^החודש/.test(e)?c(e):"החודש"} בחידון המכביסטים</b><span>${c(t.prize)}</span></div></div>`},le="8 ניחושים על המשחק הקרוב: תוצאה, כובשים ועוד. טבלה וליגות חברים.",Dt="5 שאלות על מכבי והיריבה לפני כל משחק. שעון לכל שאלה.",je=t=>`מכבי <i>נגד</i> ${c(t.opponent)}`,Se=t=>`${R(t.kickoff)} ${W(t.kickoff)} · ${T(t.kickoff)} · ${H.pin}${c(t.home?"בלומפילד":t.stadium||"חוץ")}`,De=t=>{let e=t.m,n=t.q.qz;return e?n?.movedTo?n.movedTo:e.movedFrom&&S(e.movedFrom)!==S(e.kickoff)?e.kickoff:null:null},Te=t=>`<b class="pp">המשחק נדחה</b> עכשיו ב${R(t)} ${W(t)} · ${T(t)}`,Le=(t,e,n)=>`<div class="trio"><div><b>${t[0]}</b><span>${t[1]}</span></div><div><b>${e[0]}</b><span>${e[1]}</span></div><div><b>${n[0]}</b><span>${n[1]}</span></div></div>`,pe=(t,e,n)=>`<div class="prow"><div class="pico">${t}</div><div class="ptxt"><b>${e}</b><span>${n}</span></div></div>`,jn=t=>{let{m:e,p:n,q:i}=t;if(!e||!n||!i.qz||!["open","quiz","soon"].includes(t.cycle))return null;let a=["none","partial","full"].includes(n.state),o=i.qz.status==="open"&&S(i.qz.lockAt)>t.t;if(!a&&!o)return null;let r=n.joined&&["full","locked"].includes(n.state),l=i.joined&&["done","results"].includes(i.state);return{pDone:r,qDone:l,n:(r?1:0)+(l?1:0)}},de=(t,e)=>{let n=jn(t);if(!n)return"";let i=(a,o)=>`<span class="${a?"on":""}">${a?H.check:"<i></i>"}${a?o:"נשאר: "+o}</span>`;return`<div class="ylround ${e?"sm":""}">${n.n===2?"":`<b>השלמת ${n.n} מתוך 2 אתגרים</b>`}${i(n.pDone,"הניחוש")}${i(n.qDone,"החידון")}</div>`},Ee=(t,e)=>`<div class="ylmt ${t>=e?"full":""}" role="img" aria-label="${t>=e?"הושלם":`${t} מתוך ${e}`}"><span>${Array.from({length:e},(n,i)=>`<i class="${i<t?"f":""}"></i>`).join("")}</span><bdi dir="ltr">${t}/${e}</bdi></div>`,Pe=t=>t?.joined&&["none","partial","full"].includes(t.state)&&t.total?Ee(Math.min(t.n||0,t.total),t.total):"",ce=t=>{let e=t.q.state;return!t.q.joined||!["todo","going","done"].includes(e)?"":Ee(e==="done"?5:e==="todo"?0:Math.max(0,Math.min(4,(ot("qn_"+t.m.id)||1)-1)),5)},gi=t=>!!t.p&&["none","partial"].includes(t.p.state)||!!t.p&&!t.p.joined&&["full","soon"].includes(t.p.state),Ie=t=>t.q.joined?["todo","going"].includes(t.q.state):t.q.state!=="pause"&&!!t.q.qz&&["open","approved"].includes(t.q.qz.status)&&S(t.q.qz.lockAt)>t.t,Ce=(t,e)=>{let n=document.createElement("div"),i=n.attachShadow({mode:"open"});return i.innerHTML=`<style>${un}${mn}</style><div class="w">${e}</div>`,i.addEventListener("error",ae,!0),t.append(n),{h:n,r:i,$:a=>i.querySelector(a)}},Qt=Ce(g,'<div class="ylwrap" id="card"></div>');function Sn(t,e){let n=t.p,i=t.m,a=(o,r,l,f)=>`<div class="lr ${e?"first":""}"><div class="li">${V.ball}</div><div class="lt"><small class="gn p">הניחוש הצהוב</small><b>${r}</b>${l?`<span>${l}</span>`:""}${Pe(n)}</div>${f||""}</div>`;if(n.P.offline&&["none","partial","full"].includes(n.state))return a(0,"נשמר במכשיר, עוד לא נקלט","יישלח לבד כשהחיבור יחזור",'<button class="go gh" data-a="p:predict">לניחוש</button>');switch(n.state){case"none":return a(0,"עוד לא ניחשת",`ננעל ${St(i.lockAt)} ב-${T(i.lockAt)}`,'<button class="go" data-a="p:predict">לנחש ›</button>');case"partial":return a(0,`מילאת ${n.n} מתוך ${n.total}`,`אפשר למלא עד ${rt(i.lockAt)}`,'<button class="go" data-a="p:predict">להמשיך ›</button>');case"full":return a(0,`ניחשת ${c(n.P.guess)}`,`אפשר לשנות עד ${rt(i.lockAt)}`,'<button class="go gh" data-a="p:predict">לשנות</button>');case"locked":return a(0,`ננעל${n.P.lastGuess?` · ניחשת ${c(n.P.lastGuess)}`:""}`,"הניקוד אחרי המשחק");case"results":return a(0,`${gt(n.score.total)} נקודות במשחק`,`מקום ${G(n.me)} בעונה`,'<button class="go" data-a="p:reveal">לסיכום ›</button>');case"missed":return a(0,"הפעם לא ניחשת","במחזור הבא נחזור לנחש");case"void":return a(0,"המשחק לא נספר","אף אחד לא מקבל עליו נקודות");case"cancelled":return a(0,"המשחק בוטל","הניחושים למשחק הזה לא נספרים");case"soon":return a(0,"הניחושים ייפתחו בקרוב","");default:return a(0,"נתראה במחזור הבא","")}}function Dn(t,e){let n=t.q,i=(a,o,r)=>`<div class="lr lq ${e?"first":""}"><div class="li q">${V.wreath}</div><div class="lt"><small class="gn q">חידון המכביסטים</small><b>${a}</b>${o?`<span>${o}</span>`:""}${ce(t)}</div>${r||""}</div>`;switch(n.state){case"todo":return i("5 שאלות מחכות לך",J(n.lockAt).replace("אפשר לשחק ",""),'<button class="go" data-a="q:ready">לחידון ›</button>');case"going":return`<div class="lr lq slim ${e?"first":""}"><div class="li q">${V.wreath}</div><div class="lt"><b>חידון המכביסטים באמצע</b>${ce(t)}</div><button class="go" data-a="q:resume">להמשיך ›</button></div>`;case"done":return t.m&&ot("qn_"+t.m.id)!=null?i("החידון הושלם","נגמר בזמן שיצאת",'<button class="go" data-a="q:resume">לסיכום ›</button>'):i("החידון הושלם",t.cycle==="cancelled"?"החידון נספר. התוצאות למחרת ב-10:00":"");case"results":return i(`${n.res.points}/${10} בחידון`,`מקום ${G(n.me)} בעונה`,'<button class="go" data-a="q:results">לתוצאות ›</button>');case"missed":return i("החידון נסגר","נתראה בחידון הבא");case"soon":return i("החידון ייפתח בקרוב","");case"cancelled":return i("המשחק בוטל","אין חידון במחזור הזה");case"none":return i("אין חידון במחזור הזה","נתראה בחידון הבא");default:return i("נתראה בחידון הבא","")}}let _e=(t,e,n,i,a,o="")=>`<div class="ylinv"><div class="ih"><div class="li ${e}">${t}</div><div><small>חסר לך אתגר בליגה</small><b class="gn ${e||"p"}">${n}</b><span>${i}</span></div></div>${o}${A.approved===!1?"":`<button class="btn" data-a="${a}">להשלים את ההרשמה לליגה ›</button>`}</div>`,Ne=(t,e)=>t?.joined&&!e.joined&&e.state!=="pause"?_e(V.wreath,"q","חידון המכביסטים",Dt,"q:join",Ht()):e.joined&&t&&!t.joined&&["none","partial","full","soon","locked"].includes(t.state)?_e(V.ball,"","הניחוש הצהוב",le,"p:join"):"";function Tn(){let t=w(),e=t.m,n=t.p,i=t.q,a=De(t),o=b=>`<button class="ylh" data-a="hub"><div class="tag">Yellow<br>League</div><div class="ylm"><b>${e?je(e):"אין משחק בימים הקרובים"}</b><small>${b??(e?Se(e):"Yellow League חוזרת יחד עם מכבי")}</small></div><span class="chev">‹</span></button>`;if(!n?.joined&&!i.joined)return`<div class="yl"><div class="ylnew sm"><div><div class="tag" style="display:inline-block">Yellow<br>League</div><h3>${n?"ליגה אחת, 2 אתגרים לפני כל משחק.":"כמה אתם מכירים את מכבי?"}</h3><p>${e?`<b>המשחק הבא:</b> נגד ${c(e.opponent)} · ${R(e.kickoff)} ${W(e.kickoff)} · ${T(e.kickoff)}`:"לפני כל משחק של מכבי"}</p></div><img src="${nt("welcome")}" alt=""></div>
      <div class="two-lg st2">${n?`<div><b class="gn p">הניחוש הצהוב</b><span>${le}</span></div>`:""}<div><b class="gn q">חידון המכביסטים</b><span>${Dt}</span>${Ht()}</div></div>
      <button class="btn" data-a="hub">להצטרף ל-Yellow League ›</button></div>`;if(t.cycle==="results"){let b=t.result,P=n?.me,L=i.me,ee=n?.state==="results"&&P?.change>0||i.state==="results"&&(L?.change>0||i.res.points>=8),dt=(oi,si,ri)=>`<div><b>${oi}</b><span>${si} ${ri||""}</span></div>`,$e=n?.state==="results"?dt(gt(n.score.total),`ניחושים · <span style="white-space:nowrap">מקום ${G(P)}</span>`,kt(P?.change)):n?.joined&&n.state==="missed"?dt("-","לא ניחשת"):n?.joined&&n.state==="locked"?dt("-","ניחושים - בקרוב"):"",ai=i.state==="results"?dt(`${i.res.points}/${10}`,`חידון · <span style="white-space:nowrap">מקום ${G(L)}</span>`,kt(L?.change)):i.joined?dt("-",i.state==="done"?"החידון - בקרוב":"לא השתתפת"):"",ze=[n?.state==="results"&&'<button class="btn" data-a="p:reveal">סיכום הניחושים</button>',i.state==="results"&&`<button class="btn ${n?.state==="results"?"ghost":""}" data-a="q:results">תוצאות החידון</button>`].filter(Boolean);return`<div class="yl">${o(`${b?"תוצאה סופית":"התוצאות פורסמו"} · ${R(e.kickoff)} ${W(e.kickoff)}`)}<div class="ylres">${b?`<div class="score">${b.m}:${b.o}</div>`:""}<div class="two2">${$e}${ai}</div>${ee?`<img src="${nt("celebrate")}" alt="">`:""}</div>${ze.length?`<div class="ylcta" ${ze.length===1?'style="grid-template-columns:1fr"':""}>${ze.join("")}</div>`:""}${Ne(n,i)}</div>`}let r=n?.joined&&["none","partial"].includes(n.state),l=i.joined&&["todo","going"].includes(i.state),f=[n?.joined&&"p",i.joined&&"q"].filter(Boolean);r&&l?f=S(i.lockAt)<S(n.lockAt)?["q","p"]:["p","q"]:(l&&!r||i.state==="results")&&(f=f.sort(b=>b==="q"?-1:1));let m=f.map((b,P)=>b==="p"?Sn(t,P===0&&(r||l)):Dn(t,P===0&&(r||l))).join(""),k=t.cycle==="cancelled"?i.state==="done"||i.state==="todo"||i.state==="going"?"המשחק בוטל · החידון נשאר ונספר":"המשחק בוטל":a?Te(a):null,y=Ne(n,i),x=y&&!(r||l);return`<div class="yl">${o(k)}${x?y:""}${m}${x?"":y}</div>`}function Y(){if(mt||!d.ready)return;let t=Qt.$("#card"),e=Tn();t.dataset.h!==e&&(t.dataset.h=e,t.innerHTML=e),q()?.l==="hub"&&Tt(O)&&Wt(!0)}function Me(t,e){let n=Ce(document.body,`<div class="app" style="z-index:${e};display:none"><div class="top"><button class="ico back" data-a="back" aria-label="חזרה">›</button><h1 id="title">${t}</h1><button class="ico" data-a="exit" aria-label="מסך הבית">${H.home}</button></div><section class="scr" id="scr"></section></div><div class="toast" id="toast" role="status" style="z-index:5020"></div>`);return n.r.addEventListener("click",fn),n.r.addEventListener("input",ei),n.r.addEventListener("keydown",ni),n}let O=Me("Yellow League",4990),$=Me("חידון המכביסטים",5001),Tt=t=>t.$(".app").style.display!=="none",ht=(t,e)=>{t.$(".app").style.display=e?"":"none"},Rt=Math.random().toString(36).slice(2),z=[],q=()=>z[z.length-1]||null;function ge(t,e){e&&z.length?(z[z.length-1]=t,history.replaceState({yl:z.length,run:Rt},"")):(z.push(t),history.pushState({yl:z.length,run:Rt},"")),t.l==="hub"&&(O.$(".app").scrollTop=0),U()}function U(){let t=q();if(!t){ht(O,!1),ht($,!1),document.documentElement.style.overflow="",Z(),bt(),Y();return}if(document.documentElement.style.overflow="hidden",t.l==="hub"){j?.warmLeagues?.(),ht($,!1),ht(O,!0),Z(),Wt(),Nn();return}ht(O,z.some(e=>e.l==="hub")),ht($,!0),bt(),$.$("#title").textContent=di[t.id]||"חידון המכביסטים",$.$(".app").scrollTop=0,$.$(".top .back").style.visibility="",$.$('[data-a="exit"]').style.visibility="",t.id!=="q"&&Z(),Promise.resolve(C[t.id](t.p||{})).catch(e=>{console.error("yl screen",t.id,e),_(`<div class="card">${pe(H.off,"לא הצלחנו לטעון","כדאי לבדוק את החיבור ולנסות שוב")}<button class="btn" data-a="q:retry">לנסות שוב</button></div>`)})}function Oe(t){let e=t.state;if(e?.run===Rt&&e.yl){if(q()?.id==="q"&&s?.q&&e.yl<z.length){history.pushState({yl:z.length,run:Rt},""),K("אין חזרה לשאלה שעברה. השעון ממשיך לרוץ",2600);return}e.yl<=z.length&&(z=z.slice(0,e.yl),U());return}e?.yzPred||z.length&&(s&&nn(),z=[],U())}window.addEventListener("popstate",Oe);let fe=t=>new Promise(e=>{if(z.length<=t){e();return}let n=()=>{window.removeEventListener("popstate",n),setTimeout(e,0)};window.addEventListener("popstate",n),history.go(t-z.length)}),lt=()=>{if(q()?.l==="hub")return U();let t=z.findIndex(e=>e.l==="hub");if(t>=0)return fe(t+1);ge({l:"hub"})},Lt=()=>z.length&&!z.some(t=>t.l==="hub")?ge({l:"hub"},!0):lt(),N=(t,e={},n)=>ge({l:"q",id:t,p:e},n),xe=null,bt=()=>{clearInterval(xe),xe=null};function Ln(t){return t.q.state==="todo"||t.q.state==="going"?[S(t.q.lockAt),"עד סגירת החידון"]:t.p?.state&&["none","partial","full"].includes(t.p.state)?[S(t.p.lockAt),"עד נעילת הניחושים"]:null}function Fe(t){let e=Math.max(0,t-E());return[[36e5,24,"שעות"],[6e4,60,"דק׳"],[1e3,60,"שנ׳"]].map(([i,a,o])=>`<div><b>${String(Math.floor(e/i)%a).padStart(2,"0")}</b><span>${o}</span></div>`).join("")}let Be=t=>!!t&&t[0]-E()<864e5,Ye="",En=t=>{let e=t.p?.joined&&t.p.P.last;return e&&e.id!==t.m?.id?e:null};function Pn(t){let e=t.p,n=t.m,i=A.approved===!1,a=e.P,o=e.joined?a.profile?.disqualified?["החשבון לא משתתף",'לשאלות: "כתבו לנו"']:a.offline&&["none","partial","full"].includes(e.state)?["נשמר במכשיר","יישלח לבד כשהחיבור יחזור","לניחוש","p:predict",1]:{none:["עוד לא ניחשת",e.lockAt?`אפשר לנחש עד ${rt(e.lockAt)}`:"","לנחש ›","p:predict"],partial:[`מילאת ${e.n} מתוך ${e.total}`,e.lockAt?`אפשר למלא עד ${rt(e.lockAt)}`:"","להמשיך ›","p:predict"],full:[`ניחשת ${c(a.guess)}`,e.lockAt?`אפשר לשנות עד ${rt(e.lockAt)}`:"","לשנות","p:predict",1],locked:[a.lastGuess?`ניחשת ${c(a.lastGuess)}`:"הניחושים ננעלו","ננעל. הניקוד אחרי המשחק","מה חשבו כולם ›","p:reveal",1],results:[`${gt(e.score?.total)} נקודות`,t.result?`התוצאה: ${t.result.m}:${t.result.o}`:"","לסיכום ›","p:reveal"],missed:["הפעם לא ניחשת","נתראה במשחק הבא"],void:["המשחק לא נספר","אף אחד לא מקבל עליו נקודות"],cancelled:["המשחק בוטל","הניחושים למשחק הזה לא נספרים"],soon:["ייפתח בקרוב",n?`מול ${c(n.opponent)}`:""],pause:["אין משחק בקרוב","חוזרים יחד עם מכבי"]}[e.state]||["",""]:["8 ניחושים למשחק","תוצאה, כובשים ועוד",i||!t.q.joined?"":"להצטרף ›","p:join"];return He("",V.ball,"הניחוש<br>הצהוב",o,Pe(e),e.joined?[e.me,gt(e.me?.total)]:null)}function In(t){let e=t.q,n=e.lockAt,i=e.state==="done"&&t.m&&ot("qn_"+t.m.id)!=null,a=e.joined?{todo:["5 שאלות מחכות",n?J(n):"","לחידון ›","q:ready"],going:["החידון באמצע",e.a?.waiting?"השאלה הבאה מחכה לך":"השעון של השאלה ממשיך לרוץ","להמשיך ›","q:resume"],done:["החידון הושלם",t.cycle==="cancelled"?"החידון נספר. התוצאות למחרת ב-10:00":i?"נגמר בזמן שיצאת":"",i?"לסיכום ›":"","q:resume"],results:[`${e.res?.points} מתוך ${10}`,e.res?.correct!=null?`${e.res.correct} תשובות נכונות`:"","לתוצאות ›","q:results"],missed:["החידון נסגר","נתראה בחידון הבא"],none:["אין חידון הפעם","נתראה בחידון הבא"],cancelled:["המשחק בוטל","אין חידון במחזור הזה"],soon:["ייפתח בקרוב",t.m?`מול ${c(t.m.opponent)}`:""],pause:["אין חידון בקרוב","חוזרים יחד עם מכבי"]}[e.state]||["",""]:["5 שאלות למשחק",n&&e.qz?.status==="open"?J(n):"על מכבי ועל היריבה",A.approved===!1||t.p&&!t.p.joined?"":"להצטרף ›","q:join"];return He("q",V.wreath,"חידון<br>המכביסטים",a,ce(t),e.joined?[e.me,e.me?.total]:null,e.state==="done"&&!i)}function He(t,e,n,i,a,o,r){let l=i[2]&&i[3],f=l?"button":"div";return`<${f} class="tl ${t} ${r?"fin":""}" ${l?`data-a="${i[3]}"`:""}><span class="hd2"><span class="ic">${e}</span><strong>${n}</strong></span><span class="s">${i[0]}</span><span class="d">${i[1]||""}</span>${a}<span class="sp"></span>${l?`<span class="cta ${i[4]?"gh":""}">${i[2]}</span>`:r?`<span class="cta ok">${H.check}נשמר</span>`:""}${o?`<span class="ft">${o[0]?.pos?`<b>מקום ${G(o[0])}</b> · ${o[1]} נק׳ ${kt(o[0].change)}`:"עוד אין ניקוד"}</span>`:""}</${f}>`}let X=(t,e,n="")=>`<button class="rw" data-a="${e}"><span>${t}</span>${n?`<em>${n}</em>`:""}<u aria-hidden="true">‹</u></button>`;function Cn(t){if(!t)return"";if(!t.joined)return A.approved===!1?"":`<div class="box">${X("ליגה עם חברים","p:join","להצטרף ולפתוח")}</div>`;let e=t.P.leagues,n=e?.list||[],i=d.lgAll?n:n.slice(0,4);return`<div class="box"><div class="fh"><b>ליגות החברים שלי</b><button data-a="sheet:lg">פתיחה / הצטרפות</button></div>${i.map(a=>`<button class="rw" data-a="p:group:${a.id}"><i class="rk ${a.pos&&a.pos<=3?"g":""}">${a.pos?G(a):"-"}</i><span><bdi>${c(a.name)}</bdi></span><em>${a.n===1?"רק אתה בינתיים":`${a.n} חברים`}</em><u aria-hidden="true">‹</u></button>`).join("")}${n.length>i.length?`<button class="rw more" data-a="lgall"><span>עוד ${n.length-i.length===1?"ליגה אחת":`${n.length-i.length} ליגות`}</span></button>`:""}${n.length?"":`<p class="nolg">${e?.failed?"הליגות לא נטענו. ננסה שוב בכניסה הבאה.":e?.loading?"טוען...":"טבלה משותפת עם החברים, לשני האתגרים ביחד."}</p>`}</div>`}function Qe(){let t=w(),e=t.m,n=t.p,i=t.q,a=Ln(t),o=De(t),r=A.approved===!1,l=t.cycle==="cancelled"?'<b class="pp">המשחק בוטל</b>':o&&t.cycle!=="results"?Te(o):e?t.cycle==="results"&&t.result?`תוצאה סופית ${t.result.m}:${t.result.o}`:Se(e):"נתראה במחזור הבא",f=`<div class="strip"><div class="sx"><b>${e?je(e):"אין משחק בימים הקרובים"}</b><small>${l}</small></div><div class="tag">Yellow<br>League</div>${Be(a)?`<div class="scd"><div class="ylcap">${a[1]}</div><div class="ylcd" id="ylcd">${Fe(a[0])}</div></div>`:""}</div>`,m=En(t),k=(t.cycle==="cancelled"&&i.qz&&["open","locked"].includes(i.qz.status)?`<div class="ylinfo">${H.info}<span><b>המשחק בוטל, אבל החידון נשאר ונספר.</b> ${i.state==="todo"||i.state==="going"?`${J(i.lockAt)}. `:""}התוצאות למחרת ב-10:00.</span></div>`:o&&t.cycle!=="results"?`<div class="ylinfo">${H.cal}<span><b>המשחק נדחה ל${R(o)} ${W(o)} ב-${T(o)}.</b>${n?" הניחושים נשמרו ואפשר לשנות אותם עד המועד החדש.":""}${i.qz?.movedTo&&i.lockAt?` החידון נשאר במועד המקורי: עד ${R(S(i.lockAt)-1)} ${W(S(i.lockAt)-1)} ב-23:59, ונספר כרגיל.`:""}</span></div>`:"")+(m?.status==="void"&&n.P.lastPred?`<div class="ylinfo">${H.info}<span>המשחק מול ${c(m.opponent)} לא נספר, ואף אחד לא מקבל עליו נקודות.</span></div>`:""),y=!n?.joined&&!i.joined,x=y?`<div class="ylsec">${n?"הרשמה אחת פותחת את שני האתגרים שלפני כל משחק.":Dt}</div>${r?'<button class="btn" disabled>להצטרף ל-Yellow League ›</button><p class="note">אפשר להצטרף מיד אחרי שהחשבון שלך יאושר</p>':`<button class="btn" data-a="${n?"p:join":"q:join"}">להצטרף ${n?"ל-Yellow League":"לחידון המכביסטים"} ›</button>`}`:n&&!(n.joined&&i.joined)?`<div class="ylsec">נשאר להשלים את ההרשמה ל${n.joined?"חידון המכביסטים":"ניחוש הצהוב"}</div>`:"",b=`<div class="duo2 ${n?"":"one"}">${n?Pn(t):""}${In(t)}</div>`,P=n?.P.profile?.nickname,L=[m&&m.status==="published"&&n.P.score?X(`הסיכום מול ${c(m.opponent)}`,"p:last",`${gt(n.P.score.total)} נק׳`):"",y?"":X("טבלאות ודירוג","q:table"),i.joined?X("החידונים הקודמים","q:mine"):"",n?.joined?X("השם שלי","p:names",`<bdi>${c(P)}</bdi>`):"",n?.joined?X("התראות","sheet:me",n.P.profile?.pushOptIn?"פועלות":"כבויות"):"",X("איך זה עובד","sheet:how",n?"וחוקי הניקוד":""),X("התקנון","sheet:terms"),X("כתבו לנו","fb")].join("");return{h:`${f}${k}${x}${b}${Cn(n)}${Ae()}<div class="box">${L}</div>`,cd:a}}function Wt(t){let{h:e,cd:n}=Qe();(!t||e!==Ye)&&(Ye=e,O.$("#scr").innerHTML=e),bt(),n&&(xe=setInterval(()=>{let i=O.$("#ylcd");if(!Tt(O))return bt();if(!i){Be(n)&&Wt(!0);return}i.innerHTML=Fe(n[0]),n[0]<=E()&&(p().then(()=>{Y()}).catch(()=>{}),bt())},1e3))}let C={},_=t=>{$.$("#scr").innerHTML=t},Re=()=>w().m,Jt=()=>d.nick||j?.snap?.()?.profile?.nickname||null,We=()=>!!Jt()&&A.approved!==!1&&vt()!==null&&vt()>=13;C.next=()=>{let t=w(),e=t.m,n=t.p,i=t.q,a=`<div class="qend" style="padding-bottom:6px"><img src="${nt("welcome")}" alt="" style="height:96px;width:auto"><h2>הניחוש נשמר!</h2><p>${n?.state==="full"?`ניחשת ${c(n.P.guess)} מול ${c(e.opponent)}. `:""}אפשר לשנות עד שריקת הפתיחה.</p></div>${de(t)}`,o;i.joined&&!Ie(t)?o="":i.joined&&i.state==="going"?o=`<div class="card nxt"><div class="h2">החידון לקראת המשחק נגד ${c(e.opponent)} באמצע</div><p class="empty">${i.a?.waiting?"השאלה הבאה מחכה לך.":"השעון של השאלה ממשיך לרוץ."}</p><button class="btn" data-a="q:resume" style="margin-top:10px">חזרה לחידון ›</button></div>`:i.joined?o=`<div class="card nxt"><small class="gn q">חידון המכביסטים</small><div class="h2" style="margin-top:4px">נשאר לך החידון לקראת המשחק נגד ${c(e.opponent)}</div><p class="empty">5 שאלות שעוד לא ענית עליהן. ${i.lockAt?J(i.lockAt)+".":""}</p><button class="btn" data-a="q:ready" style="margin-top:10px">לחידון ›</button></div>`:o=`<div class="card nxt"><small class="gn q">האתגר השני</small><div class="h2" style="margin-top:4px">עכשיו – חידון המכביסטים</div><p class="empty">${Dt}${i.lockAt&&i.qz?.status==="open"?` ${J(i.lockAt)}.`:""}</p>${Ht()}
      ${We()?`<p class="empty" style="margin-top:10px">נכנסים עם אותו שם: <b>${c(Jt())}</b></p><div id="qage">${Gt()}</div><div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><button class="ck ${D.ok?"on":""}" data-a="q:jok" role="checkbox" aria-checked="${D.ok}" style="width:auto"><i>${D.ok?"✓":""}</i><span>${j?"קראתי ואני מסכים לכללים של חידון המכביסטים":"קראתי ואני מסכים לתקנון חידון המכביסטים"}</span></button><button data-a="sheet:terms" style="text-decoration:underline;margin-top:12px;min-height:44px">לתקנון</button></div><div class="err" id="err"></div><button class="btn" data-a="q:quick" style="margin-top:6px">להצטרפות לחידון המכביסטים עכשיו ›</button>`:'<button class="btn" data-a="q:join" style="margin-top:10px">להצטרפות לחידון המכביסטים עכשיו ›</button>'}</div>`,_(`${a}${o}${cn("p",e.id)}<button class="btn ghost" data-a="hub" style="margin-top:10px">${o?"אחר כך":"חזרה ל-Yellow League"}</button>`)};let ue=!1;function _n(){if(ue||d.profile||d.off)return;let t=null;try{t=JSON.parse(localStorage.getItem("yz_qpend_"+Q))}catch{t=null}t?.nickname&&(ue=!0,v.join(t).then(async()=>{try{localStorage.removeItem("yz_qpend_"+Q)}catch{}d.profile=await v.profile().catch(()=>null)||{nickname:t.nickname},mt||(await p().catch(()=>{}),Y())}).catch(()=>{}).finally(()=>{ue=!1}))}function Nn(){d.nudged||!d.ready||d.off||d.profile||A.approved===!1||!w().p?.joined||vt()!==null&&vt()<13||(d.nudged=!0,setTimeout(()=>{q()?.l==="hub"&&N("both")},350))}C.both=()=>{let t=w(),e=t.q,n=t.m;_(`<div class="qend" style="padding-bottom:6px"><img src="${nt("welcome")}" alt="" style="height:96px;width:auto"><h2>עוד צעד אחד</h2><p>ההרשמה שלך ל-Yellow League עוד לא שלמה. בליגה 2 אתגרים לפני כל משחק, וחידון המכביסטים עוד סגור בשבילך.</p></div>${de(t)}
      <div class="card"><small class="gn q">חידון המכביסטים</small><div class="h2" style="margin-top:4px">5 שאלות על מכבי והיריבה</div><p class="empty">${Dt}${n&&e.lockAt&&e.qz?.status==="open"?` ${J(e.lockAt)}.`:""} הנקודות נספרות גם בליגות החברים.</p>${Ht()}
      ${We()?`<p class="empty" style="margin-top:10px">נכנסים עם אותו שם: <b>${c(Jt())}</b></p><div id="qage">${Gt()}</div><div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><button class="ck ${D.ok?"on":""}" data-a="q:jok" role="checkbox" aria-checked="${D.ok}" style="width:auto"><i>${D.ok?"✓":""}</i><span>${j?"קראתי ואני מסכים לכללים של חידון המכביסטים":"קראתי ואני מסכים לתקנון חידון המכביסטים"}</span></button><button data-a="sheet:terms" style="text-decoration:underline;margin-top:12px;min-height:44px">לתקנון</button></div><div class="err" id="err"></div><button class="btn" data-a="q:quick" style="margin-top:6px">להשלים את ההרשמה לליגה ›</button>`:'<button class="btn" data-a="q:join" style="margin-top:10px">להשלים את ההרשמה לליגה ›</button>'}</div><button class="btn ghost" data-a="hub" style="margin-top:10px">אחר כך</button>`)};let D={nick:null,ok:!1,birth:"",parent:!1},Mn=t=>{let[e,n,i]=String(t||"").split("-").map(Number);if(!i)return null;let a=new Date(E());return a.getFullYear()-e-((a.getMonth()+1)*100+a.getDate()<n*100+i?1:0)},On=t=>{let e=t.replace(/\D/g,""),[n,i,a]=[+e.slice(0,2),+e.slice(2,4),+e.slice(4,8)],o=new Date(a,i-1,n);return e.length===8&&o.getFullYear()===a&&o.getMonth()===i-1&&o.getDate()===n&&a>1900&&o<=new Date(E())?`${e.slice(4,8)}-${e.slice(2,4)}-${e.slice(0,2)}`:""},Je=()=>A.birthDate||On(D.birth),vt=()=>Mn(Je()),Ge=()=>d.nick||[A.firstName,A.lastName?A.lastName[0]+".":""].filter(Boolean).join(" ").slice(0,20),Gt=()=>{let t=vt();return t===null||t>=18?"":t<13?`<div class="info"><span><b>חידון המכביסטים הוא מגיל 13.</b> אפשר לשחק יחד עם הורה, דרך החשבון שלו.${A.birthDate?" התאריך אצלנו לא נכון? אפשר לתקן אותו בפרטים האישיים.":""}</span></div>`:A.parentOk?"":`<button class="ck ${D.parent?"on":""}" data-a="q:jpar" role="checkbox" aria-checked="${D.parent}"><i>${D.parent?"✓":""}</i><span>יש לי אישור מהורה להשתתף</span></button>`},Et=()=>{let t=$.$("#qn"),e=$.$("#qbd");t&&(D.nick=t.value),e&&(D.birth=e.value)};C.join=()=>{_(`<div class="qhero"><div class="qhh"><h2>ברוכים הבאים<br>לחידון המכביסטים</h2><div class="tag">Yellow<br>League</div></div><p>5 שאלות על מכבי והיריבה לפני כל משחק. צוברים נקודות לאורך העונה ומטפסים בטבלאות.${B()?" יש תחרות עם פרסים.":""}</p></div>
      <div class="card"><div class="fld" style="margin-top:0"><label for="qn">השם שלך בטבלאות</label><input type="text" id="qn" value="${c(D.nick??Ge())}" maxlength="20" autocomplete="off"><small>${d.nick?"אותו שם כמו בניחוש הצהוב, אפשר לבחור אחר.":"ככה תופיע בטבלאות של חידון המכביסטים."}</small></div>
      ${A.birthDate?"":`<div class="fld"><label for="qbd">תאריך לידה</label><input type="text" id="qbd" value="${c(D.birth)}" placeholder="DD/MM/YYYY" inputmode="numeric" dir="ltr" maxlength="10" autocomplete="off" style="text-align:center"><small>נשמר בפרטים האישיים שלך, ולא מוצג לאחרים.</small></div>`}</div>
      <div id="qage">${Gt()}</div>
      <div style="display:flex;align-items:center;gap:6px"><button class="ck ${D.ok?"on":""}" data-a="q:jok" role="checkbox" aria-checked="${D.ok}" style="width:auto"><i>${D.ok?"✓":""}</i><span>${j?"קראתי ואני מסכים לכללים של חידון המכביסטים":"קראתי ואני מסכים לתקנון חידון המכביסטים"}</span></button><button data-a="sheet:terms" style="text-decoration:underline;margin-top:12px;min-height:44px">לתקנון</button></div>
      <div class="err" id="err"></div>${A.approved===!1?'<button class="btn" disabled>להצטרף לחידון המכביסטים</button><p class="note">אפשר להצטרף מיד אחרי שהחשבון שלך יאושר</p>':`<button class="btn" data-a="q:dojoin">${j?"להשלים את ההרשמה לליגה":"להצטרף לחידון המכביסטים"}</button>`}`)};function yt(t){let e=$.$("#err");if(!e)return K(t,3e3);e.textContent=t,e.style.display="block"}async function me(){Et();let t=(D.nick??Ge()).trim(),e=kn(t);if(e)return yt("השם: "+e);let n=vt();if(n===null)return yt("צריך למלא תאריך לידה מלא, למשל 25/03/1990");if(n<13)return yt("חידון המכביסטים הוא מגיל 13. אפשר לשחק יחד עם הורה, דרך החשבון שלו");let i=n<18&&!A.parentOk;if(i&&!D.parent)return yt("מגיל 13 עד 17 צריך אישור של הורה כדי להשתתף");if(!D.ok)return yt("צריך לאשר את התקנון כדי להצטרף");try{if(!A.birthDate){let o=Je();await v.saveBirthDate(o),A.birthDate=o}await v.join({nickname:t,parentOk:i})}catch(o){return yt(o instanceof TypeError?qn:o.message)}d.profile=await v.profile().catch(()=>d.profile)||{nickname:t},Object.assign(D,{nick:null,ok:!1}),await p().catch(()=>{}),Y();let a=w();K("ברוך הבא לחידון המכביסטים",2400),a.q.state==="todo"?N("ready",{},!0):Lt()}C.ready=()=>{let t=w();if(t.q.state!=="todo")return Lt();_(`<div class="qhero"><h2 style="margin-top:0">מוכנים?</h2><p>החידון מול ${c(t.m.opponent)}. ${J(t.q.lockAt)}.</p></div>
      <div class="card"><ul class="rules"><li><i>5</i><span><b>5 שאלות</b> · 2 נקודות לכל תשובה נכונה</span></li><li><i>⏱</i><span><b>שעון לכל שאלה</b> · 13 עד 25 שניות</span></li><li><i>1</i><span><b>ניסיון אחד</b> · בוחרים ומאשרים, בלי חזרה</span></li><li><i>!</i><span><b>יציאה לא עוצרת את השעון</b></span></li></ul></div>
      <button class="btn" data-a="q:start" style="margin-top:14px">יאללה, מתחילים</button><p class="note">בלי לחפש ובלי עזרה - כולם באותם תנאים. התשובות אחרי המשחק.</p>`)};let Ve=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;async function Fn(t){let e=document.createElement("div");e.className="cnt",$.r.append(e);for(let n of[3,2,1,0])e.innerHTML=`<div class="cnt-top"><div class="tag">Yellow<br>League</div><span>החידון מול ${c(t)}</span></div><div class="cnt-dial ${n?"":"go"}"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" class="bg"/><circle cx="60" cy="60" r="52" class="fg ${Ve()?"":"run"}"/></svg>${n?`<b>${n}</b>`:`<img src="${ut("wreath-navy.webp")}" alt="">`}</div><div class="cnt-facts"><span><b>5</b> שאלות</span><span><b>2</b> דקות</span><span><b>1</b> ניסיון</span></div><p class="cnt-tip ${n?"":"go"}">${["יאללה!","עוד לא... עוד לא... עוד לא...","עוד לא... עוד לא...","עוד לא..."][n]}</p>`,n&&navigator.vibrate?.(20),await new Promise(i=>setTimeout(i,n?800:550));return e}let he=!1;async function Bn(){let t=w();if(he||!t.m)return;he=!0;let e=t.m.id,n=await Fn(t.m.opponent);try{let i=await v.start(e);n.remove(),Pt(e,i,null,!0)}catch(i){n.remove(),K(i instanceof TypeError?"אין חיבור. החידון לא התחיל, ואפשר לנסות שוב":i.message,3500),i.code==="closed"&&(await p().catch(()=>{}),Y(),U())}finally{he=!1}}let s=null,be=null,Vt=null,Ue=null,ve=!1,Ze=t=>Array.isArray(t)?[...t]:t,ye=()=>s?.q?S(s.q.deadline)-1e3-E():0;function Pt(t,e,n,i,a=!1){if(e.notStarted)return s=null,N("ready",{},!0);if(e.done)return s=null,d.att[t]={done:!0},st("done_"+t,1),st("qn_"+t,null),Y(),N("done",{mid:t,answered:e.answered,away:a&&n!=null,missed:e.missed},!0);if(e.wait){Z(),s={mid:t,wait:e.wait},d.att[t]={done:!1,waiting:!0},st("qn_"+t,e.wait.n),Y(),q()?.id!=="q"?N("q",{},i||q()?.id==="ready"):C.q();return}let o=s&&s.mid===t&&s.q?.id!==e.q.id;!s||o||s.mid!==t?s={mid:t,val:e.q.last??null,dirty:!1}:!s.dirty&&!s.inflight&&(s.val=e.q.last??s.val),Object.assign(s,{q:e.q,busy:!1}),d.att[t]={done:!1},st("qn_"+t,e.q.n),n&&e.q.n>n&&(s.note=`הזמן לשאלה ${n} נגמר${a?" בזמן שיצאת":""}. ממשיכים לשאלה ${e.q.n}.${a?" בחירה שנקלטה לפני שיצאת נספרת.":""}`),q()?.id!=="q"?N("q",{},i||q()?.id==="ready"):C.q()}C.q=()=>{let t=s?.q;if($.$(".top .back").style.visibility=t?"hidden":"",$.$('[data-a="exit"]').style.visibility=t?"hidden":"",s?.wait){let a=s.wait;return _(`<div class="qbar"><div class="n"><b>שאלה ${a.n} מתוך ${a.of}</b></div></div>
        <div class="prog">${Array.from({length:a.of},(o,r)=>`<i class="${r+1<a.n?"f":""}"></i>`).join("")}</div>
        ${a.missed?`<div class="qnote" role="status">הזמן לשאלה ${a.missed} נגמר בזמן שיצאת. בחירה שנקלטה בזמן נספרת.</div>`:""}
        <div class="qwait"><b>שאלה ${a.n} מחכה לך</b><span>השעון שלה מתחיל רק כשלוחצים.</span></div>
        <button class="btn" data-a="q:go" ${s.going?"disabled":""}>לשאלה ${a.n} ›</button><div id="netq"></div>`)}if(!t)return _('<p class="empty" style="text-align:center;margin-top:30px">חוזרים לחידון...</p>');let e=s.val,n=(t.options||[]).map(a=>`<button class="opt ${e===a.id?"on":""}" aria-pressed="${e===a.id}" data-a="v:${a.id}">${c(a.t)}</button>`).join(""),i="";if(t.type==="mc"&&(i=`<div class="big4">${n}</div>`),t.type==="image"&&(i=`<button class="qimg" data-a="zoom" aria-label="הגדלת התמונה">${zt(t.image,s.mid)}</button><div class="big4">${n}</div>`),t.type==="year"&&(i=`<div class="yr"><input id="qin" type="text" inputmode="numeric" maxlength="4" dir="ltr" placeholder="שנה" value="${e??""}" autocomplete="off" aria-label="שנה"></div><p class="qhint">שנה בין ${t.range[0]} ל-${t.range[1]}</p>`),(t.type==="typed"||t.type==="hints")&&(i=`${(t.clues||[]).map(a=>`<div class="clue">${c(a)}</div>`).join("")}<input class="tin" id="qin" type="text" placeholder="מקלידים שם" value="${c(e??"")}" maxlength="60" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="התשובה"><p class="note">בלי השלמה אוטומטית. מספיק שם משפחה, אם הוא חד-משמעי.</p>`),t.type==="score"){let[a,o]=e||["-","-"],r=(l,f)=>`<div class="stp"><button data-a="sc:${l}:1" aria-label="עוד שער" ${f!=="-"&&f>=15?'aria-disabled="true"':""}>+</button><button data-a="sc:${l}:-1" aria-label="פחות שער" ${f==="-"||!f?'aria-disabled="true"':""}>−</button></div>`;i=`<div class="jers" style="direction:rtl"><div class="jer">${zn("#FFD400",a)}<div class="nm">מכבי</div>${r(0,a)}</div><div class="colon">:</div><div class="jer">${zn("#1E4FB8",o)}<div class="nm">היריבה</div>${r(1,o)}</div></div>`}if(t.type==="order"){let a=e||[];i=`<p class="qs">לוחצים לפי הסדר: הראשון קודם. לחיצה שנייה מבטלת.</p><div class="ord">${t.items.map(o=>{let r=a.indexOf(o.id);return`<button class="${r>=0?"on":""}" data-a="or:${o.id}"><i>${r>=0?r+1:""}</i><span>${c(o.t)}</span></button>`}).join("")}</div>`}_(`<div class="qbar"><div class="n"><b>שאלה ${t.n} מתוך ${t.of}</b><span id="tot"></span></div><div class="ring" id="ring"><svg viewBox="0 0 64 64"><circle class="bg" cx="32" cy="32" r="27"/><circle class="fg" cx="32" cy="32" r="27" stroke-dasharray="169.6" stroke-dashoffset="0"/></svg><b id="sec"></b></div></div>
      <div class="prog">${Array.from({length:t.of},(a,o)=>`<i class="${o+1<t.n?"f":o+1===t.n?"c":""}"></i>`).join("")}</div>
      ${s.note?`<div class="qnote" role="status">${c(s.note)}</div>`:""}<div class="qtext">${c(t.text)}</div>${i}
      <div class="cfw"><button class="btn conf2" data-a="q:confirm">אישור תשובה</button></div><div id="netq"></div>`),we(),Yn()};let we=()=>{let t=$.$('[data-a="q:confirm"]');if(!t||!s)return;let e=_t(s.q,s.val)&&!s.busy;t.disabled=!e,t.style.opacity=e?"":".45"},Ke=null;function Yn(){Z(),Ke!==s?.q.id&&(ve=!1,Ke=s?.q.id),be=setInterval(Xe,200),Xe()}function Z(){clearInterval(be),be=null}function Xe(){if(!s||q()?.id!=="q"||!s.q)return Z();let t=ye(),e=Math.max(0,Math.ceil(t/1e3)),n=$.$(".ring .fg");if(!n)return;n.style.strokeDashoffset=String(169.6*(1-Math.max(0,Math.min(1,t/(s.q.time*1e3))))),$.$("#sec").textContent=e;let i=e<=3;i!==ve&&(ve=i,$.$("#ring").classList.toggle("hot",i),i&&navigator.vibrate?.(40)),t<=1500&&s.dirty&&!s.inflight&&it(),t<=0&&!s.busy&&(Z(),tn(!1))}function Ut(t){we(),!(!s||!_t(s.q,s.val))&&(s.dirty=!0,clearTimeout(Vt),t||ye()<2e3?it():Vt=setTimeout(it,300))}async function it(){if(clearTimeout(Vt),!s?.dirty)return;if(s.inflight){s.again=!0;return}let t=s,e=t.q,n=Ze(t.val),i=v.nextSeq(e.seq||0);t.dirty=!1,t.inflight=!0;try{let a=await v.select(t.mid,e.id,n,i);if(s!==t||s.q.id!==e.id)return;if(a.ok===!1){(a.why==="not_current"||a.why==="late")&&(a.done||a.q||a.wait)&&Pt(t.mid,a,e.n);return}a.seq&&(e.seq=a.seq),pt("")}catch(a){if(s!==t)return;a instanceof TypeError||a.code==="busy"?(t.dirty=!0,pt("אין חיבור: הבחירה עוד לא נקלטה. השעון ממשיך לרוץ."),clearTimeout(Ue),Ue=setTimeout(()=>{s===t&&ye()>0&&it()},1500)):a.code!=="bad_value"&&pt(c(a.message))}finally{t.inflight=!1,t.again&&s===t&&(t.again=!1,it())}}function pt(t){let e=$.$("#netq");e&&(e.innerHTML=t?`<div class="netbad">${t}</div>`:"")}async function tn(t){if(!s?.q||s.busy)return;let e=s,n=e.q;e.busy=!0,Z(),clearTimeout(Vt),we();let i=(t||e.dirty)&&_t(n,e.val)?Ze(e.val):void 0;try{let a=await v.next(e.mid,n.id,i,i!==void 0?v.nextSeq(n.seq||0):void 0);s===e&&(e.dirty=!1,Pt(e.mid,a,null))}catch(a){if(s!==e)return;e.busy=!1,a instanceof TypeError||a.code==="busy"?(pt("אין חיבור. התשובות שכבר נקלטו שמורות. כשהחיבור יחזור ממשיכים מהשאלה הנוכחית, אם הזמן שלה עוד לא עבר."),en()):(K(a.message,3e3),Ct())}}let It=null;function en(){clearInterval(It),It=setInterval(()=>{if(!s||q()?.id!=="q")return clearInterval(It);navigator.onLine!==!1&&(clearInterval(It),Ct())},2e3)}async function Ct(t){if(t||(t=s?.mid||Re()?.id),!t)return;let e=(s?.mid===t?s.q?.n:null)??ot("qn_"+t);try{let n=await v.resume(t);Pt(t,n,e,!1,!0),pt("")}catch(n){n instanceof TypeError?q()?.id==="q"?(pt("אין חיבור. ננסה שוב לבד כשהחיבור יחזור."),en()):K(qn,2600):K(n.message,3e3)}}function nn(){s?.dirty&&it(),Z(),clearInterval(It)}async function Hn(){let t=s;if(!(!t?.wait||t.going)){t.going=!0,C.q();try{let e=await v.go(t.mid);s===t&&Pt(t.mid,e,null)}catch(e){if(s!==t)return;t.going=!1,C.q(),pt(e instanceof TypeError||e.code==="busy"?"אין חיבור. אפשר ללחוץ שוב כשהחיבור יחזור.":c(e.message))}}}C.done=({mid:t,answered:e=0,away:n=!1,missed:i=null})=>{let a=w(),o=5,r=o-e,l=a.p?.joined&&["none","partial"].includes(a.p.state),f=a.m?.id===t&&!!a.p&&!a.p.joined&&A.approved!==!1&&(!a.p.lockAt||S(a.p.lockAt)>a.t);_(`${n?`<div class="qnote" role="status">${i?`הזמן לשאלה ${i} נגמר בזמן שיצאת`:"החידון ננעל בזמן שיצאת"}. התשובות שנקלטו בזמן נספרות.</div>`:""}<div class="qend"><img src="${nt("welcome")}" alt=""><h2>עשית את שלך!</h2><p>החידון הושלם</p><div class="okline">${H.check}${e} מתוך ${o} תשובות נקלטו בשרת</div>${r>0?`<p class="empty" style="margin-top:8px">${r===1?"שאלה אחת נשארה":`${r} שאלות נשארו`} בלי תשובה: הזמן נגמר לפני שנקלטה תשובה.</p>`:""}</div>
      ${a.m?.id===t?de(a):""}${l&&a.m?.id===t?`<div class="card nxt"><small class="gn">הניחוש הצהוב</small><div class="h2" style="margin-top:4px">${a.p.state==="partial"?`נשאר להשלים את הניחוש למשחק נגד ${c(a.m.opponent)}`:`נשאר לך לנחש את המשחק נגד ${c(a.m.opponent)}`}</div><p class="empty">${a.p.state==="partial"?`מילאת ${a.p.n} מתוך ${a.p.total}. `:""}${a.p.lockAt?`ננעל ${St(a.p.lockAt)} ב-${T(a.p.lockAt)}.`:""}</p><button class="btn" data-a="p:predict" style="margin-top:10px">המשך לנחש ›</button></div>`:f?`<div class="card nxt"><small class="gn">האתגר השני</small><div class="h2" style="margin-top:4px">עכשיו – הניחוש הצהוב</div><p class="empty">${le}${a.p.lockAt?` ננעל ${St(a.p.lockAt)} ב-${T(a.p.lockAt)}.`:""} הנקודות נספרות גם בליגות החברים.</p><button class="btn" data-a="p:join" style="margin-top:10px">להשלים את ההרשמה לליגה ›</button></div>`:""}${cn("q",t)}<button class="btn ghost" data-a="hub" style="margin-top:10px">חזרה ל-Yellow League</button>`)};let Qn=t=>{if(!t)return"";let e=String(t).trim(),n=e.split(/\r?\n/).map(r=>r.trim()).filter(Boolean),i=n.find(r=>r.startsWith("★")),a=n.filter(r=>r!==i).map(r=>r.replace(/^[-•·*]\s*/,"")),o=(a.length>1||i?a:e.split(/(?<=[.!?])\s+/).slice(0,2)).slice(0,3).map(r=>r.length>80?`${r.slice(0,78).replace(/\s+\S*$/,"")}…`:r);return`${o.length?`<ul class="qb">${o.map(r=>`<li>${c(r)}</li>`).join("")}</ul>`:""}`},Rn=t=>{let e=String(t||"").split(/\r?\n/).map(n=>n.trim()).find(n=>n.startsWith("★"));return e?`<span class="qm">★ ${c(e.replace(/^★\s*/,""))}</span>`:""},an=(t,e)=>e?.avg==null?"":`<span class="sav">הממוצע של כולם: <b>${String(e.avg)}</b> נק׳ · ${t.points>e.avg?"היית מעל הממוצע":t.points===e.avg?"בדיוק בממוצע":"הפעם מתחת לממוצע"}</span>`,Wn=(t,e)=>{if(t.roundPos==null||!t.roundN)return e?.avg!=null?`<div class="stand">${an(t,e)}</div>`:"";let n=!t.roundShared&&t.roundN>1?Math.round((t.roundN-t.roundPos)/(t.roundN-1)*100):null;return`<div class="stand"><b>מקום <bdi dir="ltr">${t.roundShared?"=":""}${t.roundPos}</bdi> מתוך ${t.roundN}</b>${n!=null&&n>0?`<span>יותר טוב מ-${n}% מהמשתתפים</span>`:t.roundShared?"<span>בשוויון עם אחרים</span>":""}${an(t,e)}</div>`};C.results=async({mid:t})=>{t||(t=Re()?.id),_('<p class="empty" style="text-align:center;margin-top:30px">טוען...</p>');let e=d.quizzes.find(x=>x.matchId===t)||d.pub?.find(x=>x.matchId===t)||{opponent:""},[n,i,a]=await Promise.all([v.result(t),v.reveal(t),v.crowd(t)]);if(q()?.id!=="results")return;if(!i)return _(`<div class="card">${pe(H.cal,"התוצאות עוד לא פורסמו","הן יתפרסמו אחרי המשחק, יחד עם תוצאות הניחושים.")}</div>`);d.res[t]=n||null;let o=d.me,r=a?.pct||{},f=(n?n.rows:i.map(x=>({id:x.id,given:null,ok:!1,voided:x.voided,ms:null,pts:x.voided?2:0,none:!0}))).map(x=>{let b=i.find($e=>$e.id===x.id);if(!b)return"";let P=x.voided||b.voided,L=vn(b,x.given),ee=x.ok&&x.ms!=null?`ענית ב-${(x.ms/1e3).toFixed(1)} שנ׳`:"",dt=r[x.id]!=null&&!P?`<span class="pc">${r[x.id]}% צדקו</span>`:"";return`<details class="qa"><summary><span class="mk ${P?"vd":x.ok?"ok":""}">${P?"+":x.ok?"✓":"✗"}</span><div><small>${c(b.text)}</small><span class="ar"><b class="ans">${P?"השאלה נפסלה":`✓ ${yn(b)}`}</b>${dt}</span>${P?"":Rn(b.explain)}</div>${n?`<em>${x.pts}</em>`:""}<i class="chv" aria-hidden="true">‹</i></summary><div class="qd">${P?'<span class="vdn">השאלה נפסלה. כל מי שהתחיל את החידון מקבל עליה 2 נקודות.</span>':""}<span class="qfull">${c(b.text)}</span>${n&&!P&&!x.ok?`ענית: <b>${L??"לא ענית"}</b>`:""}${b.type==="image"&&(b.revealImage||b.image)?zt(b.revealImage||b.image,t,"rimg",!0):""}${Qn(b.explain)}${ee?`<small class="meta">${ee}</small>`:""}</div></details>`}).join("");if(!n)return _(`<div class="card">${pe(H.cal,"לא השתתפת בחידון הזה","אלה היו השאלות והתשובות. נתראה בחידון הבא.")}</div><div class="card"><div class="h2">השאלות והתשובות</div>${f}</div><button class="btn ghost" data-a="q:table" style="margin-top:12px">לטבלאות</button>`);let m=n.points>=8,k=o?.change>0||a?.avg!=null&&n.points>a.avg,y=o?.month?`ב${jt(o.month)}`:"בחודש";_(`<div class="card rev"><div class="res10"><div><div class="lbl">החידון מול ${c(e.opponent)}</div><div class="big" dir="ltr">${n.points}<small>/${10}</small></div><div class="lbl">${n.correct} תשובות נכונות מתוך 5</div><p style="font-weight:800;margin-top:6px">${m?"רואים שאתה חי את מכבי":"במחזור הבא חוזרים חזקים"}</p></div><img src="${nt(m||k?"celebrate":"encourage")}" alt=""></div>
      ${Wn(n,a)}<div class="rk3" style="grid-template-columns:1fr 1fr"><div><b>${G(o)} ${kt(o?.change)}</b><span>בעונה</span></div><div><b>${o?.monthPos!=null?G({pos:o.monthPos,shared:o.monthShared}):"-"}</b><span>${y}</span></div></div></div>
      <div class="card"><div class="h2">שאלה אחרי שאלה</div><p class="qhint">לוחצים על שאלה להסבר קצר</p>${f}</div>
      <div class="two"><button class="btn ghost" data-a="q:share:${c(t)}">שיתוף התוצאה</button><button class="btn ghost" data-a="q:table">לטבלאות</button></div><p class="note">בשיתוף: ניקוד ומקום. בלי התשובות.</p>`),(m||k)&&Vn()};let on=(t,e)=>`<div class="trq ${e?"me":""}"><i class="rk ${t.pos<=3?"g":""}" style="font-style:normal">${G(t)}</i><span><bdi>${c(t.nickname||"אוהד")}</bdi>${e?" (אני)":""}</span><b>${t.total}</b></div>`,Zt=(t,e,n)=>{let i=(t||[]).slice(0,100),a=i.some(o=>o.uid===Q);return i.length?i.map(o=>on(o,o.uid===Q)).join("")+(!a&&e?.pos?`<div class="dots">⋯</div>${on({...e,nickname:d.profile?.nickname},!0)}`:""):`<div class="card"><p class="empty">${n}</p></div>`},sn=t=>w().p?.joined&&d.profile?`<div class="tabs2 gm">${[["p","הניחוש הצהוב"],["q","חידון המכביסטים"]].map(([e,n])=>`<button class="${t===e?"on":""}" data-a="q:game:${e}">${n}</button>`).join("")}</div>`:"";async function Jn(t="season"){let e=sn("p"),n=w().p,i=n?.me,a=j.period(),o=n?.P.last,r=a?`<div class="tabs2">${[["season","עונה"],["month",c(a.label||"חודש")]].map(([k,y])=>`<button class="${t===k?"on":""}" data-a="q:ptab:${k}">${y}</button>`).join("")}</div>`:"",l=`<div class="card" style="margin:0 0 12px">${i?.pos?Le([G(i),`מקום ${kt(i.change)}`],[gt(i.total),"נקודות בעונה"],[i.last?gt(i.last.total):"-","במשחק האחרון"]):'<p class="empty">הנקודות והמקום הראשונים שלך יופיעו אחרי המשחק הראשון שתנחש.</p>'}${o?.status==="published"&&n.P.score?`<button class="btn ghost" data-a="p:last">הסיכום מול ${c(o.opponent)}</button>`:""}</div>`,f=q();_(`${e}${l}${r}<p class="empty" style="text-align:center;margin-top:20px">טוען...</p>`);let m=await j.table(t);q()===f&&_(`${e}${l}${r}${m}`)}C.table=async({g:t,t:e,c:n}={})=>{let i=q(),a=w().p;if((t||(a?.joined&&!d.profile?"p":"q"))==="p"&&a?.joined)return Jn(e);e||(e="round");let o=d.me,r=o?.month||M(E()).slice(0,7),l=o?.matchId||d.quizzes.filter(y=>y.status==="published").pop()?.matchId,f=`<div class="tabs2 four">${[["round","מחזור"],["month",jt(r)],["season","עונה"],["contests","תחרויות"]].map(([y,x])=>`<button class="${e===y?"on":""}" data-a="q:tab:${y}">${x}</button>`).join("")}</div>`,m=sn("q")+(o?.pos?`<div class="card" style="margin:0 0 12px">${Le([G(o),`בעונה ${kt(o.change)}`],[o.monthPos!=null?G({pos:o.monthPos,shared:o.monthShared}):"-",o.month?`ב${jt(o.month)}`:"בחודש"],[o.total,"נקודות בעונה"])}</div>`:"");_(`${m}${f}<p class="empty" style="text-align:center;margin-top:20px">טוען...</p>`);let k="";if(e==="round"){let[y,x]=l?await Promise.all([v.roundTable(l),v.result(l)]):[null,null],b=d.quizzes.find(P=>P.matchId===l);k=`${y&&b?`<p class="lbl" style="margin-bottom:8px">החידון מול ${c(b.opponent)} · ${y.n} משתתפים</p>`:""}${Zt(y?.top,x&&{pos:x.roundPos,shared:x.roundShared,total:x.points},"הטבלה של המחזור תופיע אחרי פרסום החידון.")}`}else if(e==="month"){let y=await v.monthTable(et,r);k=`${Zt(y?.top,o?.month===r&&{pos:o.monthPos,shared:o.monthShared,total:o.monthTotal},"הטבלה החודשית תתמלא אחרי החידון הראשון בחודש.")}<p class="note">טבלה חודשית קבועה. כל חודש מתחיל מאפס.</p>`}else if(e==="season"){let y=await v.seasonTable(et);k=An()+Zt(y?.top,o,"הטבלה תתמלא אחרי החידון הראשון.")}else{let y=d.contests;if(!y.length)k='<div class="card"><p class="empty">כרגע אין תחרות. כשתיפתח תחרות, התאריכים והתנאים יתפרסמו כאן מראש.</p></div>';else{let x=y.find(L=>L.id===n)||y.find(L=>L.from<=M(E())&&L.to>=M(E()))||y[y.length-1],b=await v.contestTable(x.id),P=(o?.contests||[]).find(L=>L.id===x.id);k=y.map(L=>`<button class="ctl ${L.id===x.id?"on":""}" data-a="q:ct:${c(L.id)}"><b>${c(L.name)}</b><span>${Bt(L)}</span>${L.prize?`<em>תחרות עם פרסים · ${c(L.prize)}</em>`:""}</button>`).join("")+`<div class="h2" style="margin:14px 0 8px">${c(x.name)}</div>${Zt(b?.top,P,x.from>M(E())?`התחרות מתחילה ב-${Ft(x.from)}.`:"הטבלה תתמלא אחרי החידון הראשון בתחרות.")}`}}q()===i&&_(`${m}${f}${k}<p class="note">100 המובילים. השורה שלך מסומנת, ואם אינך ביניהם - היא למטה. בשוויון: יותר חידונים מושלמים (10 מתוך 10), ואז זמן כולל קצר יותר בתשובות הנכונות. אין הגרלה.</p>`)},C.contests=()=>N("table",{g:"q",t:"contests"},!0),C.mine=async()=>{_('<p class="empty" style="text-align:center;margin-top:30px">טוען...</p>');let t=d.pub=(await v.published(et)).slice(0,12),e=await Promise.all(t.map(n=>v.result(n.matchId)));q()?.id==="mine"&&_(t.length?t.map((n,i)=>`<button class="trq" style="width:100%" data-a="q:res:${c(n.matchId)}"><span>מול ${c(n.opponent)} · ${W(n.kickoff)}</span><b>${e[i]?`${e[i].points}/${10}`:"-"}</b></button>`).join("")+'<p class="note">אין משחק חוזר על חידון שעבר. אפשר לראות את התשובות וההסברים אחרי הפרסום.</p>':'<div class="card"><p class="empty">עוד לא פורסם חידון.</p></div>')};let ke=t=>c(t).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").split(/\r?\n\s*\r?\n/).map(e=>e.trim()).filter(e=>e&&e!=="---"&&!e.startsWith("&gt;")).map(e=>e.startsWith("## ")?`<h2>${e.slice(3)}</h2>`:e.startsWith("# ")?`<h1>${e.slice(2)}</h1>`:e.startsWith("- ")?`<ul>${e.split(`
`).map(n=>`<li>${n.replace(/^- /,"")}</li>`).join("")}</ul>`:`<p>${e}</p>`).join("");function Gn(t,...e){if(["me","rules","report"].includes(t))return j?.sheet(t,...e);let n=Tt($)?$:O,i={how:`<b style="font-size:18px">איך זה עובד</b>${j?'<p class="empty" style="margin:4px 0 0">Yellow League היא ליגה אחת: הרשמה אחת, ו-2 אתגרים לפני כל משחק של מכבי.</p>':""}<div class="hw">${[j&&[V.ball,"","<b>הניחוש הצהוב:</b> 8 ניחושים על המשחק. אפשר לשנות עד שריקת הפתיחה."],[V.wreath,"q",`<b>חידון המכביסטים:</b> 5 שאלות, שעון לכל שאלה. ${w().q?.lockAt?J(w().q.lockAt)+".":"נסגר לפני המשחק."}`],[H.check,"n",j?"לכל משחק ניקוד וטבלה משלו.":"טבלה למחזור, לחודש ולעונה."],[H.cal,"n","התוצאות מתפרסמות אחרי המשחק."]].filter(Boolean).map(([r,l,f])=>`<div><span class="li ${l}">${r}</span><p>${f}</p></div>`).join("")}</div>${j?'<button class="btn ghost" data-a="sheet:rules" data-x="1" style="margin-top:12px">איך מקבלים נקודות בניחוש ›</button>':""}`,prizes:Ae().replace('class="przall"','class="przall" style="margin-top:4px;box-shadow:none;border:0;padding:0"').replace(/data-a="q:/g,'data-x="1" data-a="q:'),lg:'<b style="font-size:18px">ליגת חברים</b><p class="empty" style="margin:4px 0 0">טבלה משותפת לשני האתגרים, עד 50 חברים.</p><button class="btn" data-a="p:create" data-x="1" style="margin-top:12px">לפתוח ליגה חדשה</button><button class="btn ghost" data-a="p:code" data-x="1">להצטרף עם קוד</button>',terms:`${j?'<b style="font-size:18px">התקנון של Yellow League</b><p class="empty" style="margin:4px 0 8px">ליגה אחת ותקנון אחד. בליגה 2 אתגרים, ולכל אחד כללים משלו.</p>':""}<div class="terms" id="terms"><p class="load">טוען את התקנון...</p></div>`}[t],a=document.createElement("div");a.innerHTML=`<div class="ov on vis" style="z-index:5300;display:flex;opacity:1"><div class="sheet" style="transform:none" role="dialog" aria-modal="true"><div class="grab"></div>${i}<button class="btn" data-x="1" style="margin-top:14px">סגירה</button></div></div>`,n.r.querySelector(".w").append(a),a.addEventListener("click",r=>{(r.target.closest("[data-x]")||r.target.classList.contains("ov"))&&a.remove()});let o=r=>fetch(r).then(l=>l.ok?l.text():Promise.reject(l.status));t==="terms"&&(j?Promise.all([o(ft+"terms.md?v=880"),o(at)]).then(([r,l])=>`<h3>אתגר 1 – הניחוש הצהוב</h3>${ke(r)}<h3>אתגר 2 – חידון המכביסטים</h3>${ke(l)}`):o(at).then(ke)).then(r=>{let l=a.querySelector("#terms");l&&(l.innerHTML=r)}).catch(()=>{let r=a.querySelector("#terms");r&&(r.innerHTML="<p>התקנון לא נטען. אפשר לנסות שוב.</p>")})}let rn;function K(t,e=2200){let i=(Tt($)?$:Tt(O)?O:$).$("#toast");i.textContent=t,i.classList.add("on"),clearTimeout(rn),rn=setTimeout(()=>i.classList.remove("on"),e)}function Vn(){if(Ve())return;let t=document.createElement("div");t.className="conf",t.style.zIndex=5200,t.innerHTML=Array.from({length:40},(e,n)=>`<i style="left:${Math.random()*100}%;background:${["#FFD400","#0A2A66","#1E4FB8","#fff"][n%4]};animation-delay:${Math.random()*.4}s"></i>`).join(""),$.r.querySelector(".w").append(t),setTimeout(()=>t.remove(),1800)}async function Un(t){let e=d.res[t],n=d.quizzes.find(a=>a.matchId===t);if(!e)return;let i=`${e.points}/${10} בחידון המכביסטים של Yellow League${n?`, החידון מול ${n.opponent}`:""}. מקום ${e.roundPos}${e.roundShared?" (בשוויון)":""} במחזור מתוך ${e.roundN}.`;try{navigator.share?await navigator.share({text:i}):(await navigator.clipboard.writeText(i),K("הועתק"))}catch(a){a.name!=="AbortError"&&K(i,4e3)}}async function ln(t){if(!j)return;let e=w();s&&nn(),s=null;let n=z.findIndex(o=>o.l==="hub");await fe(n>=0?n+1:0),n<0&&(z=[],U());let[i,a]=t.split(":");if(["predict","join","names","code","create"].includes(i))return j.go(i);if(i==="group")return j.go("group",{id:a});if(i==="last")return j.go("reveal",{id:e.p?.P.last?.id});if(t==="reveal")return j.go("reveal",{id:e.m?.id});n<0&&lt()}let tt={},Zn={q:"איך היה החידון?",p:"איך היה הניחוש?"},Kn=["","לא אהבתי","לא משהו","בסדר","טוב","מעולה"],Xn='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.2l-5.9 3.2 1.3-6.5L2.5 9.4l6.6-.8z"/></svg>';function pn(t){!t||t in d.fb||(d.fb[t]=null,v.fbState(t).then(e=>{d.fb[t]=e,Kt()}).catch(()=>{delete d.fb[t]}))}function dn(t,e){let n=d.fb[e];if(!n)return"";let i=n[t],a=t+e,o=tt[a]||(tt[a]={s:0,t:"",edit:!1});if(t==="p"&&!n.pOffer&&!i)return"";if(i&&!o.edit)return`<div class="card fbk"><div class="fbt"><i>✓</i><div><b>תודה! המשוב התקבל</b><span>נתת <span class="fbm" aria-label="${i.stars} מתוך 5">${"★".repeat(i.stars)}<u>${"★".repeat(5-i.stars)}</u></span> · <button data-a="fbk:edit:${t}:${e}">לשנות</button></span></div></div></div>`;let r=o.s;return`<div class="card fbk"><div class="h2">${Zn[t]}</div><p class="fbs">לא חובה ולא משפיע על הניקוד. עוזר לנו לשפר.</p><div class="fbst" role="radiogroup" aria-label="דירוג">${[1,2,3,4,5].map(l=>`<button data-a="fbk:star:${t}:${e}:${l}" role="radio" aria-checked="${l===r}" aria-label="${l} מתוך 5" class="${l<=r?"on":""}">${Xn}</button>`).join("")}</div><div class="fbl">${r?Kn[r]:""}</div>${r?`<textarea id="fbt" maxlength="500" rows="2" placeholder="מה אהבתם? מה הייתם משנים?">${c(o.t)}</textarea><div class="fbc">${o.t.length}/500</div><button class="btn" data-a="fbk:send:${t}:${e}" style="margin-top:8px">שליחת המשוב</button>`:""}<div class="err" id="fbe"></div></div>`}let cn=(t,e)=>(pn(e),`<div data-fbx="${t+e}" data-g="${t}" data-mid="${c(e)}">${dn(t,e)}</div>`);function Kt(){for(let t of[$,O])t.r.querySelectorAll("[data-fbx]").forEach(e=>{e.innerHTML=dn(e.dataset.g,e.dataset.mid)})}async function ti(t,e,n,i){let a=e+n,o=tt[a]||(tt[a]={s:0,t:"",edit:!1}),r=d.fb[n];if(t==="star"){o.s=+i,Kt();return}if(t==="edit"){Object.assign(o,{edit:!0,s:r?.[e]?.stars||0,t:r?.[e]?.text||""}),Kt();return}if(t!=="send"||!o.s)return;let l=$.r.querySelector(`[data-fbx="${a}"]`),f=l?.querySelector("#fbe");try{let m=await v.feedback({game:e,matchId:n,stars:o.s,text:o.t});d.fb[n]={...d.fb[n]||{},[e]:{stars:m.stars,text:m.text}},o.edit=!1,Kt()}catch(m){f&&(f.textContent=m?.code==="closed"||m?.code==="not_done"||m?.code==="bad_value"?m.message:"השליחה לא הצליחה. אפשר לנסות שוב")}}let gn={fbk:(t,e,n,i)=>ti(t,e,n,i),hub:()=>lt(),fb:()=>{location.href="/profile.html?new=1&ref=yl"},back:()=>history.back(),exit:()=>{s&&q()?.id==="q"||fe(0)},"q:retry":()=>U(),"q:join":()=>{let t=w().p;return!d.profile&&j&&t&&!t.joined&&A.approved!==!1?ln("join"):d.profile?Lt():N("join")},"q:home":()=>Lt(),"q:ready":()=>N(d.profile?"ready":"join"),"q:resume":()=>{let t=w();return s=null,N("q"),Ct(t.m?.id)},"q:start":()=>Bn(),"q:results":()=>N("results",{mid:w().m?.id}),"q:res":t=>N("results",{mid:t}),"q:table":()=>N("table",{g:w().p?.joined?"p":"q"}),"q:mine":()=>N("mine"),"q:contests":()=>N("table",{g:"q",t:"contests"}),"q:season":()=>N("table",{g:"q",t:"season"}),"q:tab":t=>{z[z.length-1]={...q(),p:{g:"q",t}},U()},"q:ptab":t=>{z[z.length-1]={...q(),p:{g:"p",t}},U()},"q:game":t=>{z[z.length-1]={...q(),p:{g:t}},U()},lgall:()=>{d.lgAll=!0,Wt()},"q:ct":t=>{z[z.length-1]={...q(),p:{g:"q",t:"contests",c:t}},U()},"q:share":t=>Un(t),"q:jok":()=>{Et(),D.ok=!D.ok,C[["next","both"].includes(q()?.id)?q().id:"join"]()},"q:jpar":()=>{Et(),D.parent=!D.parent,C[["next","both"].includes(q()?.id)?q().id:"join"]()},"q:quick":()=>(D.nick=Jt(),me()),"q:dojoin":()=>me(),"q:go":()=>Hn(),"q:confirm":()=>{if(s&&_t(s.q,s.val))return tn(!0)},sheet:(...t)=>Gn(...t),zoom:()=>{let t=document.createElement("div");t.className="ov on",t.style.cssText="z-index:5400;display:grid;place-items:center;padding:20px;opacity:1",t.innerHTML=`<div class="zoomimg">${zt(s?.q.image,s?.mid)}</div>`,$.r.querySelector(".w").append(t),t.addEventListener("click",()=>t.remove())},v:t=>{!s||s.busy||(s.val=Number(t),$.r.querySelectorAll('.opt[data-a^="v:"]').forEach(e=>{let n=e.dataset.a===`v:${s.val}`;e.classList.toggle("on",n),e.setAttribute("aria-pressed",n)}),Ut(!0))},sc:(t,e)=>{if(!s||s.busy)return;t=+t,e=+e;let n=Array.isArray(s.val)?[...s.val]:["-","-"],i=n[t]==="-"?e>0?-1:0:n[t];n[t]=Math.max(0,Math.min(15,i+e)),n[1-t]==="-"&&(n[1-t]=0),s.val=n,C.q(),Ut(!0)},or:t=>{if(!s||s.busy)return;let e=[...s.val||[]],n=e.indexOf(t);n>=0?e.splice(n):e.push(t),s.val=e,C.q(),Ut(!0)}};async function fn(t){let e=t.target.closest("[data-a]");if(!e||e.dataset.busy||e.disabled)return;let n=e.dataset.a;if(n.startsWith("p:"))return ln(n.slice(2));let[i,...a]=n.startsWith("q:")?(()=>{let f=n.split(":");return[`q:${f[1]}`,...f.slice(2)]})():n.split(":"),o=gn[i];if(!o)return;let r=o(...a);if(!r?.then)return;e.dataset.busy="1";let l=setTimeout(()=>{e.style.opacity=".5"},150);try{await r}catch(f){console.error("yl action",i,f),K("משהו השתבש. אפשר לנסות שוב",3e3)}finally{clearTimeout(l),delete e.dataset.busy,e.style.opacity=""}}Qt.r.addEventListener("click",fn),O.r.addEventListener("keydown",t=>{(t.key==="Enter"||t.key===" ")&&t.target.matches?.(".hd[data-a]")&&(t.preventDefault(),t.target.click())});function ei(t){var n;let e=t.target.id;if(e==="fbt"){let i=t.target.closest("[data-fbx]");i&&((tt[n=i.dataset.fbx]||(tt[n]={})).t=t.target.value);let a=i?.querySelector(".fbc");a&&(a.textContent=`${t.target.value.length}/500`)}if(e==="qn"&&Et(),e==="qbd"){let i=t.target.value.replace(/\D/g,"").slice(0,8);t.target.value=[i.slice(0,2),i.slice(2,4),i.slice(4)].filter(Boolean).join("/"),Et(),$.$("#qage").innerHTML=Gt();let a=$.$("#err");a&&(a.style.display="none")}if(e==="qin"&&s){if(s.q.type==="year"){let i=t.target.value.replace(/\D/g,"").slice(0,4);t.target.value=i,s.val=i?Number(i):null}else s.val=t.target.value;Ut(!1)}}function ni(t){t.key==="Enter"&&(t.target.id==="qin"&&(t.preventDefault(),gn["q:confirm"]()),(t.target.id==="qn"||t.target.id==="qbd")&&(t.preventDefault(),me()))}let xn=()=>{if(document.hidden){s?.dirty&&it();return}if(s&&q()?.id==="q"){Ct();return}Date.now()-re>6e4&&p().then(()=>{Y()}).catch(()=>{})},Xt=()=>{s&&q()?.id==="q"&&navigator.onLine!==!1&&(Ct(),s?.dirty&&it()),Y()};document.addEventListener("visibilitychange",xn),window.addEventListener("online",Xt),window.addEventListener("offline",Xt);let ii=setInterval(()=>{document.hidden||Y()},3e4),te=Promise.all([p(),Ot]).then(()=>(Y(),null)).catch(t=>(console.error("yl load",t),t));return{ready:te,redraw:()=>Y(),afterPred:()=>{let t=w(),e=t.m&&d.fb[t.m.id];return t.m&&t.p?.joined&&(Ie(t)||e&&e.pOffer&&!e.p)?()=>N("next"):null},quizApi:{joined:()=>!!d.profile||!!d.off,termsUrl:at,openJoin:()=>d.profile?Lt():N("join"),join:async t=>{await v.join(t),d.profile=await v.profile().catch(()=>d.profile)||{nickname:t.nickname},p().then(Y).catch(()=>{})},joinLeague:async t=>{await v.joinLeague(t),d.profile=await v.profile().catch(()=>d.profile)||{nickname:t.nickname},p().then(Y).catch(()=>{})}},act:async(t,e=0)=>{await te;let n=t[0]==="hub",i=n?t.slice(1):t;if(n&&(O.$("#scr").style.animation="none",lt(),O.$(".app").scrollTop=e),!i[0])return;let a=[...(n?O:Qt).r.querySelectorAll("[data-a]")].find(o=>o.dataset.a===i[0]);a?a.click():n||lt()},hubShot:()=>{try{return Qe().h}catch{return""}},home:async t=>{await te,await lt(),t&&K(t,3e3)},open:async()=>{await te,lt()},refresh:async()=>{await p(),Y()},destroy(){mt=!0,Z(),bt(),clearInterval(ii),window.removeEventListener("popstate",Oe),document.removeEventListener("visibilitychange",xn),window.removeEventListener("online",Xt),window.removeEventListener("offline",Xt),Qt.h.remove(),O.h.remove(),$.h.remove(),document.documentElement.style.overflow=""}}}export{wi as mountYellowLeague};
