// נבנה מ-predictions/src/client/yellow-league.mjs (node predictions/build.mjs) - לא לערוך כאן
var cn=`*{box-sizing:border-box;min-width:0;margin:0;padding:0}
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
`;var gn=`.ylround{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;margin:14px 2px 2px}.ylround b{flex:0 1 auto;font-size:14px;color:var(--ink)}.ylround span{display:inline-flex;align-items:center;gap:6px;min-height:30px;padding:3px 12px;border-radius:99px;background:#fff;border:1.5px dashed var(--ink3);color:var(--ink2);font-weight:700;font-size:13px}.ylround span i{width:12px;height:12px;border-radius:50%;border:1.5px solid var(--ink3)}.ylround span svg{width:14px;height:14px}.ylround span.on{border:1.5px solid var(--ink);background:var(--ink);color:#fff}.ylround:not(.sm) span.on svg path{stroke:#fff}.ylround.sm{position:relative;z-index:1;margin:8px 0 4px}.ylround.sm b{font-size:13px;color:inherit}.ylround.sm span{min-height:26px;font-size:12px;padding:2px 10px;background:rgba(255,255,255,.08);color:#fff;border-color:rgba(255,255,255,.55)}.ylround.sm span i{border-color:#fff}.ylround.sm span.on{background:var(--y);color:var(--ink);border:1.5px solid var(--y)}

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
`;var fn="quiz-v1";function xn(g,m,M,{api:J,now:z=()=>Date.now()}={}){let A=p=>p==null?null:typeof p=="string"?Date.parse(p):p.toMillis?p.toMillis():+p,Ot=p=>/permission|PERMISSION_DENIED/i.test(String(p&&(p.code||p.message))),B=async(...p)=>{try{let x=await g.getDoc(g.doc(m,...p));return x.exists()?{id:x.id,...x.data()}:null}catch(x){if(Ot(x))return null;throw x}},gt=async p=>{try{return(await g.getDocs(p)).docs.map(x=>({id:x.id,...x.data()}))}catch(x){if(Ot(x))return[];throw x}},rt=(p,x=null)=>{try{return typeof p=="string"?JSON.parse(p):p??x}catch{return x}},Bt=0,ft=()=>z()+Bt,Ft=p=>{if(p?.serverNow){let x=Date.parse(p.serverNow)-z();isNaN(x)||(Bt=x)}return p},v=()=>B("settings","quiz"),q=async()=>!!await B("predTesters",M),et=()=>B("quizProfiles",M),ae=async()=>(await B("gameProfiles",M))?.nickname||null,zt=p=>B("predMatches",p);async function oe(p,x=21){let k=g.query(g.collection(m,"quizzes"),g.where("kickoff",">=",new Date(z()-x*864e5)));return(await gt(k)).filter(F=>F.seasonId===p).sort((F,Rt)=>A(F.lockAt)-A(Rt.lockAt))}async function xt(p){let x=g.query(g.collection(m,"quizzes"),g.where("seasonId","==",p),g.where("status","==","published"));return(await gt(x)).sort((k,F)=>A(F.lockAt)-A(k.lockAt))}let nt=async p=>(await gt(g.query(g.collection(m,"quizContests"),g.where("seasonId","==",p)))).sort((x,k)=>x.from<k.from?-1:1),G=p=>B("quizMe",`${p}_${M}`);async function d(p){let x=await B("quizResults",`${p}_${M}`);return x&&{...x,rows:rt(x.rows,[])}}async function ut(p){let x=await B("quizReveal",p);return x?rt(x.questions,null):null}async function At(p){let x=await B("quizCrowd",p);return x?{...x,pct:rt(x.pct,{})}:null}let mt=p=>B("quizRoundTables",p),lt=p=>B("quizStandings",p),L=(p,x)=>B("quizStandings",`${p}_${x}`),jt=p=>B("quizContestTables",p);async function R(p){await g.updateDoc(g.doc(m,"members",M),{birthDate:p})}let S=async(p,x)=>Ft(await J(p,x)),V=p=>S({action:"state",...p?{matchId:p}:{}},{ms:4e3}),_=({nickname:p,parentOk:x})=>S({action:"join",nickname:p,terms:fn,parentOk:x===!0}),St=({nickname:p,pushOptIn:x,parentOk:k})=>S({action:"joinLeague",nickname:p,terms:fn,pushOptIn:x===!0,parentOk:k===!0}),pt=p=>S({action:"start",matchId:p}),ht=p=>S({action:"resume",matchId:p}),Yt=p=>S({action:"go",matchId:p}),Q=0;return{ms:A,serverNow:ft,sync:Ft,nextSeq:(p=0)=>Q=Math.max(Q+1,Math.floor(ft()),p+1),settings:v,isTester:q,profile:et,gameNick:ae,match:zt,near:oe,published:xt,contests:nt,me:G,result:d,reveal:ut,crowd:At,roundTable:mt,seasonTable:lt,monthTable:L,contestTable:jt,saveBirthDate:R,state:V,join:_,joinLeague:St,start:pt,resume:ht,go:Yt,select:(p,x,k,F)=>S({action:"select",matchId:p,qid:x,value:k,seq:F}),next:(p,x,k,F)=>S({action:"next",matchId:p,qid:x,...k!==void 0?{value:k,seq:F}:{}}),feedback:({game:p,matchId:x,stars:k,text:F})=>S({action:"feedback",game:p,matchId:x,stars:k,text:F}),fbState:p=>S({action:"fbState",matchId:p})}}function Ct(g,m){if(m==null)return!1;switch(g.type){case"mc":case"image":return Number.isInteger(m);case"year":return Number.isInteger(m)&&m>=g.range[0]&&m<=g.range[1];case"score":return Array.isArray(m)&&m.length===2&&m.every(M=>Number.isInteger(M)&&M>=0&&M<=15);case"typed":case"hints":return typeof m=="string"&&m.trim().length>0&&m.length<=60;case"order":return Array.isArray(m)&&m.length===g.items.length;default:return!1}}var ct=g=>String(g??"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[m]);function un(g,m){if(m==null||m==="")return null;switch(g.type){case"mc":case"image":return ct(g.options[m]);case"score":return`<bdi dir="ltr">${m[0]}:${m[1]}</bdi>`;case"order":return m.map((M,J)=>`${J+1}. ${ct(g.items.find(z=>z.id===M)?.t)}`).join(" · ");default:return ct(m)}}function mn(g){switch(g.type){case"mc":case"image":return ct(g.options[g.answer]);case"score":return`<bdi dir="ltr">${g.answer[0]}:${g.answer[1]}</bdi>`;case"order":return g.items.map((m,M)=>`${M+1}. ${ct(m.t)}`).join(" · ");case"typed":case"hints":return ct(g.accept[0]);default:return ct(g.answer)}}var ti=["זונה","שרמוטה","כוס","מניאק","בן זונה","fuck","shit","nazi","נאצי","admin","מנהל","yellowzone","הבית הצהוב"];function hn(g){return String(g||"").trim().toLowerCase().replace(/[ךםןףץ]/g,m=>({ך:"כ",ם:"מ",ן:"נ",ף:"פ",ץ:"צ"})[m]).replace(/[^0-9a-zא-ת _]/g,"").replace(/[\s_]+/g,"_").replace(/^_|_$/g,"")}function bn(g){let m=String(g||"").trim(),M=hn(m);if(m.length<2)return"לפחות 2 תווים";if(m.length>20)return"עד 20 תווים";if(M.length<2)return"צריך לפחות 2 אותיות או ספרות";if(/[^0-9A-Za-zא-ת _.\-'"]/.test(m))return"רק אותיות, ספרות, רווח, נקודה, מקף";let J=M.replace(/_/g,"");return ti.some(z=>J.includes(hn(z).replace(/_/g,"")))?"השם הזה לא אפשרי":null}var vn="Asia/Jerusalem",c=g=>String(g??"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[m]),Nt=g=>g==null?"-":String(Math.round(g)/10),W=g=>g?.pos==null?"-":`<bdi dir="ltr" style="white-space:nowrap">${g.shared?"=":""}${g.pos}</bdi>`,st=g=>g>0?`<em class="up" style="font-style:normal">▲${g}</em>`:g<0?`<em class="dn" style="font-style:normal">▼${-g}</em>`:"",qt=(g,m='stroke-width="2.2"')=>`<svg viewBox="0 0 24 24" fill="none" stroke="#0A2A66" ${m} aria-hidden="true">${g}</svg>`,H={lock:'<svg viewBox="0 0 24 24" fill="#0A2A66" aria-hidden="true"><rect x="4" y="10" width="16" height="12" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="#0A2A66" stroke-width="2.4"/></svg>',check:qt('<path d="m5 12 5 5 9-10"/>','stroke-width="3"'),people:qt('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16.5 14.2c2.9.2 5 2.2 5 5"/>'),cal:qt('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>'),pin:'<svg viewBox="0 0 24 24" fill="none" stroke="#FFD400" stroke-width="2.4" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',home:qt('<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/>'),info:qt('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>'),off:qt('<path d="M2 9a15 15 0 0 1 20 0M5 13a10 10 0 0 1 14 0M9 17a4 4 0 0 1 6 0"/><path d="M3 3l18 18"/>')},ie='<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M12 6h16v8a8 8 0 0 1-16 0z" fill="#fff" stroke="#0A2A66" stroke-width="2"/><path d="M12 9H7a5 5 0 0 0 5 7M28 9h5a5 5 0 0 1-5 7" fill="none" stroke="#0A2A66" stroke-width="2"/><path d="M20 22v6M14 34h12l-2-6h-8z" fill="#0A2A66"/></svg>',yn=(g,m)=>`<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M32 10 44 6q6 8 12 0l12 4 22 16-10 16-10-6v56H30V36l-10 6L10 26z" fill="${g}" stroke="#0A2A66" stroke-width="3" stroke-linejoin="round"/><text x="50" y="50" dominant-baseline="central" text-anchor="middle" font-size="36" font-weight="900" fill="${g==="#FFD400"?"#0A2A66":"#fff"}" font-family="Rubik,Arial">${m}</text></svg>`,ni={next:"הניחוש נשמר",home:"חידון המכביסטים",join:"הצטרפות לחידון המכביסטים",ready:"לפני החידון",q:"חידון המכביסטים",done:"החידון הושלם",results:"תוצאות החידון",table:"הטבלאות",mine:"החידונים שלי",contests:"תחרויות"},kn="אין חיבור. אפשר לנסות שוב";function gi({card:g,F:m,db:M,uid:J,member:z={},pred:A=null,api:Ot,settings:B,assets:gt="/predictions/",termsUrl:rt="/predictions/quiz-terms.md",now:Bt=()=>Date.now(),hosts:ft=[],waitFor:Ft=null}){let v=xn(m,M,J,{api:Ot,now:Bt}),q=v.ms,et=B.seasonId,ae=(t,e)=>{let n=/^qimg:([0-9a-f]{16})$/.exec(t||"");return n?`/quiz/img?m=${encodeURIComponent(e)}&i=${n[1]}`:t||""},zt=(t,e,n="",i=!1)=>{let a=ae(t,e),o=a.startsWith("/");return`<img${n?` class="${n}"`:""} src="${c(o?(ft[0]||"")+a:a)}"${o?` data-qp="${c(a)}" data-qh="0"`:""} alt=""${i?' loading="lazy"':""}>`},oe=t=>{let e=t.target;if(e?.tagName!=="IMG"||!e.dataset.qp)return;let n=+e.dataset.qh+1;n<ft.length&&(e.dataset.qh=n,e.src=ft[n]+e.dataset.qp)},xt=t=>`${gt}${t}`,nt=t=>xt(`bull-${t}.webp`),G={ball:`<img src="${xt("ball-yellow.webp")}" alt="">`,wreath:`<img src="${xt("wreath-navy.webp")}" alt="">`},d={ready:!1,profile:null,nick:null,quizzes:[],contests:[],me:null,att:{},res:{},pm:{},off:!1,fb:{}},ut=!1,At=t=>`yz_quiz_${J}_${t}`,mt=t=>{try{return JSON.parse(localStorage.getItem(At(t)))}catch{return null}},lt=(t,e)=>{try{e==null?localStorage.removeItem(At(t)):localStorage.setItem(At(t),JSON.stringify(e))}catch{}},L=()=>v.serverNow(),jt=(t,e)=>new Intl.DateTimeFormat("he-IL",{timeZone:vn,...e}).format(new Date(q(t))),R=t=>jt(t,{weekday:"long"}).replace("יום ",""),S=t=>jt(t,{hour:"2-digit",minute:"2-digit",hour12:!1}),V=t=>jt(t,{day:"numeric",month:"numeric"}),_=t=>new Intl.DateTimeFormat("en-CA",{timeZone:vn}).format(new Date(q(t))),St=t=>t?new Intl.DateTimeFormat("he-IL",{month:"long",timeZone:"UTC"}).format(new Date(t+"-15T12:00:00Z")):"",pt=t=>_(t)===_(L())?"היום":_(t)===_(L()+864e5)?"מחר":`ב${R(t)}`,ht=t=>_(t)===_(L())?`היום ב-${S(t)}`:`${R(t)} ${V(t)} ב-${S(t)}`,Yt=t=>S(q(t)-1)==="23:59",Q=t=>{if(!Yt(t)){let n=q(t);return`אפשר לשחק עד ${_(n)===_(L())?"היום":`${R(n)} ${V(n)}`} ב-${S(n)}`}let e=q(t)-1;return _(e)===_(L())?"אפשר לשחק עד הלילה ב-23:59":`אפשר לשחק עד ${R(e)} ${V(e)} ב-23:59`},Ht=t=>`<bdi dir="ltr">${t.split("-").reverse().slice(0,2).map(Number).join(".")}</bdi>`,Qt=t=>`${Ht(t.from)} עד ${Ht(t.to)}`,qe=t=>d.quizzes.find(e=>e.matchId===t)||null,se=null,re=0,p=()=>se||(se=x().finally(()=>{se=null}));async function x(){let[t,e,n,i]=await Promise.all([v.profile(),v.near(et),v.contests(et),v.gameNick().catch(()=>null)]);Object.assign(d,{profile:t,quizzes:e,contests:n,nick:i});let a=L(),o=e.filter(l=>["open","locked","published","cancelled","approved"].includes(l.status)&&q(l.lockAt)>a-4*864e5),r=Promise.all(o.filter(l=>!(l.matchId in d.pm)).map(async l=>{d.pm[l.matchId]=await v.match(l.matchId).catch(()=>null)}));t&&await Promise.all([v.me(et).then(l=>{d.me=l}),...o.map(async l=>{if(l.status==="published"){(!(l.matchId in d.res)||!d.res[l.matchId])&&(d.res[l.matchId]=await v.result(l.matchId)||null);return}if(!["open","locked"].includes(l.status))return;if(mt("done_"+l.matchId)){d.att[l.matchId]={done:!0};return}let f=v.state(l.matchId).then($=>{d.att[l.matchId]=$.attempt||null,$.attempt?.done&&lt("done_"+l.matchId,1)},$=>{var y,h;$.code==="closed"?d.off=!0:(y=d.att)[h=l.matchId]??(y[h]=void 0)}),u=!1;await Promise.race([f,new Promise($=>setTimeout(()=>{u=!0,$()},2500))]),u&&f.then(()=>{ut||Y()})})]),await r,d.ready=!0,re=Date.now();try{let l=k().m;l&&(t||k().p?.joined)&&an(l.id)}catch{}Tn()}function k(){let t=L(),e=A?.snap?.(),n=!!(e&&e.on&&e.ready),i=u=>u&&{...d.pm[u.id||u.matchId]||{},...u,id:u.id||u.matchId},a=null,o="pause";if(n){let{open:u,last:$,next:y}=e;$?.status==="published"&&!u&&t-q($.publishedAt||$.kickoff)<24*36e5?(a=$,o="results"):u?(a=u,o="open"):$&&["open","locked","pending"].includes($.status)?(a=$,o="locked"):y&&(a=y,o="soon")}if(o==="soon"||o==="pause"){let u=d.quizzes.find(b=>b.status==="open"&&q(b.lockAt)>t),$=d.quizzes.filter(b=>(["locked","published"].includes(b.status)||b.status==="open"&&q(b.lockAt)<=t)&&t-q(b.lockAt)<2*864e5).pop(),y=d.quizzes.find(b=>b.status==="approved"&&q(b.lockAt)>t),h=u||$||!a&&y;if(h&&(!a||h.matchId!==a.id||u)){let b=d.pm[h.matchId];a={...e?.next?.id===h.matchId?e.next:{},...i({matchId:h.matchId,opponent:h.opponent,kickoff:b?.kickoff||h.kickoff})},o=b?.status==="cancelled"?"cancelled":h.status==="published"&&t-q(h.publishedAt)<24*36e5?"results":u?o==="soon"?"soon":"quiz":h===y?"soon":"locked"}}a=i(a);let r=a&&qe(a.id),l=null;n&&(l={joined:e.joined,me:e.me,P:e},a?o==="cancelled"||a.status==="cancelled"?l.state="cancelled":e.open?.id===a.id?(l.n=e.n,l.total=e.total,l.state=e.n>=e.total?"full":e.n?"partial":"none",l.lockAt=e.open.lockAt):e.last?.id===a.id?l.state=a.status==="void"?"void":a.status==="published"?e.score?"results":"missed":e.lastPred?"locked":"missed":l.state="soon":l.state="pause",l.score=e.last?.id===a?.id?e.score:null);let f={joined:!!d.profile,me:d.me,qz:r};if(!a)f.state="pause";else if(!r||r.status==="skipped"||r.status==="draft")f.state=o==="soon"&&!r?"soon":"none";else if(r.status==="approved")f.state="soon";else if(r.status==="cancelled")f.state="cancelled";else if(r.status==="published")f.res=d.res[a.id],f.state=f.res?"results":"missed";else{let u=d.att[a.id],$=r.status==="open"&&t<q(r.lockAt);f.a=u,f.lockAt=r.lockAt,f.state=$?u?u.done?"done":"going":"todo":u?"done":"missed"}return f.joined&&d.off&&(f.state="pause"),{t,m:a,cycle:o,p:l,q:f,result:o==="results"&&e?.last?.id===a?.id?e.lastRes?.result:null}}let F=()=>d.contests.find(t=>t.prize&&t.to>=_(L()))||null,Rt=()=>{let t=B.seasonPrize;return t&&t.title&&t.text?t:null},wn=()=>{let t=Rt();return t?`<div class="prz">${ie}<div><b>${c(t.title)}</b><span>${c(t.text)}</span>${t.note?`<small>${c(t.note)}</small>`:""}</div></div>`:""},ii=(t="")=>{let e=F();return e?`<div class="prz">${ie}<div><b>תחרות עם פרסים</b><span>${c(e.name)} · ${c(e.prize)}</span><small>${Qt(e)} · התנאים מתפרסמים לפני שהתחרות מתחילה</small>${t}</div></div>`:""},$n=()=>{let t=F(),e=Rt();return!t&&!e?"":`<div class="przall"><div class="pah">${ie}<b>הפרסים</b></div>${t?`<button class="pr hi" data-a="q:contests"><b>${c(t.name)}</b><span>${c(t.prize)} · ${Qt(t)}</span></button>`:""}${e?`<button class="pr" data-a="q:season"><b>${c(e.title)}</b><span>${c(e.text)}</span>${e.note?`<small>${c(e.note)}</small>`:""}</button>`:""}${t?"<small>התנאים מתפרסמים לפני שהתחרות מתחילה</small>":""}</div>`},Dt=()=>{let t=F();if(!t)return"";let e=String(t.name||"").trim();return`<div class="prz sm">${ie}<div><b>פרס ${/^החודש/.test(e)?c(e):"החודש"} בחידון המכביסטים</b><span>${c(t.prize)}</span></div></div>`},Wt="8 ניחושים על המשחק הקרוב: תוצאה, כובשים ועוד. טבלה וליגות חברים.",Tt="5 שאלות על מכבי והיריבה לפני כל משחק. שעון לכל שאלה.",ze=t=>`מכבי <i>נגד</i> ${c(t.opponent)}`,Ae=t=>`${R(t.kickoff)} ${V(t.kickoff)} · ${S(t.kickoff)} · ${H.pin}${c(t.home?"בלומפילד":t.stadium||"חוץ")}`,je=t=>{let e=t.m,n=t.q.qz;return e?n?.movedTo?n.movedTo:e.movedFrom&&q(e.movedFrom)!==q(e.kickoff)?e.kickoff:null:null},Se=t=>`<b class="pp">המשחק נדחה</b> עכשיו ב${R(t)} ${V(t)} · ${S(t)}`,le=(t,e,n)=>`<div class="trio"><div><b>${t[0]}</b><span>${t[1]}</span></div><div><b>${e[0]}</b><span>${e[1]}</span></div><div><b>${n[0]}</b><span>${n[1]}</span></div></div>`,bt=(t,e,n)=>`<div class="prow"><div class="pico">${t}</div><div class="ptxt"><b>${e}</b><span>${n}</span></div></div>`,qn=t=>{let{m:e,p:n,q:i}=t;if(!e||!n||!i.qz||!["open","quiz","soon"].includes(t.cycle))return null;let a=["none","partial","full"].includes(n.state),o=i.qz.status==="open"&&q(i.qz.lockAt)>t.t;if(!a&&!o)return null;let r=n.joined&&["full","locked"].includes(n.state),l=i.joined&&["done","results"].includes(i.state);return{pDone:r,qDone:l,n:(r?1:0)+(l?1:0)}},pe=(t,e)=>{let n=qn(t);if(!n)return"";let i=(a,o)=>`<span class="${a?"on":""}">${a?H.check:"<i></i>"}${a?o:"נשאר: "+o}</span>`;return`<div class="ylround ${e?"sm":""}">${n.n===2?"":`<b>השלמת ${n.n} מתוך 2 אתגרים</b>`}${i(n.pDone,"הניחוש")}${i(n.qDone,"החידון")}</div>`},De=(t,e)=>`<div class="ylmt ${t>=e?"full":""}" role="img" aria-label="${t>=e?"הושלם":`${t} מתוך ${e}`}"><span>${Array.from({length:e},(n,i)=>`<i class="${i<t?"f":""}"></i>`).join("")}</span><bdi dir="ltr">${t}/${e}</bdi></div>`,Te=t=>t?.joined&&["none","partial","full"].includes(t.state)&&t.total?De(Math.min(t.n||0,t.total),t.total):"",de=t=>{let e=t.q.state;return!t.q.joined||!["todo","going","done"].includes(e)?"":De(e==="done"?5:e==="todo"?0:Math.max(0,Math.min(4,(mt("qn_"+t.m.id)||1)-1)),5)},zn=t=>!!t.p&&["none","partial"].includes(t.p.state)||!!t.p&&!t.p.joined&&["full","soon"].includes(t.p.state),ce=t=>t.q.joined?["todo","going"].includes(t.q.state):t.q.state!=="pause"&&!!t.q.qz&&["open","approved"].includes(t.q.qz.status)&&q(t.q.qz.lockAt)>t.t,Le=(t,e)=>{let n=document.createElement("div"),i=n.attachShadow({mode:"open"});return i.innerHTML=`<style>${cn}${gn}</style><div class="w">${e}</div>`,i.addEventListener("error",oe,!0),t.append(n),{h:n,r:i,$:a=>i.querySelector(a)}},Jt=Le(g,'<div class="ylwrap" id="card"></div>');function An(t,e){let n=t.p,i=t.m,a=(o,r,l,f)=>`<div class="lr ${e?"first":""}"><div class="li">${G.ball}</div><div class="lt"><small class="gn p">הניחוש הצהוב</small><b>${r}</b>${l?`<span>${l}</span>`:""}${Te(n)}</div>${f||""}</div>`;if(n.P.offline&&["none","partial","full"].includes(n.state))return a(0,"נשמר במכשיר, עוד לא נקלט","יישלח לבד כשהחיבור יחזור",'<button class="go gh" data-a="p:predict">לניחוש</button>');switch(n.state){case"none":return a(0,"עוד לא ניחשת",`ננעל ${pt(i.lockAt)} ב-${S(i.lockAt)}`,'<button class="go" data-a="p:predict">לנחש ›</button>');case"partial":return a(0,`מילאת ${n.n} מתוך ${n.total}`,`אפשר למלא עד ${ht(i.lockAt)}`,'<button class="go" data-a="p:predict">להמשיך ›</button>');case"full":return a(0,`ניחשת ${c(n.P.guess)}`,`אפשר לשנות עד ${ht(i.lockAt)}`,'<button class="go gh" data-a="p:predict">לשנות</button>');case"locked":return a(0,`ננעל${n.P.lastGuess?` · ניחשת ${c(n.P.lastGuess)}`:""}`,"הניקוד אחרי המשחק");case"results":return a(0,`${Nt(n.score.total)} נקודות במשחק`,`מקום ${W(n.me)} בעונה`,'<button class="go" data-a="p:reveal">לסיכום ›</button>');case"missed":return a(0,"הפעם לא ניחשת","במחזור הבא נחזור לנחש");case"void":return a(0,"המשחק לא נספר","אף אחד לא מקבל עליו נקודות");case"cancelled":return a(0,"המשחק בוטל","הניחושים למשחק הזה לא נספרים");case"soon":return a(0,"הניחושים ייפתחו בקרוב","");default:return a(0,"נתראה במחזור הבא","")}}function jn(t,e){let n=t.q,i=(a,o,r)=>`<div class="lr lq ${e?"first":""}"><div class="li q">${G.wreath}</div><div class="lt"><small class="gn q">חידון המכביסטים</small><b>${a}</b>${o?`<span>${o}</span>`:""}${de(t)}</div>${r||""}</div>`;switch(n.state){case"todo":return i("5 שאלות מחכות לך",Q(n.lockAt).replace("אפשר לשחק ",""),'<button class="go" data-a="q:ready">לחידון ›</button>');case"going":return`<div class="lr lq slim ${e?"first":""}"><div class="li q">${G.wreath}</div><div class="lt"><b>חידון המכביסטים באמצע</b>${de(t)}</div><button class="go" data-a="q:resume">להמשיך ›</button></div>`;case"done":return t.m&&mt("qn_"+t.m.id)!=null?i("החידון הושלם","נגמר בזמן שיצאת",'<button class="go" data-a="q:resume">לסיכום ›</button>'):i("החידון הושלם",t.cycle==="cancelled"?"החידון נספר. התוצאות למחרת ב-10:00":"");case"results":return i(`${n.res.points}/${10} בחידון`,`מקום ${W(n.me)} בעונה`,'<button class="go" data-a="q:results">לתוצאות ›</button>');case"missed":return i("החידון נסגר","נתראה בחידון הבא");case"soon":return i("החידון ייפתח בקרוב","");case"cancelled":return i("המשחק בוטל","אין חידון במחזור הזה");case"none":return i("אין חידון במחזור הזה","נתראה בחידון הבא");default:return i("נתראה בחידון הבא","")}}let Ee=(t,e,n,i,a,o="")=>`<div class="ylinv"><div class="ih"><div class="li ${e}">${t}</div><div><small>חסר לך אתגר בליגה</small><b class="gn ${e||"p"}">${n}</b><span>${i}</span></div></div>${o}${z.approved===!1?"":`<button class="btn" data-a="${a}">להשלים את ההרשמה לליגה ›</button>`}</div>`,Ie=(t,e)=>t?.joined&&!e.joined&&e.state!=="pause"?Ee(G.wreath,"q","חידון המכביסטים",Tt,"q:join",Dt()):e.joined&&t&&!t.joined&&["none","partial","full","soon","locked"].includes(t.state)?Ee(G.ball,"","הניחוש הצהוב",Wt,"p:join"):"";function Sn(){let t=k(),e=t.m,n=t.p,i=t.q,a=je(t),o=b=>`<button class="ylh" data-a="hub"><div class="tag">Yellow<br>League</div><div class="ylm"><b>${e?ze(e):"אין משחק בימים הקרובים"}</b><small>${b??(e?Ae(e):"Yellow League חוזרת יחד עם מכבי")}</small></div><span class="chev">‹</span></button>`;if(!n?.joined&&!i.joined)return`<div class="yl"><div class="ylnew sm"><div><div class="tag" style="display:inline-block">Yellow<br>League</div><h3>${n?"ליגה אחת, 2 אתגרים לפני כל משחק.":"כמה אתם מכירים את מכבי?"}</h3><p>${e?`<b>המשחק הבא:</b> נגד ${c(e.opponent)} · ${R(e.kickoff)} ${V(e.kickoff)} · ${S(e.kickoff)}`:"לפני כל משחק של מכבי"}</p></div><img src="${nt("welcome")}" alt=""></div>
      <div class="two-lg st2">${n?`<div><b class="gn p">הניחוש הצהוב</b><span>${Wt}</span></div>`:""}<div><b class="gn q">חידון המכביסטים</b><span>${Tt}</span>${Dt()}</div></div>
      <button class="btn" data-a="hub">להצטרף ל-Yellow League ›</button></div>`;if(t.cycle==="results"){let b=t.result,N=n?.me,at=i.me,$t=n?.state==="results"&&N?.change>0||i.state==="results"&&(at?.change>0||i.res.points>=8),tt=(Zn,Kn,Xn)=>`<div><b>${Zn}</b><span>${Kn} ${Xn||""}</span></div>`,_t=n?.state==="results"?tt(Nt(n.score.total),`ניחושים · <span style="white-space:nowrap">מקום ${W(N)}</span>`,st(N?.change)):n?.joined&&n.state==="missed"?tt("-","לא ניחשת"):n?.joined&&n.state==="locked"?tt("-","ניחושים - בקרוב"):"",dn=i.state==="results"?tt(`${i.res.points}/${10}`,`חידון · <span style="white-space:nowrap">מקום ${W(at)}</span>`,st(at?.change)):i.joined?tt("-",i.state==="done"?"החידון - בקרוב":"לא השתתפת"):"",O=[n?.state==="results"&&'<button class="btn" data-a="p:reveal">סיכום הניחושים</button>',i.state==="results"&&`<button class="btn ${n?.state==="results"?"ghost":""}" data-a="q:results">תוצאות החידון</button>`].filter(Boolean);return`<div class="yl">${o(`${b?"תוצאה סופית":"התוצאות פורסמו"} · ${R(e.kickoff)} ${V(e.kickoff)}`)}<div class="ylres">${b?`<div class="score">${b.m}:${b.o}</div>`:""}<div class="two2">${_t}${dn}</div>${$t?`<img src="${nt("celebrate")}" alt="">`:""}</div>${O.length?`<div class="ylcta" ${O.length===1?'style="grid-template-columns:1fr"':""}>${O.join("")}</div>`:""}${Ie(n,i)}</div>`}let r=n?.joined&&["none","partial"].includes(n.state),l=i.joined&&["todo","going"].includes(i.state),f=[n?.joined&&"p",i.joined&&"q"].filter(Boolean);r&&l?f=q(i.lockAt)<q(n.lockAt)?["q","p"]:["p","q"]:(l&&!r||i.state==="results")&&(f=f.sort(b=>b==="q"?-1:1));let u=f.map((b,N)=>b==="p"?An(t,N===0&&(r||l)):jn(t,N===0&&(r||l))).join(""),$=t.cycle==="cancelled"?i.state==="done"||i.state==="todo"||i.state==="going"?"המשחק בוטל · החידון נשאר ונספר":"המשחק בוטל":a?Se(a):null,y=Ie(n,i),h=y&&!(r||l);return`<div class="yl">${o($)}${h?y:""}${u}${h?"":y}</div>`}function Y(){if(ut||!d.ready)return;let t=Jt.$("#card"),e=Sn();t.dataset.h!==e&&(t.dataset.h=e,t.innerHTML=e),D()?.l==="hub"&&Lt(C)&&xe(!0)}function Me(t,e){let n=Le(document.body,`<div class="app" style="z-index:${e};display:none"><div class="top"><button class="ico back" data-a="back" aria-label="חזרה">›</button><h1 id="title">${t}</h1><button class="ico" data-a="exit" aria-label="מסך הבית">${H.home}</button></div><section class="scr" id="scr"></section></div><div class="toast" id="toast" role="status" style="z-index:5020"></div>`);return n.r.addEventListener("click",ln),n.r.addEventListener("input",Vn),n.r.addEventListener("keydown",Gn),n}let C=Me("Yellow League",4990),w=Me("חידון המכביסטים",5001),Lt=t=>t.$(".app").style.display!=="none",vt=(t,e)=>{t.$(".app").style.display=e?"":"none"},Vt=Math.random().toString(36).slice(2),T=[],D=()=>T[T.length-1]||null;function Pe(t,e){e&&T.length?(T[T.length-1]=t,history.replaceState({yl:T.length,run:Vt},"")):(T.push(t),history.pushState({yl:T.length,run:Vt},"")),Z()}function Z(){let t=D();if(!t){vt(C,!1),vt(w,!1),document.documentElement.style.overflow="",U(),yt(),Y();return}if(document.documentElement.style.overflow="hidden",t.l==="hub"){A?.warmLeagues?.(),vt(w,!1),vt(C,!0),U(),xe(),C.$(".app").scrollTop=0,Ln();return}vt(C,T.some(e=>e.l==="hub")),vt(w,!0),yt(),w.$("#title").textContent=ni[t.id]||"חידון המכביסטים",w.$(".app").scrollTop=0,w.$(".top .back").style.visibility="",w.$('[data-a="exit"]').style.visibility="",t.id!=="q"&&U(),Promise.resolve(I[t.id](t.p||{})).catch(e=>{console.error("yl screen",t.id,e),P(`<div class="card">${bt(H.off,"לא הצלחנו לטעון","כדאי לבדוק את החיבור ולנסות שוב")}<button class="btn" data-a="q:retry">לנסות שוב</button></div>`)})}function _e(t){let e=t.state;if(e?.run===Vt&&e.yl){if(D()?.id==="q"&&s?.q&&e.yl<T.length){history.pushState({yl:T.length,run:Vt},""),K("אין חזרה לשאלה שעברה. השעון ממשיך לרוץ",2600);return}e.yl<=T.length&&(T=T.slice(0,e.yl),Z());return}e?.yzPred||T.length&&(s&&Ke(),T=[],Z())}window.addEventListener("popstate",_e);let ge=t=>new Promise(e=>{if(T.length<=t){e();return}let n=()=>{window.removeEventListener("popstate",n),setTimeout(e,0)};window.addEventListener("popstate",n),history.go(t-T.length)}),Gt=()=>{if(D()?.l==="hub")return Z();let t=T.findIndex(e=>e.l==="hub");if(t>=0)return ge(t+1);Pe({l:"hub"})},E=(t,e={},n)=>Pe({l:"q",id:t,p:e},n),fe=null,yt=()=>{clearInterval(fe),fe=null};function Dn(t){return t.q.state==="todo"||t.q.state==="going"?[q(t.q.lockAt),"עד סגירת החידון"]:t.p?.state&&["none","partial","full"].includes(t.p.state)?[q(t.p.lockAt),"עד נעילת הניחושים"]:null}function Ce(t){let e=Math.max(0,t-L());return[[36e5,24,"שעות"],[6e4,60,"דק׳"],[1e3,60,"שנ׳"]].map(([i,a,o])=>`<div><b>${String(Math.floor(e/i)%a).padStart(2,"0")}</b><span>${o}</span></div>`).join("")}let Ne=t=>!!t&&t[0]-L()<864e5,Oe="";function Be(){let t=k(),e=t.m,n=t.p,i=t.q,a=Dn(t),o=je(t),r=t.cycle==="cancelled"?'<b class="pp">המשחק בוטל</b>':o&&t.cycle!=="results"?Se(o):e?t.cycle==="results"&&t.result?`תוצאה סופית ${t.result.m}:${t.result.o}${e.competition?` · ${c(e.competition)}`:""}`:Ae(e):"נתראה במחזור הבא",l=`<div class="yl ylb"><div class="ylbt"><span>${e?t.cycle==="results"?"המשחק האחרון":"המשחק הבא":""}</span><div class="tag">Yellow<br>League</div></div><b class="ylv">${e?ze(e):"אין משחק בימים הקרובים"}</b><div class="ylw">${r}</div>${Ne(a)?`<div class="ylcd" id="ylcd">${Ce(a[0])}</div><div class="ylcap">${a[1]}</div>`:""}</div>`,f=t.cycle==="cancelled"&&i.qz&&["open","locked"].includes(i.qz.status)?`<div class="ylinfo">${H.info}<span><b>המשחק בוטל, אבל החידון נשאר ונספר.</b> ${i.state==="todo"||i.state==="going"?`${Q(i.lockAt)}. `:""}התוצאות למחרת ב-10:00.</span></div>`:o&&t.cycle!=="results"?`<div class="ylinfo">${H.cal}<span><b>המשחק נדחה ל${R(o)} ${V(o)} ב-${S(o)}.</b>${n?" הניחושים נשמרו ואפשר לשנות אותם עד המועד החדש.":""}${i.qz?.movedTo&&i.lockAt?` החידון נשאר במועד המקורי: עד ${R(q(i.lockAt)-1)} ${V(q(i.lockAt)-1)} ב-23:59, ונספר כרגיל.`:""}</span></div>`:"",u="",$=O=>z.approved===!1?"":`data-a="${O}" role="button" tabindex="0"`;if(n){let O={none:["עוד לא ניחשת",e&&n.lockAt?`ננעל ${pt(n.lockAt)} ב-${S(n.lockAt)}`:"","לנחש ›","p:predict"],partial:[`מילאת ${n.n} מתוך ${n.total}`,n.lockAt?`אפשר למלא עד ${ht(n.lockAt)}`:"","להמשיך ›","p:predict"],full:[`ניחשת ${c(n.P.guess)}`,n.lockAt?`אפשר לשנות עד ${ht(n.lockAt)}`:"","לשנות את הניחוש","p:predict",1],locked:["הניחושים ננעלו","הניקוד יופיע כשהתוצאה תאושר","מה הצהובים חשבו ›","p:reveal",1],cancelled:["המשחק בוטל","הניחושים למשחק הזה לא נספרים"],void:["המשחק לא נספר","אף אחד לא מקבל עליו נקודות"],missed:["הפעם לא ניחשת","קורה לכולם. המחזור הבא כבר בדרך"],results:[`${Nt(n.score?.total)} נקודות במשחק`,`מקום ${W(n.me)} בעונה ${st(n.me?.change)}`,"לסיכום המשחק ›","p:reveal"],soon:["הניחושים ייפתחו בקרוב",e?`מול ${c(e.opponent)}, ${R(e.kickoff)} ${S(e.kickoff)}`:""],pause:["אין משחק בימים הקרובים","חוזרים יחד עם מכבי"]}[n.state]||[];u=`<div class="lgc pc"><div class="hd" ${$(n.joined?O[2]?O[3]:"p:league":"p:join")}><div class="li">${G.ball}</div><div><b class="gn p lg">הניחוש הצהוב</b><span>8 ניחושים · עד 10 נקודות במשחק</span></div>${n.joined?'<button data-a="p:league">כניסה ›</button>':""}</div>
        ${n.joined?`<div class="st"><b>${O[0]}</b>${O[1]||""}${Te(n)}</div>${O[2]?`<button class="btn ${O[4]?"ghost":""}" data-a="${O[3]}">${O[2]}</button>`:""}
        ${le([W(n.me),`מקום ${st(n.me?.change)}`],[Nt(n.me?.total),"נקודות בעונה"],[n.me?.last?Nt(n.me.last.total):"-","במשחק האחרון"])}`:`<div class="st">${Wt}${n.lockAt&&["none","partial","full"].includes(n.state)?`<br><b>ננעל ${pt(n.lockAt)} ב-${S(n.lockAt)}</b>`:""}</div>${i.joined?'<button class="btn" data-a="p:join">להשלים את ההרשמה לליגה ›</button>':""}`}</div>`}let y={todo:["5 שאלות מחכות לך",`${i.lockAt?Q(i.lockAt):""} · שעון לכל שאלה · ניסיון אחד`,"לחידון ›","q:ready"],going:["החידון באמצע",i.a?.waiting?`השאלה הבאה מחכה לך. ${i.lockAt?Q(i.lockAt):""}`:"השעון של השאלה ממשיך לרוץ","חזרה לחידון ›","q:resume"],done:["החידון הושלם",t.cycle==="cancelled"?"המשחק בוטל, החידון נספר. התוצאות למחרת ב-10:00":""],missed:["החידון נסגר","נתראה בחידון הבא"],results:[`${i.res?.points}/${10} בחידון`,`מקום ${W(i.me)} בעונה ${st(i.me?.change)}`,"לתוצאות החידון ›","q:results"],none:["אין חידון במחזור הזה","נתראה בחידון הבא"],cancelled:["המשחק בוטל","אין חידון במחזור הזה"],soon:["החידון ייפתח בקרוב",""],pause:["אין חידון בימים הקרובים",""]}[i.state]||[],h=`<div class="lgc qc"><div class="hd" ${$(i.joined?y[2]?y[3]:"q:home":"q:join")}><div class="li q">${G.wreath}</div><div><b class="gn q lg">חידון המכביסטים</b><span>5 שאלות · 10 נקודות</span></div>${i.joined?'<button data-a="q:home">כניסה ›</button>':""}</div>
      ${i.joined?`<div class="st"><b>${y[0]}</b>${y[1]||""}${de(t)}</div>${y[2]?`<button class="btn ink" data-a="${y[3]}">${y[2]}</button>`:""}
      ${le([W(i.me),`מקום ${st(i.me?.change)}`],[i.me?.total??"-","נקודות בעונה"],[i.me?.last?`${i.me.last.points}/${10}`:"-","בחידון האחרון"])}`:`<div class="st">${Tt}${i.lockAt&&i.qz?.status==="open"?`<br><b>${Q(i.lockAt)}</b>`:""}</div>${Dt()}${z.approved===!1?'<button class="btn ink" disabled>להצטרף ›</button><p class="note">אפשר להצטרף מיד אחרי שהחשבון שלך יאושר</p>':n&&!n.joined?"":`<button class="btn ink" data-a="q:join">${n?.joined?"להשלים את ההרשמה לליגה ›":"להצטרף לחידון המכביסטים ›"}</button>`}`}</div>`,b=zn(t),N=ce(t),at=O=>O?q(O):1/0,$t=n?b&&N?at(i.lockAt||i.qz?.lockAt)<at(n.lockAt)?[h,u]:[u,h]:N?[h,u]:b?[u,h]:i.joined&&!n.joined?[h,u]:[u,h]:[h,u],tt=n&&!n.joined&&!i.joined?'<div class="ylsec">הרשמה אחת ל-Yellow League פותחת לך את שני האתגרים: הניחוש הצהוב וחידון המכביסטים. תקנון אחד, ולכל אתגר כללים משלו.</div>'+(z.approved===!1?"":'<button class="btn" data-a="p:join" style="margin:0 0 12px">להצטרף ל-Yellow League ›</button>'):n&&!(n.joined&&i.joined)?'<div class="ylsec">ליגה אחת, 2 אתגרים לפני כל משחק</div>':"",_t=n?`<div class="lgc fr"><div class="hd"><div class="li q">${H.people}</div><div><b class="lg">ליגה עם חברים</b><span>טבלה אחת לשני האתגרים: הניחוש + החידון</span></div></div><button class="btn ghost" data-a="${n.joined?"p:leagues":"p:join"}">${n.joined?"לליגות שלי – לפתוח או להצטרף ›":"להצטרף ולפתוח ליגה ›"}</button></div>`:"";return{h:`${l}${f}${tt}${$t.join("")}${_t}<div class="links">${n?.joined?'<button data-a="p:names">השם שלי</button>':""}<button data-a="sheet:how">איך זה עובד</button><button data-a="sheet:terms">${A?"התקנון של Yellow League":"תקנון חידון המכביסטים"}</button></div><button class="fbk" data-a="fb">משהו לא עובד? יש לכם רעיון? כתבו לנו ›</button>`,cd:a}}function xe(t){let{h:e,cd:n}=Be();(!t||e!==Oe)&&(Oe=e,C.$("#scr").innerHTML=e),yt(),n&&(fe=setInterval(()=>{let i=C.$("#ylcd");if(!Lt(C))return yt();if(!i){Ne(n)&&xe(!0);return}i.innerHTML=Ce(n[0]),n[0]<=L()&&(p().then(()=>{Y()}).catch(()=>{}),yt())},1e3))}let I={},P=t=>{w.$("#scr").innerHTML=t},Fe=()=>k().m,Ut=()=>d.nick||A?.snap?.()?.profile?.nickname||null,Ye=()=>!!Ut()&&z.approved!==!1&&kt()!==null&&kt()>=13;I.next=()=>{let t=k(),e=t.m,n=t.p,i=t.q,a=`<div class="qend" style="padding-bottom:6px"><img src="${nt("welcome")}" alt="" style="height:96px;width:auto"><h2>הניחוש נשמר!</h2><p>${n?.state==="full"?`ניחשת ${c(n.P.guess)} מול ${c(e.opponent)}. `:""}אפשר לשנות עד שריקת הפתיחה.</p></div>${pe(t)}`,o;i.joined&&!ce(t)?o="":i.joined&&i.state==="going"?o=`<div class="card nxt"><div class="h2">החידון לקראת המשחק נגד ${c(e.opponent)} באמצע</div><p class="empty">${i.a?.waiting?"השאלה הבאה מחכה לך.":"השעון של השאלה ממשיך לרוץ."}</p><button class="btn" data-a="q:resume" style="margin-top:10px">חזרה לחידון ›</button></div>`:i.joined?o=`<div class="card nxt"><small class="gn q">חידון המכביסטים</small><div class="h2" style="margin-top:4px">נשאר לך החידון לקראת המשחק נגד ${c(e.opponent)}</div><p class="empty">5 שאלות שעוד לא ענית עליהן. ${i.lockAt?Q(i.lockAt)+".":""}</p><button class="btn" data-a="q:ready" style="margin-top:10px">לחידון ›</button></div>`:o=`<div class="card nxt"><small class="gn q">האתגר השני</small><div class="h2" style="margin-top:4px">עכשיו – חידון המכביסטים</div><p class="empty">${Tt}${i.lockAt&&i.qz?.status==="open"?` ${Q(i.lockAt)}.`:""}</p>${Dt()}
      ${Ye()?`<p class="empty" style="margin-top:10px">נכנסים עם אותו שם: <b>${c(Ut())}</b></p><div id="qage">${Zt()}</div><div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><button class="ck ${j.ok?"on":""}" data-a="q:jok" role="checkbox" aria-checked="${j.ok}" style="width:auto"><i>${j.ok?"✓":""}</i><span>${A?"קראתי ואני מסכים לכללים של חידון המכביסטים":"קראתי ואני מסכים לתקנון חידון המכביסטים"}</span></button><button data-a="sheet:terms" style="text-decoration:underline;margin-top:12px;min-height:44px">לתקנון</button></div><div class="err" id="err"></div><button class="btn" data-a="q:quick" style="margin-top:6px">להצטרפות לחידון המכביסטים עכשיו ›</button>`:'<button class="btn" data-a="q:join" style="margin-top:10px">להצטרפות לחידון המכביסטים עכשיו ›</button>'}</div>`,P(`${a}${o}${sn("p",e.id)}<button class="btn ghost" data-a="hub" style="margin-top:10px">${o?"אחר כך":"חזרה ל-Yellow League"}</button>`)};let ue=!1;function Tn(){if(ue||d.profile||d.off)return;let t=null;try{t=JSON.parse(localStorage.getItem("yz_qpend_"+J))}catch{t=null}t?.nickname&&(ue=!0,v.join(t).then(async()=>{try{localStorage.removeItem("yz_qpend_"+J)}catch{}d.profile=await v.profile().catch(()=>null)||{nickname:t.nickname},ut||(await p().catch(()=>{}),Y())}).catch(()=>{}).finally(()=>{ue=!1}))}function Ln(){d.nudged||!d.ready||d.off||d.profile||z.approved===!1||!k().p?.joined||kt()!==null&&kt()<13||(d.nudged=!0,setTimeout(()=>{D()?.l==="hub"&&E("both")},350))}I.both=()=>{let t=k(),e=t.q,n=t.m;P(`<div class="qend" style="padding-bottom:6px"><img src="${nt("welcome")}" alt="" style="height:96px;width:auto"><h2>עוד צעד אחד</h2><p>ההרשמה שלך ל-Yellow League עוד לא שלמה. בליגה 2 אתגרים לפני כל משחק, וחידון המכביסטים עוד סגור בשבילך.</p></div>${pe(t)}
      <div class="card"><small class="gn q">חידון המכביסטים</small><div class="h2" style="margin-top:4px">5 שאלות על מכבי והיריבה</div><p class="empty">${Tt}${n&&e.lockAt&&e.qz?.status==="open"?` ${Q(e.lockAt)}.`:""} הנקודות נספרות גם בליגות החברים.</p>${Dt()}
      ${Ye()?`<p class="empty" style="margin-top:10px">נכנסים עם אותו שם: <b>${c(Ut())}</b></p><div id="qage">${Zt()}</div><div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><button class="ck ${j.ok?"on":""}" data-a="q:jok" role="checkbox" aria-checked="${j.ok}" style="width:auto"><i>${j.ok?"✓":""}</i><span>${A?"קראתי ואני מסכים לכללים של חידון המכביסטים":"קראתי ואני מסכים לתקנון חידון המכביסטים"}</span></button><button data-a="sheet:terms" style="text-decoration:underline;margin-top:12px;min-height:44px">לתקנון</button></div><div class="err" id="err"></div><button class="btn" data-a="q:quick" style="margin-top:6px">להשלים את ההרשמה לליגה ›</button>`:'<button class="btn" data-a="q:join" style="margin-top:10px">להשלים את ההרשמה לליגה ›</button>'}</div><button class="btn ghost" data-a="hub" style="margin-top:10px">אחר כך</button>`)},I.home=()=>{let t=k(),e=t.q,n=d.me,i=e.state==="todo"?`<div class="card"><div class="h2">החידון מול ${c(t.m.opponent)}</div><p class="empty">${Q(e.lockAt)}${Yt(e.lockAt)?", היום שלפני המשחק":""}.</p><button class="btn" data-a="q:ready" style="margin-top:10px">לחידון ›</button></div>`:e.state==="going"?`<div class="card"><div class="h2">החידון באמצע</div><p class="empty">${e.a?.waiting?"השאלה הבאה מחכה לך. השעון שלה מתחיל רק כשלוחצים.":"השעון של השאלה הפתוחה ממשיך לרוץ גם כשיוצאים. השאלה הבאה תחכה לך."}</p><button class="btn" data-a="q:resume" style="margin-top:10px">חזרה לחידון ›</button></div>`:e.state==="done"?`<div class="card">${bt(H.check,"החידון הושלם","")}</div>`:e.state==="results"?`<div class="card">${bt(H.check,`${e.res.points}/${10} מול ${c(t.m.opponent)}`,`${e.res.correct} תשובות נכונות`)}<button class="btn" data-a="q:results" style="margin-top:10px">לתוצאות ›</button></div>`:`<div class="card">${bt(H.cal,e.state==="missed"?"החידון נסגר":e.state==="none"||e.state==="cancelled"?"אין חידון במחזור הזה":"החידון הבא עוד לא נפתח","נתראה בחידון הבא")}</div>`,a=n?.month?`ב${St(n.month)}`:"בחודש";P(`<div class="qhero"><div class="qhh"><h2>כמה אתם מכירים<br>את מכבי?</h2><div class="tag">Yellow<br>League</div></div><p>5 שאלות על מכבי והיריבה הקרובה, לפני כל משחק.</p><div class="facts"><div><b>5</b><span>שאלות</span></div><div><b>10</b><span>נקודות</span></div><div><b>2</b><span>דקות</span></div><div><b>1</b><span>ניסיון</span></div></div></div>
      ${i}
      <div class="card"><div class="h2">הדירוג שלי<button data-a="q:table">לטבלאות</button></div>${n?le([W(n),`בעונה ${st(n.change)}`],[n.monthPos!=null?W({pos:n.monthPos,shared:n.monthShared}):"-",a],[n.total,"נקודות בעונה"]):'<p class="empty">הנקודות והמקום הראשונים שלך יופיעו אחרי החידון הראשון.</p>'}</div>
      ${$n()}<div class="lks"><button data-a="q:mine">החידונים שלי</button><button data-a="q:table">טבלאות</button><button data-a="q:contests">תחרויות</button><button data-a="sheet:terms">תקנון</button>${t.p?.joined?'<button data-a="p:names">השם שלי</button>':""}</div>`)};let j={nick:null,ok:!1,birth:"",parent:!1},En=t=>{let[e,n,i]=String(t||"").split("-").map(Number);if(!i)return null;let a=new Date(L());return a.getFullYear()-e-((a.getMonth()+1)*100+a.getDate()<n*100+i?1:0)},In=t=>{let e=t.replace(/\D/g,""),[n,i,a]=[+e.slice(0,2),+e.slice(2,4),+e.slice(4,8)],o=new Date(a,i-1,n);return e.length===8&&o.getFullYear()===a&&o.getMonth()===i-1&&o.getDate()===n&&a>1900&&o<=new Date(L())?`${e.slice(4,8)}-${e.slice(2,4)}-${e.slice(0,2)}`:""},He=()=>z.birthDate||In(j.birth),kt=()=>En(He()),Qe=()=>d.nick||[z.firstName,z.lastName?z.lastName[0]+".":""].filter(Boolean).join(" ").slice(0,20),Zt=()=>{let t=kt();return t===null||t>=18?"":t<13?`<div class="info"><span><b>חידון המכביסטים הוא מגיל 13.</b> אפשר לשחק יחד עם הורה, דרך החשבון שלו.${z.birthDate?" התאריך אצלנו לא נכון? אפשר לתקן אותו בפרטים האישיים.":""}</span></div>`:z.parentOk?"":`<button class="ck ${j.parent?"on":""}" data-a="q:jpar" role="checkbox" aria-checked="${j.parent}"><i>${j.parent?"✓":""}</i><span>יש לי אישור מהורה להשתתף</span></button>`},Et=()=>{let t=w.$("#qn"),e=w.$("#qbd");t&&(j.nick=t.value),e&&(j.birth=e.value)};I.join=()=>{P(`<div class="qhero"><div class="qhh"><h2>ברוכים הבאים<br>לחידון המכביסטים</h2><div class="tag">Yellow<br>League</div></div><p>5 שאלות על מכבי והיריבה לפני כל משחק. צוברים נקודות לאורך העונה ומטפסים בטבלאות.${F()?" יש תחרות עם פרסים.":""}</p></div>
      <div class="card"><div class="fld" style="margin-top:0"><label for="qn">השם שלך בטבלאות</label><input type="text" id="qn" value="${c(j.nick??Qe())}" maxlength="20" autocomplete="off"><small>${d.nick?"אותו שם כמו בניחוש הצהוב, אפשר לבחור אחר.":"ככה תופיע בטבלאות של חידון המכביסטים."}</small></div>
      ${z.birthDate?"":`<div class="fld"><label for="qbd">תאריך לידה</label><input type="text" id="qbd" value="${c(j.birth)}" placeholder="DD/MM/YYYY" inputmode="numeric" dir="ltr" maxlength="10" autocomplete="off" style="text-align:center"><small>נשמר בפרטים האישיים שלך, ולא מוצג לאחרים.</small></div>`}</div>
      <div id="qage">${Zt()}</div>
      <div style="display:flex;align-items:center;gap:6px"><button class="ck ${j.ok?"on":""}" data-a="q:jok" role="checkbox" aria-checked="${j.ok}" style="width:auto"><i>${j.ok?"✓":""}</i><span>${A?"קראתי ואני מסכים לכללים של חידון המכביסטים":"קראתי ואני מסכים לתקנון חידון המכביסטים"}</span></button><button data-a="sheet:terms" style="text-decoration:underline;margin-top:12px;min-height:44px">לתקנון</button></div>
      <div class="err" id="err"></div>${z.approved===!1?'<button class="btn" disabled>להצטרף לחידון המכביסטים</button><p class="note">אפשר להצטרף מיד אחרי שהחשבון שלך יאושר</p>':`<button class="btn" data-a="q:dojoin">${A?"להשלים את ההרשמה לליגה":"להצטרף לחידון המכביסטים"}</button>`}`)};function wt(t){let e=w.$("#err");if(!e)return K(t,3e3);e.textContent=t,e.style.display="block"}async function me(){Et();let t=(j.nick??Qe()).trim(),e=bn(t);if(e)return wt("השם: "+e);let n=kt();if(n===null)return wt("צריך למלא תאריך לידה מלא, למשל 25/03/1990");if(n<13)return wt("חידון המכביסטים הוא מגיל 13. אפשר לשחק יחד עם הורה, דרך החשבון שלו");let i=n<18&&!z.parentOk;if(i&&!j.parent)return wt("מגיל 13 עד 17 צריך אישור של הורה כדי להשתתף");if(!j.ok)return wt("צריך לאשר את התקנון כדי להצטרף");try{if(!z.birthDate){let o=He();await v.saveBirthDate(o),z.birthDate=o}await v.join({nickname:t,parentOk:i})}catch(o){return wt(o instanceof TypeError?kn:o.message)}d.profile=await v.profile().catch(()=>d.profile)||{nickname:t},Object.assign(j,{nick:null,ok:!1}),await p().catch(()=>{}),Y();let a=k();K("ברוך הבא לחידון המכביסטים",2400),E(a.q.state==="todo"?"ready":"home",{},!0)}I.ready=()=>{let t=k();if(t.q.state!=="todo")return E("home",{},!0);P(`<div class="qhero"><h2 style="margin-top:0">מוכנים?</h2><p>החידון מול ${c(t.m.opponent)}. ${Q(t.q.lockAt)}.</p></div>
      <div class="card"><ul class="rules"><li><i>5</i><span><b>5 שאלות</b> · 2 נקודות לכל תשובה נכונה</span></li><li><i>⏱</i><span><b>שעון לכל שאלה</b> · 13 עד 25 שניות</span></li><li><i>1</i><span><b>ניסיון אחד</b> · בוחרים ומאשרים, בלי חזרה</span></li><li><i>!</i><span><b>יציאה לא עוצרת את השעון</b></span></li></ul></div>
      <button class="btn" data-a="q:start" style="margin-top:14px">יאללה, מתחילים</button><p class="note">בלי לחפש ובלי עזרה - כולם באותם תנאים. התשובות אחרי המשחק.</p>`)};let Re=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;async function Mn(t){let e=document.createElement("div");e.className="cnt",w.r.append(e);for(let n of[3,2,1,0])e.innerHTML=`<div class="cnt-top"><div class="tag">Yellow<br>League</div><span>החידון מול ${c(t)}</span></div><div class="cnt-dial ${n?"":"go"}"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" class="bg"/><circle cx="60" cy="60" r="52" class="fg ${Re()?"":"run"}"/></svg>${n?`<b>${n}</b>`:`<img src="${xt("wreath-navy.webp")}" alt="">`}</div><div class="cnt-facts"><span><b>5</b> שאלות</span><span><b>2</b> דקות</span><span><b>1</b> ניסיון</span></div><p class="cnt-tip ${n?"":"go"}">${["יאללה!","עוד לא... עוד לא... עוד לא...","עוד לא... עוד לא...","עוד לא..."][n]}</p>`,n&&navigator.vibrate?.(20),await new Promise(i=>setTimeout(i,n?800:550));return e}let he=!1;async function Pn(){let t=k();if(he||!t.m)return;he=!0;let e=t.m.id,n=await Mn(t.m.opponent);try{let i=await v.start(e);n.remove(),It(e,i,null,!0)}catch(i){n.remove(),K(i instanceof TypeError?"אין חיבור. החידון לא התחיל, ואפשר לנסות שוב":i.message,3500),i.code==="closed"&&(await p().catch(()=>{}),Y(),Z())}finally{he=!1}}let s=null,be=null,Kt=null,We=null,ve=!1,Je=t=>Array.isArray(t)?[...t]:t,ye=()=>s?.q?q(s.q.deadline)-1e3-L():0;function It(t,e,n,i,a=!1){if(e.notStarted)return s=null,E("ready",{},!0);if(e.done)return s=null,d.att[t]={done:!0},lt("done_"+t,1),lt("qn_"+t,null),Y(),E("done",{mid:t,answered:e.answered,away:a&&n!=null,missed:e.missed},!0);if(e.wait){U(),s={mid:t,wait:e.wait},d.att[t]={done:!1,waiting:!0},lt("qn_"+t,e.wait.n),Y(),D()?.id!=="q"?E("q",{},i||D()?.id==="ready"):I.q();return}let o=s&&s.mid===t&&s.q?.id!==e.q.id;!s||o||s.mid!==t?s={mid:t,val:e.q.last??null,dirty:!1}:!s.dirty&&!s.inflight&&(s.val=e.q.last??s.val),Object.assign(s,{q:e.q,busy:!1}),d.att[t]={done:!1},lt("qn_"+t,e.q.n),n&&e.q.n>n&&(s.note=`הזמן לשאלה ${n} נגמר${a?" בזמן שיצאת":""}. ממשיכים לשאלה ${e.q.n}.${a?" בחירה שנקלטה לפני שיצאת נספרת.":""}`),D()?.id!=="q"?E("q",{},i||D()?.id==="ready"):I.q()}I.q=()=>{let t=s?.q;if(w.$(".top .back").style.visibility=t?"hidden":"",w.$('[data-a="exit"]').style.visibility=t?"hidden":"",s?.wait){let a=s.wait;return P(`<div class="qbar"><div class="n"><b>שאלה ${a.n} מתוך ${a.of}</b></div></div>
        <div class="prog">${Array.from({length:a.of},(o,r)=>`<i class="${r+1<a.n?"f":""}"></i>`).join("")}</div>
        ${a.missed?`<div class="qnote" role="status">הזמן לשאלה ${a.missed} נגמר בזמן שיצאת. בחירה שנקלטה בזמן נספרת.</div>`:""}
        <div class="qwait"><b>שאלה ${a.n} מחכה לך</b><span>השעון שלה מתחיל רק כשלוחצים.</span></div>
        <button class="btn" data-a="q:go" ${s.going?"disabled":""}>לשאלה ${a.n} ›</button><div id="netq"></div>`)}if(!t)return P('<p class="empty" style="text-align:center;margin-top:30px">חוזרים לחידון...</p>');let e=s.val,n=(t.options||[]).map(a=>`<button class="opt ${e===a.id?"on":""}" aria-pressed="${e===a.id}" data-a="v:${a.id}">${c(a.t)}</button>`).join(""),i="";if(t.type==="mc"&&(i=`<div class="big4">${n}</div>`),t.type==="image"&&(i=`<button class="qimg" data-a="zoom" aria-label="הגדלת התמונה">${zt(t.image,s.mid)}</button><div class="big4">${n}</div>`),t.type==="year"&&(i=`<div class="yr"><input id="qin" type="text" inputmode="numeric" maxlength="4" dir="ltr" placeholder="שנה" value="${e??""}" autocomplete="off" aria-label="שנה"></div><p class="qhint">שנה בין ${t.range[0]} ל-${t.range[1]}</p>`),(t.type==="typed"||t.type==="hints")&&(i=`${(t.clues||[]).map(a=>`<div class="clue">${c(a)}</div>`).join("")}<input class="tin" id="qin" type="text" placeholder="מקלידים שם" value="${c(e??"")}" maxlength="60" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="התשובה"><p class="note">בלי השלמה אוטומטית. מספיק שם משפחה, אם הוא חד-משמעי.</p>`),t.type==="score"){let[a,o]=e||["-","-"],r=(l,f)=>`<div class="stp"><button data-a="sc:${l}:1" aria-label="עוד שער" ${f!=="-"&&f>=15?'aria-disabled="true"':""}>+</button><button data-a="sc:${l}:-1" aria-label="פחות שער" ${f==="-"||!f?'aria-disabled="true"':""}>−</button></div>`;i=`<div class="jers" style="direction:rtl"><div class="jer">${yn("#FFD400",a)}<div class="nm">מכבי</div>${r(0,a)}</div><div class="colon">:</div><div class="jer">${yn("#1E4FB8",o)}<div class="nm">היריבה</div>${r(1,o)}</div></div>`}if(t.type==="order"){let a=e||[];i=`<p class="qs">לוחצים לפי הסדר: הראשון קודם. לחיצה שנייה מבטלת.</p><div class="ord">${t.items.map(o=>{let r=a.indexOf(o.id);return`<button class="${r>=0?"on":""}" data-a="or:${o.id}"><i>${r>=0?r+1:""}</i><span>${c(o.t)}</span></button>`}).join("")}</div>`}P(`<div class="qbar"><div class="n"><b>שאלה ${t.n} מתוך ${t.of}</b><span id="tot"></span></div><div class="ring" id="ring"><svg viewBox="0 0 64 64"><circle class="bg" cx="32" cy="32" r="27"/><circle class="fg" cx="32" cy="32" r="27" stroke-dasharray="169.6" stroke-dashoffset="0"/></svg><b id="sec"></b></div></div>
      <div class="prog">${Array.from({length:t.of},(a,o)=>`<i class="${o+1<t.n?"f":o+1===t.n?"c":""}"></i>`).join("")}</div>
      ${s.note?`<div class="qnote" role="status">${c(s.note)}</div>`:""}<div class="qtext">${c(t.text)}</div>${i}
      <div class="cfw"><button class="btn conf2" data-a="q:confirm">אישור תשובה</button></div><div id="netq"></div>`),ke(),_n()};let ke=()=>{let t=w.$('[data-a="q:confirm"]');if(!t||!s)return;let e=Ct(s.q,s.val)&&!s.busy;t.disabled=!e,t.style.opacity=e?"":".45"},Ve=null;function _n(){U(),Ve!==s?.q.id&&(ve=!1,Ve=s?.q.id),be=setInterval(Ge,200),Ge()}function U(){clearInterval(be),be=null}function Ge(){if(!s||D()?.id!=="q"||!s.q)return U();let t=ye(),e=Math.max(0,Math.ceil(t/1e3)),n=w.$(".ring .fg");if(!n)return;n.style.strokeDashoffset=String(169.6*(1-Math.max(0,Math.min(1,t/(s.q.time*1e3))))),w.$("#sec").textContent=e;let i=e<=3;i!==ve&&(ve=i,w.$("#ring").classList.toggle("hot",i),i&&navigator.vibrate?.(40)),t<=1500&&s.dirty&&!s.inflight&&it(),t<=0&&!s.busy&&(U(),Ue(!1))}function Xt(t){ke(),!(!s||!Ct(s.q,s.val))&&(s.dirty=!0,clearTimeout(Kt),t||ye()<2e3?it():Kt=setTimeout(it,300))}async function it(){if(clearTimeout(Kt),!s?.dirty)return;if(s.inflight){s.again=!0;return}let t=s,e=t.q,n=Je(t.val),i=v.nextSeq(e.seq||0);t.dirty=!1,t.inflight=!0;try{let a=await v.select(t.mid,e.id,n,i);if(s!==t||s.q.id!==e.id)return;if(a.ok===!1){(a.why==="not_current"||a.why==="late")&&(a.done||a.q||a.wait)&&It(t.mid,a,e.n);return}a.seq&&(e.seq=a.seq),dt("")}catch(a){if(s!==t)return;a instanceof TypeError||a.code==="busy"?(t.dirty=!0,dt("אין חיבור: הבחירה עוד לא נקלטה. השעון ממשיך לרוץ."),clearTimeout(We),We=setTimeout(()=>{s===t&&ye()>0&&it()},1500)):a.code!=="bad_value"&&dt(c(a.message))}finally{t.inflight=!1,t.again&&s===t&&(t.again=!1,it())}}function dt(t){let e=w.$("#netq");e&&(e.innerHTML=t?`<div class="netbad">${t}</div>`:"")}async function Ue(t){if(!s?.q||s.busy)return;let e=s,n=e.q;e.busy=!0,U(),clearTimeout(Kt),ke();let i=(t||e.dirty)&&Ct(n,e.val)?Je(e.val):void 0;try{let a=await v.next(e.mid,n.id,i,i!==void 0?v.nextSeq(n.seq||0):void 0);s===e&&(e.dirty=!1,It(e.mid,a,null))}catch(a){if(s!==e)return;e.busy=!1,a instanceof TypeError||a.code==="busy"?(dt("אין חיבור. התשובות שכבר נקלטו שמורות. כשהחיבור יחזור ממשיכים מהשאלה הנוכחית, אם הזמן שלה עוד לא עבר."),Ze()):(K(a.message,3e3),Pt())}}let Mt=null;function Ze(){clearInterval(Mt),Mt=setInterval(()=>{if(!s||D()?.id!=="q")return clearInterval(Mt);navigator.onLine!==!1&&(clearInterval(Mt),Pt())},2e3)}async function Pt(t){if(t||(t=s?.mid||Fe()?.id),!t)return;let e=(s?.mid===t?s.q?.n:null)??mt("qn_"+t);try{let n=await v.resume(t);It(t,n,e,!1,!0),dt("")}catch(n){n instanceof TypeError?D()?.id==="q"?(dt("אין חיבור. ננסה שוב לבד כשהחיבור יחזור."),Ze()):K(kn,2600):K(n.message,3e3)}}function Ke(){s?.dirty&&it(),U(),clearInterval(Mt)}async function Cn(){let t=s;if(!(!t?.wait||t.going)){t.going=!0,I.q();try{let e=await v.go(t.mid);s===t&&It(t.mid,e,null)}catch(e){if(s!==t)return;t.going=!1,I.q(),dt(e instanceof TypeError||e.code==="busy"?"אין חיבור. אפשר ללחוץ שוב כשהחיבור יחזור.":c(e.message))}}}I.done=({mid:t,answered:e=0,away:n=!1,missed:i=null})=>{let a=k(),o=5,r=o-e,l=a.p?.joined&&["none","partial"].includes(a.p.state),f=a.m?.id===t&&!!a.p&&!a.p.joined&&z.approved!==!1&&(!a.p.lockAt||q(a.p.lockAt)>a.t);P(`${n?`<div class="qnote" role="status">${i?`הזמן לשאלה ${i} נגמר בזמן שיצאת`:"החידון ננעל בזמן שיצאת"}. התשובות שנקלטו בזמן נספרות.</div>`:""}<div class="qend"><img src="${nt("welcome")}" alt=""><h2>עשית את שלך!</h2><p>החידון הושלם</p><div class="okline">${H.check}${e} מתוך ${o} תשובות נקלטו בשרת</div>${r>0?`<p class="empty" style="margin-top:8px">${r===1?"שאלה אחת נשארה":`${r} שאלות נשארו`} בלי תשובה: הזמן נגמר לפני שנקלטה תשובה.</p>`:""}</div>
      ${a.m?.id===t?pe(a):""}${l&&a.m?.id===t?`<div class="card nxt"><small class="gn">הניחוש הצהוב</small><div class="h2" style="margin-top:4px">${a.p.state==="partial"?`נשאר להשלים את הניחוש למשחק נגד ${c(a.m.opponent)}`:`נשאר לך לנחש את המשחק נגד ${c(a.m.opponent)}`}</div><p class="empty">${a.p.state==="partial"?`מילאת ${a.p.n} מתוך ${a.p.total}. `:""}${a.p.lockAt?`ננעל ${pt(a.p.lockAt)} ב-${S(a.p.lockAt)}.`:""}</p><button class="btn" data-a="p:predict" style="margin-top:10px">המשך לנחש ›</button></div>`:f?`<div class="card nxt"><small class="gn">האתגר השני</small><div class="h2" style="margin-top:4px">עכשיו – הניחוש הצהוב</div><p class="empty">${Wt}${a.p.lockAt?` ננעל ${pt(a.p.lockAt)} ב-${S(a.p.lockAt)}.`:""} הנקודות נספרות גם בליגות החברים.</p><button class="btn" data-a="p:join" style="margin-top:10px">להשלים את ההרשמה לליגה ›</button></div>`:""}${sn("q",t)}<button class="btn ghost" data-a="hub" style="margin-top:10px">חזרה ל-Yellow League</button>`)};let Nn=t=>{if(!t)return"";let e=String(t).trim(),n=e.split(/\r?\n/).map(r=>r.trim()).filter(Boolean),i=n.find(r=>r.startsWith("★")),a=n.filter(r=>r!==i).map(r=>r.replace(/^[-•·*]\s*/,"")),o=(a.length>1||i?a:e.split(/(?<=[.!?])\s+/).slice(0,2)).slice(0,3).map(r=>r.length>80?`${r.slice(0,78).replace(/\s+\S*$/,"")}…`:r);return`${o.length?`<ul class="qb">${o.map(r=>`<li>${c(r)}</li>`).join("")}</ul>`:""}`},On=t=>{let e=String(t||"").split(/\r?\n/).map(n=>n.trim()).find(n=>n.startsWith("★"));return e?`<span class="qm">★ ${c(e.replace(/^★\s*/,""))}</span>`:""},Xe=(t,e)=>e?.avg==null?"":`<span class="sav">הממוצע של כולם: <b>${String(e.avg)}</b> נק׳ · ${t.points>e.avg?"היית מעל הממוצע":t.points===e.avg?"בדיוק בממוצע":"הפעם מתחת לממוצע"}</span>`,Bn=(t,e)=>{if(t.roundPos==null||!t.roundN)return e?.avg!=null?`<div class="stand">${Xe(t,e)}</div>`:"";let n=!t.roundShared&&t.roundN>1?Math.round((t.roundN-t.roundPos)/(t.roundN-1)*100):null;return`<div class="stand"><b>מקום <bdi dir="ltr">${t.roundShared?"=":""}${t.roundPos}</bdi> מתוך ${t.roundN}</b>${n!=null&&n>0?`<span>יותר טוב מ-${n}% מהמשתתפים</span>`:t.roundShared?"<span>בשוויון עם אחרים</span>":""}${Xe(t,e)}</div>`};I.results=async({mid:t})=>{t||(t=Fe()?.id),P('<p class="empty" style="text-align:center;margin-top:30px">טוען...</p>');let e=d.quizzes.find(h=>h.matchId===t)||d.pub?.find(h=>h.matchId===t)||{opponent:""},[n,i,a]=await Promise.all([v.result(t),v.reveal(t),v.crowd(t)]);if(D()?.id!=="results")return;if(!i)return P(`<div class="card">${bt(H.cal,"התוצאות עוד לא פורסמו","הן יתפרסמו אחרי המשחק, יחד עם תוצאות הניחושים.")}</div>`);d.res[t]=n||null;let o=d.me,r=a?.pct||{},f=(n?n.rows:i.map(h=>({id:h.id,given:null,ok:!1,voided:h.voided,ms:null,pts:h.voided?2:0,none:!0}))).map(h=>{let b=i.find(_t=>_t.id===h.id);if(!b)return"";let N=h.voided||b.voided,at=un(b,h.given),$t=h.ok&&h.ms!=null?`ענית ב-${(h.ms/1e3).toFixed(1)} שנ׳`:"",tt=r[h.id]!=null&&!N?`<span class="pc">${r[h.id]}% צדקו</span>`:"";return`<details class="qa"><summary><span class="mk ${N?"vd":h.ok?"ok":""}">${N?"+":h.ok?"✓":"✗"}</span><div><small>${c(b.text)}</small><span class="ar"><b class="ans">${N?"השאלה נפסלה":`✓ ${mn(b)}`}</b>${tt}</span>${N?"":On(b.explain)}</div>${n?`<em>${h.pts}</em>`:""}<i class="chv" aria-hidden="true">‹</i></summary><div class="qd">${N?'<span class="vdn">השאלה נפסלה. כל מי שהתחיל את החידון מקבל עליה 2 נקודות.</span>':""}<span class="qfull">${c(b.text)}</span>${n&&!N&&!h.ok?`ענית: <b>${at??"לא ענית"}</b>`:""}${b.type==="image"&&(b.revealImage||b.image)?zt(b.revealImage||b.image,t,"rimg",!0):""}${Nn(b.explain)}${$t?`<small class="meta">${$t}</small>`:""}</div></details>`}).join("");if(!n)return P(`<div class="card">${bt(H.cal,"לא השתתפת בחידון הזה","אלה היו השאלות והתשובות. נתראה בחידון הבא.")}</div><div class="card"><div class="h2">השאלות והתשובות</div>${f}</div><button class="btn ghost" data-a="q:table" style="margin-top:12px">לטבלאות</button>`);let u=n.points>=8,$=o?.change>0||a?.avg!=null&&n.points>a.avg,y=o?.month?`ב${St(o.month)}`:"בחודש";P(`<div class="card rev"><div class="res10"><div><div class="lbl">החידון מול ${c(e.opponent)}</div><div class="big" dir="ltr">${n.points}<small>/${10}</small></div><div class="lbl">${n.correct} תשובות נכונות מתוך 5</div><p style="font-weight:800;margin-top:6px">${u?"רואים שאתה חי את מכבי":"במחזור הבא חוזרים חזקים"}</p></div><img src="${nt(u||$?"celebrate":"encourage")}" alt=""></div>
      ${Bn(n,a)}<div class="rk3" style="grid-template-columns:1fr 1fr"><div><b>${W(o)} ${st(o?.change)}</b><span>בעונה</span></div><div><b>${o?.monthPos!=null?W({pos:o.monthPos,shared:o.monthShared}):"-"}</b><span>${y}</span></div></div></div>
      <div class="card"><div class="h2">שאלה אחרי שאלה</div><p class="qhint">לוחצים על שאלה להסבר קצר</p>${f}</div>
      <div class="two"><button class="btn ghost" data-a="q:share:${c(t)}">שיתוף התוצאה</button><button class="btn ghost" data-a="q:table">לטבלאות</button></div><p class="note">בשיתוף: ניקוד ומקום. בלי התשובות.</p>`),(u||$)&&Yn()};let tn=(t,e)=>`<div class="trq ${e?"me":""}"><i class="rk ${t.pos<=3?"g":""}" style="font-style:normal">${W(t)}</i><span><bdi>${c(t.nickname||"אוהד")}</bdi>${e?" (אני)":""}</span><b>${t.total}</b></div>`,te=(t,e,n)=>{let i=(t||[]).slice(0,100),a=i.some(o=>o.uid===J);return i.length?i.map(o=>tn(o,o.uid===J)).join("")+(!a&&e?.pos?`<div class="dots">⋯</div>${tn({...e,nickname:d.profile?.nickname},!0)}`:""):`<div class="card"><p class="empty">${n}</p></div>`};I.table=async({t="round",c:e}={})=>{let n=d.me,i=n?.month||_(L()).slice(0,7),a=n?.matchId||d.quizzes.filter(l=>l.status==="published").pop()?.matchId,o=`<div class="tabs2 four">${[["round","מחזור"],["month",St(i)],["season","עונה"],["contests","תחרויות"]].map(([l,f])=>`<button class="${t===l?"on":""}" data-a="q:tab:${l}">${f}</button>`).join("")}</div>`;P(`${o}<p class="empty" style="text-align:center;margin-top:20px">טוען...</p>`);let r="";if(t==="round"){let[l,f]=a?await Promise.all([v.roundTable(a),v.result(a)]):[null,null],u=d.quizzes.find($=>$.matchId===a);r=`${l&&u?`<p class="lbl" style="margin-bottom:8px">החידון מול ${c(u.opponent)} · ${l.n} משתתפים</p>`:""}${te(l?.top,f&&{pos:f.roundPos,shared:f.roundShared,total:f.points},"הטבלה של המחזור תופיע אחרי פרסום החידון.")}`}else if(t==="month"){let l=await v.monthTable(et,i);r=`${te(l?.top,n?.month===i&&{pos:n.monthPos,shared:n.monthShared,total:n.monthTotal},"הטבלה החודשית תתמלא אחרי החידון הראשון בחודש.")}<p class="note">טבלה חודשית קבועה. כל חודש מתחיל מאפס.</p>`}else if(t==="season"){let l=await v.seasonTable(et);r=wn()+te(l?.top,n,"הטבלה תתמלא אחרי החידון הראשון.")}else{let l=d.contests;if(!l.length)r='<div class="card"><p class="empty">כרגע אין תחרות. כשתיפתח תחרות, התאריכים והתנאים יתפרסמו כאן מראש.</p></div>';else{let f=l.find(y=>y.id===e)||l.find(y=>y.from<=_(L())&&y.to>=_(L()))||l[l.length-1],u=await v.contestTable(f.id),$=(n?.contests||[]).find(y=>y.id===f.id);r=l.map(y=>`<button class="ctl ${y.id===f.id?"on":""}" data-a="q:ct:${c(y.id)}"><b>${c(y.name)}</b><span>${Qt(y)}</span>${y.prize?`<em>תחרות עם פרסים · ${c(y.prize)}</em>`:""}</button>`).join("")+`<div class="h2" style="margin:14px 0 8px">${c(f.name)}</div>${te(u?.top,$,f.from>_(L())?`התחרות מתחילה ב-${Ht(f.from)}.`:"הטבלה תתמלא אחרי החידון הראשון בתחרות.")}`}}D()?.id==="table"&&P(`${o}${r}<p class="note">100 המובילים. השורה שלך מסומנת, ואם אינך ביניהם - היא למטה. בשוויון: יותר חידונים מושלמים (10 מתוך 10), ואז זמן כולל קצר יותר בתשובות הנכונות. אין הגרלה.</p>`)},I.contests=()=>E("table",{t:"contests"},!0),I.mine=async()=>{P('<p class="empty" style="text-align:center;margin-top:30px">טוען...</p>');let t=d.pub=(await v.published(et)).slice(0,12),e=await Promise.all(t.map(n=>v.result(n.matchId)));D()?.id==="mine"&&P(t.length?t.map((n,i)=>`<button class="trq" style="width:100%" data-a="q:res:${c(n.matchId)}"><span>מול ${c(n.opponent)} · ${V(n.kickoff)}</span><b>${e[i]?`${e[i].points}/${10}`:"-"}</b></button>`).join("")+'<p class="note">אין משחק חוזר על חידון שעבר. אפשר לראות את התשובות וההסברים אחרי הפרסום.</p>':'<div class="card"><p class="empty">עוד לא פורסם חידון.</p></div>')};let we=t=>c(t).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").split(/\r?\n\s*\r?\n/).map(e=>e.trim()).filter(e=>e&&e!=="---"&&!e.startsWith("&gt;")).map(e=>e.startsWith("## ")?`<h2>${e.slice(3)}</h2>`:e.startsWith("# ")?`<h1>${e.slice(2)}</h1>`:e.startsWith("- ")?`<ul>${e.split(`
`).map(n=>`<li>${n.replace(/^- /,"")}</li>`).join("")}</ul>`:`<p>${e}</p>`).join("");function Fn(t){let e=Lt(w)?w:C,n={how:`<b style="font-size:18px">איך זה עובד</b>${A?'<p class="empty" style="margin:4px 0 0">Yellow League היא ליגה אחת: הרשמה אחת, ו-2 אתגרים לפני כל משחק של מכבי.</p>':""}<div class="hw">${[A&&[G.ball,"","<b>הניחוש הצהוב:</b> 8 ניחושים על המשחק. אפשר לשנות עד שריקת הפתיחה."],[G.wreath,"q",`<b>חידון המכביסטים:</b> 5 שאלות, שעון לכל שאלה. ${k().q?.lockAt?Q(k().q.lockAt)+".":"נסגר לפני המשחק."}`],[H.check,"n",A?"לכל משחק ניקוד וטבלה משלו.":"טבלה למחזור, לחודש ולעונה."],[H.cal,"n","התוצאות מתפרסמות אחרי המשחק."]].filter(Boolean).map(([o,r,l])=>`<div><span class="li ${r}">${o}</span><p>${l}</p></div>`).join("")}</div>`,terms:`${A?'<b style="font-size:18px">התקנון של Yellow League</b><p class="empty" style="margin:4px 0 8px">ליגה אחת ותקנון אחד. בליגה 2 אתגרים, ולכל אחד כללים משלו.</p>':""}<div class="terms" id="terms"><p class="load">טוען את התקנון...</p></div>`}[t],i=document.createElement("div");i.innerHTML=`<div class="ov on vis" style="z-index:5300;display:flex;opacity:1"><div class="sheet" style="transform:none" role="dialog" aria-modal="true"><div class="grab"></div>${n}<button class="btn" data-x="1" style="margin-top:14px">סגירה</button></div></div>`,e.r.querySelector(".w").append(i),i.addEventListener("click",o=>{(o.target.closest("[data-x]")||o.target.classList.contains("ov"))&&i.remove()});let a=o=>fetch(o).then(r=>r.ok?r.text():Promise.reject(r.status));t==="terms"&&(A?Promise.all([a(gt+"terms.md?v=880"),a(rt)]).then(([o,r])=>`<h3>אתגר 1 – הניחוש הצהוב</h3>${we(o)}<h3>אתגר 2 – חידון המכביסטים</h3>${we(r)}`):a(rt).then(we)).then(o=>{let r=i.querySelector("#terms");r&&(r.innerHTML=o)}).catch(()=>{let o=i.querySelector("#terms");o&&(o.innerHTML="<p>התקנון לא נטען. אפשר לנסות שוב.</p>")})}let en;function K(t,e=2200){let i=(Lt(w)?w:Lt(C)?C:w).$("#toast");i.textContent=t,i.classList.add("on"),clearTimeout(en),en=setTimeout(()=>i.classList.remove("on"),e)}function Yn(){if(Re())return;let t=document.createElement("div");t.className="conf",t.style.zIndex=5200,t.innerHTML=Array.from({length:40},(e,n)=>`<i style="left:${Math.random()*100}%;background:${["#FFD400","#0A2A66","#1E4FB8","#fff"][n%4]};animation-delay:${Math.random()*.4}s"></i>`).join(""),w.r.querySelector(".w").append(t),setTimeout(()=>t.remove(),1800)}async function Hn(t){let e=d.res[t],n=d.quizzes.find(a=>a.matchId===t);if(!e)return;let i=`${e.points}/${10} בחידון המכביסטים של Yellow League${n?`, החידון מול ${n.opponent}`:""}. מקום ${e.roundPos}${e.roundShared?" (בשוויון)":""} במחזור מתוך ${e.roundN}.`;try{navigator.share?await navigator.share({text:i}):(await navigator.clipboard.writeText(i),K("הועתק"))}catch(a){a.name!=="AbortError"&&K(i,4e3)}}async function nn(t){if(!A)return;let e=k();s&&Ke(),s=null;let n=T.findIndex(i=>i.l==="hub");if(await ge(n>=0?n+1:0),n<0&&(T=[],Z()),t==="predict")return A.go("predict");if(t==="join")return A.go("join");if(t==="league")return A.go("league");if(t==="names")return A.go("names");if(t==="leagues")return A.go("league",{lg:1});if(t==="reveal")return A.go("reveal",{id:e.m?.id})}let X={},Qn={q:"איך היה החידון?",p:"איך היה הניחוש?"},Rn=["","לא אהבתי","לא משהו","בסדר","טוב","מעולה"],Wn='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.2l-5.9 3.2 1.3-6.5L2.5 9.4l6.6-.8z"/></svg>';function an(t){!t||t in d.fb||(d.fb[t]=null,v.fbState(t).then(e=>{d.fb[t]=e,ee()}).catch(()=>{delete d.fb[t]}))}function on(t,e){let n=d.fb[e];if(!n)return"";let i=n[t],a=t+e,o=X[a]||(X[a]={s:0,t:"",edit:!1});if(t==="p"&&!n.pOffer&&!i)return"";if(i&&!o.edit)return`<div class="card fbk"><div class="fbt"><i>✓</i><div><b>תודה! המשוב התקבל</b><span>נתת <span class="fbm" aria-label="${i.stars} מתוך 5">${"★".repeat(i.stars)}<u>${"★".repeat(5-i.stars)}</u></span> · <button data-a="fbk:edit:${t}:${e}">לשנות</button></span></div></div></div>`;let r=o.s;return`<div class="card fbk"><div class="h2">${Qn[t]}</div><p class="fbs">לא חובה ולא משפיע על הניקוד. עוזר לנו לשפר.</p><div class="fbst" role="radiogroup" aria-label="דירוג">${[1,2,3,4,5].map(l=>`<button data-a="fbk:star:${t}:${e}:${l}" role="radio" aria-checked="${l===r}" aria-label="${l} מתוך 5" class="${l<=r?"on":""}">${Wn}</button>`).join("")}</div><div class="fbl">${r?Rn[r]:""}</div>${r?`<textarea id="fbt" maxlength="500" rows="2" placeholder="מה אהבתם? מה הייתם משנים?">${c(o.t)}</textarea><div class="fbc">${o.t.length}/500</div><button class="btn" data-a="fbk:send:${t}:${e}" style="margin-top:8px">שליחת המשוב</button>`:""}<div class="err" id="fbe"></div></div>`}let sn=(t,e)=>(an(e),`<div data-fbx="${t+e}" data-g="${t}" data-mid="${c(e)}">${on(t,e)}</div>`);function ee(){for(let t of[w,C])t.r.querySelectorAll("[data-fbx]").forEach(e=>{e.innerHTML=on(e.dataset.g,e.dataset.mid)})}async function Jn(t,e,n,i){let a=e+n,o=X[a]||(X[a]={s:0,t:"",edit:!1}),r=d.fb[n];if(t==="star"){o.s=+i,ee();return}if(t==="edit"){Object.assign(o,{edit:!0,s:r?.[e]?.stars||0,t:r?.[e]?.text||""}),ee();return}if(t!=="send"||!o.s)return;let l=w.r.querySelector(`[data-fbx="${a}"]`),f=l?.querySelector("#fbe");try{let u=await v.feedback({game:e,matchId:n,stars:o.s,text:o.t});d.fb[n]={...d.fb[n]||{},[e]:{stars:u.stars,text:u.text}},o.edit=!1,ee()}catch(u){f&&(f.textContent=u?.code==="closed"||u?.code==="not_done"||u?.code==="bad_value"?u.message:"השליחה לא הצליחה. אפשר לנסות שוב")}}let rn={fbk:(t,e,n,i)=>Jn(t,e,n,i),hub:()=>Gt(),fb:()=>{location.href="/profile.html?new=1&ref=yl"},back:()=>history.back(),exit:()=>{s&&D()?.id==="q"||ge(0)},"q:retry":()=>Z(),"q:join":()=>{let t=k().p;return!d.profile&&A&&t&&!t.joined&&z.approved!==!1?nn("join"):E(d.profile?"home":"join")},"q:home":()=>E("home"),"q:ready":()=>E(d.profile?"ready":"join"),"q:resume":()=>{let t=k();return s=null,E("q"),Pt(t.m?.id)},"q:start":()=>Pn(),"q:results":()=>E("results",{mid:k().m?.id}),"q:res":t=>E("results",{mid:t}),"q:table":()=>E("table",{t:"round"}),"q:mine":()=>E("mine"),"q:contests":()=>E("table",{t:"contests"}),"q:season":()=>E("table",{t:"season"}),"q:tab":t=>{D().p={t},Z()},"q:ct":t=>{D().p={t:"contests",c:t},Z()},"q:share":t=>Hn(t),"q:jok":()=>{Et(),j.ok=!j.ok,I[["next","both"].includes(D()?.id)?D().id:"join"]()},"q:jpar":()=>{Et(),j.parent=!j.parent,I[["next","both"].includes(D()?.id)?D().id:"join"]()},"q:quick":()=>(j.nick=Ut(),me()),"q:dojoin":()=>me(),"q:go":()=>Cn(),"q:confirm":()=>{if(s&&Ct(s.q,s.val))return Ue(!0)},sheet:t=>Fn(t),zoom:()=>{let t=document.createElement("div");t.className="ov on",t.style.cssText="z-index:5400;display:grid;place-items:center;padding:20px;opacity:1",t.innerHTML=`<div class="zoomimg">${zt(s?.q.image,s?.mid)}</div>`,w.r.querySelector(".w").append(t),t.addEventListener("click",()=>t.remove())},v:t=>{!s||s.busy||(s.val=Number(t),w.r.querySelectorAll('.opt[data-a^="v:"]').forEach(e=>{let n=e.dataset.a===`v:${s.val}`;e.classList.toggle("on",n),e.setAttribute("aria-pressed",n)}),Xt(!0))},sc:(t,e)=>{if(!s||s.busy)return;t=+t,e=+e;let n=Array.isArray(s.val)?[...s.val]:["-","-"],i=n[t]==="-"?e>0?-1:0:n[t];n[t]=Math.max(0,Math.min(15,i+e)),n[1-t]==="-"&&(n[1-t]=0),s.val=n,I.q(),Xt(!0)},or:t=>{if(!s||s.busy)return;let e=[...s.val||[]],n=e.indexOf(t);n>=0?e.splice(n):e.push(t),s.val=e,I.q(),Xt(!0)}};async function ln(t){let e=t.target.closest("[data-a]");if(!e||e.dataset.busy||e.disabled)return;let n=e.dataset.a;if(n.startsWith("p:"))return nn(n.slice(2));let[i,...a]=n.startsWith("q:")?(()=>{let f=n.split(":");return[`q:${f[1]}`,...f.slice(2)]})():n.split(":"),o=rn[i];if(!o)return;let r=o(...a);if(!r?.then)return;e.dataset.busy="1";let l=setTimeout(()=>{e.style.opacity=".5"},150);try{await r}catch(f){console.error("yl action",i,f),K("משהו השתבש. אפשר לנסות שוב",3e3)}finally{clearTimeout(l),delete e.dataset.busy,e.style.opacity=""}}Jt.r.addEventListener("click",ln),C.r.addEventListener("keydown",t=>{(t.key==="Enter"||t.key===" ")&&t.target.matches?.(".hd[data-a]")&&(t.preventDefault(),t.target.click())});function Vn(t){var n;let e=t.target.id;if(e==="fbt"){let i=t.target.closest("[data-fbx]");i&&((X[n=i.dataset.fbx]||(X[n]={})).t=t.target.value);let a=i?.querySelector(".fbc");a&&(a.textContent=`${t.target.value.length}/500`)}if(e==="qn"&&Et(),e==="qbd"){let i=t.target.value.replace(/\D/g,"").slice(0,8);t.target.value=[i.slice(0,2),i.slice(2,4),i.slice(4)].filter(Boolean).join("/"),Et(),w.$("#qage").innerHTML=Zt();let a=w.$("#err");a&&(a.style.display="none")}if(e==="qin"&&s){if(s.q.type==="year"){let i=t.target.value.replace(/\D/g,"").slice(0,4);t.target.value=i,s.val=i?Number(i):null}else s.val=t.target.value;Xt(!1)}}function Gn(t){t.key==="Enter"&&(t.target.id==="qin"&&(t.preventDefault(),rn["q:confirm"]()),(t.target.id==="qn"||t.target.id==="qbd")&&(t.preventDefault(),me()))}let pn=()=>{if(document.hidden){s?.dirty&&it();return}if(s&&D()?.id==="q"){Pt();return}Date.now()-re>6e4&&p().then(()=>{Y(),D()?.id==="home"&&Z()}).catch(()=>{})},ne=()=>{s&&D()?.id==="q"&&navigator.onLine!==!1&&(Pt(),s?.dirty&&it()),Y()};document.addEventListener("visibilitychange",pn),window.addEventListener("online",ne),window.addEventListener("offline",ne);let Un=setInterval(()=>{document.hidden||Y()},3e4),$e=Promise.all([p(),Ft]).then(()=>(Y(),null)).catch(t=>(console.error("yl load",t),t));return{ready:$e,redraw:()=>Y(),afterPred:()=>{let t=k(),e=t.m&&d.fb[t.m.id];return t.m&&t.p?.joined&&(ce(t)||e&&e.pOffer&&!e.p)?()=>E("next"):null},quizApi:{joined:()=>!!d.profile||!!d.off,termsUrl:rt,openJoin:()=>E(d.profile?"home":"join"),join:async t=>{await v.join(t),d.profile=await v.profile().catch(()=>d.profile)||{nickname:t.nickname},p().then(Y).catch(()=>{})},joinLeague:async t=>{await v.joinLeague(t),d.profile=await v.profile().catch(()=>d.profile)||{nickname:t.nickname},p().then(Y).catch(()=>{})}},act:async(t,e=0)=>{await $e;let n=t[0]==="hub",i=n?t.slice(1):t;if(n&&(C.$("#scr").style.animation="none",Gt(),C.$(".app").scrollTop=e),!i[0])return;let a=[...(n?C:Jt).r.querySelectorAll("[data-a]")].find(o=>o.dataset.a===i[0]);a?a.click():n||Gt()},hubShot:()=>{try{return Be().h}catch{return""}},open:async()=>{await $e,Gt()},refresh:async()=>{await p(),Y()},destroy(){ut=!0,U(),yt(),clearInterval(Un),window.removeEventListener("popstate",_e),document.removeEventListener("visibilitychange",pn),window.removeEventListener("online",ne),window.removeEventListener("offline",ne),Jt.h.remove(),C.h.remove(),w.h.remove(),document.documentElement.style.overflow=""}}}export{gi as mountYellowLeague};
