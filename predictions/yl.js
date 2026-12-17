// נבנה מ-predictions/src/client/yellow-league.mjs (node predictions/build.mjs) - לא לערוך כאן
var rn=`*{box-sizing:border-box;min-width:0;margin:0;padding:0}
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
`;var ln=`.ylround{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;margin:14px 2px 2px}.ylround b{flex:0 1 auto;font-size:14px;color:var(--ink)}.ylround span{display:inline-flex;align-items:center;gap:6px;min-height:30px;padding:3px 12px;border-radius:99px;background:#fff;border:1.5px dashed var(--ink3);color:var(--ink2);font-weight:700;font-size:13px}.ylround span i{width:12px;height:12px;border-radius:50%;border:1.5px solid var(--ink3)}.ylround span svg{width:14px;height:14px}.ylround span.on{border:1.5px solid var(--ink);background:var(--ink);color:#fff}.ylround:not(.sm) span.on svg path{stroke:#fff}.ylround.sm{position:relative;z-index:1;margin:8px 0 4px}.ylround.sm b{font-size:13px;color:inherit}.ylround.sm span{min-height:26px;font-size:12px;padding:2px 10px;background:rgba(255,255,255,.08);color:#fff;border-color:rgba(255,255,255,.55)}.ylround.sm span i{border-color:#fff}.ylround.sm span.on{background:var(--y);color:var(--ink);border:1.5px solid var(--y)}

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
.lr.slim{padding:6px 8px}.lr.slim.first{padding:4px 6px}.lr.slim .li{width:30px;height:30px;border-radius:10px}.lr.slim .li img,.lr.slim .li svg{width:20px;height:20px}.lr.slim>b{flex:1;min-width:0;font-size:14px;font-weight:800;line-height:1.25}.lr.slim .go{min-height:36px;padding:0 10px}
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
`;var pn="quiz-v1";function dn(x,u,E,{api:W,now:q=()=>Date.now()}={}){let A=d=>d==null?null:typeof d=="string"?Date.parse(d):d.toMillis?d.toMillis():+d,Yt=d=>/permission|PERMISSION_DENIED/i.test(String(d&&(d.code||d.message))),C=async(...d)=>{try{let c=await x.getDoc(x.doc(u,...d));return c.exists()?{id:c.id,...c.data()}:null}catch(c){if(Yt(c))return null;throw c}},ft=async d=>{try{return(await x.getDocs(d)).docs.map(c=>({id:c.id,...c.data()}))}catch(c){if(Yt(c))return[];throw c}},lt=(d,c=null)=>{try{return typeof d=="string"?JSON.parse(d):d??c}catch{return c}},Ht=0,xt=()=>q()+Ht,Rt=d=>{if(d?.serverNow){let c=Date.parse(d.serverNow)-q();isNaN(c)||(Ht=c)}return d},h=()=>C("settings","quiz"),$=async()=>!!await C("predTesters",E),nt=()=>C("quizProfiles",E),ie=async()=>(await C("gameProfiles",E))?.nickname||null,qt=d=>C("predMatches",d);async function ae(d,c=21){let M=x.query(x.collection(u,"quizzes"),x.where("kickoff",">=",new Date(q()-c*864e5)));return(await ft(M)).filter(Y=>Y.seasonId===d).sort((Y,re)=>A(Y.lockAt)-A(re.lockAt))}async function ut(d){let c=x.query(x.collection(u,"quizzes"),x.where("seasonId","==",d),x.where("status","==","published"));return(await ft(c)).sort((M,Y)=>A(Y.lockAt)-A(M.lockAt))}let it=async d=>(await ft(x.query(x.collection(u,"quizContests"),x.where("seasonId","==",d)))).sort((c,M)=>c.from<M.from?-1:1),G=d=>C("quizMe",`${d}_${E}`);async function p(d){let c=await C("quizResults",`${d}_${E}`);return c&&{...c,rows:lt(c.rows,[])}}async function zt(d){let c=await C("quizReveal",d);return c?lt(c.questions,null):null}async function At(d){let c=await C("quizCrowd",d);return c?{...c,pct:lt(c.pct,{})}:null}let jt=d=>C("quizRoundTables",d),pt=d=>C("quizStandings",d),I=(d,c)=>C("quizStandings",`${d}_${c}`),St=d=>C("quizContestTables",d);async function H(d){await x.updateDoc(x.doc(u,"members",E),{birthDate:d})}let S=async d=>Rt(await W(d)),J=d=>S({action:"state",...d?{matchId:d}:{}}),_=({nickname:d,parentOk:c})=>S({action:"join",nickname:d,terms:pn,parentOk:c===!0}),Dt=({nickname:d,pushOptIn:c,parentOk:M})=>S({action:"joinLeague",nickname:d,terms:pn,pushOptIn:c===!0,parentOk:M===!0}),dt=d=>S({action:"start",matchId:d}),Qt=d=>S({action:"resume",matchId:d}),V=d=>S({action:"go",matchId:d}),mt=0;return{ms:A,serverNow:xt,sync:Rt,nextSeq:(d=0)=>mt=Math.max(mt+1,Math.floor(xt()),d+1),settings:h,isTester:$,profile:nt,gameNick:ie,match:qt,near:ae,published:ut,contests:it,me:G,result:p,reveal:zt,crowd:At,roundTable:jt,seasonTable:pt,monthTable:I,contestTable:St,saveBirthDate:H,state:J,join:_,joinLeague:Dt,start:dt,resume:Qt,go:V,select:(d,c,M,Y)=>S({action:"select",matchId:d,qid:c,value:M,seq:Y}),next:(d,c,M,Y)=>S({action:"next",matchId:d,qid:c,...M!==void 0?{value:M,seq:Y}:{}}),feedback:({game:d,matchId:c,stars:M,text:Y})=>S({action:"feedback",game:d,matchId:c,stars:M,text:Y}),fbState:d=>S({action:"fbState",matchId:d})}}function Bt(x,u){if(u==null)return!1;switch(x.type){case"mc":case"image":return Number.isInteger(u);case"year":return Number.isInteger(u)&&u>=x.range[0]&&u<=x.range[1];case"score":return Array.isArray(u)&&u.length===2&&u.every(E=>Number.isInteger(E)&&E>=0&&E<=15);case"typed":case"hints":return typeof u=="string"&&u.trim().length>0&&u.length<=60;case"order":return Array.isArray(u)&&u.length===x.items.length;default:return!1}}var gt=x=>String(x??"").replace(/[&<>"']/g,u=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[u]);function cn(x,u){if(u==null||u==="")return null;switch(x.type){case"mc":case"image":return gt(x.options[u]);case"score":return`<bdi dir="ltr">${u[0]}:${u[1]}</bdi>`;case"order":return u.map((E,W)=>`${W+1}. ${gt(x.items.find(q=>q.id===E)?.t)}`).join(" · ");default:return gt(u)}}function gn(x){switch(x.type){case"mc":case"image":return gt(x.options[x.answer]);case"score":return`<bdi dir="ltr">${x.answer[0]}:${x.answer[1]}</bdi>`;case"order":return x.items.map((u,E)=>`${E+1}. ${gt(u.t)}`).join(" · ");case"typed":case"hints":return gt(x.accept[0]);default:return gt(x.answer)}}var Gn=["זונה","שרמוטה","כוס","מניאק","בן זונה","fuck","shit","nazi","נאצי","admin","מנהל","yellowzone","הבית הצהוב"];function fn(x){return String(x||"").trim().toLowerCase().replace(/[ךםןףץ]/g,u=>({ך:"כ",ם:"מ",ן:"נ",ף:"פ",ץ:"צ"})[u]).replace(/[^0-9a-zא-ת _]/g,"").replace(/[\s_]+/g,"_").replace(/^_|_$/g,"")}function xn(x){let u=String(x||"").trim(),E=fn(u);if(u.length<2)return"לפחות 2 תווים";if(u.length>20)return"עד 20 תווים";if(E.length<2)return"צריך לפחות 2 אותיות או ספרות";if(/[^0-9A-Za-zא-ת _.\-'"]/.test(u))return"רק אותיות, ספרות, רווח, נקודה, מקף";let W=E.replace(/_/g,"");return Gn.some(q=>W.includes(fn(q).replace(/_/g,"")))?"השם הזה לא אפשרי":null}var un="Asia/Jerusalem",f=x=>String(x??"").replace(/[&<>"']/g,u=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[u]),Ft=x=>x==null?"-":String(Math.round(x)/10),Q=x=>x?.pos==null?"-":`<bdi dir="ltr" style="white-space:nowrap">${x.shared?"=":""}${x.pos}</bdi>`,rt=x=>x>0?`<em class="up" style="font-style:normal">▲${x}</em>`:x<0?`<em class="dn" style="font-style:normal">▼${-x}</em>`:"",$t=(x,u='stroke-width="2.2"')=>`<svg viewBox="0 0 24 24" fill="none" stroke="#0A2A66" ${u} aria-hidden="true">${x}</svg>`,F={lock:'<svg viewBox="0 0 24 24" fill="#0A2A66" aria-hidden="true"><rect x="4" y="10" width="16" height="12" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="#0A2A66" stroke-width="2.4"/></svg>',check:$t('<path d="m5 12 5 5 9-10"/>','stroke-width="3"'),people:$t('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16.5 14.2c2.9.2 5 2.2 5 5"/>'),cal:$t('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>'),pin:'<svg viewBox="0 0 24 24" fill="none" stroke="#FFD400" stroke-width="2.4" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',home:$t('<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/>'),info:$t('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>'),off:$t('<path d="M2 9a15 15 0 0 1 20 0M5 13a10 10 0 0 1 14 0M9 17a4 4 0 0 1 6 0"/><path d="M3 3l18 18"/>')},ne='<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M12 6h16v8a8 8 0 0 1-16 0z" fill="#fff" stroke="#0A2A66" stroke-width="2"/><path d="M12 9H7a5 5 0 0 0 5 7M28 9h5a5 5 0 0 1-5 7" fill="none" stroke="#0A2A66" stroke-width="2"/><path d="M20 22v6M14 34h12l-2-6h-8z" fill="#0A2A66"/></svg>',mn=(x,u)=>`<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M32 10 44 6q6 8 12 0l12 4 22 16-10 16-10-6v56H30V36l-10 6L10 26z" fill="${x}" stroke="#0A2A66" stroke-width="3" stroke-linejoin="round"/><text x="50" y="50" dominant-baseline="central" text-anchor="middle" font-size="36" font-weight="900" fill="${x==="#FFD400"?"#0A2A66":"#fff"}" font-family="Rubik,Arial">${u}</text></svg>`,Zn={next:"הניחוש נשמר",home:"חידון המכביסטים",join:"הצטרפות לחידון המכביסטים",ready:"לפני החידון",q:"חידון המכביסטים",done:"החידון הושלם",results:"תוצאות החידון",table:"הטבלאות",mine:"החידונים שלי",contests:"תחרויות"},bn="אין חיבור. אפשר לנסות שוב";function ri({card:x,F:u,db:E,uid:W,member:q={},pred:A=null,api:Yt,settings:C,assets:ft="/predictions/",termsUrl:lt="/predictions/quiz-terms.md",now:Ht=()=>Date.now(),hosts:xt=[],waitFor:Rt=null}){let h=dn(u,E,W,{api:Yt,now:Ht}),$=h.ms,nt=C.seasonId,ie=(t,e)=>{let n=/^qimg:([0-9a-f]{16})$/.exec(t||"");return n?`/quiz/img?m=${encodeURIComponent(e)}&i=${n[1]}`:t||""},qt=(t,e,n="",a=!1)=>{let i=ie(t,e),o=i.startsWith("/");return`<img${n?` class="${n}"`:""} src="${f(o?(xt[0]||"")+i:i)}"${o?` data-qp="${f(i)}" data-qh="0"`:""} alt=""${a?' loading="lazy"':""}>`},ae=t=>{let e=t.target;if(e?.tagName!=="IMG"||!e.dataset.qp)return;let n=+e.dataset.qh+1;n<xt.length&&(e.dataset.qh=n,e.src=xt[n]+e.dataset.qp)},ut=t=>`${ft}${t}`,it=t=>ut(`bull-${t}.webp`),G={ball:`<img src="${ut("ball-yellow.webp")}" alt="">`,wreath:`<img src="${ut("wreath-navy.webp")}" alt="">`},p={ready:!1,profile:null,nick:null,quizzes:[],contests:[],me:null,att:{},res:{},pm:{},off:!1,fb:{}},zt=!1,At=t=>`yz_quiz_${W}_${t}`,jt=t=>{try{return JSON.parse(localStorage.getItem(At(t)))}catch{return null}},pt=(t,e)=>{try{e==null?localStorage.removeItem(At(t)):localStorage.setItem(At(t),JSON.stringify(e))}catch{}},I=()=>h.serverNow(),St=(t,e)=>new Intl.DateTimeFormat("he-IL",{timeZone:un,...e}).format(new Date($(t))),H=t=>St(t,{weekday:"long"}).replace("יום ",""),S=t=>St(t,{hour:"2-digit",minute:"2-digit",hour12:!1}),J=t=>St(t,{day:"numeric",month:"numeric"}),_=t=>new Intl.DateTimeFormat("en-CA",{timeZone:un}).format(new Date($(t))),Dt=t=>t?new Intl.DateTimeFormat("he-IL",{month:"long",timeZone:"UTC"}).format(new Date(t+"-15T12:00:00Z")):"",dt=t=>_(t)===_(I())?"היום":_(t)===_(I()+864e5)?"מחר":`ב${H(t)}`,Qt=t=>S($(t)-1)==="23:59",V=t=>{if(!Qt(t)){let n=$(t);return`אפשר לשחק עד ${_(n)===_(I())?"היום":`${H(n)} ${J(n)}`} ב-${S(n)}`}let e=$(t)-1;return _(e)===_(I())?"אפשר לשחק עד הלילה ב-23:59":`אפשר לשחק עד ${H(e)} ${J(e)} ב-23:59`},mt=t=>`<bdi dir="ltr">${t.split("-").reverse().slice(0,2).map(Number).join(".")}</bdi>`,Wt=t=>`${mt(t.from)} עד ${mt(t.to)}`,we=t=>p.quizzes.find(e=>e.matchId===t)||null,oe=null,se=0,Z=()=>oe||(oe=d().finally(()=>{oe=null}));async function d(){let[t,e,n,a]=await Promise.all([h.profile(),h.near(nt),h.contests(nt),h.gameNick().catch(()=>null)]);Object.assign(p,{profile:t,quizzes:e,contests:n,nick:a});let i=I(),o=e.filter(l=>["open","locked","published","cancelled","approved"].includes(l.status)&&$(l.lockAt)>i-4*864e5),r=await Promise.all(o.filter(l=>!(l.matchId in p.pm)).map(async l=>[l.matchId,await h.match(l.matchId).catch(()=>null)]));for(let[l,g]of r)p.pm[l]=g;t&&(p.me=await h.me(nt),await Promise.all(o.map(async l=>{if(l.status==="published"){(!(l.matchId in p.res)||!p.res[l.matchId])&&(p.res[l.matchId]=await h.result(l.matchId)||null);return}if(["open","locked"].includes(l.status)){if(jt("done_"+l.matchId)){p.att[l.matchId]={done:!0};return}try{let g=await h.state(l.matchId);p.att[l.matchId]=g.attempt||null,g.attempt?.done&&pt("done_"+l.matchId,1)}catch(g){g.code==="closed"?p.off=!0:p.att[l.matchId]=void 0}}}))),p.ready=!0,se=Date.now();try{let l=c().m;l&&(t||c().p?.joined)&&Xe(l.id)}catch{}zn()}function c(){let t=I(),e=A?.snap?.(),n=!!(e&&e.on&&e.ready),a=v=>v&&{...p.pm[v.id||v.matchId]||{},...v,id:v.id||v.matchId},i=null,o="pause";if(n){let{open:v,last:w,next:k}=e;w?.status==="published"&&!v&&t-$(w.publishedAt||w.kickoff)<24*36e5?(i=w,o="results"):v?(i=v,o="open"):w&&["open","locked","pending"].includes(w.status)?(i=w,o="locked"):k&&(i=k,o="soon")}if(o==="soon"||o==="pause"){let v=p.quizzes.find(b=>b.status==="open"&&$(b.lockAt)>t),w=p.quizzes.filter(b=>(["locked","published"].includes(b.status)||b.status==="open"&&$(b.lockAt)<=t)&&t-$(b.lockAt)<2*864e5).pop(),k=p.quizzes.find(b=>b.status==="approved"&&$(b.lockAt)>t),m=v||w||!i&&k;if(m&&(!i||m.matchId!==i.id||v)){let b=p.pm[m.matchId];i={...e?.next?.id===m.matchId?e.next:{},...a({matchId:m.matchId,opponent:m.opponent,kickoff:b?.kickoff||m.kickoff})},o=b?.status==="cancelled"?"cancelled":m.status==="published"&&t-$(m.publishedAt)<24*36e5?"results":v?o==="soon"?"soon":"quiz":m===k?"soon":"locked"}}i=a(i);let r=i&&we(i.id),l=null;n&&(l={joined:e.joined,me:e.me,P:e},i?o==="cancelled"||i.status==="cancelled"?l.state="cancelled":e.open?.id===i.id?(l.n=e.n,l.total=e.total,l.state=e.n>=e.total?"full":e.n?"partial":"none",l.lockAt=e.open.lockAt):e.last?.id===i.id?l.state=i.status==="void"?"void":i.status==="published"?e.score?"results":"missed":e.lastPred?"locked":"missed":l.state="soon":l.state="pause",l.score=e.last?.id===i?.id?e.score:null);let g={joined:!!p.profile,me:p.me,qz:r};if(!i)g.state="pause";else if(!r||r.status==="skipped"||r.status==="draft")g.state=o==="soon"&&!r?"soon":"none";else if(r.status==="approved")g.state="soon";else if(r.status==="cancelled")g.state="cancelled";else if(r.status==="published")g.res=p.res[i.id],g.state=g.res?"results":"missed";else{let v=p.att[i.id],w=r.status==="open"&&t<$(r.lockAt);g.a=v,g.lockAt=r.lockAt,g.state=w?v?v.done?"done":"going":"todo":v?"done":"missed"}return g.joined&&p.off&&(g.state="pause"),{t,m:i,cycle:o,p:l,q:g,result:o==="results"&&e?.last?.id===i?.id?e.lastRes?.result:null}}let M=()=>p.contests.find(t=>t.prize&&t.to>=_(I()))||null,Y=()=>{let t=C.seasonPrize;return t&&t.title&&t.text?t:null},re=()=>{let t=Y();return t?`<div class="prz">${ne}<div><b>${f(t.title)}</b><span>${f(t.text)}</span>${t.note?`<small>${f(t.note)}</small>`:""}</div></div>`:""},Kn=(t="")=>{let e=M();return e?`<div class="prz">${ne}<div><b>תחרות עם פרסים</b><span>${f(e.name)} · ${f(e.prize)}</span><small>${Wt(e)} · התנאים מתפרסמים לפני שהתחרות מתחילה</small>${t}</div></div>`:""},hn=()=>{let t=M(),e=Y();return!t&&!e?"":`<div class="przall"><div class="pah">${ne}<b>הפרסים</b></div>${t?`<button class="pr hi" data-a="q:contests"><b>${f(t.name)}</b><span>${f(t.prize)} · ${Wt(t)}</span></button>`:""}${e?`<button class="pr" data-a="q:season"><b>${f(e.title)}</b><span>${f(e.text)}</span>${e.note?`<small>${f(e.note)}</small>`:""}</button>`:""}${t?"<small>התנאים מתפרסמים לפני שהתחרות מתחילה</small>":""}</div>`},Tt=()=>{let t=M();if(!t)return"";let e=String(t.name||"").trim();return`<div class="prz sm">${ne}<div><b>פרס ${/^החודש/.test(e)?f(e):"החודש"} בחידון המכביסטים</b><span>${f(t.prize)}</span></div></div>`},Jt="8 ניחושים על המשחק הקרוב: תוצאה, כובשים ועוד. טבלה וליגות חברים.",Lt="5 שאלות על מכבי והיריבה לפני כל משחק. שעון לכל שאלה.",$e=t=>`מכבי <i>נגד</i> ${f(t.opponent)}`,qe=t=>`${H(t.kickoff)} ${J(t.kickoff)} · ${S(t.kickoff)} · ${F.pin}${f(t.home?"בלומפילד":t.stadium||"חוץ")}`,ze=t=>{let e=t.m,n=t.q.qz;return e?n?.movedTo?n.movedTo:e.movedFrom&&$(e.movedFrom)!==$(e.kickoff)?e.kickoff:null:null},Ae=t=>`<b class="pp">המשחק נדחה</b> עכשיו ב${H(t)} ${J(t)} · ${S(t)}`,le=(t,e,n)=>`<div class="trio"><div><b>${t[0]}</b><span>${t[1]}</span></div><div><b>${e[0]}</b><span>${e[1]}</span></div><div><b>${n[0]}</b><span>${n[1]}</span></div></div>`,bt=(t,e,n)=>`<div class="prow"><div class="pico">${t}</div><div class="ptxt"><b>${e}</b><span>${n}</span></div></div>`,vn=t=>{let{m:e,p:n,q:a}=t;if(!e||!n||!a.qz||!["open","quiz","soon"].includes(t.cycle))return null;let i=["none","partial","full"].includes(n.state),o=a.qz.status==="open"&&$(a.qz.lockAt)>t.t;if(!i&&!o)return null;let r=n.joined&&["full","locked"].includes(n.state),l=a.joined&&["done","results"].includes(a.state);return{pDone:r,qDone:l,n:(r?1:0)+(l?1:0)}},Et=(t,e)=>{let n=vn(t);if(!n)return"";let a=(i,o)=>`<span class="${i?"on":""}">${i?F.check:"<i></i>"}${i?o:"נשאר: "+o}</span>`;return`<div class="ylround ${e?"sm":""}">${n.n===2?"":`<b>השלמת ${n.n} מתוך 2 אתגרים</b>`}${a(n.pDone,"הניחוש")}${a(n.qDone,"החידון")}</div>`},yn=t=>!!t.p&&["none","partial"].includes(t.p.state)||!!t.p&&!t.p.joined&&["full","soon"].includes(t.p.state),pe=t=>t.q.joined?["todo","going"].includes(t.q.state):t.q.state!=="pause"&&!!t.q.qz&&["open","approved"].includes(t.q.qz.status)&&$(t.q.qz.lockAt)>t.t,je=(t,e)=>{let n=document.createElement("div"),a=n.attachShadow({mode:"open"});return a.innerHTML=`<style>${rn}${ln}</style><div class="w">${e}</div>`,a.addEventListener("error",ae,!0),t.append(n),{h:n,r:a,$:i=>a.querySelector(i)}},de=je(x,'<div class="ylwrap" id="card"></div>');function kn(t,e){let n=t.p,a=t.m,i=(o,r,l,g)=>`<div class="lr ${e?"first":""}"><div class="li">${G.ball}</div><div class="lt"><small class="gn p">הניחוש הצהוב</small><b>${r}</b>${l?`<span>${l}</span>`:""}</div>${g||""}</div>`;if(n.P.offline&&["none","partial","full"].includes(n.state))return i(0,"נשמר במכשיר, עוד לא נקלט","יישלח לבד כשהחיבור יחזור",'<button class="go gh" data-a="p:predict">לניחוש</button>');switch(n.state){case"none":return i(0,"עוד לא ניחשת",`ננעל ${dt(a.lockAt)} ב-${S(a.lockAt)}`,'<button class="go" data-a="p:predict">לנחש ›</button>');case"partial":return i(0,`מילאת ${n.n} מתוך ${n.total}`,"נשמר לבד. אפשר להמשיך",'<button class="go" data-a="p:predict">להמשיך ›</button>');case"full":return i(0,`ניחשת ${f(n.P.guess)}`,`אפשר לשנות עד ${_(a.lockAt)===_(t.t)?"":`${H(a.lockAt)} ${J(a.lockAt)} `}${S(a.lockAt)}`,'<button class="go gh" data-a="p:predict">לשנות</button>');case"locked":return i(0,`ננעל${n.P.lastGuess?` · ניחשת ${f(n.P.lastGuess)}`:""}`,"הניקוד אחרי המשחק");case"results":return i(0,`${Ft(n.score.total)} נקודות במשחק`,`מקום ${Q(n.me)} בעונה`,'<button class="go" data-a="p:reveal">לסיכום ›</button>');case"missed":return i(0,"הפעם לא ניחשת","במחזור הבא נחזור לנחש");case"void":return i(0,"המשחק לא נספר","אף אחד לא מקבל עליו נקודות");case"cancelled":return i(0,"המשחק בוטל","הניחושים למשחק הזה לא נספרים");case"soon":return i(0,"הניחושים ייפתחו בקרוב","");default:return i(0,"נתראה במחזור הבא","")}}function wn(t,e){let n=t.q,a=(i,o,r)=>`<div class="lr lq ${e?"first":""}"><div class="li q">${G.wreath}</div><div class="lt"><small class="gn q">חידון המכביסטים</small><b>${i}</b>${o?`<span>${o}</span>`:""}</div>${r||""}</div>`;switch(n.state){case"todo":return a("5 שאלות מחכות לך",V(n.lockAt).replace("אפשר לשחק ",""),'<button class="go" data-a="q:ready">לחידון ›</button>');case"going":return`<div class="lr lq slim ${e?"first":""}"><div class="li q">${G.wreath}</div><b>החידון של חידון המכביסטים באמצע</b><button class="go" data-a="q:resume">להמשיך ›</button></div>`;case"done":return t.m&&jt("qn_"+t.m.id)!=null?a("החידון הושלם","נגמר בזמן שיצאת",'<button class="go" data-a="q:resume">לסיכום ›</button>'):a("החידון הושלם",t.cycle==="cancelled"?"החידון נספר. התוצאות למחרת ב-10:00":"");case"results":return a(`${n.res.points}/${10} בחידון`,`מקום ${Q(n.me)} בעונה`,'<button class="go" data-a="q:results">לתוצאות ›</button>');case"missed":return a("החידון נסגר","נתראה בחידון הבא");case"soon":return a("החידון ייפתח בקרוב","");case"cancelled":return a("המשחק בוטל","אין חידון במחזור הזה");case"none":return a("אין חידון במחזור הזה","נתראה בחידון הבא");default:return a("נתראה בחידון הבא","")}}let Se=(t,e,n,a,i,o="")=>`<div class="ylinv"><div class="ih"><div class="li ${e}">${t}</div><div><small>חסר לך אתגר בליגה</small><b class="gn ${e||"p"}">${n}</b><span>${a}</span></div></div>${o}${q.approved===!1?"":`<button class="btn" data-a="${i}">להשלים את ההרשמה לליגה ›</button>`}</div>`,De=(t,e)=>t?.joined&&!e.joined&&e.state!=="pause"?Se(G.wreath,"q","חידון המכביסטים",Lt,"q:join",Tt()):e.joined&&t&&!t.joined&&["none","partial","full","soon","locked"].includes(t.state)?Se(G.ball,"","הניחוש הצהוב",Jt,"p:join"):"";function $n(){let t=c(),e=t.m,n=t.p,a=t.q,i=ze(t),o=b=>`<button class="ylh" data-a="hub"><div class="tag">Yellow<br>League</div><div class="ylm"><b>${e?$e(e):"אין משחק בימים הקרובים"}</b><small>${b??(e?qe(e):"Yellow League חוזרת יחד עם מכבי")}</small></div><span class="chev">‹</span></button>`;if(!n?.joined&&!a.joined)return`<div class="yl"><div class="ylnew sm"><div><div class="tag" style="display:inline-block">Yellow<br>League</div><h3>${n?"ליגה אחת, 2 אתגרים לפני כל משחק.":"כמה אתם מכירים את מכבי?"}</h3><p>${e?`<b>המשחק הבא:</b> נגד ${f(e.opponent)} · ${H(e.kickoff)} ${J(e.kickoff)} · ${S(e.kickoff)}`:"לפני כל משחק של מכבי"}</p></div><img src="${it("welcome")}" alt=""></div>
      <div class="two-lg st2">${n?`<div><b class="gn p">הניחוש הצהוב</b><span>${Jt}</span></div>`:""}<div><b class="gn q">חידון המכביסטים</b><span>${Lt}</span>${Tt()}</div></div>
      <button class="btn" data-a="hub">להצטרף ל-Yellow League ›</button></div>`;if(t.cycle==="results"){let b=t.result,N=n?.me,ot=a.me,wt=n?.state==="results"&&N?.change>0||a.state==="results"&&(ot?.change>0||a.res.points>=8),et=(Wn,Jn,Vn)=>`<div><b>${Wn}</b><span>${Jn} ${Vn||""}</span></div>`,Ct=n?.state==="results"?et(Ft(n.score.total),`ניחושים · <span style="white-space:nowrap">מקום ${Q(N)}</span>`,rt(N?.change)):n?.joined&&n.state==="missed"?et("-","לא ניחשת"):n?.joined&&n.state==="locked"?et("-","ניחושים - בקרוב"):"",Ot=a.state==="results"?et(`${a.res.points}/${10}`,`חידון · <span style="white-space:nowrap">מקום ${Q(ot)}</span>`,rt(ot?.change)):a.joined?et("-",a.state==="done"?"החידון - בקרוב":"לא השתתפת"):"",O=[n?.state==="results"&&'<button class="btn" data-a="p:reveal">סיכום הניחושים</button>',a.state==="results"&&`<button class="btn ${n?.state==="results"?"ghost":""}" data-a="q:results">תוצאות החידון</button>`].filter(Boolean);return`<div class="yl">${o(`${b?"תוצאה סופית":"התוצאות פורסמו"} · ${H(e.kickoff)} ${J(e.kickoff)}`)}<div class="ylres">${b?`<div class="score">${b.m}:${b.o}</div>`:""}<div class="two2">${Ct}${Ot}</div>${wt?`<img src="${it("celebrate")}" alt="">`:""}</div>${O.length?`<div class="ylcta" ${O.length===1?'style="grid-template-columns:1fr"':""}>${O.join("")}</div>`:""}${De(n,a)}</div>`}let r=n?.joined&&["none","partial"].includes(n.state),l=a.joined&&["todo","going"].includes(a.state),g=[n?.joined&&"p",a.joined&&"q"].filter(Boolean);r&&l?g=$(a.lockAt)<$(n.lockAt)?["q","p"]:["p","q"]:(l&&!r||a.state==="results")&&(g=g.sort(b=>b==="q"?-1:1));let v=g.map((b,N)=>b==="p"?kn(t,N===0&&(r||l)):wn(t,N===0&&(r||l))).join(""),w=t.cycle==="cancelled"?a.state==="done"||a.state==="todo"||a.state==="going"?"המשחק בוטל · החידון נשאר ונספר":"המשחק בוטל":i?Ae(i):null,k=De(n,a),m=k&&!(r||l);return`<div class="yl">${o(w)}${Et(t,!0)}${m?k:""}${v}${m?"":k}</div>`}function B(){if(zt||!p.ready)return;let t=de.$("#card"),e=$n();t.dataset.h!==e&&(t.dataset.h=e,t.innerHTML=e),j()?.l==="hub"&&It(R)&&fe(!0)}function Te(t,e){let n=je(document.body,`<div class="app" style="z-index:${e};display:none"><div class="top"><button class="ico back" data-a="back" aria-label="חזרה">›</button><h1 id="title">${t}</h1><button class="ico" data-a="exit" aria-label="מסך הבית">${F.home}</button></div><section class="scr" id="scr"></section></div><div class="toast" id="toast" role="status" style="z-index:5020"></div>`);return n.r.addEventListener("click",an),n.r.addEventListener("input",Hn),n.r.addEventListener("keydown",Rn),n}let R=Te("Yellow League",4990),y=Te("חידון המכביסטים",5001),It=t=>t.$(".app").style.display!=="none",ht=(t,e)=>{t.$(".app").style.display=e?"":"none"},Vt=Math.random().toString(36).slice(2),D=[],j=()=>D[D.length-1]||null;function Le(t,e){e&&D.length?(D[D.length-1]=t,history.replaceState({yl:D.length,run:Vt},"")):(D.push(t),history.pushState({yl:D.length,run:Vt},"")),K()}function K(){let t=j();if(!t){ht(R,!1),ht(y,!1),document.documentElement.style.overflow="",U(),vt(),B();return}if(document.documentElement.style.overflow="hidden",t.l==="hub"){ht(y,!1),ht(R,!0),U(),fe(),R.$(".app").scrollTop=0,An();return}ht(R,D.some(e=>e.l==="hub")),ht(y,!0),vt(),y.$("#title").textContent=Zn[t.id]||"חידון המכביסטים",y.$(".app").scrollTop=0,y.$(".top .back").style.visibility="",y.$('[data-a="exit"]').style.visibility="",t.id!=="q"&&U(),Promise.resolve(L[t.id](t.p||{})).catch(e=>{console.error("yl screen",t.id,e),P(`<div class="card">${bt(F.off,"לא הצלחנו לטעון","כדאי לבדוק את החיבור ולנסות שוב")}<button class="btn" data-a="q:retry">לנסות שוב</button></div>`)})}function Ee(t){let e=t.state;if(e?.run===Vt&&e.yl){if(j()?.id==="q"&&s?.q&&e.yl<D.length){history.pushState({yl:D.length,run:Vt},""),X("אין חזרה לשאלה שעברה. השעון ממשיך לרוץ",2600);return}e.yl<=D.length&&(D=D.slice(0,e.yl),K());return}e?.yzPred||D.length&&(s&&Ve(),D=[],K())}window.addEventListener("popstate",Ee);let ce=t=>new Promise(e=>{if(D.length<=t){e();return}let n=()=>{window.removeEventListener("popstate",n),setTimeout(e,0)};window.addEventListener("popstate",n),history.go(t-D.length)}),Ie=()=>{if(j()?.l==="hub")return K();let t=D.findIndex(e=>e.l==="hub");if(t>=0)return ce(t+1);Le({l:"hub"})},T=(t,e={},n)=>Le({l:"q",id:t,p:e},n),ge=null,vt=()=>{clearInterval(ge),ge=null};function qn(t){return t.q.state==="todo"||t.q.state==="going"?[$(t.q.lockAt),"עד סגירת החידון"]:t.p?.state&&["none","partial","full"].includes(t.p.state)?[$(t.p.lockAt),"עד נעילת הניחושים"]:null}function Me(t){let e=Math.max(0,t-I());return[[36e5,24,"שעות"],[6e4,60,"דק׳"],[1e3,60,"שנ׳"]].map(([a,i,o])=>`<div><b>${String(Math.floor(e/a)%i).padStart(2,"0")}</b><span>${o}</span></div>`).join("")}let Pe=t=>!!t&&t[0]-I()<864e5,_e="";function fe(t){let e=c(),n=e.m,a=e.p,i=e.q,o=qn(e),r=ze(e),l=e.cycle==="cancelled"?'<b class="pp">המשחק בוטל</b>':r&&e.cycle!=="results"?Ae(r):n?e.cycle==="results"&&e.result?`תוצאה סופית ${e.result.m}:${e.result.o}${n.competition?` · ${f(n.competition)}`:""}`:qe(n):"נתראה במחזור הבא",g=`<div class="yl ylb"><div class="ylbt"><span>${n?e.cycle==="results"?"המשחק האחרון":"המשחק הבא":""}</span><div class="tag">Yellow<br>League</div></div><b class="ylv">${n?$e(n):"אין משחק בימים הקרובים"}</b><div class="ylw">${l}</div>${Pe(o)?`<div class="ylcd" id="ylcd">${Me(o[0])}</div><div class="ylcap">${o[1]}</div>`:""}</div>`,v=e.cycle==="cancelled"&&i.qz&&["open","locked"].includes(i.qz.status)?`<div class="ylinfo">${F.info}<span><b>המשחק בוטל, אבל החידון נשאר ונספר.</b> ${i.state==="todo"||i.state==="going"?`${V(i.lockAt)}. `:""}התוצאות למחרת ב-10:00.</span></div>`:r&&e.cycle!=="results"?`<div class="ylinfo">${F.cal}<span><b>המשחק נדחה ל${H(r)} ${J(r)} ב-${S(r)}.</b>${a?" הניחושים נשמרו ואפשר לשנות אותם עד המועד החדש.":""}${i.qz?.movedTo&&i.lockAt?` החידון נשאר במועד המקורי: עד ${H($(i.lockAt)-1)} ${J($(i.lockAt)-1)} ב-23:59, ונספר כרגיל.`:""}</span></div>`:"",w="";if(a){let O={none:["עוד לא ניחשת",n&&a.lockAt?`ננעל ${dt(a.lockAt)} ב-${S(a.lockAt)}`:"","לנחש ›","p:predict"],partial:[`מילאת ${a.n} מתוך ${a.total}`,"נשמר לבד. אפשר להמשיך","להמשיך ›","p:predict"],full:[`ניחשת ${f(a.P.guess)}`,"אפשר לשנות עד שריקת הפתיחה","לשנות את הניחוש","p:predict",1],locked:["הניחושים ננעלו","הניקוד יופיע כשהתוצאה תאושר","מה הצהובים חשבו ›","p:reveal",1],cancelled:["המשחק בוטל","הניחושים למשחק הזה לא נספרים"],void:["המשחק לא נספר","אף אחד לא מקבל עליו נקודות"],missed:["הפעם לא ניחשת","קורה לכולם. המחזור הבא כבר בדרך"],results:[`${Ft(a.score?.total)} נקודות במשחק`,`מקום ${Q(a.me)} בעונה ${rt(a.me?.change)}`,"לסיכום המשחק ›","p:reveal"],soon:["הניחושים ייפתחו בקרוב",n?`מול ${f(n.opponent)}, ${H(n.kickoff)} ${S(n.kickoff)}`:""],pause:["אין משחק בימים הקרובים","חוזרים יחד עם מכבי"]}[a.state]||[];w=`<div class="lgc pc"><div class="hd"><div class="li">${G.ball}</div><div><b class="gn p lg">הניחוש הצהוב</b><span>8 ניחושים · עד 10 נקודות במשחק</span></div>${a.joined?'<button data-a="p:league">כניסה ›</button>':""}</div>
        ${a.joined?`<div class="st"><b>${O[0]}</b>${O[1]||""}</div>${O[2]?`<button class="btn ${O[4]?"ghost":""}" data-a="${O[3]}">${O[2]}</button>`:""}
        ${le([Q(a.me),`מקום ${rt(a.me?.change)}`],[Ft(a.me?.total),"נקודות בעונה"],[a.me?.last?Ft(a.me.last.total):"-","במשחק האחרון"])}`:`<div class="st">${Jt}${a.lockAt&&["none","partial","full"].includes(a.state)?`<br><b>ננעל ${dt(a.lockAt)} ב-${S(a.lockAt)}</b>`:""}</div>${i.joined?'<button class="btn" data-a="p:join">להשלים את ההרשמה לליגה ›</button>':""}`}</div>`}let k={todo:["5 שאלות מחכות לך",`${i.lockAt?V(i.lockAt):""} · שעון לכל שאלה · ניסיון אחד`,"לחידון ›","q:ready"],going:["החידון באמצע",i.a?.waiting?"השאלה הבאה מחכה לך":"השעון של השאלה ממשיך לרוץ","חזרה לחידון ›","q:resume"],done:["החידון הושלם",e.cycle==="cancelled"?"המשחק בוטל, החידון נספר. התוצאות למחרת ב-10:00":""],missed:["החידון נסגר","נתראה בחידון הבא"],results:[`${i.res?.points}/${10} בחידון`,`מקום ${Q(i.me)} בעונה ${rt(i.me?.change)}`,"לתוצאות החידון ›","q:results"],none:["אין חידון במחזור הזה","נתראה בחידון הבא"],cancelled:["המשחק בוטל","אין חידון במחזור הזה"],soon:["החידון ייפתח בקרוב",""],pause:["אין חידון בימים הקרובים",""]}[i.state]||[],m=`<div class="lgc qc"><div class="hd"><div class="li q">${G.wreath}</div><div><b class="gn q lg">חידון המכביסטים</b><span>5 שאלות · 10 נקודות</span></div>${i.joined?'<button data-a="q:home">כניסה ›</button>':""}</div>
      ${i.joined?`<div class="st"><b>${k[0]}</b>${k[1]||""}</div>${k[2]?`<button class="btn ink" data-a="${k[3]}">${k[2]}</button>`:""}
      ${le([Q(i.me),`מקום ${rt(i.me?.change)}`],[i.me?.total??"-","נקודות בעונה"],[i.me?.last?`${i.me.last.points}/${10}`:"-","בחידון האחרון"])}`:`<div class="st">${Lt}${i.lockAt&&i.qz?.status==="open"?`<br><b>${V(i.lockAt)}</b>`:""}</div>${Tt()}${q.approved===!1?'<button class="btn ink" disabled>להצטרף ›</button><p class="note">אפשר להצטרף מיד אחרי שהחשבון שלך יאושר</p>':a&&!a.joined?"":`<button class="btn ink" data-a="q:join">${a?.joined?"להשלים את ההרשמה לליגה ›":"להצטרף לחידון המכביסטים ›"}</button>`}`}</div>`,b=yn(e),N=pe(e),ot=O=>O?$(O):1/0,wt=a?b&&N?ot(i.lockAt||i.qz?.lockAt)<ot(a.lockAt)?[m,w]:[w,m]:N?[m,w]:b?[w,m]:i.joined&&!a.joined?[m,w]:[w,m]:[m,w],et=a&&!a.joined&&!i.joined?'<div class="ylsec">הרשמה אחת ל-Yellow League פותחת לך את שני האתגרים: הניחוש הצהוב וחידון המכביסטים. תקנון אחד, ולכל אתגר כללים משלו.</div>'+(q.approved===!1?"":'<button class="btn" data-a="p:join" style="margin:0 0 12px">להצטרף ל-Yellow League ›</button>'):Et(e)||(a&&!(a.joined&&i.joined)?'<div class="ylsec">ליגה אחת, 2 אתגרים לפני כל משחק</div>':""),Ct=a?`<div class="lgc fr"><div class="hd"><div class="li q">${F.people}</div><div><b class="lg">ליגה עם חברים</b><span>טבלה אחת לשני האתגרים: הניחוש + החידון</span></div></div><button class="btn ghost" data-a="${a.joined?"p:leagues":"p:join"}">${a.joined?"לליגות שלי – לפתוח או להצטרף ›":"להצטרף ולפתוח ליגה ›"}</button></div>`:"",Ot=`${g}${v}${et}${wt.join("")}${Ct}<div class="links"><button data-a="sheet:how">איך זה עובד</button><button data-a="sheet:terms">${A?"התקנון של Yellow League":"תקנון חידון המכביסטים"}</button></div><button class="fbk" data-a="fb">משהו לא עובד? יש לכם רעיון? כתבו לנו ›</button>`;(!t||Ot!==_e)&&(_e=Ot,R.$("#scr").innerHTML=Ot),vt(),o&&(ge=setInterval(()=>{let O=R.$("#ylcd");if(!It(R))return vt();if(!O){Pe(o)&&fe(!0);return}O.innerHTML=Me(o[0]),o[0]<=I()&&(Z().then(()=>{B()}).catch(()=>{}),vt())},1e3))}let L={},P=t=>{y.$("#scr").innerHTML=t},Ne=()=>c().m,Gt=()=>p.nick||A?.snap?.()?.profile?.nickname||null,Ce=()=>!!Gt()&&q.approved!==!1&&yt()!==null&&yt()>=13;L.next=()=>{let t=c(),e=t.m,n=t.p,a=t.q,i=`<div class="qend" style="padding-bottom:6px"><img src="${it("welcome")}" alt="" style="height:96px;width:auto"><h2>הניחוש נשמר!</h2><p>${n?.state==="full"?`ניחשת ${f(n.P.guess)} מול ${f(e.opponent)}. `:""}אפשר לשנות עד שריקת הפתיחה.</p></div>${Et(t)}`,o;a.joined&&!pe(t)?o="":a.joined&&a.state==="going"?o=`<div class="card nxt"><div class="h2">החידון לקראת המשחק נגד ${f(e.opponent)} באמצע</div><p class="empty">${a.a?.waiting?"השאלה הבאה מחכה לך.":"השעון של השאלה ממשיך לרוץ."}</p><button class="btn" data-a="q:resume" style="margin-top:10px">חזרה לחידון ›</button></div>`:a.joined?o=`<div class="card nxt"><small class="gn q">חידון המכביסטים</small><div class="h2" style="margin-top:4px">נשאר לך החידון לקראת המשחק נגד ${f(e.opponent)}</div><p class="empty">5 שאלות שעוד לא ענית עליהן. ${a.lockAt?V(a.lockAt)+".":""}</p><button class="btn" data-a="q:ready" style="margin-top:10px">לחידון ›</button></div>`:o=`<div class="card nxt"><small class="gn q">האתגר השני</small><div class="h2" style="margin-top:4px">עכשיו – חידון המכביסטים</div><p class="empty">${Lt}${a.lockAt&&a.qz?.status==="open"?` ${V(a.lockAt)}.`:""}</p>${Tt()}
      ${Ce()?`<p class="empty" style="margin-top:10px">נכנסים עם אותו שם: <b>${f(Gt())}</b></p><div id="qage">${Ut()}</div><div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><button class="ck ${z.ok?"on":""}" data-a="q:jok" role="checkbox" aria-checked="${z.ok}" style="width:auto"><i>${z.ok?"✓":""}</i><span>${A?"קראתי ואני מסכים לכללים של חידון המכביסטים":"קראתי ואני מסכים לתקנון חידון המכביסטים"}</span></button><button data-a="sheet:terms" style="text-decoration:underline;margin-top:12px;min-height:44px">לתקנון</button></div><div class="err" id="err"></div><button class="btn" data-a="q:quick" style="margin-top:6px">להצטרפות לחידון המכביסטים עכשיו ›</button>`:'<button class="btn" data-a="q:join" style="margin-top:10px">להצטרפות לחידון המכביסטים עכשיו ›</button>'}</div>`,P(`${i}${o}${en("p",e.id)}<button class="btn ghost" data-a="hub" style="margin-top:10px">${o?"אחר כך":"חזרה ל-Yellow League"}</button>`)};let xe=!1;function zn(){if(xe||p.profile||p.off)return;let t=null;try{t=JSON.parse(localStorage.getItem("yz_qpend_"+W))}catch{t=null}t?.nickname&&(xe=!0,h.join(t).then(async()=>{try{localStorage.removeItem("yz_qpend_"+W)}catch{}p.profile=await h.profile().catch(()=>null)||{nickname:t.nickname},zt||(await Z().catch(()=>{}),B())}).catch(()=>{}).finally(()=>{xe=!1}))}function An(){p.nudged||!p.ready||p.off||p.profile||q.approved===!1||!c().p?.joined||yt()!==null&&yt()<13||(p.nudged=!0,setTimeout(()=>{j()?.l==="hub"&&T("both")},350))}L.both=()=>{let t=c(),e=t.q,n=t.m;P(`<div class="qend" style="padding-bottom:6px"><img src="${it("welcome")}" alt="" style="height:96px;width:auto"><h2>עוד צעד אחד</h2><p>ההרשמה שלך ל-Yellow League עוד לא שלמה. בליגה 2 אתגרים לפני כל משחק, וחידון המכביסטים עוד סגור בשבילך.</p></div>${Et(t)}
      <div class="card"><small class="gn q">חידון המכביסטים</small><div class="h2" style="margin-top:4px">5 שאלות על מכבי והיריבה</div><p class="empty">${Lt}${n&&e.lockAt&&e.qz?.status==="open"?` ${V(e.lockAt)}.`:""} הנקודות נספרות גם בליגות החברים.</p>${Tt()}
      ${Ce()?`<p class="empty" style="margin-top:10px">נכנסים עם אותו שם: <b>${f(Gt())}</b></p><div id="qage">${Ut()}</div><div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><button class="ck ${z.ok?"on":""}" data-a="q:jok" role="checkbox" aria-checked="${z.ok}" style="width:auto"><i>${z.ok?"✓":""}</i><span>${A?"קראתי ואני מסכים לכללים של חידון המכביסטים":"קראתי ואני מסכים לתקנון חידון המכביסטים"}</span></button><button data-a="sheet:terms" style="text-decoration:underline;margin-top:12px;min-height:44px">לתקנון</button></div><div class="err" id="err"></div><button class="btn" data-a="q:quick" style="margin-top:6px">להשלים את ההרשמה לליגה ›</button>`:'<button class="btn" data-a="q:join" style="margin-top:10px">להשלים את ההרשמה לליגה ›</button>'}</div><button class="btn ghost" data-a="hub" style="margin-top:10px">אחר כך</button>`)},L.home=()=>{let t=c(),e=t.q,n=p.me,a=e.state==="todo"?`<div class="card"><div class="h2">החידון מול ${f(t.m.opponent)}</div><p class="empty">${V(e.lockAt)}${Qt(e.lockAt)?", היום שלפני המשחק":""}.</p><button class="btn" data-a="q:ready" style="margin-top:10px">לחידון ›</button></div>`:e.state==="going"?`<div class="card"><div class="h2">החידון באמצע</div><p class="empty">${e.a?.waiting?"השאלה הבאה מחכה לך. השעון שלה מתחיל רק כשלוחצים.":"השעון של השאלה הפתוחה ממשיך לרוץ גם כשיוצאים. השאלה הבאה תחכה לך."}</p><button class="btn" data-a="q:resume" style="margin-top:10px">חזרה לחידון ›</button></div>`:e.state==="done"?`<div class="card">${bt(F.check,"החידון הושלם","")}</div>`:e.state==="results"?`<div class="card">${bt(F.check,`${e.res.points}/${10} מול ${f(t.m.opponent)}`,`${e.res.correct} תשובות נכונות`)}<button class="btn" data-a="q:results" style="margin-top:10px">לתוצאות ›</button></div>`:`<div class="card">${bt(F.cal,e.state==="missed"?"החידון נסגר":e.state==="none"||e.state==="cancelled"?"אין חידון במחזור הזה":"החידון הבא עוד לא נפתח","נתראה בחידון הבא")}</div>`,i=n?.month?`ב${Dt(n.month)}`:"בחודש";P(`<div class="qhero"><div class="qhh"><h2>כמה אתם מכירים<br>את מכבי?</h2><div class="tag">Yellow<br>League</div></div><p>5 שאלות על מכבי והיריבה הקרובה, לפני כל משחק.</p><div class="facts"><div><b>5</b><span>שאלות</span></div><div><b>10</b><span>נקודות</span></div><div><b>2</b><span>דקות</span></div><div><b>1</b><span>ניסיון</span></div></div></div>
      ${a}
      <div class="card"><div class="h2">הדירוג שלי<button data-a="q:table">לטבלאות</button></div>${n?le([Q(n),`בעונה ${rt(n.change)}`],[n.monthPos!=null?Q({pos:n.monthPos,shared:n.monthShared}):"-",i],[n.total,"נקודות בעונה"]):'<p class="empty">הנקודות והמקום הראשונים שלך יופיעו אחרי החידון הראשון.</p>'}</div>
      ${hn()}<div class="lks"><button data-a="q:mine">החידונים שלי</button><button data-a="q:table">טבלאות</button><button data-a="q:contests">תחרויות</button><button data-a="sheet:terms">תקנון</button></div>`)};let z={nick:null,ok:!1,birth:"",parent:!1},jn=t=>{let[e,n,a]=String(t||"").split("-").map(Number);if(!a)return null;let i=new Date(I());return i.getFullYear()-e-((i.getMonth()+1)*100+i.getDate()<n*100+a?1:0)},Sn=t=>{let e=t.replace(/\D/g,""),[n,a,i]=[+e.slice(0,2),+e.slice(2,4),+e.slice(4,8)],o=new Date(i,a-1,n);return e.length===8&&o.getFullYear()===i&&o.getMonth()===a-1&&o.getDate()===n&&i>1900&&o<=new Date(I())?`${e.slice(4,8)}-${e.slice(2,4)}-${e.slice(0,2)}`:""},Oe=()=>q.birthDate||Sn(z.birth),yt=()=>jn(Oe()),Be=()=>p.nick||[q.firstName,q.lastName?q.lastName[0]+".":""].filter(Boolean).join(" ").slice(0,20),Ut=()=>{let t=yt();return t===null||t>=18?"":t<13?`<div class="info"><span><b>חידון המכביסטים הוא מגיל 13.</b> אפשר לשחק יחד עם הורה, דרך החשבון שלו.${q.birthDate?" התאריך אצלנו לא נכון? אפשר לתקן אותו בפרטים האישיים.":""}</span></div>`:q.parentOk?"":`<button class="ck ${z.parent?"on":""}" data-a="q:jpar" role="checkbox" aria-checked="${z.parent}"><i>${z.parent?"✓":""}</i><span>יש לי אישור מהורה להשתתף</span></button>`},Mt=()=>{let t=y.$("#qn"),e=y.$("#qbd");t&&(z.nick=t.value),e&&(z.birth=e.value)};L.join=()=>{P(`<div class="qhero"><div class="qhh"><h2>ברוכים הבאים<br>לחידון המכביסטים</h2><div class="tag">Yellow<br>League</div></div><p>5 שאלות על מכבי והיריבה לפני כל משחק. צוברים נקודות לאורך העונה ומטפסים בטבלאות.${M()?" יש תחרות עם פרסים.":""}</p></div>
      <div class="card"><div class="fld" style="margin-top:0"><label for="qn">השם שלך בטבלאות</label><input type="text" id="qn" value="${f(z.nick??Be())}" maxlength="20" autocomplete="off"><small>${p.nick?"אותו שם כמו בניחוש הצהוב, אפשר לבחור אחר.":"ככה תופיע בטבלאות של חידון המכביסטים."}</small></div>
      ${q.birthDate?"":`<div class="fld"><label for="qbd">תאריך לידה</label><input type="text" id="qbd" value="${f(z.birth)}" placeholder="DD/MM/YYYY" inputmode="numeric" dir="ltr" maxlength="10" autocomplete="off" style="text-align:center"><small>נשמר בפרטים האישיים שלך, ולא מוצג לאחרים.</small></div>`}</div>
      <div id="qage">${Ut()}</div>
      <div style="display:flex;align-items:center;gap:6px"><button class="ck ${z.ok?"on":""}" data-a="q:jok" role="checkbox" aria-checked="${z.ok}" style="width:auto"><i>${z.ok?"✓":""}</i><span>${A?"קראתי ואני מסכים לכללים של חידון המכביסטים":"קראתי ואני מסכים לתקנון חידון המכביסטים"}</span></button><button data-a="sheet:terms" style="text-decoration:underline;margin-top:12px;min-height:44px">לתקנון</button></div>
      <div class="err" id="err"></div>${q.approved===!1?'<button class="btn" disabled>להצטרף לחידון המכביסטים</button><p class="note">אפשר להצטרף מיד אחרי שהחשבון שלך יאושר</p>':`<button class="btn" data-a="q:dojoin">${A?"להשלים את ההרשמה לליגה":"להצטרף לחידון המכביסטים"}</button>`}`)};function kt(t){let e=y.$("#err");if(!e)return X(t,3e3);e.textContent=t,e.style.display="block"}async function ue(){Mt();let t=(z.nick??Be()).trim(),e=xn(t);if(e)return kt("השם: "+e);let n=yt();if(n===null)return kt("צריך למלא תאריך לידה מלא, למשל 25/03/1990");if(n<13)return kt("חידון המכביסטים הוא מגיל 13. אפשר לשחק יחד עם הורה, דרך החשבון שלו");let a=n<18&&!q.parentOk;if(a&&!z.parent)return kt("מגיל 13 עד 17 צריך אישור של הורה כדי להשתתף");if(!z.ok)return kt("צריך לאשר את התקנון כדי להצטרף");try{if(!q.birthDate){let o=Oe();await h.saveBirthDate(o),q.birthDate=o}await h.join({nickname:t,parentOk:a})}catch(o){return kt(o instanceof TypeError?bn:o.message)}p.profile=await h.profile().catch(()=>p.profile)||{nickname:t},Object.assign(z,{nick:null,ok:!1}),await Z().catch(()=>{}),B();let i=c();X("ברוך הבא לחידון המכביסטים",2400),T(i.q.state==="todo"?"ready":"home",{},!0)}L.ready=()=>{let t=c();if(t.q.state!=="todo")return T("home",{},!0);P(`<div class="qhero"><h2 style="margin-top:0">מוכנים?</h2><p>החידון מול ${f(t.m.opponent)}. ${V(t.q.lockAt)}.</p></div>
      <div class="card"><ul class="rules"><li><i>5</i><span><b>5 שאלות</b> · 2 נקודות לכל תשובה נכונה</span></li><li><i>⏱</i><span><b>שעון לכל שאלה</b> · 13 עד 25 שניות</span></li><li><i>1</i><span><b>ניסיון אחד</b> · בוחרים ומאשרים, בלי חזרה</span></li><li><i>!</i><span><b>יציאה לא עוצרת את השעון</b></span></li></ul></div>
      <button class="btn" data-a="q:start" style="margin-top:14px">יאללה, מתחילים</button><p class="note">בלי לחפש ובלי עזרה - כולם באותם תנאים. התשובות אחרי המשחק.</p>`)};let Fe=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;async function Dn(t){let e=document.createElement("div");e.className="cnt",y.r.append(e);for(let n of[3,2,1,0])e.innerHTML=`<div class="cnt-top"><div class="tag">Yellow<br>League</div><span>החידון מול ${f(t)}</span></div><div class="cnt-dial ${n?"":"go"}"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" class="bg"/><circle cx="60" cy="60" r="52" class="fg ${Fe()?"":"run"}"/></svg>${n?`<b>${n}</b>`:`<img src="${ut("wreath-navy.webp")}" alt="">`}</div><div class="cnt-facts"><span><b>5</b> שאלות</span><span><b>2</b> דקות</span><span><b>1</b> ניסיון</span></div><p class="cnt-tip ${n?"":"go"}">${["יאללה!","עוד לא... עוד לא... עוד לא...","עוד לא... עוד לא...","עוד לא..."][n]}</p>`,n&&navigator.vibrate?.(20),await new Promise(a=>setTimeout(a,n?800:550));return e}let me=!1;async function Tn(){let t=c();if(me||!t.m)return;me=!0;let e=t.m.id,n=await Dn(t.m.opponent);try{let a=await h.start(e);n.remove(),Pt(e,a,null,!0)}catch(a){n.remove(),X(a instanceof TypeError?"אין חיבור. החידון לא התחיל, ואפשר לנסות שוב":a.message,3500),a.code==="closed"&&(await Z().catch(()=>{}),B(),K())}finally{me=!1}}let s=null,be=null,Zt=null,Ye=null,he=!1,He=t=>Array.isArray(t)?[...t]:t,ve=()=>s?.q?$(s.q.deadline)-1e3-I():0;function Pt(t,e,n,a,i=!1){if(e.notStarted)return s=null,T("ready",{},!0);if(e.done)return s=null,p.att[t]={done:!0},pt("done_"+t,1),pt("qn_"+t,null),B(),T("done",{mid:t,answered:e.answered,away:i&&n!=null,missed:e.missed},!0);if(e.wait){U(),s={mid:t,wait:e.wait},p.att[t]={done:!1,waiting:!0},pt("qn_"+t,e.wait.n),B(),j()?.id!=="q"?T("q",{},a||j()?.id==="ready"):L.q();return}let o=s&&s.mid===t&&s.q?.id!==e.q.id;!s||o||s.mid!==t?s={mid:t,val:e.q.last??null,dirty:!1}:!s.dirty&&!s.inflight&&(s.val=e.q.last??s.val),Object.assign(s,{q:e.q,busy:!1}),p.att[t]={done:!1},pt("qn_"+t,e.q.n),n&&e.q.n>n&&(s.note=`הזמן לשאלה ${n} נגמר${i?" בזמן שיצאת":""}. ממשיכים לשאלה ${e.q.n}.${i?" בחירה שנקלטה לפני שיצאת נספרת.":""}`),j()?.id!=="q"?T("q",{},a||j()?.id==="ready"):L.q()}L.q=()=>{let t=s?.q;if(y.$(".top .back").style.visibility=t?"hidden":"",y.$('[data-a="exit"]').style.visibility=t?"hidden":"",s?.wait){let i=s.wait;return P(`<div class="qbar"><div class="n"><b>שאלה ${i.n} מתוך ${i.of}</b></div></div>
        <div class="prog">${Array.from({length:i.of},(o,r)=>`<i class="${r+1<i.n?"f":""}"></i>`).join("")}</div>
        ${i.missed?`<div class="qnote" role="status">הזמן לשאלה ${i.missed} נגמר בזמן שיצאת. בחירה שנקלטה בזמן נספרת.</div>`:""}
        <div class="qwait"><b>שאלה ${i.n} מחכה לך</b><span>השעון שלה מתחיל רק כשלוחצים.</span></div>
        <button class="btn" data-a="q:go" ${s.going?"disabled":""}>לשאלה ${i.n} ›</button><div id="netq"></div>`)}if(!t)return P('<p class="empty" style="text-align:center;margin-top:30px">חוזרים לחידון...</p>');let e=s.val,n=(t.options||[]).map(i=>`<button class="opt ${e===i.id?"on":""}" aria-pressed="${e===i.id}" data-a="v:${i.id}">${f(i.t)}</button>`).join(""),a="";if(t.type==="mc"&&(a=`<div class="big4">${n}</div>`),t.type==="image"&&(a=`<button class="qimg" data-a="zoom" aria-label="הגדלת התמונה">${qt(t.image,s.mid)}</button><div class="big4">${n}</div>`),t.type==="year"&&(a=`<div class="yr"><input id="qin" type="text" inputmode="numeric" maxlength="4" dir="ltr" placeholder="שנה" value="${e??""}" autocomplete="off" aria-label="שנה"></div><p class="qhint">שנה בין ${t.range[0]} ל-${t.range[1]}</p>`),(t.type==="typed"||t.type==="hints")&&(a=`${(t.clues||[]).map(i=>`<div class="clue">${f(i)}</div>`).join("")}<input class="tin" id="qin" type="text" placeholder="מקלידים שם" value="${f(e??"")}" maxlength="60" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="התשובה"><p class="note">בלי השלמה אוטומטית. מספיק שם משפחה, אם הוא חד-משמעי.</p>`),t.type==="score"){let[i,o]=e||["-","-"],r=(l,g)=>`<div class="stp"><button data-a="sc:${l}:1" aria-label="עוד שער" ${g!=="-"&&g>=15?'aria-disabled="true"':""}>+</button><button data-a="sc:${l}:-1" aria-label="פחות שער" ${g==="-"||!g?'aria-disabled="true"':""}>−</button></div>`;a=`<div class="jers" style="direction:rtl"><div class="jer">${mn("#FFD400",i)}<div class="nm">מכבי</div>${r(0,i)}</div><div class="colon">:</div><div class="jer">${mn("#1E4FB8",o)}<div class="nm">היריבה</div>${r(1,o)}</div></div>`}if(t.type==="order"){let i=e||[];a=`<p class="qs">לוחצים לפי הסדר: הראשון קודם. לחיצה שנייה מבטלת.</p><div class="ord">${t.items.map(o=>{let r=i.indexOf(o.id);return`<button class="${r>=0?"on":""}" data-a="or:${o.id}"><i>${r>=0?r+1:""}</i><span>${f(o.t)}</span></button>`}).join("")}</div>`}P(`<div class="qbar"><div class="n"><b>שאלה ${t.n} מתוך ${t.of}</b><span id="tot"></span></div><div class="ring" id="ring"><svg viewBox="0 0 64 64"><circle class="bg" cx="32" cy="32" r="27"/><circle class="fg" cx="32" cy="32" r="27" stroke-dasharray="169.6" stroke-dashoffset="0"/></svg><b id="sec"></b></div></div>
      <div class="prog">${Array.from({length:t.of},(i,o)=>`<i class="${o+1<t.n?"f":o+1===t.n?"c":""}"></i>`).join("")}</div>
      ${s.note?`<div class="qnote" role="status">${f(s.note)}</div>`:""}<div class="qtext">${f(t.text)}</div>${a}
      <div class="cfw"><button class="btn conf2" data-a="q:confirm">אישור תשובה</button></div><div id="netq"></div>`),ye(),Ln()};let ye=()=>{let t=y.$('[data-a="q:confirm"]');if(!t||!s)return;let e=Bt(s.q,s.val)&&!s.busy;t.disabled=!e,t.style.opacity=e?"":".45"},Re=null;function Ln(){U(),Re!==s?.q.id&&(he=!1,Re=s?.q.id),be=setInterval(Qe,200),Qe()}function U(){clearInterval(be),be=null}function Qe(){if(!s||j()?.id!=="q"||!s.q)return U();let t=ve(),e=Math.max(0,Math.ceil(t/1e3)),n=y.$(".ring .fg");if(!n)return;n.style.strokeDashoffset=String(169.6*(1-Math.max(0,Math.min(1,t/(s.q.time*1e3))))),y.$("#sec").textContent=e;let a=e<=3;a!==he&&(he=a,y.$("#ring").classList.toggle("hot",a),a&&navigator.vibrate?.(40)),t<=1500&&s.dirty&&!s.inflight&&at(),t<=0&&!s.busy&&(U(),We(!1))}function Kt(t){ye(),!(!s||!Bt(s.q,s.val))&&(s.dirty=!0,clearTimeout(Zt),t||ve()<2e3?at():Zt=setTimeout(at,300))}async function at(){if(clearTimeout(Zt),!s?.dirty)return;if(s.inflight){s.again=!0;return}let t=s,e=t.q,n=He(t.val),a=h.nextSeq(e.seq||0);t.dirty=!1,t.inflight=!0;try{let i=await h.select(t.mid,e.id,n,a);if(s!==t||s.q.id!==e.id)return;if(i.ok===!1){(i.why==="not_current"||i.why==="late")&&(i.done||i.q||i.wait)&&Pt(t.mid,i,e.n);return}i.seq&&(e.seq=i.seq),ct("")}catch(i){if(s!==t)return;i instanceof TypeError||i.code==="busy"?(t.dirty=!0,ct("אין חיבור: הבחירה עוד לא נקלטה. השעון ממשיך לרוץ."),clearTimeout(Ye),Ye=setTimeout(()=>{s===t&&ve()>0&&at()},1500)):i.code!=="bad_value"&&ct(f(i.message))}finally{t.inflight=!1,t.again&&s===t&&(t.again=!1,at())}}function ct(t){let e=y.$("#netq");e&&(e.innerHTML=t?`<div class="netbad">${t}</div>`:"")}async function We(t){if(!s?.q||s.busy)return;let e=s,n=e.q;e.busy=!0,U(),clearTimeout(Zt),ye();let a=(t||e.dirty)&&Bt(n,e.val)?He(e.val):void 0;try{let i=await h.next(e.mid,n.id,a,a!==void 0?h.nextSeq(n.seq||0):void 0);s===e&&(e.dirty=!1,Pt(e.mid,i,null))}catch(i){if(s!==e)return;e.busy=!1,i instanceof TypeError||i.code==="busy"?(ct("אין חיבור. התשובות שכבר נקלטו שמורות. כשהחיבור יחזור ממשיכים מהשאלה הנוכחית, אם הזמן שלה עוד לא עבר."),Je()):(X(i.message,3e3),Nt())}}let _t=null;function Je(){clearInterval(_t),_t=setInterval(()=>{if(!s||j()?.id!=="q")return clearInterval(_t);navigator.onLine!==!1&&(clearInterval(_t),Nt())},2e3)}async function Nt(t){if(t||(t=s?.mid||Ne()?.id),!t)return;let e=(s?.mid===t?s.q?.n:null)??jt("qn_"+t);try{let n=await h.resume(t);Pt(t,n,e,!1,!0),ct("")}catch(n){n instanceof TypeError?j()?.id==="q"?(ct("אין חיבור. ננסה שוב לבד כשהחיבור יחזור."),Je()):X(bn,2600):X(n.message,3e3)}}function Ve(){s?.dirty&&at(),U(),clearInterval(_t)}async function En(){let t=s;if(!(!t?.wait||t.going)){t.going=!0,L.q();try{let e=await h.go(t.mid);s===t&&Pt(t.mid,e,null)}catch(e){if(s!==t)return;t.going=!1,L.q(),ct(e instanceof TypeError||e.code==="busy"?"אין חיבור. אפשר ללחוץ שוב כשהחיבור יחזור.":f(e.message))}}}L.done=({mid:t,answered:e=0,away:n=!1,missed:a=null})=>{let i=c(),o=5,r=o-e,l=i.p?.joined&&["none","partial"].includes(i.p.state),g=i.m?.id===t&&!!i.p&&!i.p.joined&&q.approved!==!1&&(!i.p.lockAt||$(i.p.lockAt)>i.t);P(`${n?`<div class="qnote" role="status">${a?`הזמן לשאלה ${a} נגמר בזמן שיצאת`:"החידון ננעל בזמן שיצאת"}. התשובות שנקלטו בזמן נספרות.</div>`:""}<div class="qend"><img src="${it("welcome")}" alt=""><h2>עשית את שלך!</h2><p>החידון הושלם</p><div class="okline">${F.check}${e} מתוך ${o} תשובות נקלטו בשרת</div>${r>0?`<p class="empty" style="margin-top:8px">${r===1?"שאלה אחת נשארה":`${r} שאלות נשארו`} בלי תשובה: הזמן נגמר לפני שנקלטה תשובה.</p>`:""}</div>
      ${i.m?.id===t?Et(i):""}${l&&i.m?.id===t?`<div class="card nxt"><small class="gn">הניחוש הצהוב</small><div class="h2" style="margin-top:4px">${i.p.state==="partial"?`נשאר להשלים את הניחוש למשחק נגד ${f(i.m.opponent)}`:`נשאר לך לנחש את המשחק נגד ${f(i.m.opponent)}`}</div><p class="empty">${i.p.state==="partial"?`מילאת ${i.p.n} מתוך ${i.p.total}. `:""}${i.p.lockAt?`ננעל ${dt(i.p.lockAt)} ב-${S(i.p.lockAt)}.`:""}</p><button class="btn" data-a="p:predict" style="margin-top:10px">המשך לנחש ›</button></div>`:g?`<div class="card nxt"><small class="gn">האתגר השני</small><div class="h2" style="margin-top:4px">עכשיו – הניחוש הצהוב</div><p class="empty">${Jt}${i.p.lockAt?` ננעל ${dt(i.p.lockAt)} ב-${S(i.p.lockAt)}.`:""} הנקודות נספרות גם בליגות החברים.</p><button class="btn" data-a="p:join" style="margin-top:10px">להשלים את ההרשמה לליגה ›</button></div>`:""}${en("q",t)}<button class="btn ghost" data-a="hub" style="margin-top:10px">חזרה ל-Yellow League</button>`)};let In=t=>{if(!t)return"";let e=String(t).trim(),n=e.split(/\r?\n/).map(r=>r.trim()).filter(Boolean),a=n.find(r=>r.startsWith("★")),i=n.filter(r=>r!==a).map(r=>r.replace(/^[-•·*]\s*/,"")),o=(i.length>1||a?i:e.split(/(?<=[.!?])\s+/).slice(0,2)).slice(0,3).map(r=>r.length>80?`${r.slice(0,78).replace(/\s+\S*$/,"")}…`:r);return`${o.length?`<ul class="qb">${o.map(r=>`<li>${f(r)}</li>`).join("")}</ul>`:""}`},Mn=t=>{let e=String(t||"").split(/\r?\n/).map(n=>n.trim()).find(n=>n.startsWith("★"));return e?`<span class="qm">★ ${f(e.replace(/^★\s*/,""))}</span>`:""},Ge=(t,e)=>e?.avg==null?"":`<span class="sav">הממוצע של כולם: <b>${String(e.avg)}</b> נק׳ · ${t.points>e.avg?"היית מעל הממוצע":t.points===e.avg?"בדיוק בממוצע":"הפעם מתחת לממוצע"}</span>`,Pn=(t,e)=>{if(t.roundPos==null||!t.roundN)return e?.avg!=null?`<div class="stand">${Ge(t,e)}</div>`:"";let n=!t.roundShared&&t.roundN>1?Math.round((t.roundN-t.roundPos)/(t.roundN-1)*100):null;return`<div class="stand"><b>מקום <bdi dir="ltr">${t.roundShared?"=":""}${t.roundPos}</bdi> מתוך ${t.roundN}</b>${n!=null&&n>0?`<span>יותר טוב מ-${n}% מהמשתתפים</span>`:t.roundShared?"<span>בשוויון עם אחרים</span>":""}${Ge(t,e)}</div>`};L.results=async({mid:t})=>{t||(t=Ne()?.id),P('<p class="empty" style="text-align:center;margin-top:30px">טוען...</p>');let e=p.quizzes.find(m=>m.matchId===t)||p.pub?.find(m=>m.matchId===t)||{opponent:""},[n,a,i]=await Promise.all([h.result(t),h.reveal(t),h.crowd(t)]);if(j()?.id!=="results")return;if(!a)return P(`<div class="card">${bt(F.cal,"התוצאות עוד לא פורסמו","הן יתפרסמו אחרי המשחק, יחד עם תוצאות הניחושים.")}</div>`);p.res[t]=n||null;let o=p.me,r=i?.pct||{},g=(n?n.rows:a.map(m=>({id:m.id,given:null,ok:!1,voided:m.voided,ms:null,pts:m.voided?2:0,none:!0}))).map(m=>{let b=a.find(Ct=>Ct.id===m.id);if(!b)return"";let N=m.voided||b.voided,ot=cn(b,m.given),wt=m.ok&&m.ms!=null?`ענית ב-${(m.ms/1e3).toFixed(1)} שנ׳`:"",et=r[m.id]!=null&&!N?`<span class="pc">${r[m.id]}% צדקו</span>`:"";return`<details class="qa"><summary><span class="mk ${N?"vd":m.ok?"ok":""}">${N?"+":m.ok?"✓":"✗"}</span><div><small>${f(b.text)}</small><span class="ar"><b class="ans">${N?"השאלה נפסלה":`✓ ${gn(b)}`}</b>${et}</span>${N?"":Mn(b.explain)}</div>${n?`<em>${m.pts}</em>`:""}<i class="chv" aria-hidden="true">‹</i></summary><div class="qd">${N?'<span class="vdn">השאלה נפסלה. כל מי שהתחיל את החידון מקבל עליה 2 נקודות.</span>':""}<span class="qfull">${f(b.text)}</span>${n&&!N&&!m.ok?`ענית: <b>${ot??"לא ענית"}</b>`:""}${b.type==="image"&&(b.revealImage||b.image)?qt(b.revealImage||b.image,t,"rimg",!0):""}${In(b.explain)}${wt?`<small class="meta">${wt}</small>`:""}</div></details>`}).join("");if(!n)return P(`<div class="card">${bt(F.cal,"לא השתתפת בחידון הזה","אלה היו השאלות והתשובות. נתראה בחידון הבא.")}</div><div class="card"><div class="h2">השאלות והתשובות</div>${g}</div><button class="btn ghost" data-a="q:table" style="margin-top:12px">לטבלאות</button>`);let v=n.points>=8,w=o?.change>0||i?.avg!=null&&n.points>i.avg,k=o?.month?`ב${Dt(o.month)}`:"בחודש";P(`<div class="card rev"><div class="res10"><div><div class="lbl">החידון מול ${f(e.opponent)}</div><div class="big" dir="ltr">${n.points}<small>/${10}</small></div><div class="lbl">${n.correct} תשובות נכונות מתוך 5</div><p style="font-weight:800;margin-top:6px">${v?"רואים שאתה חי את מכבי":"במחזור הבא חוזרים חזקים"}</p></div><img src="${it(v||w?"celebrate":"encourage")}" alt=""></div>
      ${Pn(n,i)}<div class="rk3" style="grid-template-columns:1fr 1fr"><div><b>${Q(o)} ${rt(o?.change)}</b><span>בעונה</span></div><div><b>${o?.monthPos!=null?Q({pos:o.monthPos,shared:o.monthShared}):"-"}</b><span>${k}</span></div></div></div>
      <div class="card"><div class="h2">שאלה אחרי שאלה</div><p class="qhint">לוחצים על שאלה להסבר קצר</p>${g}</div>
      <div class="two"><button class="btn ghost" data-a="q:share:${f(t)}">שיתוף התוצאה</button><button class="btn ghost" data-a="q:table">לטבלאות</button></div><p class="note">בשיתוף: ניקוד ומקום. בלי התשובות.</p>`),(v||w)&&Nn()};let Ue=(t,e)=>`<div class="trq ${e?"me":""}"><i class="rk ${t.pos<=3?"g":""}" style="font-style:normal">${Q(t)}</i><span><bdi>${f(t.nickname||"אוהד")}</bdi>${e?" (אני)":""}</span><b>${t.total}</b></div>`,Xt=(t,e,n)=>{let a=(t||[]).slice(0,100),i=a.some(o=>o.uid===W);return a.length?a.map(o=>Ue(o,o.uid===W)).join("")+(!i&&e?.pos?`<div class="dots">⋯</div>${Ue({...e,nickname:p.profile?.nickname},!0)}`:""):`<div class="card"><p class="empty">${n}</p></div>`};L.table=async({t="round",c:e}={})=>{let n=p.me,a=n?.month||_(I()).slice(0,7),i=n?.matchId||p.quizzes.filter(l=>l.status==="published").pop()?.matchId,o=`<div class="tabs2 four">${[["round","מחזור"],["month",Dt(a)],["season","עונה"],["contests","תחרויות"]].map(([l,g])=>`<button class="${t===l?"on":""}" data-a="q:tab:${l}">${g}</button>`).join("")}</div>`;P(`${o}<p class="empty" style="text-align:center;margin-top:20px">טוען...</p>`);let r="";if(t==="round"){let[l,g]=i?await Promise.all([h.roundTable(i),h.result(i)]):[null,null],v=p.quizzes.find(w=>w.matchId===i);r=`${l&&v?`<p class="lbl" style="margin-bottom:8px">החידון מול ${f(v.opponent)} · ${l.n} משתתפים</p>`:""}${Xt(l?.top,g&&{pos:g.roundPos,shared:g.roundShared,total:g.points},"הטבלה של המחזור תופיע אחרי פרסום החידון.")}`}else if(t==="month"){let l=await h.monthTable(nt,a);r=`${Xt(l?.top,n?.month===a&&{pos:n.monthPos,shared:n.monthShared,total:n.monthTotal},"הטבלה החודשית תתמלא אחרי החידון הראשון בחודש.")}<p class="note">טבלה חודשית קבועה. כל חודש מתחיל מאפס.</p>`}else if(t==="season"){let l=await h.seasonTable(nt);r=re()+Xt(l?.top,n,"הטבלה תתמלא אחרי החידון הראשון.")}else{let l=p.contests;if(!l.length)r='<div class="card"><p class="empty">כרגע אין תחרות. כשתיפתח תחרות, התאריכים והתנאים יתפרסמו כאן מראש.</p></div>';else{let g=l.find(k=>k.id===e)||l.find(k=>k.from<=_(I())&&k.to>=_(I()))||l[l.length-1],v=await h.contestTable(g.id),w=(n?.contests||[]).find(k=>k.id===g.id);r=l.map(k=>`<button class="ctl ${k.id===g.id?"on":""}" data-a="q:ct:${f(k.id)}"><b>${f(k.name)}</b><span>${Wt(k)}</span>${k.prize?`<em>תחרות עם פרסים · ${f(k.prize)}</em>`:""}</button>`).join("")+`<div class="h2" style="margin:14px 0 8px">${f(g.name)}</div>${Xt(v?.top,w,g.from>_(I())?`התחרות מתחילה ב-${mt(g.from)}.`:"הטבלה תתמלא אחרי החידון הראשון בתחרות.")}`}}j()?.id==="table"&&P(`${o}${r}<p class="note">100 המובילים. השורה שלך מסומנת, ואם אינך ביניהם - היא למטה. בשוויון: יותר חידונים מושלמים (10 מתוך 10), ואז זמן כולל קצר יותר בתשובות הנכונות. אין הגרלה.</p>`)},L.contests=()=>T("table",{t:"contests"},!0),L.mine=async()=>{P('<p class="empty" style="text-align:center;margin-top:30px">טוען...</p>');let t=p.pub=(await h.published(nt)).slice(0,12),e=await Promise.all(t.map(n=>h.result(n.matchId)));j()?.id==="mine"&&P(t.length?t.map((n,a)=>`<button class="trq" style="width:100%" data-a="q:res:${f(n.matchId)}"><span>מול ${f(n.opponent)} · ${J(n.kickoff)}</span><b>${e[a]?`${e[a].points}/${10}`:"-"}</b></button>`).join("")+'<p class="note">אין משחק חוזר על חידון שעבר. אפשר לראות את התשובות וההסברים אחרי הפרסום.</p>':'<div class="card"><p class="empty">עוד לא פורסם חידון.</p></div>')};let ke=t=>f(t).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").split(/\r?\n\s*\r?\n/).map(e=>e.trim()).filter(e=>e&&e!=="---"&&!e.startsWith("&gt;")).map(e=>e.startsWith("## ")?`<h2>${e.slice(3)}</h2>`:e.startsWith("# ")?`<h1>${e.slice(2)}</h1>`:e.startsWith("- ")?`<ul>${e.split(`
`).map(n=>`<li>${n.replace(/^- /,"")}</li>`).join("")}</ul>`:`<p>${e}</p>`).join("");function _n(t){let e=It(y)?y:R,n={how:`<b style="font-size:18px">איך זה עובד</b>${A?'<p class="empty" style="margin:4px 0 0">Yellow League היא ליגה אחת: הרשמה אחת, ו-2 אתגרים לפני כל משחק של מכבי.</p>':""}<div class="hw">${[A&&[G.ball,"","<b>הניחוש הצהוב:</b> 8 ניחושים על המשחק. אפשר לשנות עד שריקת הפתיחה."],[G.wreath,"q",`<b>חידון המכביסטים:</b> 5 שאלות, שעון לכל שאלה. ${c().q?.lockAt?V(c().q.lockAt)+".":"נסגר לפני המשחק."}`],[F.check,"n",A?"לכל משחק ניקוד וטבלה משלו.":"טבלה למחזור, לחודש ולעונה."],[F.cal,"n","התוצאות מתפרסמות אחרי המשחק."]].filter(Boolean).map(([o,r,l])=>`<div><span class="li ${r}">${o}</span><p>${l}</p></div>`).join("")}</div>`,terms:`${A?'<b style="font-size:18px">התקנון של Yellow League</b><p class="empty" style="margin:4px 0 8px">ליגה אחת ותקנון אחד. בליגה 2 אתגרים, ולכל אחד כללים משלו.</p>':""}<div class="terms" id="terms"><p class="load">טוען את התקנון...</p></div>`}[t],a=document.createElement("div");a.innerHTML=`<div class="ov on vis" style="z-index:5300;display:flex;opacity:1"><div class="sheet" style="transform:none" role="dialog" aria-modal="true"><div class="grab"></div>${n}<button class="btn" data-x="1" style="margin-top:14px">סגירה</button></div></div>`,e.r.querySelector(".w").append(a),a.addEventListener("click",o=>{(o.target.closest("[data-x]")||o.target.classList.contains("ov"))&&a.remove()});let i=o=>fetch(o).then(r=>r.ok?r.text():Promise.reject(r.status));t==="terms"&&(A?Promise.all([i(ft+"terms.md?v=880"),i(lt)]).then(([o,r])=>`<h3>אתגר 1 – הניחוש הצהוב</h3>${ke(o)}<h3>אתגר 2 – חידון המכביסטים</h3>${ke(r)}`):i(lt).then(ke)).then(o=>{let r=a.querySelector("#terms");r&&(r.innerHTML=o)}).catch(()=>{let o=a.querySelector("#terms");o&&(o.innerHTML="<p>התקנון לא נטען. אפשר לנסות שוב.</p>")})}let Ze;function X(t,e=2200){let a=(It(y)?y:It(R)?R:y).$("#toast");a.textContent=t,a.classList.add("on"),clearTimeout(Ze),Ze=setTimeout(()=>a.classList.remove("on"),e)}function Nn(){if(Fe())return;let t=document.createElement("div");t.className="conf",t.style.zIndex=5200,t.innerHTML=Array.from({length:40},(e,n)=>`<i style="left:${Math.random()*100}%;background:${["#FFD400","#0A2A66","#1E4FB8","#fff"][n%4]};animation-delay:${Math.random()*.4}s"></i>`).join(""),y.r.querySelector(".w").append(t),setTimeout(()=>t.remove(),1800)}async function Cn(t){let e=p.res[t],n=p.quizzes.find(i=>i.matchId===t);if(!e)return;let a=`${e.points}/${10} בחידון המכביסטים של Yellow League${n?`, החידון מול ${n.opponent}`:""}. מקום ${e.roundPos}${e.roundShared?" (בשוויון)":""} במחזור מתוך ${e.roundN}.`;try{navigator.share?await navigator.share({text:a}):(await navigator.clipboard.writeText(a),X("הועתק"))}catch(i){i.name!=="AbortError"&&X(a,4e3)}}async function Ke(t){if(!A)return;let e=c();s&&Ve(),s=null;let n=D.findIndex(a=>a.l==="hub");if(await ce(n>=0?n+1:0),n<0&&(D=[],K()),t==="predict")return A.go("predict");if(t==="join")return A.go("join");if(t==="league")return A.go("league");if(t==="leagues")return A.go("league",{lg:1});if(t==="reveal")return A.go("reveal",{id:e.m?.id})}let tt={},On={q:"איך היה החידון?",p:"איך היה הניחוש?"},Bn=["","לא אהבתי","לא משהו","בסדר","טוב","מעולה"],Fn='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.2l-5.9 3.2 1.3-6.5L2.5 9.4l6.6-.8z"/></svg>';function Xe(t){!t||t in p.fb||(p.fb[t]=null,h.fbState(t).then(e=>{p.fb[t]=e,te()}).catch(()=>{delete p.fb[t]}))}function tn(t,e){let n=p.fb[e];if(!n)return"";let a=n[t],i=t+e,o=tt[i]||(tt[i]={s:0,t:"",edit:!1});if(t==="p"&&!n.pOffer&&!a)return"";if(a&&!o.edit)return`<div class="card fbk"><div class="fbt"><i>✓</i><div><b>תודה! המשוב התקבל</b><span>נתת <span class="fbm" aria-label="${a.stars} מתוך 5">${"★".repeat(a.stars)}<u>${"★".repeat(5-a.stars)}</u></span> · <button data-a="fbk:edit:${t}:${e}">לשנות</button></span></div></div></div>`;let r=o.s;return`<div class="card fbk"><div class="h2">${On[t]}</div><p class="fbs">לא חובה ולא משפיע על הניקוד. עוזר לנו לשפר.</p><div class="fbst" role="radiogroup" aria-label="דירוג">${[1,2,3,4,5].map(l=>`<button data-a="fbk:star:${t}:${e}:${l}" role="radio" aria-checked="${l===r}" aria-label="${l} מתוך 5" class="${l<=r?"on":""}">${Fn}</button>`).join("")}</div><div class="fbl">${r?Bn[r]:""}</div>${r?`<textarea id="fbt" maxlength="500" rows="2" placeholder="מה אהבתם? מה הייתם משנים?">${f(o.t)}</textarea><div class="fbc">${o.t.length}/500</div><button class="btn" data-a="fbk:send:${t}:${e}" style="margin-top:8px">שליחת המשוב</button>`:""}<div class="err" id="fbe"></div></div>`}let en=(t,e)=>(Xe(e),`<div data-fbx="${t+e}" data-g="${t}" data-mid="${f(e)}">${tn(t,e)}</div>`);function te(){for(let t of[y,R])t.r.querySelectorAll("[data-fbx]").forEach(e=>{e.innerHTML=tn(e.dataset.g,e.dataset.mid)})}async function Yn(t,e,n,a){let i=e+n,o=tt[i]||(tt[i]={s:0,t:"",edit:!1}),r=p.fb[n];if(t==="star"){o.s=+a,te();return}if(t==="edit"){Object.assign(o,{edit:!0,s:r?.[e]?.stars||0,t:r?.[e]?.text||""}),te();return}if(t!=="send"||!o.s)return;let l=y.r.querySelector(`[data-fbx="${i}"]`),g=l?.querySelector("#fbe");try{let v=await h.feedback({game:e,matchId:n,stars:o.s,text:o.t});p.fb[n]={...p.fb[n]||{},[e]:{stars:v.stars,text:v.text}},o.edit=!1,te()}catch(v){g&&(g.textContent=v?.code==="closed"||v?.code==="not_done"||v?.code==="bad_value"?v.message:"השליחה לא הצליחה. אפשר לנסות שוב")}}let nn={fbk:(t,e,n,a)=>Yn(t,e,n,a),hub:()=>Ie(),fb:()=>{location.href="/profile.html?new=1&ref=yl"},back:()=>history.back(),exit:()=>{s&&j()?.id==="q"||ce(0)},"q:retry":()=>K(),"q:join":()=>{let t=c().p;return!p.profile&&A&&t&&!t.joined&&q.approved!==!1?Ke("join"):T(p.profile?"home":"join")},"q:home":()=>T("home"),"q:ready":()=>T(p.profile?"ready":"join"),"q:resume":()=>{let t=c();return s=null,T("q"),Nt(t.m?.id)},"q:start":()=>Tn(),"q:results":()=>T("results",{mid:c().m?.id}),"q:res":t=>T("results",{mid:t}),"q:table":()=>T("table",{t:"round"}),"q:mine":()=>T("mine"),"q:contests":()=>T("table",{t:"contests"}),"q:season":()=>T("table",{t:"season"}),"q:tab":t=>{j().p={t},K()},"q:ct":t=>{j().p={t:"contests",c:t},K()},"q:share":t=>Cn(t),"q:jok":()=>{Mt(),z.ok=!z.ok,L[["next","both"].includes(j()?.id)?j().id:"join"]()},"q:jpar":()=>{Mt(),z.parent=!z.parent,L[["next","both"].includes(j()?.id)?j().id:"join"]()},"q:quick":()=>(z.nick=Gt(),ue()),"q:dojoin":()=>ue(),"q:go":()=>En(),"q:confirm":()=>{if(s&&Bt(s.q,s.val))return We(!0)},sheet:t=>_n(t),zoom:()=>{let t=document.createElement("div");t.className="ov on",t.style.cssText="z-index:5400;display:grid;place-items:center;padding:20px;opacity:1",t.innerHTML=`<div class="zoomimg">${qt(s?.q.image,s?.mid)}</div>`,y.r.querySelector(".w").append(t),t.addEventListener("click",()=>t.remove())},v:t=>{!s||s.busy||(s.val=Number(t),y.r.querySelectorAll('.opt[data-a^="v:"]').forEach(e=>{let n=e.dataset.a===`v:${s.val}`;e.classList.toggle("on",n),e.setAttribute("aria-pressed",n)}),Kt(!0))},sc:(t,e)=>{if(!s||s.busy)return;t=+t,e=+e;let n=Array.isArray(s.val)?[...s.val]:["-","-"],a=n[t]==="-"?e>0?-1:0:n[t];n[t]=Math.max(0,Math.min(15,a+e)),n[1-t]==="-"&&(n[1-t]=0),s.val=n,L.q(),Kt(!0)},or:t=>{if(!s||s.busy)return;let e=[...s.val||[]],n=e.indexOf(t);n>=0?e.splice(n):e.push(t),s.val=e,L.q(),Kt(!0)}};async function an(t){let e=t.target.closest("[data-a]");if(!e||e.dataset.busy||e.disabled)return;let n=e.dataset.a;if(n.startsWith("p:"))return Ke(n.slice(2));let[a,...i]=n.startsWith("q:")?(()=>{let g=n.split(":");return[`q:${g[1]}`,...g.slice(2)]})():n.split(":"),o=nn[a];if(!o)return;let r=o(...i);if(!r?.then)return;e.dataset.busy="1";let l=setTimeout(()=>{e.style.opacity=".5"},150);try{await r}catch(g){console.error("yl action",a,g),X("משהו השתבש. אפשר לנסות שוב",3e3)}finally{clearTimeout(l),delete e.dataset.busy,e.style.opacity=""}}de.r.addEventListener("click",an);function Hn(t){var n;let e=t.target.id;if(e==="fbt"){let a=t.target.closest("[data-fbx]");a&&((tt[n=a.dataset.fbx]||(tt[n]={})).t=t.target.value);let i=a?.querySelector(".fbc");i&&(i.textContent=`${t.target.value.length}/500`)}if(e==="qn"&&Mt(),e==="qbd"){let a=t.target.value.replace(/\D/g,"").slice(0,8);t.target.value=[a.slice(0,2),a.slice(2,4),a.slice(4)].filter(Boolean).join("/"),Mt(),y.$("#qage").innerHTML=Ut();let i=y.$("#err");i&&(i.style.display="none")}if(e==="qin"&&s){if(s.q.type==="year"){let a=t.target.value.replace(/\D/g,"").slice(0,4);t.target.value=a,s.val=a?Number(a):null}else s.val=t.target.value;Kt(!1)}}function Rn(t){t.key==="Enter"&&(t.target.id==="qin"&&(t.preventDefault(),nn["q:confirm"]()),(t.target.id==="qn"||t.target.id==="qbd")&&(t.preventDefault(),ue()))}let on=()=>{if(document.hidden){s?.dirty&&at();return}if(s&&j()?.id==="q"){Nt();return}Date.now()-se>6e4&&Z().then(()=>{B(),j()?.id==="home"&&K()}).catch(()=>{})},ee=()=>{s&&j()?.id==="q"&&navigator.onLine!==!1&&(Nt(),s?.dirty&&at()),B()};document.addEventListener("visibilitychange",on),window.addEventListener("online",ee),window.addEventListener("offline",ee);let Qn=setInterval(()=>{document.hidden||B()},3e4),sn=Promise.all([Z(),Rt]).then(()=>(B(),null)).catch(t=>(console.error("yl load",t),t));return{ready:sn,redraw:()=>B(),afterPred:()=>{let t=c(),e=t.m&&p.fb[t.m.id];return t.m&&t.p?.joined&&(pe(t)||e&&e.pOffer&&!e.p)?()=>T("next"):null},quizApi:{joined:()=>!!p.profile||!!p.off,termsUrl:lt,openJoin:()=>T(p.profile?"home":"join"),join:async t=>{await h.join(t),p.profile=await h.profile().catch(()=>p.profile)||{nickname:t.nickname},Z().then(B).catch(()=>{})},joinLeague:async t=>{await h.joinLeague(t),p.profile=await h.profile().catch(()=>p.profile)||{nickname:t.nickname},Z().then(B).catch(()=>{})}},open:async()=>{await sn,Ie()},refresh:async()=>{await Z(),B()},destroy(){zt=!0,U(),vt(),clearInterval(Qn),window.removeEventListener("popstate",Ee),document.removeEventListener("visibilitychange",on),window.removeEventListener("online",ee),window.removeEventListener("offline",ee),de.h.remove(),R.h.remove(),y.h.remove(),document.documentElement.style.overflow=""}}}export{ri as mountYellowLeague};
