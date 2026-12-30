// Yellow League (§874) - העיצוב של הכרטיס המשותף, בית Yellow League וחידון המכביסטים. מהדמו המאושר (_private/predictions/unified-demo/src/ui-css.mjs),
// בלי חלקי הדמו (מסך בית מדומה, לוח מצבים, פוש). נטען מעל CSS של הניחוש הצהוב (fan-css.mjs), באותם טוקנים. בלי אדום.
export const YL_CSS = `.ylround{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;margin:14px 2px 2px}.ylround b{flex:0 1 auto;font-size:14px;color:var(--ink)}.ylround span{display:inline-flex;align-items:center;gap:6px;min-height:30px;padding:3px 12px;border-radius:99px;background:#fff;border:1.5px dashed var(--ink3);color:var(--ink2);font-weight:700;font-size:13px}.ylround span i{width:12px;height:12px;border-radius:50%;border:1.5px solid var(--ink3)}.ylround span svg{width:14px;height:14px}.ylround span.on{border:1.5px solid var(--ink);background:var(--ink);color:#fff}.ylround:not(.sm) span.on svg path{stroke:#fff}.ylround.sm{position:relative;z-index:1;margin:8px 0 4px}.ylround.sm b{font-size:13px;color:inherit}.ylround.sm span{min-height:26px;font-size:12px;padding:2px 10px;background:rgba(255,255,255,.08);color:#fff;border-color:rgba(255,255,255,.55)}.ylround.sm span i{border-color:#fff}.ylround.sm span.on{background:var(--y);color:var(--ink);border:1.5px solid var(--y)}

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
.scr:has(#fbt) .qend img{height:132px!important;width:auto!important;margin-bottom:-2px}.scr:has(#fbt) .qend h2{font-size:21px;margin:4px 0 2px}.scr:has(#fbt) .ylround{display:none}
/* §917 (רמי): בסוף אתגר, כשהאתגר השני מחכה (.nxt) - הכרטיס שלו ראשון, והשור ושורת "השלמת 1 מתוך 2" מתקצרים כדי שגם המשוב והחזרה יישארו במסך */
.scr:has(.nxt) .ylround{display:none}.scr:has(.nxt) .qend img{height:132px!important;width:auto!important;margin-bottom:-2px}.scr:has(.nxt) .qend h2{font-size:21px;margin:4px 0 2px}.scr:has(.nxt) .nxt{margin-top:10px;padding-top:12px;padding-bottom:12px}.scr:has(.nxt) .nxt .btn{margin-top:8px!important}.scr:has(.nxt) .nxt .empty{margin-top:2px}.scr:has(.nxt) .fbk{padding-top:12px;padding-bottom:12px}.scr:has(.nxt) .qend{padding-bottom:0!important}.scr:has(.nxt){padding-bottom:12px}.scr:has(.nxt):has(#fbt) .qend img{display:none}.scr:has(.nxt):has(#fbt) .okline{display:none}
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
.przall{margin-top:14px}
.przall .pah{display:flex;align-items:center;gap:8px;margin-bottom:8px}.przall .pah svg{width:28px;height:28px}.przall .pah b{font-size:17px;font-weight:900}
.przall .pr{display:block;width:100%;text-align:start;padding:8px 10px;border-radius:12px;margin-top:6px}
.przall .pr:not(.hi){background:linear-gradient(135deg,#FFE14D,#FFD400 60%,#F2C200);box-shadow:inset 0 -3px 0 var(--yd);border-radius:18px;padding:12px 14px;margin-top:10px}
.przall .pr.hi{background:linear-gradient(135deg,#FFE14D,#FFD400);box-shadow:inset 0 -3px 0 var(--yd)}
.przall .pr b{display:block;font-size:15px;font-weight:900}
.przall .pr span{display:block;font-size:13px;color:var(--ink2);line-height:1.35}
.przall>small{display:block;font-size:11.5px;color:var(--ink3);margin-top:8px}.przall .pr small{display:block;font-size:12.5px;color:var(--ink);margin-top:2px}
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
/* §1059 (רמי 30.12): בשאלת תמונה התשובות תמיד 2 ליד 2, בכל גובה מסך - התשובה הרביעית הוסתרה מאחורי הכפתור */
.qimg+.big4{grid-template-columns:1fr 1fr}.qimg+.big4 .opt{min-height:62px;font-size:17px;line-height:1.2;padding:8px 10px;border-radius:18px;margin:0}
@media (max-height:760px){.qtext{font-size:20px;margin:8px 0 12px}.big4{gap:8px}.big4 .opt{min-height:48px;font-size:16.5px}.qimg{margin-bottom:10px}.qimg img{max-height:min(22vh,200px)}.qimg+.big4 .opt{min-height:58px;font-size:15px;padding:6px 10px}.qend img{width:110px}.qend h2{font-size:24px}}
.zoomimg{width:min(92vw,420px);background:#fff;border-radius:18px;overflow:hidden}
.zoomimg img{display:block;width:100%;height:auto}
.qhint{font-size:13px;color:var(--ink3);text-align:center;margin-top:6px}
.ylinfo{display:flex;gap:8px;align-items:flex-start;background:var(--lb);border-radius:14px;padding:10px 12px;margin-top:10px;font-size:14px;line-height:1.45}
.lvc{padding:4px 0 12px}.lvc .meter{padding:0 14px}.lvc .mrow .tr i{transition:none}.lvc p{margin:4px 14px 0;font-size:14px;color:var(--ink2)} /* §965 */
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

/* §923 איפה אני מול כולם */.whc{margin:0 0 12px}.wh.tl{box-shadow:none;margin-top:10px;padding:10px}.wh .hd2 em{font-style:normal;margin-inline-start:auto;font-size:18px;font-weight:900;white-space:nowrap}.wh .hd2 .ic{width:32px!important;height:32px!important}.insr{display:flex;align-items:center;gap:10px;width:100%;min-height:56px;margin:0 0 12px;padding:10px 14px;text-align:start;font-size:15px}.insr b{flex:1;font-weight:800}.insr u{text-decoration:none;font-size:20px;color:var(--ink2)}.insr .st{display:flex;flex:none}.insr .st .avt+.avt{margin-inline-start:-12px}.insr .st .avt{box-shadow:0 0 0 2px #fff}.wh summary{list-style:none;cursor:pointer}.wh summary::-webkit-details-marker{display:none}.wh .wpl{display:flex;align-items:baseline;gap:5px;font-size:15px;margin-top:6px;line-height:1.2;min-height:30px}.wh .wpl u{margin-inline-start:auto;font-size:14px;color:var(--ink2)}.ylsum{position:relative;z-index:1;margin:10px 0 0;padding:11px 12px 12px;border-radius:14px;background:#fff;color:#0A2A66}.ylsum>b{display:block;font-size:16px;line-height:1.3;margin-bottom:8px;overflow-wrap:anywhere}.ylsum>div{display:grid;grid-template-columns:1fr 1fr;gap:8px}.ylsum>div.one{grid-template-columns:1fr}.ylsum button{border:2px solid #0A2A66;border-radius:12px;background:#fff;color:#0A2A66;font:inherit;padding:7px 6px;min-height:52px;cursor:pointer}.ylsum button span{display:block;font-weight:700;font-size:15px;line-height:1.3}.ylsum button small{display:block;font-size:14px;line-height:1.3;color:var(--ink2)}.scr .ylsum{margin:12px 0}.wh .wt{display:block;font-size:14px;line-height:1.35;margin-top:6px;color:var(--ink2)}.wh[open] .wt{display:none}.wh[open] .wpl u i{transform:rotate(180deg)}.wh .wpl u i{display:inline-block;font-style:normal;transition:transform .2s}button.rk{position:relative;border:0;padding:0;font-family:inherit;font-weight:900;color:inherit;text-decoration:underline dotted;text-underline-offset:3px}button.rk::before{content:"";position:absolute;inset:-6px}.wh .wpl b{font-size:22px;font-weight:900}.wh p{font-size:14px;line-height:1.35;margin-top:6px}.wh .ls{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:14px;color:var(--ink2);margin-top:2px}.whc~.tr3.me{position:static}.wh .br{height:10px;border-radius:99px;background:#E6E9F1;margin-top:8px;overflow:hidden}.wh .br i{display:block;height:100%;border-radius:99px;background:#FFD400}.wh.q .br i{background:#0A2A66}.wh .lk{flex:none;width:auto;min-height:44px;margin:-8px 0 -10px;padding:0;font-size:14px}.tl .hd2 strong{font-size:15px;font-weight:900;line-height:1.1}
.duo2+.prz.sm{margin:10px 0 0;background:#fff;border:2px solid #F2D64B;box-shadow:none;padding:8px 12px}.strip~.ylsec{margin:12px 2px 0}.strip~.btn{margin-top:8px}
.box+.przall .pah,.duo2+.przall .pah{margin-bottom:4px}.box+.przall .pah b,.duo2+.przall .pah b{font-size:16px}
.ylall{margin-top:12px}.ylall .rw span{font-size:16px;font-weight:900}.ylall .nw{font-style:normal;font-size:11px;font-weight:800;background:#0A2A66;color:#FFD400;border-radius:6px;padding:2px 6px;margin-inline-end:6px;vertical-align:2px}
/* §979 סיכום המחזור - דף אחד */
.rhero{background:linear-gradient(160deg,#0A2A66,#0F3A85);color:#fff;border-radius:20px;padding:14px 14px 12px;margin-top:2px}
.rhero .sc{display:flex;align-items:center;justify-content:center;gap:8px;font-weight:900;font-size:17px;text-align:center}.rhero .sc em{font-style:normal;font-size:40px;color:var(--y);line-height:1}.rhero .sc i{font-style:normal;font-weight:600;opacity:.8}
.rhero .cm{text-align:center;font-size:13px;opacity:.85;margin-top:2px}
.rhero .two2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;margin-top:12px}.rhero .two2.one{grid-template-columns:1fr}
.rhero .k{display:block;width:100%;background:#fff;color:var(--ink);border-radius:14px;padding:10px 10px 9px;text-align:start}.rhero .k.q{background:var(--y)}
.rhero .k small{display:flex;align-items:center;gap:6px;font-size:13px;font-weight:800}.rhero .k small img{width:20px;height:20px;object-fit:contain}
.rhero .k b{display:block;font-size:30px;font-weight:900;line-height:1.05;margin-top:4px}.rhero .k b span{font-size:16px;opacity:.6}
.rhero .k i{display:block;font-style:normal;font-size:13px;font-weight:700;margin-top:3px;min-height:1em}
.rhero .k.off{background:rgba(255,255,255,.12);color:#fff}.rhero .k.off b{font-size:16px;margin-top:8px;line-height:1.25}
.rhero .bt{font-size:14px;font-weight:700;margin-top:10px;text-align:center}
.rjump{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px;background:var(--bg);padding:8px 0 2px}
.rjump button{min-height:42px;border-radius:99px;font-size:15px;font-weight:800;background:#fff;box-shadow:inset 0 0 0 1.5px var(--line)}
.rsec{scroll-margin-top:60px}.rsec .h2 small{font-size:13px;font-weight:700;color:var(--ink2)}
.rmore summary{list-style:none;display:flex;align-items:center;justify-content:center;min-height:44px;font-size:14px;font-weight:800;text-decoration:underline;border-top:1px solid var(--line);cursor:pointer}.rmore summary::-webkit-details-marker{display:none}.rmore[open] summary{display:none}
.rseas{display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));text-align:center;gap:6px}.rseas b{display:block;font-size:20px;font-weight:900}.rseas span{font-size:12.5px;color:var(--ink2)}
`;
