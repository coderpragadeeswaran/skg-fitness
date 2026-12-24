import { App } from './app';
/* The scenes: one photo, one crop, and the right place for the words in it. For the landing page and for a new picture on every open.
   Checked by eye with "Praga, you in?" and "Tomasz, you in?" in all ten letter sets, at 390 x 844, 390 x 620 and 1280 x 800
   (pictures: findings/scenes-phone.jpg, scenes-laptop.jpg).

   HOW TO ADD A SCENE: copy one entry, give it a new id, name a photo from js/photos.js, then set for phone and laptop:
     pos    the point of the photo that stands in the middle of the screen (0..1)      zoom  1 = the photo just covers the screen
     text   box for the big words, parts of the screen. The words fill it: as large as width AND height allow, 1 or 2 lines.
            at:'bottom' = the words stand on the lower edge of the box (on a horizon). Without it they begin at the top.  align:'right' = right edge
     tone   colour of the big words: 'light' or 'dark'
     small  where the one sentence begins (x, y) and how wide it may be.  small.tone only if it differs from tone
            The sentence always ends above the button: App.sceneLook() moves it up on a short phone, and the words give way
     shade  soft dark (or, for dark words, light) veil: top, bottom, all = strength 0..1, c = its colour "r,g,b". App.sceneLook() makes the css
     behind:false = the words stand in front of the person (default: behind, when the photo has a cut-out)
   fx (one for the whole scene): dust | water | streaks | glow | sun | rain | none
   tags: sky wall ground stairs street home ride walk sand sun night water, faceless = no face can be seen
   Order does not matter: App.nextScene(tag) shows every scene once before one comes again. */
App.sceneList = [
  {id:'roof', photo:'tall01', fx:'water', tags:['sky','walk','sun','water','faceless'],
    phone:{pos:[.53,.5], zoom:1, text:{x:.06,y:.08,w:.88,h:.27}, tone:'light', small:{x:.06,y:.7,w:.8}, shade:{top:.55,c:'59,8,48'}},
    laptop:{pos:[.6,.33], zoom:1, text:{x:.36,y:.09,w:.5,h:.42}, tone:'light', small:{x:.05,y:.7,w:.28}, shade:{top:.55,c:'59,8,48'}}},
  {id:'roof-close', photo:'tall01', fx:'sun', tags:['sky','walk','sun','faceless'],
    phone:{pos:[.53,.4], zoom:1.75, text:{x:.05,y:.1,w:.9,h:.3}, tone:'light', small:{x:.06,y:.72,w:.8}, shade:{top:.55,bottom:.6,c:'59,8,48'}},
    laptop:{pos:[.36,.3], zoom:1.3, text:{x:.05,y:.12,w:.6,h:.5}, tone:'light', small:{x:.05,y:.72,w:.3}, shade:{top:.55,c:'59,8,48'}}},
  {id:'carpet', photo:'wide07', fx:'none', tags:['home','ground'],
    phone:{pos:[.6,.5], zoom:1, text:{x:.06,y:.06,w:.88,h:.25}, tone:'light', small:{x:.06,y:.73,w:.8}, shade:{bottom:.45}},
    laptop:{pos:[.5,.5], zoom:1, text:{x:.56,y:.09,w:.4,h:.38}, tone:'light', small:{x:.7,y:.7,w:.26}}},
  {id:'red-wall', photo:'wide08', fx:'sun', tags:['wall','sun'],
    phone:{pos:[.565,.5], zoom:1, text:{x:.06,y:.055,w:.88,h:.19}, tone:'light', small:{x:.06,y:.76,w:.86}, shade:{bottom:.7,c:'70,8,0'}},
    laptop:{pos:[.5,.5], zoom:1, text:{x:.05,y:.11,w:.5,h:.44}, tone:'light', small:{x:.75,y:.12,w:.21}}},
  {id:'track-shadow', photo:'det04', fx:'sun', tags:['ground','sun','walk','faceless'],
    phone:{pos:[.46,.5], zoom:1, text:{x:.06,y:.14,w:.88,h:.27}, tone:'light', small:{x:.06,y:.065,w:.88,tone:'dark'}, shade:{all:.24,c:'120,20,0'}},
    laptop:{pos:[.5,.3], zoom:1, text:{x:.12,y:.12,w:.76,h:.46}, tone:'light', small:{x:.05,y:.7,w:.26,tone:'dark'}, shade:{all:.24,c:'120,20,0'}}},
  {id:'track-close', photo:'det04', fx:'sun', tags:['ground','sun','walk','faceless'],
    phone:{pos:[.46,.4], zoom:1.45, text:{x:.05,y:.42,w:.9,h:.26}, tone:'light', small:{x:.06,y:.065,w:.86,tone:'dark'}, shade:{all:.24,c:'120,20,0'}},
    laptop:{pos:[.6,.3], zoom:1.25, text:{x:.44,y:.16,w:.5,h:.46}, tone:'light', small:{x:.62,y:.7,w:.3,tone:'dark'}, shade:{all:.24,c:'120,20,0'}}},
  {id:'ridge', photo:'wide05', fx:'none', tags:['sky','walk','sun','faceless'],
    phone:{pos:[.36,.5], zoom:1, text:{x:.05,y:.5,w:.9,h:.29,at:'bottom'}, tone:'dark', small:{x:.06,y:.08,w:.8}},
    laptop:{pos:[.5,.5], zoom:1, text:{x:.04,y:.34,w:.5,h:.46,at:'bottom'}, tone:'dark', small:{x:.05,y:.115,w:.3}}},
  {id:'bare-tree', photo:'wide05', fx:'none', tags:['sky','street','faceless'],
    phone:{pos:[.78,.5], zoom:1, text:{x:.06,y:.12,w:.88,h:.32}, tone:'dark', small:{x:.06,y:.72,w:.8,tone:'light'}},
    laptop:{pos:[.62,.4], zoom:1.2, text:{x:.05,y:.12,w:.7,h:.52}, tone:'dark', small:{x:.62,y:.74,w:.3,tone:'light'}}},
  {id:'bowl', photo:'tall06', fx:'none', tags:['ground','walk','street','sun','faceless'],
    phone:{pos:[.62,.6], zoom:1.25, text:{x:.08,y:.6,w:.86,h:.17}, tone:'light', small:{x:.06,y:.42,w:.4,tone:'dark'}},
    laptop:{pos:[.5,.52], zoom:1, text:{x:.5,y:.6,w:.45,h:.34,align:'right'}, tone:'light', small:{x:.05,y:.5,w:.26,tone:'dark'}}},
  {id:'bowl-close', photo:'tall06', fx:'none', tags:['ground','walk','street','sun','faceless'],
    phone:{pos:[.55,.43], zoom:1.9, text:{x:.08,y:.24,w:.84,h:.27}, tone:'dark', small:{x:.06,y:.67,w:.6}},
    laptop:{pos:[.55,.42], zoom:1.35, text:{x:.24,y:.2,w:.6,h:.42}, tone:'dark', small:{x:.05,y:.72,w:.26}}},
  {id:'evening-street', photo:'walk01', fx:'glow', tags:['street','walk','night','faceless'],
    phone:{pos:[.541,.5], zoom:1, text:{x:.05,y:.06,w:.86,h:.25}, tone:'light', small:{x:.06,y:.73,w:.8}, shade:{bottom:.45}},
    laptop:{pos:[.5,.5], zoom:1, text:{x:.05,y:.12,w:.62,h:.5}, tone:'light', small:{x:.05,y:.7,w:.28}}},
  {id:'corridor', photo:'walk02', fx:'sun', tags:['street','wall','walk','sun'],
    phone:{pos:[.5,.52], zoom:1, text:{x:.06,y:.08,w:.88,h:.27}, tone:'light', small:{x:.06,y:.75,w:.86}, shade:{top:.4,bottom:.7,c:'46,16,2'}},
    laptop:{pos:[.5,.56], zoom:1, text:{x:.58,y:.12,w:.38,h:.46}, tone:'light', small:{x:.77,y:.7,w:.2}, shade:{top:.35,bottom:.8,c:'46,16,2'}}},
  {id:'corridor-close', photo:'walk02', fx:'sun', tags:['street','wall','walk','sun'],
    phone:{pos:[.5,.52], zoom:1.9, text:{x:.05,y:.1,w:.9,h:.28}, tone:'light', small:{x:.06,y:.76,w:.86}, shade:{top:.35,bottom:.75,c:'46,16,2'}},
    laptop:{pos:[.72,.52], zoom:1.5, text:{x:.39,y:.14,w:.57,h:.5}, tone:'light', small:{x:.68,y:.72,w:.28}, shade:{top:.35,bottom:.4,c:'46,16,2'}}},
  {id:'teal-stairs', photo:'walk03', fx:'dust', tags:['stairs','wall','walk','sun','faceless'],
    phone:{pos:[.5,.5], zoom:1, text:{x:.06,y:.08,w:.88,h:.24}, tone:'light', small:{x:.06,y:.71,w:.52,tone:'dark'}, shade:{top:.5,c:'4,14,16'}},
    laptop:{pos:[.5,.5], zoom:1, text:{x:.5,y:.5,w:.46,h:.38}, tone:'light', small:{x:.05,y:.115,w:.2}}},
  {id:'teal-wall', photo:'walk03', fx:'sun', tags:['stairs','wall','sun','faceless'],
    phone:{pos:[.66,.4], zoom:1.2, text:{x:.22,y:.56,w:.72,h:.23}, tone:'light', small:{x:.06,y:.066,w:.84}, shade:{bottom:.4}},
    laptop:{pos:[.62,.36], zoom:1.35, text:{x:.52,y:.48,w:.44,h:.4}, tone:'light', small:{x:.05,y:.115,w:.18}}},
  {id:'dog-walk', photo:'walk04', fx:'sun', tags:['sand','ground','walk','sun','faceless'],
    phone:{pos:[.66,.5], zoom:1, text:{x:.06,y:.08,w:.88,h:.27}, tone:'light', small:{x:.06,y:.73,w:.84}, shade:{top:.45,bottom:.55,c:'46,16,2'}},
    laptop:{pos:[.6,.5], zoom:1, text:{x:.44,y:.6,w:.52,h:.34}, tone:'light', small:{x:.74,y:.1,w:.22}, shade:{top:.45,bottom:.5,c:'46,16,2'}}},
  {id:'pavement', photo:'walk05', fx:'none', tags:['ground','street','stairs','walk','sun','faceless'],
    phone:{pos:[.46,.5], zoom:1, text:{x:.06,y:.07,w:.88,h:.22}, tone:'light', small:{x:.06,y:.69,w:.86,tone:'dark'}},
    laptop:{pos:[.5,.5], zoom:1, text:{x:.04,y:.11,w:.46,h:.4}, tone:'light', small:{x:.78,y:.7,w:.2}}},
  {id:'old-stairs', photo:'walk05', fx:'none', tags:['stairs','street','walk','sun','faceless'],
    phone:{pos:[.82,.4], zoom:1, text:{x:.06,y:.5,w:.88,h:.23}, tone:'light', small:{x:.06,y:.76,w:.86}, shade:{bottom:.7,all:.45}},
    laptop:{pos:[.62,.2], zoom:1.7, text:{x:.05,y:.12,w:.45,h:.5}, tone:'light', small:{x:.78,y:.7,w:.2}}},
  {id:'passage', photo:'ride01', fx:'dust', tags:['street','ride','wall','faceless'],
    phone:{pos:[.405,.5], zoom:1, text:{x:.05,y:.62,w:.9,h:.2}, tone:'light', small:{x:.06,y:.065,w:.8}, shade:{top:.7,bottom:.6}},
    laptop:{pos:[.47,.5], zoom:1, text:{x:.33,y:.56,w:.5,h:.36}, tone:'light', small:{x:.74,y:.72,w:.22}, shade:{bottom:.5}}},
  {id:'bricks', photo:'ride01', fx:'sun', tags:['street','ride','wall','faceless'],
    phone:{pos:[.58,.5], zoom:1.1, text:{x:.36,y:.1,w:.6,h:.32}, tone:'light', small:{x:.06,y:.75,w:.84}, shade:{bottom:.55}},
    laptop:{pos:[.62,.5], zoom:1.35, text:{x:.56,y:.12,w:.4,h:.5}, tone:'light', small:{x:.62,y:.72,w:.3}}},
  {id:'night-ride', photo:'ride02', fx:'streaks', tags:['street','ride','night'],
    phone:{pos:[.5,.5], zoom:1, text:{x:.05,y:.08,w:.9,h:.26}, tone:'light', small:{x:.06,y:.74,w:.8}, shade:{bottom:.3}},
    laptop:{pos:[.5,.5], zoom:1, text:{x:.2,y:.1,w:.6,h:.46}, tone:'light', small:{x:.05,y:.72,w:.24}}},
  {id:'handlebar', photo:'ride03', fx:'none', tags:['ground','ride','sun','street','faceless'],
    phone:{pos:[.5,.5], zoom:1, text:{x:.08,y:.13,w:.84,h:.26}, tone:'dark', small:{x:.08,y:.068,w:.84}},
    laptop:{pos:[.5,.42], zoom:1, text:{x:.08,y:.12,w:.5,h:.44}, tone:'dark', small:{x:.72,y:.12,w:.22}}},
  {id:'from-above', photo:'ride04', fx:'none', tags:['ground','ride','street','faceless'],
    phone:{pos:[.47,.5], zoom:1, text:{x:.08,y:.43,w:.84,h:.26}, tone:'light', small:{x:.08,y:.74,w:.84}, shade:{bottom:.4}},
    laptop:{pos:[.5,.36], zoom:1, text:{x:.06,y:.46,w:.6,h:.44}, tone:'light', small:{x:.72,y:.7,w:.24}, shade:{bottom:.3}}},
  {id:'city-lights', photo:'ride05', fx:'streaks', tags:['street','ride','night'],
    phone:{pos:[.36,.5], zoom:1, text:{x:.06,y:.07,w:.88,h:.21}, tone:'light', small:{x:.06,y:.75,w:.86}, shade:{top:.78,bottom:.75,c:'6,14,26'}},
    laptop:{pos:[.5,.5], zoom:1, text:{x:.48,y:.3,w:.48,h:.42}, tone:'light', small:{x:.7,y:.74,w:.26}, shade:{top:.6,bottom:.7,c:'6,14,26'}}},
  {id:'on-the-mat', photo:'home01', fx:'dust', tags:['home','sun','faceless'],
    phone:{pos:[.5,.5], zoom:1, text:{x:.06,y:.08,w:.88,h:.27}, tone:'light', small:{x:.06,y:.75,w:.84}, shade:{bottom:.75,c:'30,8,8'}},
    laptop:{pos:[.5,.5], zoom:1, text:{x:.05,y:.1,w:.6,h:.35}, tone:'light', small:{x:.05,y:.74,w:.26}}},
  {id:'sunday-room', photo:'home02', fx:'dust', tags:['home','sun'],
    phone:{pos:[.47,.5], zoom:1, text:{x:.06,y:.07,w:.88,h:.22}, tone:'light', small:{x:.06,y:.75,w:.84}, shade:{top:.85,bottom:.7,c:'34,14,4'}},
    laptop:{pos:[.5,.5], zoom:1, text:{x:.05,y:.1,w:.5,h:.4}, tone:'light', small:{x:.05,y:.74,w:.24}, shade:{top:.5,bottom:.4,c:'34,14,4'}}},
  {id:'by-the-window', photo:'home03', fx:'sun', tags:['home','sun','faceless'],
    phone:{pos:[.69,.5], zoom:1, text:{x:.05,y:.06,w:.9,h:.17}, tone:'light', small:{x:.06,y:.76,w:.86}, shade:{top:.3,bottom:.85}},
    laptop:{pos:[.5,.5], zoom:1, text:{x:.05,y:.66,w:.5,h:.28}, tone:'light', small:{x:.05,y:.115,w:.26}, shade:{bottom:.3}}},
  {id:'bare-feet', photo:'home04', fx:'sun', tags:['home','ground','sun','faceless'],
    phone:{pos:[.5,.5], zoom:1, text:{x:.06,y:.1,w:.88,h:.25}, tone:'light', small:{x:.06,y:.365,w:.66}},
    laptop:{pos:[.5,.45], zoom:1, text:{x:.05,y:.11,w:.9,h:.4}, tone:'light', small:{x:.42,y:.6,w:.26,tone:'dark'}}},
  {id:'stone-arch', photo:'pair02', fx:'sun', tags:['street','walk','sun','faceless'],
    phone:{pos:[.365,.5], zoom:1, text:{x:.2,y:.065,w:.62,h:.23}, tone:'dark', small:{x:.06,y:.76,w:.86,tone:'light'}, shade:{bottom:.7}},
    laptop:{pos:[.5,.5], zoom:1, text:{x:.52,y:.16,w:.44,h:.46}, tone:'light', small:{x:.62,y:.68,w:.3}}},
  {id:'light-stairs', photo:'road01', fx:'sun', tags:['stairs','wall','sun','faceless'],
    phone:{pos:[.78,.5], zoom:1, text:{x:.06,y:.08,w:.8,h:.26}, tone:'light', small:{x:.06,y:.75,w:.86}, shade:{top:.5,bottom:.8,c:'4,18,18'}},
    laptop:{pos:[.5,.5], zoom:1, text:{x:.05,y:.12,w:.56,h:.5}, tone:'light', small:{x:.05,y:.7,w:.3}}},
  {id:'open-road', photo:'road02', fx:'none', tags:['sky','ground','street','sun','faceless'],
    phone:{pos:[.36,.5], zoom:1, text:{x:.06,y:.14,w:.88,h:.3}, tone:'dark', small:{x:.06,y:.74,w:.84,tone:'light'}, shade:{bottom:.45}},
    laptop:{pos:[.5,.5], zoom:1, text:{x:.05,y:.12,w:.6,h:.46}, tone:'dark', small:{x:.05,y:.76,w:.28,tone:'light'}}},
  {id:'horizon', photo:'road02', fx:'none', tags:['sky','ground','street','sun','faceless'],
    phone:{pos:[.36,.6], zoom:1.2, text:{x:.05,y:.305,w:.9,h:.29,at:'bottom'}, tone:'dark', small:{x:.06,y:.08,w:.8}},
    laptop:{pos:[.4,.58], zoom:1.15, text:{x:.08,y:.16,w:.86,h:.44,at:'bottom'}, tone:'dark', small:{x:.72,y:.12,w:.22}}},
  {id:'low-sun', photo:'tall03', fx:'sun', tags:['sky','walk','sun','faceless'],
    phone:{pos:[.52,.5], zoom:1, text:{x:.05,y:.12,w:.9,h:.3}, tone:'dark', small:{x:.06,y:.75,w:.84,tone:'light'}, shade:{bottom:.45,c:'46,16,2'}},
    laptop:{pos:[.52,.36], zoom:1, text:{x:.14,y:.09,w:.76,h:.46}, tone:'dark', small:{x:.05,y:.72,w:.3,tone:'light'}}},
  {id:'long-shadow', photo:'tall03', fx:'sun', tags:['ground','walk','sun','faceless'],
    phone:{pos:[.52,.64], zoom:1.4, text:{x:.06,y:.5,w:.88,h:.24}, tone:'light', small:{x:.06,y:.76,w:.8}, shade:{bottom:.7,c:'46,16,2'}},
    laptop:{pos:[.62,.55], zoom:1.15, text:{x:.05,y:.52,w:.45,h:.4}, tone:'light', small:{x:.7,y:.74,w:.26}, shade:{bottom:.7,c:'46,16,2'}}},
  {id:'night-track', photo:'wide01', fx:'streaks', tags:['night','walk','ground'],
    phone:{pos:[.55,.5], zoom:1, text:{x:.05,y:.28,w:.8,h:.25}, tone:'light', small:{x:.06,y:.74,w:.6}, shade:{bottom:.5}},
    laptop:{pos:[.5,.5], zoom:1, text:{x:.04,y:.14,w:.66,h:.5}, tone:'light', small:{x:.05,y:.7,w:.26}}},
  {id:'street-race', photo:'wide03', fx:'streaks', tags:['street','walk'],
    phone:{pos:[.31,.5], zoom:1, text:{x:.05,y:.05,w:.9,h:.18}, tone:'dark', small:{x:.06,y:.75,w:.86,tone:'light'}, shade:{top:.3,bottom:.6}},
    laptop:{pos:[.45,.5], zoom:1, text:{x:.52,y:.1,w:.44,h:.42}, tone:'dark', small:{x:.68,y:.72,w:.28,tone:'light'}, shade:{top:.55,bottom:.6}}},
  {id:'forest-lamp', photo:'wide06', fx:'glow', tags:['street','night','walk','faceless'],
    phone:{pos:[.6,.5], zoom:1, text:{x:.06,y:.27,w:.88,h:.24}, tone:'light', small:{x:.06,y:.76,w:.84}, shade:{bottom:.6}},
    laptop:{pos:[.5,.5], zoom:1, text:{x:.1,y:.2,w:.6,h:.46}, tone:'light', small:{x:.05,y:.74,w:.24}}},
  {id:'forest-road', photo:'wide06', fx:'glow', tags:['ground','street','night','faceless'],
    phone:{pos:[.4,.62], zoom:1.35, text:{x:.06,y:.46,w:.88,h:.26}, tone:'light', small:{x:.06,y:.77,w:.84}},
    laptop:{pos:[.24,.66], zoom:2.1, text:{x:.3,y:.3,w:.6,h:.44}, tone:'light', small:{x:.05,y:.74,w:.24}}},
  {id:'dancer', photo:'cut04', fx:'sun', tags:['night','home'],
    phone:{pos:[.5,.5], zoom:1, text:{x:.05,y:.13,w:.9,h:.28}, tone:'light', small:{x:.06,y:.065,w:.84}},
    laptop:{pos:[.5,.42], zoom:1, text:{x:.05,y:.12,w:.9,h:.42}, tone:'light', small:{x:.05,y:.74,w:.26}}},
  {id:'morning', photo:'cut07', fx:'sun', tags:['home','sun'],
    phone:{pos:[.52,.5], zoom:1, text:{x:.06,y:.06,w:.88,h:.27}, tone:'dark', small:{x:.06,y:.78,w:.84}},
    laptop:{pos:[.5,.45], zoom:1, text:{x:.04,y:.11,w:.4,h:.34}, tone:'dark', small:{x:.05,y:.7,w:.18}}},
  {id:'bare-heel', photo:'det02', fx:'dust', tags:['home','ground','sun','faceless'],
    phone:{pos:[.6,.5], zoom:1, text:{x:.06,y:.635,w:.88,h:.17}, tone:'light', small:{x:.06,y:.565,w:.86,tone:'dark'}},
    laptop:{pos:[.56,.42], zoom:1, text:{x:.04,y:.12,w:.36,h:.44}, tone:'light', small:{x:.68,y:.78,w:.28,tone:'dark'}}},
  {id:'loud-laugh', photo:'face1', fx:'none', tags:['street','walk','face'],
    phone:{pos:[.52,.52], zoom:1, text:{x:.06,y:.075,w:.88,h:.24}, tone:'light', small:{x:.06,y:.74,w:.8}, shade:{top:.3,bottom:.75}},
    laptop:{pos:[.42,.42], zoom:1, text:{x:.04,y:.12,w:.42,h:.5}, tone:'light', small:{x:.05,y:.72,w:.26}, shade:{bottom:.4}}},
  {id:'head-back', photo:'face2', fx:'none', tags:['walk','home','face'],
    phone:{pos:[.48,.52], zoom:1, text:{x:.06,y:.075,w:.88,h:.25}, tone:'light', small:{x:.06,y:.76,w:.84}, shade:{bottom:.75}},
    laptop:{pos:[.5,.52], zoom:1, text:{x:.05,y:.1,w:.9,h:.4}, tone:'light', small:{x:.05,y:.74,w:.26}, shade:{bottom:.5}}},
  {id:'arm-in-arm', photo:'friends1', fx:'none', tags:['street','walk','face'],
    phone:{pos:[.52,.55], zoom:1, text:{x:.05,y:.07,w:.86,h:.2}, tone:'light', small:{x:.06,y:.76,w:.84}, shade:{top:.55,bottom:.75}},
    laptop:{pos:[.5,.5], zoom:1, text:{x:.05,y:.12,w:.3,h:.44}, tone:'light', small:{x:.05,y:.74,w:.24}, shade:{bottom:.5}}},
  {id:'blue-wall', photo:'rider1', fx:'none', tags:['street','ride','wall','sun','face'],
    phone:{pos:[.5,.5], zoom:1, text:{x:.05,y:.07,w:.9,h:.25}, tone:'light', small:{x:.06,y:.78,w:.84}, shade:{bottom:.7}},
    laptop:{pos:[.5,.62], zoom:1, text:{x:.04,y:.1,w:.92,h:.3}, tone:'light', small:{x:.05,y:.78,w:.26}, shade:{bottom:.5}}},
  {id:'big-stride', photo:'old1', fx:'none', tags:['street','walk','wall','sun','face'],
    phone:{pos:[.54,.5], zoom:1, text:{x:.05,y:.07,w:.9,h:.21}, tone:'light', small:{x:.06,y:.78,w:.84}, shade:{top:.35,bottom:.6}},
    laptop:{pos:[.5,.55], zoom:1, text:{x:.05,y:.1,w:.9,h:.4}, tone:'light', small:{x:.05,y:.76,w:.26}, shade:{top:.3,bottom:.5}}},
  {id:'big-sky', photo:'dune1', fx:'none', tags:['sky','sand','walk','faceless'],
    phone:{pos:[.53,.5], zoom:1, text:{x:.05,y:.2,w:.9,h:.42}, tone:'light', small:{x:.06,y:.09,w:.8}, shade:{bottom:.3}},
    laptop:{pos:[.53,.72], zoom:1, text:{x:.05,y:.12,w:.9,h:.46}, tone:'light', small:{x:.05,y:.7,w:.26,tone:'light'}}},
  {id:'peak', photo:'ridge1', fx:'none', tags:['sky','ground','walk','sun','faceless'],
    phone:{pos:[.46,.5], zoom:1, text:{x:.05,y:.085,w:.9,h:.21}, tone:'dark', small:{x:.06,y:.76,w:.84,tone:'light'}, shade:{bottom:.7}},
    laptop:{pos:[.5,.36], zoom:1, text:{x:.05,y:.06,w:.9,h:.3}, tone:'dark', small:{x:.05,y:.76,w:.26,tone:'light'}, shade:{bottom:.6}}}
];

/** Everything of a scene in px, ready for css. App.sceneLook(scene, 'phone', 390, 844, heightOfTheSentence) ->
    { big:{x,y,w,h,at,align}, tone, small:{x,y,w}, smallTone, under, over }
    under = css background for a layer BETWEEN photo and words, over = css background for a layer over the person, below the sentence and the button ('' = none) */
App.sceneLook = function (scene, device, W, H, smallH) {
  const p = scene[device === 'laptop' ? 'laptop' : 'phone'], t = p.text, photo = (App.photos || {})[scene.photo] || {}, s = p.shade || {};
  const phone = device !== 'laptop', sh = smallH || (phone ? 70 : 84), room = phone ? 150 : 132;
  const veil = (side) => {
    if (!s[side]) return '';
    const light = side === 'bottom' ? (p.small.tone || p.tone) : p.tone, c = light === 'light' ? s.c || '0,0,0' : '255,255,255';
    const stops = [0, .16, .32, .5, .68, .84, 1].map((x) => `rgba(${c},${(s[side] * x * x * (3 - 2 * x)).toFixed(3)}) ${side === 'top' ? ((1 - x) * 62).toFixed(1) : (52 + x * 40).toFixed(1)}%`);
    return `linear-gradient(${(side === 'top' ? stops.reverse() : stops).join(',')})`;
  };
  const small = Math.min(p.small.y * H, H - room - sh), big = { y: t.y * H, h: t.h * H };
  if (p.small.y >= t.y + t.h - .001 && small < big.y + big.h + 10) {                 // short phone: the words give way to the sentence
    const end = small - 10; big.y = Math.max(0, Math.min(big.y, end - big.h * .86)); big.h = end - big.y;
  }
  const flat = s.all ? `linear-gradient(rgba(${p.tone === 'light' ? s.c || '0,0,0' : '255,255,255'},${s.all}) 0 100%)` : '';
  const top = veil('top'), low = veil('bottom'), above = photo.cut && p.behind !== false && t.y + t.h < .56;   // low words must not get the veil on them
  return {
    big: { x: t.x * W, y: big.y, w: t.w * W, h: big.h, at: t.at || 'top', align: t.align || 'left' },
    tone: p.tone,
    small: { x: p.small.x * W, y: small, w: p.small.w * W },
    smallTone: p.small.tone || p.tone,
    under: [top, above ? '' : low, flat].filter(Boolean).join(',') || 'none',
    over: above && low ? low : 'none'
  };
};
