// עיצוב מסכי האוהד: נגזר מהדמו המאושר (arena-demo.src.html). חי בתוך shadow DOM, לכן לא נוגע בדף המארח ולא מושפע ממנו.
export const CSS = `*{box-sizing:border-box;min-width:0;margin:0;padding:0}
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
.mv{display:inline-block;font-style:normal;color:#0A2A66;background:#DCE6F7;border-radius:6px;padding:0 5px;font-size:12px;line-height:18px;font-weight:800;margin-inline-start:4px;white-space:nowrap;vertical-align:1px}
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
.sumf{position:sticky;bottom:0;z-index:2;margin:10px -16px 0;padding:10px 16px calc(10px + env(safe-area-inset-bottom));background:linear-gradient(to top,var(--bg) 80%,rgba(246,246,242,0))}.sumf .btn{margin-top:0}.sumnx{display:flex;align-items:center;justify-content:center;gap:6px;min-height:21px;font-size:14px;font-weight:700;margin-bottom:8px}.sumnx svg{width:17px;height:17px;flex:none}.sumd{display:block;width:100%;min-height:44px;font-size:15px;font-weight:700;color:var(--ink2);text-align:center;text-decoration:underline;margin-top:2px}.sumd+.sumi{margin-top:0}.sumi{display:flex;gap:6px;align-items:center;justify-content:center;font-size:12px;color:var(--ink3);margin-top:7px}.sumi svg{width:14px;height:14px;flex:none}
.zn{padding:10px 14px;margin-top:10px}.zn summary{cursor:pointer;font-size:14px;list-style-position:inside}.zn p{font-size:14px}
.sumr{width:100%;text-align:start;display:flex;align-items:center;gap:10px;background:#fff;border-radius:14px;box-shadow:var(--sh);padding:10px 12px;margin-bottom:8px}
.sumr i{flex:none;width:26px;height:26px;border-radius:50%;background:var(--y);font-style:normal;font-weight:800;font-size:14px;display:grid;place-items:center}
.sumr span{flex:1 1 42%;min-width:0;font-size:15px;font-weight:600}
.sumr b{flex:0 1 auto;max-width:50%;text-align:end;overflow-wrap:anywhere;font-size:15px}
.sumr b.e{color:var(--ink3);font-weight:500}
.sumr small{display:block;font-size:13px;font-weight:500;color:var(--ink3)}
.crd{width:58px;height:78px;border-radius:10px;display:grid;place-items:center;font-size:32px;font-weight:900;margin:0 auto;background:#FFD400;color:#0A2A66;border:2px solid #0A2A66}.crd.rc{background:#0A2A66;color:#fff}
.brd{display:flex;flex-direction:column;align-items:center;gap:14px;margin-top:14px}.brdf{background:#0A2A66;border:4px solid #FFD400;border-radius:16px;padding:12px 26px 10px;min-width:170px;display:flex;flex-direction:column;align-items:center;box-shadow:inset 0 0 0 2px #1C3F85}.brdf b{font-size:64px;line-height:1;font-weight:900;color:#FFD400;font-variant-numeric:tabular-nums;letter-spacing:2px;direction:ltr}.brdt{font-size:13px;font-weight:700;color:#fff;opacity:.85}.brd .stp{display:flex;gap:10px}
.n30{display:grid;grid-template-columns:repeat(6,1fr);gap:8px;margin-top:10px}.n30 button{height:46px;border-radius:12px;background:#fff;border:2px solid var(--line);font-size:17px;font-weight:800;color:#0A2A66;padding:0}.n30 .on{background:#FFD400;border-color:#0A2A66}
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
.rk.tm{background:transparent!important;box-shadow:none!important} /* §968 מקום משותף, לא הראשון בקבוצה - בלי עיגול */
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
/* §922 ליגת החברים. box/fh/rw משותפים גם למסך הליגה (yl-css נטען מעל הקובץ הזה) */
.box{background:#fff;border-radius:18px;box-shadow:var(--sh);margin-top:10px;overflow:hidden}
.fh{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 14px 2px}.fh b{font-size:16px;font-weight:900}.fh button{min-height:44px;font-size:14px;font-weight:700;text-decoration:underline;color:var(--ink2)}
.rw{display:flex;align-items:center;gap:10px;width:100%;min-height:46px;padding:6px 14px;text-align:start;font-size:15px;font-weight:600;border-top:1px solid var(--line)}.rw:first-child{border-top:0}.rw>span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.rw em{flex:none;max-width:50%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-style:normal;font-size:13px;color:var(--ink2);font-weight:500}.rw u{text-decoration:none;color:var(--ink3);font-size:18px;font-weight:800}.rw.more{justify-content:center;font-size:14px;color:var(--ink2);text-decoration:underline}
.nolg{padding:2px 14px 12px;font-size:14px;color:var(--ink2)}.tabs2.gm{background:#fff;border-radius:99px;padding:4px;box-shadow:var(--sh);gap:4px}.tabs2.gm button{border:0;font-size:14px}
a.btn{text-decoration:none}
.call{background:#FFF6C9;padding:12px 14px;border-top:1px solid var(--line)}.call:first-child{border-top:0}.call b{display:block;font-size:17px;font-weight:900;line-height:1.2}.call span{display:block;font-size:14px;line-height:1.4;margin-top:3px}.call .btn{margin-top:10px;min-height:46px;font-size:16px}
.lgh{padding:2px 2px 0}.lgh h2{font-size:24px;font-weight:900;line-height:1.15;overflow-wrap:anywhere}.lgh span{font-size:14px;color:var(--ink2)}
.me2{background:#fff;border-radius:18px;box-shadow:var(--sh);padding:12px 14px;margin-top:10px}.me2>b{display:block;font-size:17px;font-weight:900;line-height:1.25}.me2>small{display:block;font-size:13px;color:var(--ink2);margin-top:1px}
.chl{display:flex;align-items:center;gap:10px;width:100%;min-height:56px;text-align:start;border:2px solid #E6C200;border-radius:14px;padding:6px 10px;margin-top:8px;background:#fff}.chl.q{border-color:#0A2A66}.chl .ic{flex:none;width:34px;height:34px;border-radius:10px;background:#0A2A66;display:grid;place-items:center}.chl.q .ic{background:#FFD400}.chl .ic img,.chl .ic svg{width:22px;height:22px;object-fit:contain}.chl .n{flex:1;min-width:0}.chl .n b{display:block;font-size:15px;font-weight:800;line-height:1.2}.chl .n small{display:block;font-size:13px;color:var(--ink2);line-height:1.3}
.chl em{flex:none;font-style:normal;font-weight:800;font-size:14px;border-radius:99px;background:var(--y);padding:9px 13px;line-height:1}.chl.q em{background:#0A2A66;color:#fff}.chl em.gh,.chl.q em.gh{background:#fff;color:var(--ink);box-shadow:inset 0 0 0 2px var(--line)}.chl.fin{background:#DCE2EE;border-color:#9AA8C6}.chl.fin em{background:transparent;color:var(--ink);padding-inline:4px}
.sech{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 14px 6px}.sech b{font-size:16px;font-weight:900}.sech span{font-size:13px;color:var(--ink2);font-weight:600}
.whr{display:flex;align-items:center;gap:8px;min-height:50px;padding:5px 14px;border-top:1px solid var(--line)}.whr div{flex:1;min-width:0}.whr b{display:block;font-size:15px;font-weight:700;line-height:1.25;overflow-wrap:anywhere}.whr small{font-size:13px;color:var(--ink2)}.whr button{flex:none;min-height:42px;padding:0 13px;border-radius:99px;border:2px solid var(--line);font-size:14px;font-weight:700}
.okl{padding:9px 14px;border-top:1px solid var(--line);font-size:14px;line-height:1.45;color:var(--ink2)}.okl b{color:var(--ink)}
.sg3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin:0 10px 8px;background:var(--bg);border-radius:99px;padding:3px}.sg3 button{min-height:42px;border-radius:99px;font-size:13px;font-weight:700;color:var(--ink2)}.sg3 .on{background:#0A2A66;color:#fff}
.gtr{display:flex;align-items:center;gap:10px;min-height:52px;padding:5px 14px;border-top:1px solid var(--line)}.gtr>i,.gtr>.tie{flex:none;padding:0;border:0;width:32px;height:32px;border-radius:50%;background:var(--y);display:grid;place-items:center;font-style:normal;font-weight:800;font-size:15px;line-height:1;color:var(--ink)}.gtr>i.no{background:none}.gtr>div{flex:1;min-width:0}.gtr>div>b{display:block;font-size:15px;font-weight:700;line-height:1.25}.gtr small{font-size:13px;color:var(--ink2)}.gtr>strong{font-size:18px;font-weight:900}.gtr.mine{background:#FFF1A6}
.gtn{font-size:13px;color:var(--ink2);padding:8px 14px 11px;border-top:1px solid var(--line);line-height:1.4}
.wmsg{background:#E4F6DC;border-radius:14px 4px 14px 14px;padding:10px 12px;font-size:15px;line-height:1.45;margin-top:12px;white-space:pre-line;overflow-wrap:anywhere}.hwto{background:var(--bg);border-radius:14px;padding:10px 12px;font-size:14px;line-height:1.5;margin-top:10px}
/* §923 עיגול: תמונה או אותיות. באנר הליגה, שני הבוררים של הטבלה */
[hidden]{display:none!important}
.avt.avt.avt{position:relative;overflow:visible;flex:none;width:36px;height:36px;border-radius:50%;background:#DCE6F7;color:#0A2A66;display:inline-grid;place-items:center;padding:0}.avt b{display:block!important;font-size:14px!important;font-weight:800!important;line-height:1!important;color:inherit}.avt img{position:absolute;inset:0;width:100%;height:100%;border-radius:50%;object-fit:cover}
.avt.avt.avt.lg{background:#0A2A66;color:#FFD400}.avt.avt.avt.big{width:56px;height:56px}.avt.big b{font-size:20px!important}.avt.avt.avt.full{width:min(300px,78vw);height:min(300px,78vw);box-shadow:0 0 0 4px #FFD400,var(--sh)}.avt.full b{font-size:96px!important}.ins{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0}.ins>div{display:flex;align-items:center;gap:8px;min-width:0;background:#fff;border-radius:14px;padding:8px 10px;min-height:52px}.ins .nm,.ins bdi{min-width:0;font-size:15px;font-weight:700;overflow-wrap:anywhere}.gtr small.gs{display:block;font-weight:700;color:var(--ink)}.crw{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 10px;margin:0 0 10px}.crw b{font-size:15px}.crw span{font-size:14px;color:var(--ink2)}.pic{clear:both;display:grid;justify-items:center;gap:14px;padding:12px 0 14px;text-align:center}.pic h3{font-size:22px;font-weight:900;overflow-wrap:anywhere}.avt.avt.avt.huge{width:168px;height:168px;box-shadow:0 0 0 4px #fff,var(--sh)}.avt.huge b{font-size:46px!important}
.avt.ed::after{content:"+";position:absolute;left:-5px;bottom:-5px;width:15px;height:15px;border-radius:50%;background:#0A2A66;color:#FFD400;font:800 12px/15px Rubik,Arial,sans-serif;text-align:center;box-shadow:0 0 0 2px #fff}
.lgme{padding:10px;margin-top:12px;border:2px solid var(--y);border-radius:18px}.lgme .fld{margin-top:10px!important}.lgme .nmrow{margin-top:0;background:#FFF6CC}
.sgp{display:flex;flex-wrap:wrap;align-items:center;gap:4px 14px;padding-bottom:4px}.sgp label{position:relative;display:flex;align-items:center;gap:14px;flex:1 1 100%;min-width:0;cursor:pointer}.sgp .avt.avt.avt.huge{width:72px;height:72px}.sgp .avt.huge b{font-size:24px!important}.sgp .avt.ed::after{width:24px;height:24px;font-size:18px;line-height:24px;left:-4px;bottom:-4px}.sgp .tx{flex:1;min-width:0}.sgp .tx b{display:block;font-size:16px;font-weight:700;text-decoration:underline}.sgp .tx small{display:block;font-size:13px;color:var(--ink3);line-height:1.4;margin-top:2px}.sgp input{position:absolute;width:1px;height:1px;opacity:0}.plm{margin:0 0 10px!important;padding:10px 14px!important;font-size:15px;text-align:center}.plm b{font-size:19px;font-weight:900}.plm span{white-space:nowrap}.plm small{display:block;font-size:14px;font-weight:700;color:#0A2A66;margin-top:2px}.nwm{margin:10px 4px 12px;font-size:14px;line-height:1.4;color:var(--ink2);overflow-wrap:anywhere}.nwm b{color:#0A2A66}.gmv{margin:2px 14px 12px;border-radius:12px;background:#EEF3FB;color:#0A2A66}.gmv button{display:flex;width:100%;min-height:44px;align-items:center;justify-content:space-between;gap:8px;padding:0 14px;border:0;background:none;color:inherit;font:inherit;font-size:14px;text-align:right;cursor:pointer}.gmv i{font-style:normal}.gmv>div{display:flex;align-items:center;gap:8px;min-height:40px;padding:6px 14px;border-top:1px solid #D3DEF0}.gmv>div>i{flex:none;font-size:17px;width:20px;text-align:center}.gmv>div>b{flex:1;min-width:0;overflow-wrap:anywhere;font-size:16px;line-height:1.25}.gmv>div>span{flex:none;font-size:15px}.plm.off{color:var(--ink2)}
.phv{clear:both;display:grid;place-items:center;padding:14px 0 10px}
.lgb{position:relative;overflow:hidden;isolation:isolate;display:flex;flex-direction:column;justify-content:space-between;background:linear-gradient(135deg,#FFE14D,#FFD400 60%,#F5C400);border-radius:20px;padding:14px;min-height:126px;box-shadow:var(--sh);color:#0A2A66}.lgb .t{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}.lgb .lo{width:116px;height:auto;display:block}
.lgb .ed{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 14px;border-radius:99px;background:#fff;color:#0A2A66;font-size:14px;font-weight:800;box-shadow:0 1px 4px rgba(10,42,102,.25)}
.lgb.ph{min-height:184px}.lgb .bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-2}.lgb.ph::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(to top,#FFD400 0,rgba(255,212,0,.94) 30%,rgba(255,212,0,.25) 62%,rgba(255,212,0,.12) 100%)}
.lgb .b{display:flex;align-items:baseline;flex-wrap:wrap;gap:2px 8px;margin-top:12px}.lgb h2{font-size:25px;font-weight:900;line-height:1.15;overflow-wrap:anywhere}.lgb .b>span{font-size:14px;font-weight:600}
.lgb.all{margin-bottom:12px}.lgb.all .tag{background:#0A2A66;color:#FFD400}.rnav.card{margin:0 0 10px;padding:4px 6px}.phv.wide{justify-items:stretch;place-items:stretch}.lgb .bg.mv{inset:auto;max-width:none;object-fit:fill}.lgb:has(.mv){touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none}.plc{padding:12px 2px 0;text-align:center}.plc b{font-size:15px}.plc label{display:flex;align-items:center;gap:12px;min-height:44px;font-size:14px;font-weight:700}.plc input{flex:1;height:32px;accent-color:#0A2A66}
.sg3.two{grid-template-columns:1fr 1fr}.sg3.two button{font-size:14.5px}.sg3.ch{grid-template-columns:.62fr 1fr 1.18fr;background:none;padding:0;gap:6px}.sg3.ch button{min-height:40px;border:2px solid var(--line);padding:0 4px;line-height:1.1}.sg3.ch .on{background:var(--y);border-color:var(--y);color:#0A2A66}
.rnav{display:flex;align-items:center;gap:6px;padding:2px 8px 8px;text-align:center}.rnav>div{flex:1;min-width:0}.rnav b{display:block;font-size:15px;font-weight:800;line-height:1.25}.rnav small{font-size:13px;color:var(--ink2)}.rnav button{flex:none;min-height:44px;min-width:66px;font-size:14px;font-weight:700}.rnav button:disabled{opacity:.3}
.gtr>.tie{position:relative;text-decoration:underline dotted;text-underline-offset:3px}.gtr>.tie::before{content:"";position:absolute;inset:-6px}
.gtr{gap:8px}.nm{text-align:start}
.fwt{width:100%;min-height:120px;border-radius:14px;border:2px solid var(--line);background:#fff;padding:10px 12px;font:500 16px/1.45 inherit;font-family:inherit;color:var(--ink);resize:vertical;box-sizing:border-box}
.box.gl{background:linear-gradient(90deg,#FFF3B8,#FFFBE6);box-shadow:inset -5px 0 0 #FFD400,var(--sh)}.box.gl .rw{border-top:0;font-weight:800;color:#0A2A66;min-height:54px}.box.gl .rw em{color:#0A2A66;opacity:.75}
`;
