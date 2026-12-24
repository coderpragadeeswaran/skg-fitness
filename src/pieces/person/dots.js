import { App } from '../../stage/app';
/* Person "Printed in dots": the portrait as a newspaper print in the ink of the theme, without any frame. Here now: full ink.
   Moving: a second colour runs beside it. Earlier: thin old ink. Away: only the raster is left. Private: nine big dots across,
   somebody, but nobody you could name. Both said yes: the dots shrink until the picture is sharp. */
/* Toolbox of the ten person versions: the same text stands in all ten files, the first file that loads makes it.
   A person is one <span>, always exactly w x h. m keeps everything about it: m.F is the box of the form inside it. */
App.PK = App.PK || (() => {
  const IO = 'cubic-bezier(.65,0,.35,1)';
  const BASE = { s: 48, m: 112, l: 240 };
  const SAID = { now: 'here now', moving: 'moving now', earlier: 'earlier today', away: 'not here now', hidden: 'the photo opens when both say yes' };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /** An empty layer. Numbers are px in the parent. */
  function node(parent, x, y, w, h, css, tag) {
    const e = document.createElement(tag || 'i');
    Object.assign(e.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' }, css);
    parent.append(e);
    return e;
  }
  /** New values for a layer, softly. ms 0 = at once. */
  function set(e, css, ms, ease, delay) {
    e.style.transition = ms ? `all ${ms}ms ${ease || IO} ${delay || 0}ms` : 'none';
    Object.assign(e.style, css);
  }
  /** min and max: how wide the form may be for a height of 1. */
  function start(id, p, opt, ctx, min, max) {
    const t = opt.size || 's', W = opt.w || BASE[t], H = opt.h || W * (t === 's' ? 1 : 1.25);
    const el = document.createElement('span');
    el.className = 'v-person-' + id;
    el.setAttribute('role', 'img');
    Object.assign(el.style, { width: W + 'px', height: H + 'px' });
    const foot = t === 'l' ? 22 : 0;                    // room for the word "sample"
    let h = H - foot, w = Math.min(W, h * max);
    h = Math.min(h, w / min);
    const m = { el, p, ctx, t, small: t === 's', calm: !!ctx.reduced, F: { x: (W - w) / 2, y: H - foot - h, w, h }, open: false };
    m.form = node(el, m.F.x, m.F.y, w, h);
    if (foot) node(el, m.F.x, H - 17, w, 17, null, 'small').textContent = ctx.say('sample', {}, 'sample');
    el._pk = m;
    read(m, opt);
    el.classList.toggle('go', !m.small && !m.calm);     // only then the css movements run
    return m;
  }
  function read(m, opt) {
    const was = m.hidden;
    m.hidden = !!opt.hidden;
    m.state = opt.state || 'now';
    if (was && !m.hidden) m.open = true;                // both said yes
    if (m.hidden) m.open = false;
    m.look = m.hidden ? 'hidden' : m.state;
    m.el.dataset.look = m.look;
    m.el.dataset.open = m.open ? '1' : '';
    m.el.setAttribute('aria-label', m.p.name + ', ' + m.ctx.say('person.' + m.look, {}, SAID[m.look] || ''));
    return was && !m.hidden;
  }
  /** Used by every update(): draw(m, ms, opens) puts the new state on the layers. */
  function change(el, opt, draw) {
    const m = el._pk, opens = read(m, opt);
    draw(m, m.calm ? 0 : opens ? 1000 : m.small ? 480 : 820, opens);
  }
  /** The same person always gets the same picture. Unknown people get one of the six, always the same one. */
  function pick(table, p) {
    if (table[p.id]) return table[p.id];
    const keys = Object.keys(table).filter((k) => k !== 'you');
    let n = 0;
    for (const c of String(p.id || p.name)) n = (n * 31 + c.charCodeAt(0)) >>> 0;
    return table[keys[n % keys.length]];
  }

  /** A camera on a photo, in a box of w x h px. at = {x, y, h, px, py}: point x,y of the photo stands at px,py of the box
      (0..1, middle if not given), h = the part of the photo's height that is seen.
      layers: 'full' | 'bg' | 'cut' | a clip-path for the full photo. free = the photo may leave the box. */
  function cam(m, box, w, h, name, at, layers, free) {
    const P = (App.photos || {})[name] || { w: 1200, h: 1200 };
    const view = (a) => {
      let k = h / (a.h * P.h);
      if (!free) k = Math.max(k, w / P.w, h / P.h);
      let x = w * (a.px === undefined ? 0.5 : a.px) - a.x * P.w * k, y = h * (a.py === undefined ? 0.5 : a.py) - a.y * P.h * k;
      if (!free) { x = clamp(x, w - P.w * k, 0); y = clamp(y, h - P.h * k, 0); }
      return { k, x, y };
    };
    const b = view(at), W = P.w * b.k, H = P.h * b.k;
    const e = node(box, 0, 0, W, H, { transformOrigin: '0 0' });
    const imgs = layers.map((kind) => {
      const c = kind === 'cut' && P.cut, i = new Image();
      i.alt = ''; i.decoding = 'async'; i.draggable = false;
      i.src = m.ctx.img(name, c ? 'cut' : kind === 'bg' ? 'bg' : 'full');
      Object.assign(i.style, c ? { left: c.x * W + 'px', top: c.y * H + 'px', width: c.w * W + 'px', height: c.h * H + 'px' } : { left: 0, top: 0, width: W + 'px', height: H + 'px' });
      if (/^(polygon|inset)/.test(kind)) i.style.clipPath = i.style.webkitClipPath = kind;
      e.append(i);
      return i;
    });
    const api = { e, imgs, P, to(a, ms, ease, delay) {
      const n = view(a);
      set(e, { transform: `translate(${n.x.toFixed(2)}px,${n.y.toFixed(2)}px) scale(${(n.k / b.k).toFixed(4)})` }, ms, ease, delay);
      return n;
    } };
    api.to(at, 0);
    return api;
  }

  // ------------------------------------------------ outlines, traced from the photos: {box:[x0,y0,x1,y1] of the photo, a: width/height, r:[[x,y,x,y ..0..1000]]}
  /** As a clip-path. map(x, y) -> percent. Holes hang on the outline by a line without width. */
  function clip(s, map) {
    const pts = [];
    s.r.forEach((q, n) => {
      const one = [];
      for (let i = 0; i < q.length; i += 2) one.push(map(q[i] / 1000, q[i + 1] / 1000).map((v) => (v * 100).toFixed(2) + '%').join(' '));
      pts.push(...one);
      if (n) pts.push(one[0], pts[s.r[0].length / 2 - 1]);
    });
    return `polygon(${pts.join(',')})`;
  }
  /** The outline where it is in its photo. */
  const inPhoto = (s) => clip(s, (x, y) => [s.box[0] + x * (s.box[2] - s.box[0]), s.box[1] + y * (s.box[3] - s.box[1])]);
  /** The outline as a dark shape with a soft edge, h px high. */
  function shape(parent, s, x, y, h, css) {
    const e = node(parent, x, y, h * s.a, h, css);
    const d = s.r.map((q) => { let o = 'M'; for (let i = 0; i < q.length; i += 2) o += Math.round(q[i] * s.a) + ' ' + q[i + 1] + (i + 2 < q.length ? 'L' : 'Z'); return o; }).join('');
    const w = 5000 / h;                                 // 5 px in the picture
    e.innerHTML = `<svg viewBox="0 0 ${Math.round(1000 * s.a)} 1000" width="100%" height="100%" style="overflow:visible;opacity:.74" fill="currentColor" fill-rule="evenodd" stroke="currentColor" stroke-linejoin="round" aria-hidden="true">` +
      `<path d="${d}" stroke="none"/><path d="${d}" fill="none" stroke-width="${(w * 0.4).toFixed(1)}" stroke-opacity=".34"/><path d="${d}" fill="none" stroke-width="${w.toFixed(1)}" stroke-opacity=".16"/></svg>`;
    return e;
  }

  /** Large persons answer the pointer and the finger: fn(x, y), -1..1, 0 0 when it leaves. */
  function follow(m, fn) {
    if (m.t !== 'l' || m.calm) return;
    m.ctx.on(m.el, 'pointermove', (e) => {
      const b = m.el.getBoundingClientRect();
      fn(clamp((e.clientX - b.left) / b.width * 2 - 1, -1, 1), clamp((e.clientY - b.top) / b.height * 2 - 1, -1, 1));
    }, { passive: true });
    for (const type of ['pointerleave', 'pointercancel']) m.ctx.on(m.el, type, () => fn(0, 0));
  }
  /** Runs fn(0..1) for ms, then stops. */
  function play(m, ms, fn) {
    const my = m.run = (m.run || 0) + 1;
    if (!ms) { fn(1); return; }
    let t0 = 0;
    m.ctx.raf((t) => {
      if (my !== m.run) return false;
      t0 = t0 || t;
      const v = Math.min(1, (t - t0) / ms);
      fn(v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2);
      return v < 1;
    });
  }
  /** Every ms while the person stands in the page. Goes away with the person. */
  function every(m, ms, fn) {
    let n = 0, was = false;
    const stop = m.ctx.every(ms / 4, () => {
      if (!m.el.isConnected) { if (was && typeof stop === 'function') stop(); was = true; return; }
      if (++n % 4 === 0) fn();
    });
  }
  /** The slow drift gets faster or slower, without a jump. */
  function speed(e, rate) {
    if (e.getAnimations) for (const a of e.getAnimations()) { if (a.updatePlaybackRate) a.updatePlaybackRate(rate); }
  }
  return { IO, node, set, start, change, pick, cam, clip, inPhoto, shape, follow, play, every, speed, clamp };
})();

{
const PORTRAIT = {
  arun: '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~55556~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~3111000100101138~~~~~~~~~~~~~~~~~~~~~~~~~~~~~310000000000000011123~~~~~~~~~~~~~~~~~~~~~~~~41100000000000000000111114~~~~~~~~~~~~~~~~~~~~~31000000000000000000001111116~~~~~~~~~~~~~~~~~~3100000000000000000000000001115~~~~~~~~~~~~~~~7210100000000000000000000111001105~~~~~~~~~~~~~~2010111100000000000000001145424211~~~~~~~~~~~~~5101110000000000000000010148DFFB432~~~~~~~~~~~~~111111111100000000000001259EKMNMDC~~~~~~~~~~~~~510111111000000000000012359DHLRRRONI~~~~~~~~~~~~31111111101100000001122457CEHNSZXURN~~~~~~~~~~~~2111111111100000011233479AEIOTZijfcXL~~~~~~~~~~~11111111111101001123335AEHJPTXbeiecbY~~~~~~~~~~6111111111111011111232568EIKMNRXdijheaK~~~~~~~~~6111111111111111123333323AHNWZgmsy-zxti~~~~~~~~~5111111111111112222222116FUckovxz____-w~~~~~~~~~6111111111111122133121248HYniluswwsryysI~~~~~~~~6111111111111222234348877HZjbXYilgPSrxZ~~~~~~~~~~1111111111122124236BFC88DSRHOcqyxeaotf~~~~~~~~~~2111111111123234448FDKMFCFRVeqtvVUZmq~~~~~~~~~~~3111111111123333335ECGQNJTkkmjdhXecVn~~~~~~~~~~~5111112211112322214BBDNUWfvvuXftmaYHNX~~~~~~~~~~91111112110132211125BCLSajw-zzsniXdODVn~~~~~~~~~~211111224NbO33421248AGMTaimorppquwcHGhs~~~~~~~~~31111124USLRH9BB43679ADEMRUdtz--_zbFFZop~~~~~~~~~211112JdLCCMJGGC7799877EPcmx____vIFEGYxb~~~~~~~~422112VaOBCGEBGGBABA979HXhnw-___dHReeZmv~~~~~~~~811122SbQF5C8DEIECCBA8DNacjouz__NHKWeckr~~~~~~~~~21122IVN9442GJKHECCA9CMZZilqx--iN6~4BT~~~~~~~~~~411127NIA4333EOLFCCCCENachjmqy_ypiRVB~~~~~~~~~~~811124FIL9BIDAMPIFEEEFOYhnmmqyzjUSKVMA~~~~~~~~~~~411128KNLHG95ERMIHGGKSbhprpttfNLQMbb~~~~~~~~~~~~~21114DKQQPJDESPKHHGNWbfknkopWVPWfmQ~~~~~~~~~~~~~611128EJLMSUQTRPLIIQWWbhiefmfnkouyp~~~~~~~~~~~~~~11126BFIJHJORSSRNNRVUVbdYVersppsxr~~~~~~~~~~~~~~~11259DGIIHLQSTTSQQSSTVYQOZtwpgbXT~~~~~~~~~~~~~~~42357BEHJIIOSTVTRNMPRUVMGSjsqkVOH~~~~~~~~~~~~~~~62336AEHIIIJPSUTQNOLNRUPHRhqturn~~~~~~~~~~~~~~~~823359EIJHFGJMRTRQOLKIKLHSgqxz-w~~~~~~~~~~~~~~~~~22359FJKJGEGILPRPJHKHHDCKYktwvp~~~~~~~~~~~~~~~~511269GKMKHEDGILONJCGHIEBEJXinpc~~~~~~~~~~~~~~~~21134BELNPQJDBFIKLKHHGCHG78KXYW~~~~~~~~~~~~~~~~1001257HKPVbZLCADHIIKGD9~~99DB~~~~~~~~~~~~~~~~~6IB39A57ENRYimaFCBDFEDBA~~~~~~~~~~~~~~~~~~~~~BObiedWIcaCCLSckrpSFFFGHILO~~~~~~~~~~~~~~~~~~~~8EeXjrzxoYphHJQbptxhSNPRYdkT~~~~~~~~~~~~~~~~~~~EMTocTky__tWwcNTbmvvumdbcgko~~~~~~~~~~~~~~~~~~~DRcippchu___mjsXWdjmomlijmprV~~~~~~~~~~~~~~~~~~CJUcjnnklu-___dtfWabfkqstsuyo~~~~~~~~~~~~~~~~~~~ENUafilekxz___uWeYaglty-zxyz~~~~~~~~~~~~~~~~~~~~GNSXcdcYoux-__xYfknquy-_-x-o~~~~~~~~~~~~~~~~~~~~',
  meera: '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~GI~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~B867679AI~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~D627989JNKD69G~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~E5329GGFHOSRMJF7A~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~7324AMMDJQNLRVWPLE9~~~~~~~~~~~~~~~~~~~~~~~~~~~G85229KPNDHKPMKRVWUJAA~~~~~~~~~~~~~~~~~~~~~~~~~EC9338HOaOBAHNSRLOUQNF8D~~~~~~~~~~~~~~~~~~~~~~~~A8336FKSdRC89LSRRNNTJC88G~~~~~~~~~~~~~~~~~~~~~~A5326BLIVeND9CDOURMING767C~~~~~~~~~~~~~~~~~~~~~B5223BEKLZYI9AKTMQOFB8D744DG~~~~~~~~~~~~~~~~~~~E64478GIKNYWG669PWVMD8847529GI~~~~~~~~~~~~~~~~~~A346DDBGELYYJB69ObVOA7A98633EH~~~~~~~~~~~~~~~~~EA2387AFGOalhSJA8FJLQQAEIC766CHH~~~~~~~~~~~~~~~~B91266BKUgnwskeRFA747NPIIN99BCFI~~~~~~~~~~~~~~~BD81248KbmquxywvqgRF636XOLMQBCHFGG~~~~~~~~~~~~~~5E5215FVhosvwxxyzxnYF64TYPISLFEFFJ~~~~~~~~~~~~~88E3105KVejmsttstwyujSD5OaSIMVKFICHJ~~~~~~~~~~~~CDC3327KRXdhmpomortrmbJ7PcOKORIFAADK~~~~~~~~~~~9HJB3126IRXfkooonnoqrofSBMcLFJOK978CKJ~~~~~~~~~~AJJ92219KSXkqsttvvwvtrlaJLZM7CHGB76CEN~~~~~~~~~~8DE8210FSZYdknrqtxwuvwsiWLNG68CBF76AEJK~~~~~~~~~76761128DEIOQWegfebYSQPLKHECB85BBE77CGM~~~~~~~~~6566113EG8579EUdSGA8AFQWOCD9GC477FB6BEN~~~~~~~~~5386015A5A4378TmcKEA6958CACBCI8658B5BBMJ~~~~~~~~5375007A8RNRIGezpXMNYHQBAHCBACE6549588IJ~~~~~~~~6364108JBINQUSs_zqeWbeXNWXJA9695544478GI~~~~~~~55364207QOMRZhax___zkWTWcjfQA9734332557GI~~~~~~875163325RadgniZy____-topqnhUC9743222457FK~~~~~DB84186654Mblttec-___-___yskfWG875321124AGNI~~~~DHA469HIB3GXjqqcm___-uz__yqjaUG856331024DGNJ~~~~EG95EONSK69Oclndky_z-uwyzunfVQE663843114DKMH~~~~CG94AMB9B76IVfkNIYZOTwzutpiYQNF683493234CNLG~~~~CHB43B7~344FPafN678Ke-_vojcSNLFBB6844456DLIDF~~~DG7563746748KSWSIIWnyyurkeWPNKEGGB743558DIE9D~~~~A766567A421FLJFABHILUTbeaSPLG8ED7213558AB75CD~~~~~~~35434314JHHOTWkncXRWXSOG84A651273546644AE~~~~~~~32334310AKKKMPPMQYXSQOH6147521885413333AG~~~~~~~~23553101GJFDGKQWZZUNG61138527742211123DDB~~~~~~~~~4410016MRZfkmlgaOD532349469641313115G99~~~~~~~~~~~00023DQUZffcYK94554597343521336317F75~~~~~~~~~~6755635BJNOMKE857A986A3114310377528C53~~~~9448CEFDBA94655789987ADEEA961013100168648A32~HSRMGDEGJIHFFD56545699ACGKJF995002001246AC9A633SZccXQLLMNMKJJG94555568DINQMFA841121104CFCCKKB44dijjdaXURSRPNMKE334569DINRSMF8742133115CHBDEIA54immpkgedZXWTROPI91138CHLQTTME5653352222BB9A9A554kqkqpmjkfdcZVSRNH548DINQUWWQE6774868845FE3585585ermhtqppligebYSUPFEIMSWYadaUD8EF9ADGGIFGK716659ASmrcutrtqnlhgeUcWSQSVaeffgeW9BK9GGNMD8GGD747577DSfpervsvurqnkjbdfZbefilnkliZ9IMA8C8CCA58A89A793GZVkdpuuwwvtqnmkaohgnstuusrmbALKE843359A9AB99933LWTceossvxwwurnnYrnkqwxz-xtmeHIKC956534782023127PSTUdopsvxwwwwtrfjumsyz__-yrjRDI974439A64311122CTNPScmnquvwxwwwwpaxpwz____-smbBBA549HLH51144213IWKKRZkkoquvvwwwxvbrtvz____-oocC6656FJC52132001COW',
  tomas: '6310011137CFIJJF7B9653335AA4139AGB53~~~~~~~~~~~~42100259DHSURWWROKEEFDDFHJA229BMQNF921~~~~~~~~~~311014DKQVZbhijMUQOOPSQUSR916DHVZZaXMC88BB4~~~~~211039JSYeijoqgRaZacbceZaJ33CFSagkmkjdWOOKA~~~~~11113BNXhilnqoYcghfhfjggT41AGPVdkmojmjcaaSF~~~~~01114DNYjknoqpbeikllnnmV618GJWYhlnnlllifdVG~~~~~11225DOWhmoqrpijllonlaJ418GKSXbmlnonmkgecVF~~~~~01124CPZhmnoqroiXNKKE414EMLTYbkopqqonjdcaTG~~~~~12214DPahkoqsuutohUJEDGKOTZeckqqstrqolieZUI~~~~~02114COcilprsuwxxvuqhgbZbekkmsuttssqnmjfaVJ~~~~~01013BRdiloqrtwyz_-yyxssqstuvxywvtrpnmkhdYM~~~~~01003EXfjopqrrtwz_____-_-zz-_-ztusqponlhhaQG~~~~01106Reimqtuussuuzu__________-zvtppnopokiaTOA~~~0000Dahksvvvvutrsvw----____---ywsnkjgbWZedWTK~~~0000Jehovqjfggjimswxxvv-_zyywwsqjZSKF978BIUWSD~~0010MfifVLFBBDDIUgprqrqvwutslliYLC72112234ASVN~~0000OhWA655423226HUdjikoqolibUH831113AFGDA7IWR~~2101SkQEFGJJHC61004FNWekmkeWK810015BKRUTSOJJYV4~BJB2VlWSTYaXVSLF95369GVjnkbOE6578BEIJNNPQSRPZZ7~TlY6XneaYQPPHD8868DGHNaptpgRGDCBED9B8FJOLPTWbc9~Vgb8dpkdQLC5060057CKNVix_-mSJGHG9726004BJQYcgeC~XUTAjrqkTCAO7002SLHSXZn___mSNPJPXd4008K8AObfhhGAbcUCnuvrhWLKLFFGLMOYeeq-__oUSXOQQRLIHJKKRbikkjL~fnVFowywslUPMKKKJLTbeis___qXSVUPPQSOLLLSekoollS~lmOImuzzxukbTRRRRWcjinv___rbVXbXUUWTRTaioprqnkW~ncKGjsy_-wtrnkhggiornqz__-reaajhefjjjmpttttrmiV~jVSIhqy__--xvtroptxtorz__-piedlqnmmpsvyyyywrkeU~jWaZeovz___-yxutwzztory__ynhgflstsssvz---zxqhZT~jgdgbkpv---yyxwxzzxqmqw-_vmgegmstvuvxzy--ytmeUO~emkVVegouvvyxxxzzxtmkqvzztlfbekqtvxxyywuusnhaQI~bllbUYflptvzwxyywuoejrwzxtngZWhnrvwywwuqpoicVN~~ZlgaUUbgkoqtrwxwurgWiqtvuqmhXNalquvwvtrnmjcWPK~~RgfcYQVadgnrrrtsplZjlqswuqjhaPNhqsttspmhfcVRLK~~~UdgbNSVYdjorqqokeamkoswsmifbaHZnrqpqpjeaUSMG~~~~~~PMLPRTYgknmljfbXdadmrodTTUWHThmmnokhcXSOHF~~~~~~~~JNQSYeijkkhfdUMMNSTRJCDJJHWijlmkfgaVONFG~~~~~~~~KOQSYdikljhgfbK58ECC93169PeillmlhfaUOKFI~~~~~~~~KRRRXehjkjiihdWKDBB7456BQbhklkkjieXSOIHJ~~~~~~~~KTSTYegijiijheaTPNEBCHNTagjlkkjhgdXSNKII~~~~~~~~KUSTXcfihggebYTNNNFENNRVdhikihgfebVQNKJ~~~~~~~~~~WUTVafgdfXTTRMOOPDILOMPVYaefeddbXSPNLK~~~~~~~~~~XXVUZccbYQTYYZacXOMTZUTQOUWXZZaaWQPONK~~~~~~~~~~VaXWWZcaWONUXTLNXbbdZXYWWVQTZXYYSPQPQL~~~~~~~~~~SZXVWacYRC6A9769AHJDBBFKNKGPYWXUPOOQPN~~~~~~~~~~NXXWVYcXOIDBBA7766564344447LQTVQOONOMN~~~~~~~~~~~UXXVXaWQTUSUWSPOPNKLOPQNKRTQSSPNOOOLO~~~~~~~~~~~NVXXWYVVWZUPUbaYbdbaaXPMNXVROOOMMNLLP~~~~~~~~~~~~PUWVWXXXXaUMTVaaYaXTMEMUWWSNMMMLKHOR~~~~~~~~~~~~~NUWXWVVTTURLGEBCFHGFKUTVWTOMMNLGKTS~~~~~~~~~~~~~~LVYWWURRRPKFECADEGJOQSWURONNKFHRXT~~~~~~~~~~~~~~~NUWXWVWWUTSRNMPSVVVUTTSQMKHDENWbU~~~~~~~~~~~~~~~~QRWabefglnmigijiedaYVRKHEADLUceV~~~~~~~~~~~~~~~~~OPZfimpqqrpmpnnklidYMEB8AIRbhfW~~~~~~~~~~~~~~~~~~KUfhilmpoonjkhfhebQG97AGOZghf~~~~~~~~~~~~~~~~~~~~LWccbefggdacbaYZSK969FLVf~~~~~~~~~~~~~~~~~~~~~~~~JPUTVXYbaWWXUQNG869EJUehj~~~~~~~',
  amara: '~~~~~~~~~~~~~~~Xkd76ZN97WdUG5SZE~~~~~~~~~~~~~~~~~~~~~~~~~~~~~TVocQE99E668cC76XNGV~~~~~~~~~~~~~~~~~~~~~~~~~~~RE8AOkS987887LB65L688HV~~~~~~~~~~~~~~~~~~~~~~~~~RJNL86GC55679B983A64314U~~~~~~~~~~~~~~~~~~~~~~~daVOIA79C75787BE87665433F~~~~~~~~~~~~~~~~~~~~~~R91001267887APE7BIA6986439X~~~~~~~~~~~~~~~~~~~~V820014CFC9BAEVVILJEGGC757AF~~~~~~~~~~~~~~~~~~~~P31238IMTRJFIQagRWPORHB6313DZ~~~~~~~~~~~~~~~~~~~N213ADEDDKTRUcggdkfbTKC9A7108~~~~~~~~~~~~~~~~~~~E228GFDDLTafimrmpuoieWMFCB305~~~~~~~~~~~~~~~~~~~A47EMNRadfiloswvywsnjdWNGB60F~~~~~~~~~~~~~~~~~~~73BJOYgjjikosvxz-xtplgYSKD725~~~~~~~~~~~~~~~~~~~B27GQdkkiikptwz_-yvrnibVQF766~~~~~~~~~~~~~~~~~~~73AGQgijhimqty-_-ywsoicXTL834~~~~~~~~~~~~~~~~~~~46DIUgkjihnrvz---yxuojbYUOB41~~~~~~~~~~~~~~~~~~~29HNXgjhfflrvzz-zxvtoidYWQG75~~~~~~~~~~~~~~~~~~~39IRchiigfkpuxxyxwuroicYWRLB5~~~~~~~~~~~~~~~~~~S39LVehihegjnsuvwvtromhaZWRKE4N~~~~~~~~~~~~~~~~~J38OWceYWXflmmnqrponmmfYWVQNE1T~~~~~~~~~~~~~~~~~N4APVUH999IWdeehjigffbNHDGLME1S~~~~~~~~~~~~~~~~LG89SUPQQLB68EQXYaZXLEC75459JC7H~~~~~~~~~~~~~~~~FCGETUXWPRVPC8EQWXXMCCAIQPPGHD6A~~~~~~~~~~~~~~~PFEOGVZXPDAAHGIFMUWUJHIJRRPKGJF79E~~~~~~~~~~~~~~HHGLCXdK82N4DE8ENYaUHEA89249DKIE99~~~~~~~~~~~~~~CEIPQXeaI7cQFuQGLfnVEBVGCQC25KIL69~~~~~~~~~~~~~S9CGOKXfiZNBCFCETQkuWNObbPbB5IPLPD7D~~~~~~~~~~~~CA7GXLWcjgdXPJKZUXqwcQSJBBBCKSQLGC89~~~~~~~~~~~~DD67WPUZghlmgcijaerxeUcgZYYZYUQOC~99~~~~~~~~~~~SBF21JRTXadlppppicgsxhUalkfeeZTOL~~FE~~~~~~~~~~~K8E2029QWYagpsrpfamtyqWXjooicVNK9~~D~~~~~~~~~~~XI9E1102MWYYdlqsoYipwyrcThnlgWPMC~~~H~~~~~~~~~~~WJ9A2003HWXXahmpiacfrsgYXdljcUPL~~~~~~~~~~~~~~~hJF751002BXYXXcjllLACUbJAOekhYROL~~~~~~D~~~~~~~lWFDA210034YZYVXejlQHMDBJFLjjdVQPI~~~~~~~7~~~~~lZNIB6100031TaZVTVchfdcaYXagjdXSRSC~~~~~~~~~~~~~dTFB95000010GbaVPQYcefiddgehfXRRVS~~~~~~~~~~~~~~VLKA840000102YaXQPUWVPLNPMTZWTQTWG~~~~~~~~~~~~~~VHFB730000000JbZTPNJAADBACAFKORVT~~~~~~~~~~~~~~~KF97830220000DRYVQICITZWWVOGHNTXUE~~~~~~~~~QbU~~DB757GUfeZM63EIQVRPMKLTTTTOOPRUchhfTN~~~~Nq--zsi75ELXkSLKHA77EHDORNNMIECEHLOORPegmqqtqeJayy_zx__Santue8BCCDCAEHDBMPNLJHHHJLMPKIfjsvxyxuuztz_yy-_xvywydIKLLJGCDGGCALQOMONNNPQJ5Sfmtxxwpw_uv__z--z-y-z-eSTUTOHDEEGECAGPOMMMORI69chqqzzsq--s_-y-ywt_z_-_hYaaXQKEFDFFEC99FMOMKB76Melqlz-rw_xx-vzxyx-zz_-_kcdbXSMGGDEFFDCB75557887afqpitxpz_u-tzw---xxy_z_nbdbXTNJIFDFFCED99ABCA7Gegsqgrolz-tuurwxvutxx-z_sTZaWTNILJEHHFGHFDCCC84Sfjrofpkoxwrlyeruxtqwwz--xPISWSNJNPGFKIFDBABD9ACehprmfngpwpllwaousmowwx_z-hEBHMMMRRMIKIFDBBDEDEUkmwsnfjeowlfmrakqnknxvv-zzuXNGFIMPNNNOOMJEEHGGLjmu_wqgdeovncpkadljklyvtxzzylWURSUURORRSTPHIKJIgnp-_ytjagpumdtgYZeghjxvrtzyywcXYYZabYTWVSNJLMLbppw-_-wnbfrqgcudYYaefhwvrsvzxyrXYbaabcXVVSMMNNWpqtw-__xnaftnbctbYYXackwurrtwxxxoVWYYZZXWWTPONUnqrrw___ykZhukcbpYYVVWcguuqprtvwwwmRRUVVVWVRONaqsrrquzzzwhcivmaanUVRSUaZ',
  yuna: '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~gUNJJV~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~ZH7421018GF~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~fK759DGIHD84337~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~XD47FMSVWXYZUF203C~~~~~~~~~~~~~~~~~~~~~~~~~~~~~UA66EMUYbdegjjgT605~~~~~~~~~~~~~~~~~~~~~~~~~~~~VA66DLTXcfiklmoomZ82B~~~~~~~~~~~~~~~~~~~~~~~~~~W976CLUYadhknqrssroY77~~~~~~~~~~~~~~~~~~~~~~~~~bA559JSYaceiloruuvvumM6H~~~~~~~~~~~~~~~~~~~~~~~~F568FLPQTcknqstuvwwwtb9C~~~~~~~~~~~~~~~~~~~~~~~P58ADIOQOJFLewyxwwwwxwmHA~~~~~~~~~~~~~~~~~~~~~~X88CEIOVYbhfUNcw_-zxwxxrR8~~~~~~~~~~~~~~~~~~~~~WA68BHOTTRTckmgbnz-yutwxtZ9H~~~~~~~~~~~~~~~~~~~~D665AOWTKD7BPflkrzwiVLMbqeCG~~~~~~~~~~~~~~~~~~~H8432FVedUMIHJTdhrzvmihaRYaDE~~~~~~~~~~~~~~~~~~LD7414NblppmhfdaZbmuskhlqqkSBB~~~~~~~~~~~~~~~~~QG74208QentxyvtojddmsmVMShppX99~~~~~~~~~~~~~~~~WJB43109Remty--zvjagpuoW97DbmW87~~~~~~~~~~~~~~~~NF645209Qclsx___whamvxvpeQLOfR66~~~~~~~~~~~~~~~SJD55511ARcjqw__-nWUly-zxvrmljO46~~~~~~~~~~~~~~~MGA64522FScjqw-_yeSJJWmy-zxyzrP36~~~~~~~~~~~~~~QJF974995HTdjqvzzwqjlfTRs_____tP27~~~~~~~~~~~~~~MIEB75EJDJUcjquutqonrwtnx____-pL27~~~~~~~~~~~~~SKFDA63IRJJUbjqqmfaWVZjuz____-weB27~~~~~~~~~~~~~NGBAA62269FTcinmfSLMKMRbu-__-znN327~~~~~~~~~~~~VLD87642201AQbimlgXSXcXMKdx--zsW7028~~~~~~~~~~~~QH9532331006MYhmmgaSPVfgWQnzzwgG1038~~~~~~~~~~~YME6312221002FUfmomiieWSYhlqyypS50038N~~~~~~~~~~SJA41134310017KXflprw-zsnopswvkK31039~~~~~~~~~~ZPH831036320014AKTdnry___zurrrnhN41139~~~~~~~~~~UNF6211364211357BHQaksx-__yuqiQB721139~~~~~~~~~~QLD52225743356679CGNVhquxyvqfPA101113AQ~~~~~~~~WPKC424457536GQK979CFJNVcgfdUH72011003AO~~~~~~~~RMJC424667436FSaUFCDDEFGHJOVSF31111114BM~~~~~~~aOKID523666426FRciYRWaZZYXbilaF21111114BL~~~~~~~UMJHE711554423ERcjaYlrponptvqaE11012215BK~~~~~~~RLJGFD612332118NakcZpyzywy-yrbG22122237CI~~~~~~~QKHGFEC83111116KYlgcnwz--__zqZF21223379B~~~~~~~~SJHFEDCB952113BMVjlipswy-__yjUG4133368A~~~~~~~~~~JHFB887785313GPVfmnrvy-__-vhSF5322688~~~~~~~~~~~SD7445GOJA778LWWfppqsvy--wlYOE9878A97~~~~~~~~~khWD4335OkriUKIRfaessrsrvywlTH94479BA97~~~~~~~~~kiUB5345QqwlXOMXmfgxytttvyxvmYK932677545CNW~~~~~mjS84445KciZSOQdqlfy_zvtw--zyvqiXH75643223AQh~~~pjR74444NfgXRRYlqkew__vrvyvqkfefikbG873112GYggkstnR64443Kjutpllmkhhu-womrusmklotzyiE873114JbdcfkzsR43433DWqvwuspmknstnknstsrrtx-_qT8784017NdbZci_rO33432BNZmssrpmjlprqqtvuuwyz-_vcC788400AQbYXag-lI33433DTcdhlmmkijosuvxxxyyz--ykN7789401CSYVUZgwfD22433ATffddfgghknruuwxyyxxvtnXC8789411ESUSTZesY9234338PcdbaacdfhlorsuuvutrqpfO88687421FSQPRXdjR4133336NbcaaabcehkoqrrsrpnoplYE66676522GTPMNRXcL2132224LaeccdddehloppqqonopqhQ866676532HVPKIKO',
  leo: '~~~~~~~~~~~~OOSUURSJGDD555544456DJQN~~~~~~~~~~~~~~~~~~~~~~~ROYWNNLNBBE54611222128GENT~~~~~~~~~~~~~~~~~~~~~QTTYD8GQBA98553126A3334DGCP~~~~~~~~~~~~~~~~~~~~~dPGLB5586B6B333359765227GKKf~~~~~~~~~~~~~~~~~~~QWFGEB57325454665765751118JJY~~~~~~~~~~~~~~~~~~STY7DH67627C5267AB674591118GKV~~~~~~~~~~~~~~~~~QWYH5E88ECGQROCH9BC634483118AEKe~~~~~~~~~~~~~~~~PKL81487HIQYWUOHBB843425A366DBFLg~~~~~~~~~~~~~~FMA6748LPNMYcbZXURMI96236AA98DCIJJ~~~~~~~~~~~~~~GJ753DdlmlhhgecbYXTPJHDABDDE945HHG~~~~~~~~~~~~~~GL937RqwxtpmjgfecbZVSQNGFHID324A9L~~~~~~~~~~~~~~IJ86DXvxyvrnkjigedaXXVTQORSOKE234AP~~~~~~~~~~~~~MPGCHcwwxusqnmkigfcaaaYYZdghlbF26B8~~~~~~~~~~~~~FRKKXlwvvssspmigffeeeeefinoornfB7CG~~~~~~~~~~~~~9MJNYtxvtrpolhdbbdeegggimrttutsaA8E~~~~~~~~~~~~~BHBHZzwrjdZYXWWWWXXZbdfimquuvvvjEAG~~~~~~~~~~~~~HGECtzthPDA99EJNQRQUVWYbgnvxxxxpIAE~~~~~~~~~~~~~JFJR_-sXGA72138DIMOQPPPQVcmv-zxnGHL~~~~~~~~~~~~~EDEl_-kOICA63368EJQOHFDCBCNboxwdCLM~~~~~~~~~~~~~CGNz_ycceQHC7359HQURHA64214CUgrQ6BJ~~~~~~~~~~~~~BKa__whpP401446BPabaOA41369BEPeI18H~~~~~~~~~~~~VIBi_zqhVNG0083EJdjfiU9335DMIHNaE27~~~~~~~~~~~~ZeGFq_wpkpeICBCGNcwnelZD2201AWFRhL14~~~~~~~~~~~~XQVRx_wqkgXKGHLTmxznfmhK740099NVlO1D~~~~~~~~~~~~VXZa--xsnkgaXWcsz-zpiqqdJABERaVerP5~~~~~~~~~~~~~VaVh__ysolhcbdly__zoiquugOEGQkvuxUH~~~~~~~~~~~~~ZTIf__ytnjgdcflz__yphpzzylddjv--zba~~~~~~~~~~~~~aPIp__ztnjgeefix-_sean_z-xoov-__zWU~~~~~~~~~~~~~bURv__zunigeedl-xrcPMYoyvxtpv-__yTS~~~~~~~~~~~~~bdZu__zvnhdccbrXD9OMDHLcrorqw-__xeV~~~~~~~~~~~~~gniv__ywphcaacdE23EP8319Xdkqv---ved~~~~~~~~~~~~~dpaw_-wvphccehcLCKA98739VZflrvxxqh~~~~~~~~~~~~~~~eXy_zwtqkhfjgcXQPJBGNUgicfjoqrup~~~~~~~~~~~~~~~~~Rz_yvtqnmleaXTRTPJNWfjrpjilnpss~~~~~~~~~~~~~~~~~~y-xttrpndTUUXTSRNQWXcnwqllnnsv~~~~~~~~~~~~~~~~~~uwvrttnhNISMFDBFHDNYVaoskklmqw~~~~~~~~~~~~~~~~~~mtrorskQ834137445698ONVifhklol~~~~~~~~~~~~~~~~~~YnomppeIEKCIHA41011129GWbehil~~~~~~~~~~~~~~~~~~~~illllaNgnbZbQNMHJMC43ARZbefe~~~~~~~~~~~~~~~~~~~~~jlljcWjpiaNBBDCDIJQJDOWZbc~~~~~~~~~~~~~~~~~~~~~~rlmjgZdfXNH95766AGPOFLUWXX~~~~~~~~~~~~~~~~~~~~~~zsmkjebaQD9611258CIIGLRST~~~~~~~~~~~~~~~~~~~~~~~-wqmnlfhVKGC77557CGJMOPO~~~~~~~~~~~~~~~~~~~~~~~~-wroorqofbaTPRYTQQSTTQK~~~~~~~~~~~~~~~~~~~~~~~~~-vqnorvrniaUQSZjieaYVb~~~~~~~~~~~~~~~~~~~~~~~~~~zvoklntrjYPJGHNYdgcXdm~~~~~~~~~~~~~~~~~~~~~~~~~~yunijlmmaNF98ACNWaXahn~~~~~~~~~~~~~~~~~~~~~~~~~~wtmdinngXG85347EMTZdjo~~~~~~~~~~~~~~~~~~~~~~~~~jvrkcfpohWK831129Oaefjp~~~~~~~~~~~~~~~~~~~~~~~~~qvqjcbmogU93113BOZeffkqP~~~~~~~~~~~~~~~~~~~~~~~RsupkcXekfVD4237HSbedfmtjZQ~~~~~~~~~~~~~~~~~~m~~mutolcTWecUI877CJSadchouvpfXP~~~~~~~~~~~~~~fpj~~nuqnmcQPXXPGA9BDISXXZhpvyxocjlX~~~~~~~~~~Yqjea~~asomlbPMPRLC869DJSUTXgouy-uiaxuh~~~~~~~~~qhbUfE~TolkiZPLJLHD979AJRPOVemtx-wlXuvumd~~~~~~~XZdQbK~PkiheWPKIIIGDBCGLNJMUcjruzvnessrstng~~~~~',
  you: '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~333343~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~35444457755~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~345444567887796~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~455554566599DKDC887~~~~~~~~~~~~~~~~~~~~~~~~~~~~55557A6667ABEKRPJBHLF~~~~~~~~~~~~~~~~~~~~~~~~~~5658B889688AFHOQXOJISR~~~~~~~~~~~~~~~~~~~~~~~~~~6669CA9889GDHFQadZLOFO~~~~~~~~~~~~~~~~~~~~~~~~~589AA58557BAEDEGkvsaI9G~~~~~~~~~~~~~~~~~~~~~~~~~679D88967DGHNaiotwyvfJB~~~~~~~~~~~~~~~~~~~~~~~~558BB9656AFHPXcgkgdrxwqR~~~~~~~~~~~~~~~~~~~~~~~~775778466CFRVWbcQMVQVdjq~~~~~~~~~~~~~~~~~~~~~~~~4557568A9CMQVZZSOPUQ88PcO~~~~~~~~~~~~~~~~~~~~~~6756459CCBHLPUbbXNGaO9JfV~~~~~~~~~~~~~~~~~~~~~~~A86478KTAAIKOScntsnvgYhqr~~~~~~~~~~~~~~~~~~~~~~~E8787NEOnPQMORbmqtxzywwtuxV~~~~~~~~~~~~~~~~~~~~~A857FcZKaUVRSRYfgox__--urx-V~~~~~~~~~~~~~~~~~~~~6A65KblPEOQVWSSUXhpw___hiodW~~~~~~~~~~~~~~~~~~~~~C5B7amSAXXXWTPPWhjmw-_nNRA~~~~~~~~~~~~~~~~~~~~~~E5B8QdeTKNYVTPQUcehqy-wcQD~~~~~~~~~~~~~~~~~~~~~~DB97JoWbfOcYVRSZbbeipUKSeR~~~~~~~~~~~~~~~~~~~~~~~B85DtseZdjeYRSacbZcV5699C~~~~~~~~~~~~~~~~~~~~~~~8A6DozvispldTRVZXUXXXfjX~~~~~~~~~~~~~~~~~~~~~~~~~8AEfyxkmtulVNNQPLPbpZNb~~~~~~~~~~~~~~~~~~~~~~~~~~DIWsvrmttoUJFGGGNZkoeQ~~~~~~~~~~~~~~~~~~~~~~~~~~~ERlruiihcOHB9BCFQmvyl~~~~~~~~~~~~~~~~~~~~~~~~~~~~HfltfRaYLGC87757HPVV~~~~~~~~~~~~~~~~~~~~~~~~~~~~~YgqgMKTOID9766547BC~~~~~~~~~~~~~~~~~~~~~~~~~~~~~HcmgLDHLJFA886664~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~XieLC8EHF87456~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~QfZLFCAHH8323~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~8QfYNJHFEHB75~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~HWcXPOOLDC98B~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~9KUYWSTUTMFBBGC~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~BHOUWVTUYXRNLJMG~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~HNRUZZWWWXYSNMMRP~~~~~~~~~~~~~~~~~~~~~~~~~~~~~CQUbhiikeabZXUQPRUYZ~~~~~~~~~~~~~~~~~~~~~~~~~~~MWcjortwwpjjieZSSYWaijW~~~~~~~~~~~~~~~~~~~~~~~FTaiquwwy__yssvrlcglacjjmnU~~~~~~~~~~~~~~~~~~~~RYXagpuvuwwvvtnoppmrqngddcejgP~~~~~~~~~~~~~~~~~Udceiijlloqpmkloprtsntxvtqlgmxunf~~~~~~~~~~~~~~~hebfhjmnnswrjjnvwwwqnrvvyyuoilxxspX~~~~~~~~~~~~gecbbdlppooojimquvwuonrrxy-zvtnmuyvsj~~~~~~~~~~ifdbaaiuvuqonkmquxwvuqooptuwxwxvqmqtqjb~~~~~~~~diebYXZnyzxurrqptwxwussqmlsvvwxxwtpkkjgaK~~~~~~VqjaUUUZkruwusrtsuvxvspqplimxxyxwvvrkfdZWS~~~~~~urgUQPRYfjlnppsrrtvwtqonoldatxywwvvsleYTSS~~~~~bxsdPNNQUadeegjmkmtvxvspmliaQiptvvuusmdWNMOD~~~~yzsYLKLOTWYZYXXYYbmuwwuqjhdXQbpsvutsqmdVJGKE~~~~_zpSIHIMPSTUTQMLMRbksutqmhdXPTotutsrpjeUJAFC~~~W_zjNFFHKMNOPOICAEJOWelopnieWRNeoqqqnkgZRJ6AA~~~f_zfJDEGHKKKKIA427BFLPVbijheXTPReijiffbUNG487~~~k_xaDABEEFFFGB510248CFIOUZaZVSNIPRUXXWUOJC475~~~r_vTA89BDDBB9510001258AFIMOONLICDEILNPOKE879~~~~wzrN8778BB876200000012479BDDEFC7759CFHHEAADC~~'
};
const { start, change, pick, node, follow, play, every } = App.PK;

const CODE = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_', GW = 48, GH = 56;
const FINE = { s: 14, m: 29, l: 54 }, BIG = 8;         // dots across
/* across, turn of the raster, size of the dots, second colour, evenness (1 = all dots the same, no picture) */
const goal = (m) => {
  const f = FINE[m.t];
  return { now: [f, 0.26, 1, 0, 0], moving: [f, 0.5, 1, 1, 0], earlier: [f * 0.86, 0.26, 0.74, 0, 0], away: [f * 0.86, 0.26, 0.34, 0, 1], hidden: [m.small ? 6 : BIG, 0.26, 1.04, 0, 0] }[m.look].concat(m.look === 'earlier' || m.look === 'away' ? 1 : 0);
};
/** Brightness 0..1 at a point of the portrait, less than 0 = beside the person. */
function tone(grid, u, v, r) {
  const x0 = u * GW, y0 = v * GH;
  if (r < 1.4) {                                         // fine: between the four nearest fields
    const a = x0 - 0.5, b = y0 - 0.5, i = Math.floor(a), j = Math.floor(b), p = a - i, q = b - j;
    const g = (x, y) => (x < 0 || y < 0 || x >= GW || y >= GH ? -1 : CODE.indexOf(grid[y * GW + x]));
    const f = [g(i, j), g(i + 1, j), g(i, j + 1), g(i + 1, j + 1)], k = [(1 - p) * (1 - q), p * (1 - q), (1 - p) * q, p * q];
    let s = 0, w = 0;
    f.forEach((t, z) => { if (t >= 0) { s += t * k[z]; w += k[z]; } });
    return w > 0.5 ? s / w / 63 : -1;
  }
  let sum = 0, n = 0, out = 0;
  const step = r / 2;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const x = Math.floor(x0 + i * step), y = Math.floor(y0 + j * step);
    const c = x < 0 || y < 0 || x >= GW || y >= GH ? -1 : CODE.indexOf(grid[y * GW + x]);
    if (c < 0) out++; else { sum += c / 63; n++; }
  }
  return n > out ? sum / n : -1;
}
function print(m, s) {
  m.now = s;
  const c = m.can, x = c.getContext('2d'), F = m.F, r = c.width / F.w;
  const css = getComputedStyle(document.documentElement), ink = (n) => css.getPropertyValue(n).trim() || 'currentColor';
  const light = (m.ctx.T || {}).scheme === 'dark';      // light ink on a dark page: the dots are the light
  const [across, turn, size, second, even, old] = s, cell = F.w / across, cos = Math.cos(turn), sin = Math.sin(turn);
  x.setTransform(r, 0, 0, r, 0, 0);
  x.clearRect(0, 0, F.w, F.h);
  const plate = (color, dx, dy, a, k, power) => {
    const co = Math.cos(a), si = Math.sin(a), n = Math.ceil(across * 0.95 + 2);
    x.fillStyle = color;
    x.beginPath();
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
      const px = F.w / 2 + (i * co - j * si) * cell, py = F.h / 2 + (i * si + j * co) * cell;
      if (px < -cell || py < -cell || px > F.w + cell || py > F.h + cell) continue;
      let t = tone(m.grid, px / F.w, py / F.h, GW / across);
      if (t < 0) continue;
      if (light) t = 0.16 + 0.84 * t; // the dark side of a person stays a person on a dark page
      const wobble = 1 + (((i * 7 + j * 13) & 7) - 3.5) * 0.012, dark = Math.pow(light ? t : 1 - t, power);
      const q = cell * 0.7 * Math.sqrt(dark * (1 - even) + 0.5 * even) * k * wobble;
      if (q < cell * 0.07) continue;
      x.moveTo(px + dx + q, py + dy);
      x.arc(px + dx, py + dy, q, 0, 6.2832);
    }
    x.fill();
  };
  if (second > 0.01) plate(ink(m.ctx.T.pop === m.ctx.T.ink || light ? '--alt' : '--pop'), F.w * 0.085 * second, F.w * -0.025 * second, turn + 0.5, 1, 0.8);
  plate(ink(old > 0.5 ? '--ink2' : '--ink'), 0, 0, turn, size, light ? 1.45 : 1.35);
}
function draw(m, ms, opens) {
  const from = m.now || goal(m), to = goal(m);
  play(m, opens ? 1500 : ms, (v) => print(m, to.map((b, i) => (i === 0 ? 1 / (1 / from[0] + (1 / b - 1 / from[0]) * v) : from[i] + (b - from[i]) * v))));
}

App.add('person', 'dots', {
  css: `.v-person-dots{position:relative;display:inline-block;vertical-align:top;flex:none}
    .v-person-dots i,.v-person-dots canvas,.v-person-dots img{position:absolute;display:block;pointer-events:none}
    .v-person-dots small{position:absolute;display:block;font-size:13px;line-height:17px;color:var(--ink2)}
    .v-person-dots .cut{overflow:hidden}`,
  render(p, opt, ctx) {
    const m = start('dots', p, opt, ctx, GW / GH, GW / GH), F = m.F;
    m.grid = pick(PORTRAIT, p);
    m.can = node(m.form, 0, 0, F.w, F.h, {}, 'canvas');
    const r = m.small ? 3 : 2;
    m.can.width = Math.round(F.w * r); m.can.height = Math.round(F.h * r);
    print(m, goal(m));
    follow(m, (x, y) => { const a = m.now, b = goal(m); b[1] += x * 0.12; b[0] *= 1 - Math.abs(y) * 0.05; play(m, 360, (v) => print(m, b.map((q, i) => a[i] + (q - a[i]) * v))); });
    return m.el;
  },
  update(el, p, opt) { change(el, opt, draw); }
});
}
