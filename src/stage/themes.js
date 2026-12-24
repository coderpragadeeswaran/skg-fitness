import { App } from './app';
/* The ten themes and the letter sets. ONE object per theme: every colour, font, corner and button value of the app
   comes from here. App.themeCss() turns them into css. To switch the whole app: <html data-theme="lamp">.
   Shapes are css text. They sit on ::before, so text and focus ring are never cut. Photos get the shape directly. */

App.themes = {
  cinema: {
    name: 'Last row', line: 'Quiet, dark, and one face in the light.', scheme: 'dark',
    colors: { bg: '#0E0E0F', bg2: '#1E1E20', ink: '#F1EFEA', ink2: '#A5A29C', pop: '#F6F2E6', popInk: '#0E0E0F', alt: '#7C1420', altInk: '#F6F2E6', line: '#6D6B67' },
    big: { font: 'F-Imbue', weight: 400, width: '100%', axes: '"opsz" 100', spacing: '-0.02em', height: 0.86, k: 1.84, digit: '.41em' },
    small: { font: 'F-Schibsted', weight: 430, bold: 650, size: '15.5px', height: 1.4, digit: 'auto' },
    move: { ease: 'cubic-bezier(.45,0,.25,1)', ms: 900, tempo: 1.2 },
    ground: 'var(--bg) url(ground/cinema.webp) 0 0/256px',
    shape: {
      panel: '-webkit-mask:linear-gradient(#0000,#000 34px calc(100% - 34px),#0000);mask:linear-gradient(#0000,#000 34px calc(100% - 34px),#0000)',
      panelWide: '-webkit-mask:linear-gradient(#0000,#000 64.6px calc(100% - 64.6px),#0000);mask:linear-gradient(#0000,#000 64.6px calc(100% - 64.6px),#0000)',
      photo: '-webkit-mask:linear-gradient(90deg,#0000,#000 16% 84%,#0000),linear-gradient(#0000,#000 12% 74%,#0000);-webkit-mask-composite:source-in;mask:linear-gradient(90deg,#0000,#000 16% 84%,#0000) intersect,linear-gradient(#0000,#000 12% 74%,#0000)',
      photoWide: '-webkit-mask:linear-gradient(90deg,#0000,#000 16% 84%,#0000),linear-gradient(#0000,#000 12% 74%,#0000);-webkit-mask-composite:source-in;mask:linear-gradient(90deg,#0000,#000 16% 84%,#0000) intersect,linear-gradient(#0000,#000 12% 74%,#0000)',
      tag: '-webkit-mask:linear-gradient(90deg,#0000,#000 14px calc(100% - 14px),#0000);mask:linear-gradient(90deg,#0000,#000 14px calc(100% - 14px),#0000)',
      button: '-webkit-mask:linear-gradient(90deg,#0000,#000 24% 76%,#0000);mask:linear-gradient(90deg,#0000,#000 24% 76%,#0000)',
      input: '-webkit-mask:linear-gradient(90deg,#0000,#000 24% 76%,#0000);mask:linear-gradient(90deg,#0000,#000 24% 76%,#0000)',
    },
    pad: { panel: '44px 22px 44px 22px', button: '12px 25% 12px 25%', tag: '6px 22px 6px 22px', input: '12px 25% 12px 25%', small: '9px 3em' },
    min: { button: 62, input: 52, tag: 30 },
    pressed: 'transform:scaleX(1.25)',
    extra: ['.th-input::after{display:none}', '.th-input::before{top:auto;height:2px}', '.th-btn:focus-visible::after{inset:auto 0 4px;height:3px;z-index:0}'],
  },
  lamp: {
    name: 'Red lamp', line: 'One red lamp. Everything else can wait.', scheme: 'dark',
    colors: { bg: '#A50E0A', bg2: '#1F0504', ink: '#FFF5F0', ink2: '#FFD3C5', pop: '#FFE1D6', popInk: '#2A0503', alt: '#FF6A4D', altInk: '#1F0504', line: '#FF6A4D' },
    big: { font: 'F-Truculenta', weight: 900, width: '75%', axes: 'normal', spacing: '-0.005em', height: 0.82, k: 1.84, digit: 'auto' },
    small: { font: 'F-Familjen', weight: 450, bold: 700, size: '16px', height: 1.4, digit: 'auto' },
    move: { ease: 'cubic-bezier(.45,0,.15,1)', ms: 700, tempo: 1.1 },
    ground: 'radial-gradient(95% 62% at 50% -2%,#C81A12 0,#A50E0A 45%,#7E0705 100%)',
    shape: {
      panel: 'border-radius:50% 50% 0 0/64px 64px 0 0',
      panelWide: 'border-radius:50% 50% 0 0/121.6px 121.6px 0 0',
      photo: 'border-radius:50%',
      photoWide: 'border-radius:50%',
      tag: 'border-radius:50%',
      button: 'border-radius:50%',
      input: 'border-radius:50%',
    },
    pad: { panel: '48px 40px 28px 40px', button: '18px 56px 18px 56px', tag: '7px 26px 7px 26px', input: '14px 56px 14px 56px', small: '11px 2.3em' },
    min: { button: 72, input: 60, tag: 30 },
    pressed: 'transform:scale(.96,.86);background:#FFF5F0',
  },
  backpage: {
    name: 'Back page', line: "Tomorrow's sports page, and you are on it.", scheme: 'light',
    colors: { bg: '#F3B3AA', bg2: '#DEE2DE', ink: '#15110F', ink2: '#5A2F2B', pop: '#005A9C', popInk: '#FFFFFF', alt: '#15110F', altInk: '#F3B3AA', line: '#15110F' },
    big: { font: 'F-AncizarSerif', weight: 900, width: '100%', axes: 'normal', spacing: '-0.03em', height: 0.82, k: 1.13, digit: 'auto' },
    small: { font: 'F-AncizarSans', weight: 480, bold: 750, size: '17px', height: 1.4, digit: '.54em' },
    move: { ease: 'cubic-bezier(.65,0,.2,1)', ms: 420, tempo: 0.95 },
    figure: { dark: '#0A2E4A', mid: '#3B78A6', light: '#E6EAE6' },                     // the moving figure: a statue in a colour that is never like skin
    ground: 'var(--bg) url(ground/backpage.webp) 0 0/256px',
    shape: {
      panel: 'clip-path:polygon(0 0,58% 0,58% 16px,80% 16px,80% 32px,100% 32px,100% 100%,42% 100%,42% calc(100% - 16px),0 calc(100% - 16px))',
      panelWide: 'clip-path:polygon(0 0,58% 0,58% 30.4px,80% 30.4px,80% 60.8px,100% 60.8px,100% 100%,42% 100%,42% calc(100% - 30.4px),0 calc(100% - 30.4px))',
      photo: 'clip-path:polygon(0 0,62% 0,62% 22px,82% 22px,82% 44px,100% 44px,100% 100%,38% 100%,38% calc(100% - 22px),0 calc(100% - 22px))',
      photoWide: 'clip-path:polygon(0 0,62% 0,62% 41.8px,82% 41.8px,82% 83.6px,100% 83.6px,100% 100%,38% 100%,38% calc(100% - 41.8px),0 calc(100% - 41.8px))',
      tag: 'clip-path:polygon(0 0,calc(100% - 18px) 0,calc(100% - 18px) 5px,100% 5px,100% 100%,18px 100%,18px calc(100% - 5px),0 calc(100% - 5px))',
      button: 'clip-path:polygon(0 0,calc(100% - 64px) 0,calc(100% - 64px) 9px,100% 9px,100% 100%,64px 100%,64px calc(100% - 9px),0 calc(100% - 9px))',
      input: 'clip-path:polygon(0 0,calc(100% - 64px) 0,calc(100% - 64px) 9px,100% 9px,100% 100%,64px 100%,64px calc(100% - 9px),0 calc(100% - 9px))',
    },
    pad: { panel: '40px 20px 30px 20px', button: '12px 22px 12px 22px', tag: '6px 10px 6px 10px', input: '12px 22px 12px 22px', small: '12px 18px' },
    min: { button: 62, input: 52, tag: 30 },
    pressed: 'transform:scale(.985)',
  },
  lane: {
    name: 'Bike lane', line: 'Thick white paint, and a road that goes on.', scheme: 'dark',
    colors: { bg: '#00623E', bg2: '#35393A', ink: '#FFFFFF', ink2: '#CDEBDA', pop: '#F6F7F2', popInk: '#06281B', alt: '#FFC62B', altInk: '#1A1C1C', line: '#F6F7F2' },
    big: { font: 'F-Anek', weight: 800, width: '75%', axes: 'normal', spacing: '-0.02em', height: 0.82, k: 1.45, digit: 'auto' },
    small: { font: 'F-Anek', weight: 500, bold: 750, size: '16.5px', height: 1.4, digit: 'auto' },
    move: { ease: 'cubic-bezier(.5,0,.1,1)', ms: 460, tempo: 0.95 },
    ground: 'var(--bg) url(ground/lane.webp) 0 0/256px',
    shape: {
      panel: 'clip-path:polygon(20px 0,calc(14.3% + 14.3px) 0.6px,calc(28.6% + 8.6px) 1.4px,calc(42.9% + 2.9px) 0.9px,calc(57.1% - 2.9px) 1.5px,calc(71.4% - 8.6px) 1.6px,calc(85.7% - 14.3px) 0.2px,calc(100% - 20px) 0,calc(100% - 15px) 25%,calc(100% - 12.1px) 50%,calc(100% - 5.6px) 75%,100% 100%,85.7% calc(100% - 0.6px),71.4% calc(100% - 2.5px),57.1% calc(100% - 1.2px),42.9% calc(100% - 2.1px),28.6% calc(100% - 1.2px),14.3% calc(100% - 1.6px),0 100%,5.4px 75%,11.6px 50%,17.2px 25%)',
      panelWide: 'clip-path:polygon(38px 0,calc(14.3% + 27.2px) 1.1px,calc(28.6% + 16.3px) 2.7px,calc(42.9% + 5.5px) 1.7px,calc(57.1% - 5.5px) 2.8px,calc(71.4% - 16.3px) 3px,calc(85.7% - 27.2px) 0.4px,calc(100% - 38px) 0,calc(100% - 28.5px) 25%,calc(100% - 23px) 50%,calc(100% - 10.6px) 75%,100% 100%,85.7% calc(100% - 1.1px),71.4% calc(100% - 4.8px),57.1% calc(100% - 2.3px),42.9% calc(100% - 4px),28.6% calc(100% - 2.3px),14.3% calc(100% - 3px),0 100%,10.3px 75%,22px 50%,32.7px 25%)',
      photo: 'clip-path:polygon(34px 0,calc(14.3% + 24.3px) 1.9px,calc(28.6% + 14.6px) 2.2px,calc(42.9% + 4.9px) 2.4px,calc(57.1% - 4.9px) 2.8px,calc(71.4% - 14.6px) 2.2px,calc(85.7% - 24.3px) 2.8px,calc(100% - 34px) 0,calc(100% - 25.6px) 25%,calc(100% - 18.4px) 50%,calc(100% - 11.3px) 75%,100% 100%,85.7% calc(100% - 1.9px),71.4% calc(100% - 2.7px),57.1% calc(100% - 0.3px),42.9% calc(100% - 1.4px),28.6% calc(100% - 0.7px),14.3% calc(100% - 1.6px),0 100%,10.2px 75%,17px 50%,26.2px 25%)',
      photoWide: 'clip-path:polygon(64.6px 0,calc(14.3% + 46.2px) 3.6px,calc(28.6% + 27.7px) 4.2px,calc(42.9% + 9.3px) 4.6px,calc(57.1% - 9.3px) 5.3px,calc(71.4% - 27.7px) 4.2px,calc(85.7% - 46.2px) 5.3px,calc(100% - 64.6px) 0,calc(100% - 48.6px) 25%,calc(100% - 35px) 50%,calc(100% - 21.5px) 75%,100% 100%,85.7% calc(100% - 3.6px),71.4% calc(100% - 5.1px),57.1% calc(100% - 0.6px),42.9% calc(100% - 2.7px),28.6% calc(100% - 1.3px),14.3% calc(100% - 3px),0 100%,19.4px 75%,32.3px 50%,49.8px 25%)',
      tag: 'clip-path:polygon(6px 0,calc(20% + 3.6px) 0.3px,calc(40% + 1.2px) 1.2px,calc(60% - 1.2px) 0.2px,calc(80% - 3.6px) 0.8px,calc(100% - 6px) 0,calc(100% - 4.6px) 25%,calc(100% - 3.3px) 50%,calc(100% - 2.7px) 75%,100% 100%,80% calc(100% - 0.3px),60% calc(100% - 0.8px),40% calc(100% - 0.6px),20% calc(100% - 0.5px),0 100%,2.1px 75%,3.2px 50%,5.5px 25%)',
      button: 'clip-path:polygon(14px 0,calc(14.3% + 10px) 1.6px,calc(28.6% + 6px) 1.6px,calc(42.9% + 2px) 1px,calc(57.1% - 2px) 0.5px,calc(71.4% - 6px) 0,calc(85.7% - 10px) 1.3px,calc(100% - 14px) 0,calc(100% - 11.4px) 25%,calc(100% - 8.5px) 50%,calc(100% - 4.2px) 75%,100% 100%,85.7% calc(100% - 1.5px),71.4% calc(100% - 0.5px),57.1% calc(100% - 1.6px),42.9% calc(100% - 1.5px),28.6% calc(100% - 0.8px),14.3% calc(100% - 1.1px),0 100%,4.9px 75%,7.4px 50%,11.6px 25%)',
      input: 'clip-path:polygon(14px 0,calc(14.3% + 10px) 1.6px,calc(28.6% + 6px) 1.6px,calc(42.9% + 2px) 1px,calc(57.1% - 2px) 0.5px,calc(71.4% - 6px) 0,calc(85.7% - 10px) 1.3px,calc(100% - 14px) 0,calc(100% - 11.4px) 25%,calc(100% - 8.5px) 50%,calc(100% - 4.2px) 75%,100% 100%,85.7% calc(100% - 1.5px),71.4% calc(100% - 0.5px),57.1% calc(100% - 1.6px),42.9% calc(100% - 1.5px),28.6% calc(100% - 0.8px),14.3% calc(100% - 1.1px),0 100%,4.9px 75%,7.4px 50%,11.6px 25%)',
    },
    pad: { panel: '24px 30px 24px 30px', button: '12px 26px 12px 26px', tag: '6px 12px 6px 12px', input: '12px 24px 12px 24px', small: '10px 20px' },
    min: { button: 62, input: 52, tag: 30 },
    pressed: 'transform:translateY(3px)',
  },
  sheet: {
    name: 'Seven am', line: 'Sun on the bed. You are not up yet.', scheme: 'light',
    colors: { bg: '#D3DCE6', bg2: '#FBF3DD', ink: '#1B2838', ink2: '#42526A', pop: '#1B2838', popInk: '#FFF1C9', alt: '#A9BDD3', altInk: '#1B2838', line: '#8FA5BE' },
    big: { font: 'F-ZenMaru', weight: 900, width: '100%', axes: 'normal', spacing: '-0.04em', height: 0.97, k: 1.11, digit: '.51em' },
    small: { font: 'F-ZenMaru', weight: 500, bold: 700, size: '15.5px', height: 1.4, digit: '.51em' },
    move: { ease: 'cubic-bezier(.4,0,.2,1)', ms: 620, tempo: 1.05 },
    ground: 'var(--bg) url(ground/sheet.webp) 50% 0/cover no-repeat',
    shape: {
      panel: 'clip-path:polygon(0 0,3% 4.9px,8% 8.2px,16% 11.4px,28% 14.2px,42% 15.8px,58% 15.8px,72% 14.2px,84% 11.4px,92% 8.2px,97% 4.9px,100% 0,calc(100% - 3.7px) 3%,calc(100% - 6.1px) 8%,calc(100% - 8.5px) 16%,calc(100% - 10.7px) 28%,calc(100% - 11.8px) 42%,calc(100% - 11.8px) 58%,calc(100% - 10.7px) 72%,calc(100% - 8.5px) 84%,calc(100% - 6.1px) 92%,calc(100% - 3.7px) 97%,100% 100%,97% calc(100% - 4.9px),92% calc(100% - 8.2px),84% calc(100% - 11.4px),72% calc(100% - 14.2px),58% calc(100% - 15.8px),42% calc(100% - 15.8px),28% calc(100% - 14.2px),16% calc(100% - 11.4px),8% calc(100% - 8.2px),3% calc(100% - 4.9px),0 100%,3.7px 97%,6.1px 92%,8.5px 84%,10.7px 72%,11.8px 58%,11.8px 42%,10.7px 28%,8.5px 16%,6.1px 8%,3.7px 3%)',
      panelWide: 'clip-path:polygon(0 0,3% 9.3px,8% 15.6px,16% 21.7px,28% 27px,42% 30px,58% 30px,72% 27px,84% 21.7px,92% 15.6px,97% 9.3px,100% 0,calc(100% - 7px) 3%,calc(100% - 11.6px) 8%,calc(100% - 16.1px) 16%,calc(100% - 20.3px) 28%,calc(100% - 22.4px) 42%,calc(100% - 22.4px) 58%,calc(100% - 20.3px) 72%,calc(100% - 16.1px) 84%,calc(100% - 11.6px) 92%,calc(100% - 7px) 97%,100% 100%,97% calc(100% - 9.3px),92% calc(100% - 15.6px),84% calc(100% - 21.7px),72% calc(100% - 27px),58% calc(100% - 30px),42% calc(100% - 30px),28% calc(100% - 27px),16% calc(100% - 21.7px),8% calc(100% - 15.6px),3% calc(100% - 9.3px),0 100%,7px 97%,11.6px 92%,16.1px 84%,20.3px 72%,22.4px 58%,22.4px 42%,20.3px 28%,16.1px 16%,11.6px 8%,7px 3%)',
      photo: 'clip-path:polygon(0 0,3% 6.7px,8% 11.2px,16% 15.6px,28% 19.5px,42% 21.7px,58% 21.7px,72% 19.5px,84% 15.6px,92% 11.2px,97% 6.7px,100% 0,calc(100% - 4.9px) 3%,calc(100% - 8.2px) 8%,calc(100% - 11.4px) 16%,calc(100% - 14.2px) 28%,calc(100% - 15.8px) 42%,calc(100% - 15.8px) 58%,calc(100% - 14.2px) 72%,calc(100% - 11.4px) 84%,calc(100% - 8.2px) 92%,calc(100% - 4.9px) 97%,100% 100%,97% calc(100% - 6.7px),92% calc(100% - 11.2px),84% calc(100% - 15.6px),72% calc(100% - 19.5px),58% calc(100% - 21.7px),42% calc(100% - 21.7px),28% calc(100% - 19.5px),16% calc(100% - 15.6px),8% calc(100% - 11.2px),3% calc(100% - 6.7px),0 100%,4.9px 97%,8.2px 92%,11.4px 84%,14.2px 72%,15.8px 58%,15.8px 42%,14.2px 28%,11.4px 16%,8.2px 8%,4.9px 3%)',
      photoWide: 'clip-path:polygon(0 0,3% 12.7px,8% 21.3px,16% 29.6px,28% 37px,42% 41.2px,58% 41.2px,72% 37px,84% 29.6px,92% 21.3px,97% 12.7px,100% 0,calc(100% - 9.3px) 3%,calc(100% - 15.6px) 8%,calc(100% - 21.7px) 16%,calc(100% - 27px) 28%,calc(100% - 30px) 42%,calc(100% - 30px) 58%,calc(100% - 27px) 72%,calc(100% - 21.7px) 84%,calc(100% - 15.6px) 92%,calc(100% - 9.3px) 97%,100% 100%,97% calc(100% - 12.7px),92% calc(100% - 21.3px),84% calc(100% - 29.6px),72% calc(100% - 37px),58% calc(100% - 41.2px),42% calc(100% - 41.2px),28% calc(100% - 37px),16% calc(100% - 29.6px),8% calc(100% - 21.3px),3% calc(100% - 12.7px),0 100%,9.3px 97%,15.6px 92%,21.7px 84%,27px 72%,30px 58%,30px 42%,27px 28%,21.7px 16%,15.6px 8%,9.3px 3%)',
      tag: 'clip-path:polygon(0 0,3% 1.2px,8% 2px,16% 2.8px,28% 3.6px,42% 3.9px,58% 3.9px,72% 3.6px,84% 2.8px,92% 2px,97% 1.2px,100% 0,calc(100% - 1.5px) 3%,calc(100% - 2.6px) 8%,calc(100% - 3.6px) 16%,calc(100% - 4.4px) 28%,calc(100% - 4.9px) 42%,calc(100% - 4.9px) 58%,calc(100% - 4.4px) 72%,calc(100% - 3.6px) 84%,calc(100% - 2.6px) 92%,calc(100% - 1.5px) 97%,100% 100%,97% calc(100% - 1.2px),92% calc(100% - 2px),84% calc(100% - 2.8px),72% calc(100% - 3.6px),58% calc(100% - 3.9px),42% calc(100% - 3.9px),28% calc(100% - 3.6px),16% calc(100% - 2.8px),8% calc(100% - 2px),3% calc(100% - 1.2px),0 100%,1.5px 97%,2.6px 92%,3.6px 84%,4.4px 72%,4.9px 58%,4.9px 42%,4.4px 28%,3.6px 16%,2.6px 8%,1.5px 3%)',
      button: 'clip-path:polygon(0 0,3% 2.5px,8% 4.1px,16% 5.7px,28% 7.1px,42% 7.9px,58% 7.9px,72% 7.1px,84% 5.7px,92% 4.1px,97% 2.5px,100% 0,calc(100% - 2.8px) 3%,calc(100% - 4.6px) 8%,calc(100% - 6.4px) 16%,calc(100% - 8px) 28%,calc(100% - 8.9px) 42%,calc(100% - 8.9px) 58%,calc(100% - 8px) 72%,calc(100% - 6.4px) 84%,calc(100% - 4.6px) 92%,calc(100% - 2.8px) 97%,100% 100%,97% calc(100% - 2.5px),92% calc(100% - 4.1px),84% calc(100% - 5.7px),72% calc(100% - 7.1px),58% calc(100% - 7.9px),42% calc(100% - 7.9px),28% calc(100% - 7.1px),16% calc(100% - 5.7px),8% calc(100% - 4.1px),3% calc(100% - 2.5px),0 100%,2.8px 97%,4.6px 92%,6.4px 84%,8px 72%,8.9px 58%,8.9px 42%,8px 28%,6.4px 16%,4.6px 8%,2.8px 3%)',
      input: 'clip-path:polygon(0 0,3% 2.5px,8% 4.1px,16% 5.7px,28% 7.1px,42% 7.9px,58% 7.9px,72% 7.1px,84% 5.7px,92% 4.1px,97% 2.5px,100% 0,calc(100% - 2.8px) 3%,calc(100% - 4.6px) 8%,calc(100% - 6.4px) 16%,calc(100% - 8px) 28%,calc(100% - 8.9px) 42%,calc(100% - 8.9px) 58%,calc(100% - 8px) 72%,calc(100% - 6.4px) 84%,calc(100% - 4.6px) 92%,calc(100% - 2.8px) 97%,100% 100%,97% calc(100% - 2.5px),92% calc(100% - 4.1px),84% calc(100% - 5.7px),72% calc(100% - 7.1px),58% calc(100% - 7.9px),42% calc(100% - 7.9px),28% calc(100% - 7.1px),16% calc(100% - 5.7px),8% calc(100% - 4.1px),3% calc(100% - 2.5px),0 100%,2.8px 97%,4.6px 92%,6.4px 84%,8px 72%,8.9px 58%,8.9px 42%,8px 28%,6.4px 16%,4.6px 8%,2.8px 3%)',
    },
    pad: { panel: '32px 30px 32px 30px', button: '14px 28px 14px 28px', tag: '7px 14px 7px 14px', input: '13px 26px 13px 26px', small: '11px 22px' },
    min: { button: 62, input: 52, tag: 30 },
    pressed: 'clip-path:polygon(0 0,3% 4.4px,8% 7.4px,16% 10.3px,28% 12.9px,42% 14.3px,58% 14.3px,72% 12.9px,84% 10.3px,92% 7.4px,97% 4.4px,100% 0,calc(100% - 4.9px) 3%,calc(100% - 8.2px) 8%,calc(100% - 11.4px) 16%,calc(100% - 14.2px) 28%,calc(100% - 15.8px) 42%,calc(100% - 15.8px) 58%,calc(100% - 14.2px) 72%,calc(100% - 11.4px) 84%,calc(100% - 8.2px) 92%,calc(100% - 4.9px) 97%,100% 100%,97% calc(100% - 4.4px),92% calc(100% - 7.4px),84% calc(100% - 10.3px),72% calc(100% - 12.9px),58% calc(100% - 14.3px),42% calc(100% - 14.3px),28% calc(100% - 12.9px),16% calc(100% - 10.3px),8% calc(100% - 7.4px),3% calc(100% - 4.4px),0 100%,4.9px 97%,8.2px 92%,11.4px 84%,14.2px 72%,15.8px 58%,15.8px 42%,14.2px 28%,11.4px 16%,8.2px 8%,4.9px 3%)',
  },
  court: {
    name: 'Painted court', line: 'Somebody painted the old court. Come out.', scheme: 'light',
    colors: { bg: '#FF8A5A', bg2: '#A8C8F6', ink: '#14151C', ink2: '#5A2412', pop: '#1C2C95', popInk: '#FFFFFF', alt: '#F9D8E0', altInk: '#14151C', line: '#FFFFFF' },
    big: { font: 'F-Gasoek', weight: 400, width: '100%', axes: 'normal', spacing: '-0.015em', height: 0.9, k: 0.85, digit: 'auto' },
    small: { font: 'F-GothicA1', weight: 500, bold: 700, size: '15.5px', height: 1.4, digit: 'auto' },
    move: { ease: 'cubic-bezier(.7,0,.2,1)', ms: 440, tempo: 0.95 },
    figure: { dark: '#14206E', mid: '#4A63C4', light: '#DCE8FF' },                     // the moving figure: a statue in a colour that is never like skin
    ground: 'var(--bg) url(ground/court.webp) 0 0/256px',
    shape: {
      panel: 'border-radius:0 150px 0 0',
      panelWide: 'border-radius:0 285px 0 0',
      photo: 'border-radius:0 0 0 260px',
      photoWide: 'border-radius:0 0 0 494px',
      tag: 'border-radius:0 99px 0 0',
      button: 'border-radius:0 99px 0 0',
      input: 'border-radius:0 99px 0 0',
    },
    pad: { panel: '40px 56px 22px 20px', button: '12px 48px 12px 20px', tag: '6px 20px 6px 10px', input: '12px 44px 12px 18px', small: '10px 40px 10px 16px' },
    min: { button: 62, input: 52, tag: 30 },
    pressed: 'border-radius:0 0 99px 0',
  },
  stencil: {
    name: 'Spray mark', line: 'Sprayed on concrete. It stays after the rain.', scheme: 'light',
    colors: { bg: '#BDBBB6', bg2: '#DAD9D5', ink: '#17181A', ink2: '#3A3B3F', pop: '#FF4A8D', popInk: '#17181A', alt: '#1F4FC9', altInk: '#FFFFFF', line: '#17181A' },
    big: { font: 'F-StickNoBills', weight: 800, width: '100%', axes: 'normal', spacing: '0em', height: 0.86, k: 1.2, digit: '.53em' },
    small: { font: 'F-Gemunu', weight: 480, bold: 700, size: '17.5px', height: 1.4, digit: '.55em' },
    move: { ease: 'cubic-bezier(.6,0,.1,1)', ms: 360, tempo: 0.9 },
    ground: 'var(--bg) url(ground/stencil.webp) 0 0/256px',
    shape: {
      panel: 'border-radius:0 84px 84px 0;-webkit-mask:linear-gradient(90deg,#000 calc(100% - 92px),#0000 0 calc(100% - 82px),#000 0);mask:linear-gradient(90deg,#000 calc(100% - 92px),#0000 0 calc(100% - 82px),#000 0)',
      panelWide: 'border-radius:0 159.6px 159.6px 0;-webkit-mask:linear-gradient(90deg,#000 calc(100% - 174.8px),#0000 0 calc(100% - 155.8px),#000 0);mask:linear-gradient(90deg,#000 calc(100% - 174.8px),#0000 0 calc(100% - 155.8px),#000 0)',
      photo: 'border-radius:0 min(46%,220px) min(46%,220px) 0/0 50% 50% 0;-webkit-mask:linear-gradient(90deg,#000 72%,#0000 0 calc(72% + 12px),#000 0);mask:linear-gradient(90deg,#000 72%,#0000 0 calc(72% + 12px),#000 0)',
      photoWide: 'border-radius:0 min(46%,418px) min(46%,418px) 0/0 50% 50% 0;-webkit-mask:linear-gradient(90deg,#000 72%,#0000 0 calc(72% + 22.8px),#000 0);mask:linear-gradient(90deg,#000 72%,#0000 0 calc(72% + 22.8px),#000 0)',
      tag: 'border-radius:0 99px 99px 0;-webkit-mask:linear-gradient(90deg,#000 calc(100% - 20px),#0000 0 calc(100% - 15px),#000 0);mask:linear-gradient(90deg,#000 calc(100% - 20px),#0000 0 calc(100% - 15px),#000 0)',
      button: 'border-radius:0 99px 99px 0;-webkit-mask:linear-gradient(90deg,#000 calc(100% - 66px),#0000 0 calc(100% - 58px),#000 0);mask:linear-gradient(90deg,#000 calc(100% - 66px),#0000 0 calc(100% - 58px),#000 0)',
      input: 'border-radius:0 99px 99px 0;-webkit-mask:linear-gradient(90deg,#000 calc(100% - 66px),#0000 0 calc(100% - 58px),#000 0);mask:linear-gradient(90deg,#000 calc(100% - 66px),#0000 0 calc(100% - 58px),#000 0)',
    },
    pad: { panel: '24px 108px 24px 20px', button: '12px 80px 12px 20px', tag: '6px 26px 6px 10px', input: '12px 76px 12px 18px', small: '9px 76px 9px 16px' },
    min: { button: 62, input: 52, tag: 30 },
    pressed: 'border-radius:0 99px 99px 0;-webkit-mask:linear-gradient(90deg,#000 calc(100% - 59px),#0000 0 calc(100% - 58px),#000 0);mask:linear-gradient(90deg,#000 calc(100% - 59px),#0000 0 calc(100% - 58px),#000 0)',
  },
  truck: {
    name: 'Painted truck', line: 'Painted by hand, for a very long road.', scheme: 'light',
    colors: { bg: '#F7B718', bg2: '#5BCDC2', ink: '#430A0E', ink2: '#702014', pop: '#C2151B', popInk: '#FFF3D6', alt: '#0B5470', altInk: '#FFF3D6', line: '#430A0E' },
    big: { font: 'F-Savate', weight: 900, width: '100%', axes: 'normal', spacing: '-0.015em', height: 0.92, k: 0.99, digit: '.66em' },
    small: { font: 'F-Host', weight: 450, bold: 700, size: '15.5px', height: 1.4, digit: 'auto' },
    move: { ease: 'cubic-bezier(.55,0,.15,1)', ms: 520, tempo: 1.05 },
    figure: { dark: '#0B3B44', mid: '#2F9C97', light: '#D6F5EE' },                     // the moving figure: a statue in a colour that is never like skin
    ground: 'var(--bg) url(ground/truck.webp) 0 0/256px',
    shape: {
      panel: 'clip-path:polygon(0 34px,0.3px 29.7px,0.9px 25.7px,2.2px 22.3px,4.5px 19.7px,7.6px 17.8px,11.4px 16.6px,15.6px 15.6px,16.6px 11.4px,17.8px 7.6px,19.7px 4.5px,22.3px 2.2px,25.7px 0.9px,29.7px 0.3px,34px 0,calc(100% - 34px) 0,calc(100% - 29.7px) 0.3px,calc(100% - 25.7px) 0.9px,calc(100% - 22.3px) 2.2px,calc(100% - 19.7px) 4.5px,calc(100% - 17.8px) 7.6px,calc(100% - 16.6px) 11.4px,calc(100% - 15.6px) 15.6px,calc(100% - 11.4px) 16.6px,calc(100% - 7.6px) 17.8px,calc(100% - 4.5px) 19.7px,calc(100% - 2.2px) 22.3px,calc(100% - 0.9px) 25.7px,calc(100% - 0.3px) 29.7px,100% 34px,100% calc(100% - 34px),calc(100% - 0.3px) calc(100% - 29.7px),calc(100% - 0.9px) calc(100% - 25.7px),calc(100% - 2.2px) calc(100% - 22.3px),calc(100% - 4.5px) calc(100% - 19.7px),calc(100% - 7.6px) calc(100% - 17.8px),calc(100% - 11.4px) calc(100% - 16.6px),calc(100% - 15.6px) calc(100% - 15.6px),calc(100% - 16.6px) calc(100% - 11.4px),calc(100% - 17.8px) calc(100% - 7.6px),calc(100% - 19.7px) calc(100% - 4.5px),calc(100% - 22.3px) calc(100% - 2.2px),calc(100% - 25.7px) calc(100% - 0.9px),calc(100% - 29.7px) calc(100% - 0.3px),calc(100% - 34px) 100%,34px 100%,29.7px calc(100% - 0.3px),25.7px calc(100% - 0.9px),22.3px calc(100% - 2.2px),19.7px calc(100% - 4.5px),17.8px calc(100% - 7.6px),16.6px calc(100% - 11.4px),15.6px calc(100% - 15.6px),11.4px calc(100% - 16.6px),7.6px calc(100% - 17.8px),4.5px calc(100% - 19.7px),2.2px calc(100% - 22.3px),0.9px calc(100% - 25.7px),0.3px calc(100% - 29.7px),0 calc(100% - 34px))',
      panelWide: 'clip-path:polygon(0 64.6px,0.6px 56.4px,1.7px 48.8px,4.2px 42.4px,8.5px 37.4px,14.4px 33.8px,21.7px 31.5px,29.6px 29.6px,31.5px 21.7px,33.8px 14.4px,37.4px 8.5px,42.4px 4.2px,48.8px 1.7px,56.4px 0.6px,64.6px 0,calc(100% - 64.6px) 0,calc(100% - 56.4px) 0.6px,calc(100% - 48.8px) 1.7px,calc(100% - 42.4px) 4.2px,calc(100% - 37.4px) 8.5px,calc(100% - 33.8px) 14.4px,calc(100% - 31.5px) 21.7px,calc(100% - 29.6px) 29.6px,calc(100% - 21.7px) 31.5px,calc(100% - 14.4px) 33.8px,calc(100% - 8.5px) 37.4px,calc(100% - 4.2px) 42.4px,calc(100% - 1.7px) 48.8px,calc(100% - 0.6px) 56.4px,100% 64.6px,100% calc(100% - 64.6px),calc(100% - 0.6px) calc(100% - 56.4px),calc(100% - 1.7px) calc(100% - 48.8px),calc(100% - 4.2px) calc(100% - 42.4px),calc(100% - 8.5px) calc(100% - 37.4px),calc(100% - 14.4px) calc(100% - 33.8px),calc(100% - 21.7px) calc(100% - 31.5px),calc(100% - 29.6px) calc(100% - 29.6px),calc(100% - 31.5px) calc(100% - 21.7px),calc(100% - 33.8px) calc(100% - 14.4px),calc(100% - 37.4px) calc(100% - 8.5px),calc(100% - 42.4px) calc(100% - 4.2px),calc(100% - 48.8px) calc(100% - 1.7px),calc(100% - 56.4px) calc(100% - 0.6px),calc(100% - 64.6px) 100%,64.6px 100%,56.4px calc(100% - 0.6px),48.8px calc(100% - 1.7px),42.4px calc(100% - 4.2px),37.4px calc(100% - 8.5px),33.8px calc(100% - 14.4px),31.5px calc(100% - 21.7px),29.6px calc(100% - 29.6px),21.7px calc(100% - 31.5px),14.4px calc(100% - 33.8px),8.5px calc(100% - 37.4px),4.2px calc(100% - 42.4px),1.7px calc(100% - 48.8px),0.6px calc(100% - 56.4px),0 calc(100% - 64.6px))',
      photo: 'clip-path:polygon(0 73px,2.5% 63.6px,5% 54.8px,7.5% 47.2px,10% 41.2px,12.5% 36.8px,15% 34px,17.5% 32.4px,20% 31.4px,22.5% 24.9px,25% 19.1px,27.5% 14.4px,30% 11.3px,32.5% 9.9px,35% 10px,37.5% 11.3px,40% 13.3px,42.5% 9.1px,45% 5.5px,47.5% 3.1px,50% 2.3px,52.5% 3.1px,55% 5.5px,57.5% 9.1px,60% 13.3px,62.5% 11.3px,65% 10px,67.5% 9.9px,70% 11.3px,72.5% 14.4px,75% 19.1px,77.5% 24.9px,80% 31.4px,82.5% 32.4px,85% 34px,87.5% 36.8px,90% 41.2px,92.5% 47.2px,95% 54.8px,97.5% 63.6px,100% 73px,100% 100%,0 100%)',
      photoWide: 'clip-path:polygon(0 138.7px,2.5% 120.8px,5% 104.1px,7.5% 89.7px,10% 78.3px,12.5% 69.9px,15% 64.6px,17.5% 61.6px,20% 59.7px,22.5% 47.3px,25% 36.3px,27.5% 27.4px,30% 21.5px,32.5% 18.8px,35% 19px,37.5% 21.5px,40% 25.3px,42.5% 17.3px,45% 10.4px,47.5% 5.9px,50% 4.4px,52.5% 5.9px,55% 10.4px,57.5% 17.3px,60% 25.3px,62.5% 21.5px,65% 19px,67.5% 18.8px,70% 21.5px,72.5% 27.4px,75% 36.3px,77.5% 47.3px,80% 59.7px,82.5% 61.6px,85% 64.6px,87.5% 69.9px,90% 78.3px,92.5% 89.7px,95% 104.1px,97.5% 120.8px,100% 138.7px,100% 100%,0 100%)',
      tag: 'clip-path:polygon(0 9px,0 7.8px,0.1px 6.7px,0.4px 5.8px,1px 5.1px,1.9px 4.6px,3px 4.3px,4.1px 4.1px,4.3px 3px,4.6px 1.9px,5.1px 1px,5.8px 0.4px,6.7px 0.1px,7.8px 0,9px 0,calc(100% - 9px) 0,calc(100% - 7.8px) 0,calc(100% - 6.7px) 0.1px,calc(100% - 5.8px) 0.4px,calc(100% - 5.1px) 1px,calc(100% - 4.6px) 1.9px,calc(100% - 4.3px) 3px,calc(100% - 4.1px) 4.1px,calc(100% - 3px) 4.3px,calc(100% - 1.9px) 4.6px,calc(100% - 1px) 5.1px,calc(100% - 0.4px) 5.8px,calc(100% - 0.1px) 6.7px,100% 7.8px,100% 9px,100% calc(100% - 9px),100% calc(100% - 7.8px),calc(100% - 0.1px) calc(100% - 6.7px),calc(100% - 0.4px) calc(100% - 5.8px),calc(100% - 1px) calc(100% - 5.1px),calc(100% - 1.9px) calc(100% - 4.6px),calc(100% - 3px) calc(100% - 4.3px),calc(100% - 4.1px) calc(100% - 4.1px),calc(100% - 4.3px) calc(100% - 3px),calc(100% - 4.6px) calc(100% - 1.9px),calc(100% - 5.1px) calc(100% - 1px),calc(100% - 5.8px) calc(100% - 0.4px),calc(100% - 6.7px) calc(100% - 0.1px),calc(100% - 7.8px) 100%,calc(100% - 9px) 100%,9px 100%,7.8px 100%,6.7px calc(100% - 0.1px),5.8px calc(100% - 0.4px),5.1px calc(100% - 1px),4.6px calc(100% - 1.9px),4.3px calc(100% - 3px),4.1px calc(100% - 4.1px),3px calc(100% - 4.3px),1.9px calc(100% - 4.6px),1px calc(100% - 5.1px),0.4px calc(100% - 5.8px),0.1px calc(100% - 6.7px),0 calc(100% - 7.8px),0 calc(100% - 9px))',
      button: 'clip-path:polygon(0 20px,0.1px 17.4px,0.4px 15px,1.1px 13px,2.4px 11.4px,4.3px 10.4px,6.6px 9.7px,9.2px 9.2px,9.7px 6.6px,10.4px 4.3px,11.4px 2.4px,13px 1.1px,15px 0.4px,17.4px 0.1px,20px 0,calc(100% - 20px) 0,calc(100% - 17.4px) 0.1px,calc(100% - 15px) 0.4px,calc(100% - 13px) 1.1px,calc(100% - 11.4px) 2.4px,calc(100% - 10.4px) 4.3px,calc(100% - 9.7px) 6.6px,calc(100% - 9.2px) 9.2px,calc(100% - 6.6px) 9.7px,calc(100% - 4.3px) 10.4px,calc(100% - 2.4px) 11.4px,calc(100% - 1.1px) 13px,calc(100% - 0.4px) 15px,calc(100% - 0.1px) 17.4px,100% 20px,100% calc(100% - 20px),calc(100% - 0.1px) calc(100% - 17.4px),calc(100% - 0.4px) calc(100% - 15px),calc(100% - 1.1px) calc(100% - 13px),calc(100% - 2.4px) calc(100% - 11.4px),calc(100% - 4.3px) calc(100% - 10.4px),calc(100% - 6.6px) calc(100% - 9.7px),calc(100% - 9.2px) calc(100% - 9.2px),calc(100% - 9.7px) calc(100% - 6.6px),calc(100% - 10.4px) calc(100% - 4.3px),calc(100% - 11.4px) calc(100% - 2.4px),calc(100% - 13px) calc(100% - 1.1px),calc(100% - 15px) calc(100% - 0.4px),calc(100% - 17.4px) calc(100% - 0.1px),calc(100% - 20px) 100%,20px 100%,17.4px calc(100% - 0.1px),15px calc(100% - 0.4px),13px calc(100% - 1.1px),11.4px calc(100% - 2.4px),10.4px calc(100% - 4.3px),9.7px calc(100% - 6.6px),9.2px calc(100% - 9.2px),6.6px calc(100% - 9.7px),4.3px calc(100% - 10.4px),2.4px calc(100% - 11.4px),1.1px calc(100% - 13px),0.4px calc(100% - 15px),0.1px calc(100% - 17.4px),0 calc(100% - 20px))',
      input: 'clip-path:polygon(0 20px,0.1px 17.4px,0.4px 15px,1.1px 13px,2.4px 11.4px,4.3px 10.4px,6.6px 9.7px,9.2px 9.2px,9.7px 6.6px,10.4px 4.3px,11.4px 2.4px,13px 1.1px,15px 0.4px,17.4px 0.1px,20px 0,calc(100% - 20px) 0,calc(100% - 17.4px) 0.1px,calc(100% - 15px) 0.4px,calc(100% - 13px) 1.1px,calc(100% - 11.4px) 2.4px,calc(100% - 10.4px) 4.3px,calc(100% - 9.7px) 6.6px,calc(100% - 9.2px) 9.2px,calc(100% - 6.6px) 9.7px,calc(100% - 4.3px) 10.4px,calc(100% - 2.4px) 11.4px,calc(100% - 1.1px) 13px,calc(100% - 0.4px) 15px,calc(100% - 0.1px) 17.4px,100% 20px,100% calc(100% - 20px),calc(100% - 0.1px) calc(100% - 17.4px),calc(100% - 0.4px) calc(100% - 15px),calc(100% - 1.1px) calc(100% - 13px),calc(100% - 2.4px) calc(100% - 11.4px),calc(100% - 4.3px) calc(100% - 10.4px),calc(100% - 6.6px) calc(100% - 9.7px),calc(100% - 9.2px) calc(100% - 9.2px),calc(100% - 9.7px) calc(100% - 6.6px),calc(100% - 10.4px) calc(100% - 4.3px),calc(100% - 11.4px) calc(100% - 2.4px),calc(100% - 13px) calc(100% - 1.1px),calc(100% - 15px) calc(100% - 0.4px),calc(100% - 17.4px) calc(100% - 0.1px),calc(100% - 20px) 100%,20px 100%,17.4px calc(100% - 0.1px),15px calc(100% - 0.4px),13px calc(100% - 1.1px),11.4px calc(100% - 2.4px),10.4px calc(100% - 4.3px),9.7px calc(100% - 6.6px),9.2px calc(100% - 9.2px),6.6px calc(100% - 9.7px),4.3px calc(100% - 10.4px),2.4px calc(100% - 11.4px),1.1px calc(100% - 13px),0.4px calc(100% - 15px),0.1px calc(100% - 17.4px),0 calc(100% - 20px))',
    },
    pad: { panel: '28px 26px 28px 26px', button: '14px 26px 14px 26px', tag: '6px 12px 6px 12px', input: '13px 24px 13px 24px', small: '11px 22px' },
    min: { button: 62, input: 52, tag: 30 },
    pressed: 'transform:scale(.985)',
  },
  night: {
    name: 'Night ride', line: 'Green street light, one red lamp ahead.', scheme: 'dark',
    colors: { bg: '#0D1E1A', bg2: '#1D3A32', ink: '#E9F6E6', ink2: '#93B0A2', pop: '#FF4C38', popInk: '#1A0503', alt: '#CDE8C6', altInk: '#0D1E1A', line: '#4E7567' },
    big: { font: 'F-Commissioner', weight: 850, width: '100%', axes: '"FLAR" 100, "VOLM" 100', spacing: '-0.03em', height: 0.9, k: 1.02, digit: '.68em' },
    small: { font: 'F-Commissioner', weight: 450, bold: 700, size: '15.5px', height: 1.4, digit: '.65em' },
    move: { ease: 'cubic-bezier(.4,0,.15,1)', ms: 520, tempo: 1 },
    ground: 'var(--bg) url(ground/night.webp) 0 0/256px',
    shape: {
      panel: 'clip-path:polygon(0 30px,7.1% 22px,14.3% 15.3px,21.4% 9.8px,28.6% 5.5px,35.7% 2.4px,42.9% 0.6px,50% 0,57.1% 0.6px,64.3% 2.4px,71.4% 5.5px,78.6% 9.8px,85.7% 15.3px,92.9% 22px,100% 30px,100% 100%,92.9% calc(100% - 8px),85.7% calc(100% - 14.7px),78.6% calc(100% - 20.2px),71.4% calc(100% - 24.5px),64.3% calc(100% - 27.6px),57.1% calc(100% - 29.4px),50% calc(100% - 30px),42.9% calc(100% - 29.4px),35.7% calc(100% - 27.6px),28.6% calc(100% - 24.5px),21.4% calc(100% - 20.2px),14.3% calc(100% - 14.7px),7.1% calc(100% - 8px),0 100%)',
      panelWide: 'clip-path:polygon(0 57px,7.1% 41.8px,14.3% 29.1px,21.4% 18.6px,28.6% 10.4px,35.7% 4.6px,42.9% 1.1px,50% 0,57.1% 1.1px,64.3% 4.6px,71.4% 10.4px,78.6% 18.6px,85.7% 29.1px,92.9% 41.8px,100% 57px,100% 100%,92.9% calc(100% - 15.2px),85.7% calc(100% - 27.9px),78.6% calc(100% - 38.4px),71.4% calc(100% - 46.5px),64.3% calc(100% - 52.4px),57.1% calc(100% - 55.9px),50% calc(100% - 57px),42.9% calc(100% - 55.9px),35.7% calc(100% - 52.4px),28.6% calc(100% - 46.5px),21.4% calc(100% - 38.4px),14.3% calc(100% - 27.9px),7.1% calc(100% - 15.2px),0 100%)',
      photo: 'clip-path:polygon(0 44px,7.1% 32.3px,14.3% 22.4px,21.4% 14.4px,28.6% 8.1px,35.7% 3.6px,42.9% 0.9px,50% 0,57.1% 0.9px,64.3% 3.6px,71.4% 8.1px,78.6% 14.4px,85.7% 22.4px,92.9% 32.3px,100% 44px,100% 100%,92.9% calc(100% - 11.7px),85.7% calc(100% - 21.6px),78.6% calc(100% - 29.6px),71.4% calc(100% - 35.9px),64.3% calc(100% - 40.4px),57.1% calc(100% - 43.1px),50% calc(100% - 44px),42.9% calc(100% - 43.1px),35.7% calc(100% - 40.4px),28.6% calc(100% - 35.9px),21.4% calc(100% - 29.6px),14.3% calc(100% - 21.6px),7.1% calc(100% - 11.7px),0 100%)',
      photoWide: 'clip-path:polygon(0 83.6px,7.1% 61.4px,14.3% 42.6px,21.4% 27.4px,28.6% 15.4px,35.7% 6.8px,42.9% 1.7px,50% 0,57.1% 1.7px,64.3% 6.8px,71.4% 15.4px,78.6% 27.4px,85.7% 42.6px,92.9% 61.4px,100% 83.6px,100% 100%,92.9% calc(100% - 22.2px),85.7% calc(100% - 41px),78.6% calc(100% - 56.2px),71.4% calc(100% - 68.2px),64.3% calc(100% - 76.8px),57.1% calc(100% - 81.9px),50% calc(100% - 83.6px),42.9% calc(100% - 81.9px),35.7% calc(100% - 76.8px),28.6% calc(100% - 68.2px),21.4% calc(100% - 56.2px),14.3% calc(100% - 41px),7.1% calc(100% - 22.2px),0 100%)',
      tag: 'clip-path:polygon(0 5px,10% 3.2px,20% 1.8px,30% 0.8px,40% 0.2px,50% 0,60% 0.2px,70% 0.8px,80% 1.8px,90% 3.2px,100% 5px,100% 100%,90% calc(100% - 1.8px),80% calc(100% - 3.2px),70% calc(100% - 4.2px),60% calc(100% - 4.8px),50% calc(100% - 5px),40% calc(100% - 4.8px),30% calc(100% - 4.2px),20% calc(100% - 3.2px),10% calc(100% - 1.8px),0 100%)',
      button: 'clip-path:polygon(0 13px,7.1% 9.6px,14.3% 6.6px,21.4% 4.2px,28.6% 2.4px,35.7% 1.1px,42.9% 0.3px,50% 0,57.1% 0.3px,64.3% 1.1px,71.4% 2.4px,78.6% 4.2px,85.7% 6.6px,92.9% 9.6px,100% 13px,100% 100%,92.9% calc(100% - 3.4px),85.7% calc(100% - 6.4px),78.6% calc(100% - 8.8px),71.4% calc(100% - 10.6px),64.3% calc(100% - 11.9px),57.1% calc(100% - 12.7px),50% calc(100% - 13px),42.9% calc(100% - 12.7px),35.7% calc(100% - 11.9px),28.6% calc(100% - 10.6px),21.4% calc(100% - 8.8px),14.3% calc(100% - 6.4px),7.1% calc(100% - 3.4px),0 100%)',
      input: 'clip-path:polygon(0 13px,7.1% 9.6px,14.3% 6.6px,21.4% 4.2px,28.6% 2.4px,35.7% 1.1px,42.9% 0.3px,50% 0,57.1% 0.3px,64.3% 1.1px,71.4% 2.4px,78.6% 4.2px,85.7% 6.6px,92.9% 9.6px,100% 13px,100% 100%,92.9% calc(100% - 3.4px),85.7% calc(100% - 6.4px),78.6% calc(100% - 8.8px),71.4% calc(100% - 10.6px),64.3% calc(100% - 11.9px),57.1% calc(100% - 12.7px),50% calc(100% - 13px),42.9% calc(100% - 12.7px),35.7% calc(100% - 11.9px),28.6% calc(100% - 10.6px),21.4% calc(100% - 8.8px),14.3% calc(100% - 6.4px),7.1% calc(100% - 3.4px),0 100%)',
    },
    pad: { panel: '40px 22px 44px 22px', button: '20px 24px 24px 24px', tag: '9px 12px 9px 12px', input: '18px 20px 20px 20px', small: '13px 20px 18px' },
    min: { button: 74, input: 66, tag: 30 },
    pressed: 'background:#FFF1E8',
  },
  skg: {
    name: 'SKG guide', line: "Exactly the company's own guide.", scheme: 'dark',
    colors: { bg: '#050706', bg2: '#0E1410', ink: '#F4F7F2', ink2: '#A4AEA5', pop: '#B7FF00', popInk: '#101800', alt: '#151F16', altInk: '#F4F7F2', line: '#1C1E1D' },
    big: { font: 'F-Manrope', weight: 800, width: '100%', axes: 'normal', spacing: '-0.04em', height: 1, k: 1, digit: 'auto' },
    small: { font: 'F-Manrope', weight: 500, bold: 700, size: '15.5px', height: 1.4, digit: 'auto' },
    move: { ease: 'cubic-bezier(.4,0,.2,1)', ms: 300, tempo: 0.85 },
    ground: 'radial-gradient(90% 42% at 50% 0,#101A10,#050706)',
    shape: {
      panel: 'border-radius:18px',
      panelWide: 'border-radius:20px',
      photo: 'border-radius:18px',
      photoWide: 'border-radius:20px',
      tag: 'border-radius:99px',
      button: 'border-radius:14px',
      input: 'border-radius:14px',
    },
    pad: { panel: '20px 20px 20px 20px', button: '12px 20px 12px 20px', tag: '6px 14px 6px 14px', input: '12px 16px 12px 16px', small: '9px 18px' },
    min: { button: 62, input: 52, tag: 30 },
    pressed: 'transform:scale(.98)',
    extra: ['.th-panel::before{background:linear-gradient(#151F16,#0E1410);box-shadow:inset 0 0 0 1px rgba(255,255,255,.09)}', '.th-photo{outline:1px solid rgba(255,255,255,.09);outline-offset:-1px}', '.th-btn:not(.small){width:100%}', '.th-btn.small::before,.th-btn.small:focus-visible::after{border-radius:99px}'],
  },
};

/* Letter sets (piece "type"). 'theme' = the theme's own letters. k makes "Nobody last" 350 px wide at 64 x k. */
App.letters = {
  long: { big: { font: 'F-Truculenta', weight: 900, width: '75%', axes: 'normal', spacing: '-0.005em', height: 0.84, k: 1.84, digit: 'auto' },
    small: { font: 'F-Familjen', weight: 450, bold: 700, size: '16px', height: 1.4, digit: 'auto' } },
  wide: { big: { font: 'F-SpecialWide', weight: 400, width: '100%', axes: 'normal', spacing: '-0.03em', height: 0.92, k: 0.81, digit: '.92em' },
    small: { font: 'F-Special', weight: 430, bold: 700, size: '16px', height: 1.4, digit: 'auto' } },
  stretch: { big: { font: 'F-Anek', weight: 800, width: '75%', axes: 'normal', spacing: '-0.02em', height: 0.85, k: 1.45, digit: 'auto' },
    small: { font: 'F-Anek', weight: 480, bold: 750, size: '16.5px', height: 1.4, digit: 'auto' } },
  film: { big: { font: 'F-Imbue', weight: 450, width: '100%', axes: '"opsz" 100', spacing: '-0.015em', height: 0.9, k: 1.77, digit: '.41em' },
    small: { font: 'F-Schibsted', weight: 430, bold: 650, size: '15.5px', height: 1.4, digit: 'auto' } },
  shirt: { big: { font: 'F-Hepta', weight: 900, width: '100%', axes: 'normal', spacing: '-0.02em', height: 0.98, k: 0.78, digit: 'auto' },
    small: { font: 'F-Cooper', weight: 500, bold: 700, size: '16.5px', height: 1.4, digit: 'auto' } },
  stencil: { big: { font: 'F-StickNoBills', weight: 750, width: '100%', axes: 'normal', spacing: '0em', height: 0.9, k: 1.22, digit: '.53em' },
    small: { font: 'F-Gemunu', weight: 480, bold: 700, size: '17.5px', height: 1.4, digit: '.55em' } },
  press: { big: { font: 'F-AncizarSerif', weight: 850, width: '100%', axes: 'normal', spacing: '-0.025em', height: 0.9, k: 1.13, digit: 'auto' },
    small: { font: 'F-AncizarSans', weight: 480, bold: 750, size: '17px', height: 1.4, digit: '.54em' } },
  flare: { big: { font: 'F-Commissioner', weight: 850, width: '100%', axes: '"FLAR" 100, "VOLM" 100', spacing: '-0.025em', height: 0.95, k: 1.02, digit: '.68em' },
    small: { font: 'F-Commissioner', weight: 450, bold: 700, size: '15.5px', height: 1.4, digit: '.65em' } },
  flipped: { big: { font: 'F-Savate', weight: 900, width: '100%', axes: 'normal', spacing: '-0.015em', height: 0.96, k: 1, digit: '.66em' },
    small: { font: 'F-Host', weight: 450, bold: 700, size: '15.5px', height: 1.4, digit: 'auto' } }
};

/* From here on: objects to css. */
{
  const letterVars = (t) => {
    const b = t.big, s = t.small;
    return `--d:'${b.font}',sans-serif;--d-w:${b.weight};--d-wd:${b.width};--d-vs:${b.axes};--d-ls:${b.spacing};--d-lh:${b.height};--k:${b.k};--dg:${b.digit};` +
      `--t:'${s.font}',sans-serif;--t-w:${s.weight};--t-b:${s.bold};--t-s:${s.size};--t-lh:${s.height};--tg:${s.digit};`;
  };

  function oneTheme(id, t) {
    const c = t.colors, s = t.shape, me = `[data-theme="${id}"]`;
    const vars = Object.keys(c).map((k) => `--${k}:${c[k]};`).join('');
    const rule = (sel, css) => `${me} ${sel}{${css}}`;
    return [
      `${me}{color-scheme:${t.scheme};${vars}${letterVars(t)}--ease:${t.move.ease};--ms:${t.move.ms}ms;--tempo:${t.move.tempo};--ground:${t.ground}}`,
      rule('.th-panel::before', s.panel), rule('.th-panel', `padding:${t.pad.panel}`),
      rule('.th-panel.wide::before', s.panelWide),
      rule('.th-tag::before', s.tag), rule('.th-tag', `padding:${t.pad.tag};min-height:${t.min.tag}px`),
      `${me} .th-btn::before,${me} .th-btn:focus-visible::after{${s.button}}`, rule('.th-btn', `padding:${t.pad.button};min-height:${t.min.button}px`),
      rule('.th-btn.small', `padding:${t.pad.small};min-height:48px`),
      `${me} .th-input::before,${me} .th-input::after{${s.input}}`, rule('.th-input', `padding:${t.pad.input};min-height:${t.min.input}px`),
      rule('.th-photo', s.photo), rule('.th-photo.wide', s.photoWide),
      rule('.th-btn:not(.btn):active::before', t.pressed),     // .btn: the click version says what a press looks like
      ...(t.extra || []).map((x) => { const at = x.indexOf('{'); return x.slice(0, at).split(',').map((one) => me + ' ' + one).join(',') + x.slice(at); })
    ].join('\n');
  }

  App.themeCss = () => Object.keys(App.themes).map((id) => oneTheme(id, App.themes[id])).join('\n\n') + '\n\n' +
    Object.keys(App.letters).map((id) => `[data-type="${id}"]{${letterVars(App.letters[id])}}`).join('\n');
}

/* Photo colours (piece "photo"): css on every photo, no other files. <html data-photo="late">. */
App.looks = {
  own: '', bw: 'grayscale(1) contrast(1.12)', late: 'sepia(.22) saturate(1.25) contrast(1.03)', blue: 'hue-rotate(-8deg) saturate(.92) brightness(.97) contrast(1.05)',
  film: 'contrast(.9) brightness(1.06) saturate(.92)', rich: 'saturate(1.3) contrast(1.1)', dusk: 'saturate(.68) brightness(1.03)', silver: 'saturate(.4) contrast(1.18)',
  gold: 'sepia(.55) saturate(1.2) contrast(1.05)', shade: 'brightness(.8) contrast(1.08)'
};
{
  const before = App.themeCss;
  App.themeCss = () => before() + '\n' + Object.keys(App.looks).filter((k) => App.looks[k]).map((k) =>
    `html[data-photo="${k}"] :is(.lv-p>img,.lv-p>canvas,.lv-p>video,img){filter:${App.looks[k]}}`).join('\n');
}
