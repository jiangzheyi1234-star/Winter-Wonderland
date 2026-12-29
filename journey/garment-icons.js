// Miniatures for the fitting room. Drawn once when the controls are built.
// All paths are local constants, independent of any saved player data.
'use strict';
window.garmentIcon=(()=>{
  const path=(d,fill,edge='none',weight=1)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+edge+'" stroke-width="'+weight+'"/>';
  const line=(d,c,w=1)=>path(d,'none',c,w);
  const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
  function coat(cream){
    const wool=cream?'#ead9be':'#626b7b',shade=cream?'#ae907b':'#394253',lit=cream?'#fff2d8':'#8b94a2';
    const edge=cream?'#8a7160':'#232c3f',gold=cream?'#674132':'#202939';
    const hem=cream?51:55;
    let s=path('M24 10L14 15Q9 18 7 31L5 43L14 46L19 30L18 21Z',wool,edge)+
      path('M40 10L50 15Q55 18 57 31L59 43L50 46L45 30L46 21Z',wool,edge)+
      path('M6 38L15 41L14 46L5 43ZM58 38L49 41L50 46L59 43Z',shade,edge,.7)+
      path('M24 9L17 14L19 28L14 '+hem+'Q26 '+(hem+3)+' 33 '+(hem-1)+'L35 '+(hem+1)+'L50 '+hem+'L45 28L47 14L40 9Z',wool,edge)+
      path('M19 22L22 34L20 '+hem+'H14L19 28ZM45 22L42 35L45 '+hem+'H50L45 28Z',shade)+
      line('M18 14Q11 18 9 31M44 14L50 17M24 32L22 49',lit,1.8)+
      path('M22 8Q32 4 42 8L44 15L34 23L20 15Z',shade,edge)+
      path('M22 7Q34 12 42 7L44 12L31 20L20 12Z',wool,edge)+
      line('M23 9Q33 13 40 9M20 40L24 36M40 36L44 40',lit,1.7)+
      line('M20 41L24 37M40 37L44 41M17 '+(hem-3)+'Q29 '+(hem-1)+' 47 '+(hem-3),shade,1.1);
    if(cream){
      s+=line('M26 16L31 22L32 50M40 16L32 24',shade);
      for(const x of [26,38])for(const y of [25,32,39])s+=dot(x,y,1.65,gold);
    }else s+=line('M41 14Q30 18 26 21L33 54',edge,1.3)+dot(24,22,2.4,gold)+dot(23.5,21.4,.7,lit);
    return s;
  }
  function pants(id){
    const grey=id==='tights',blue=id==='denim';
    const ink=grey?'#2f3346':blue?'#193551':'#82624d';
    const main=grey?'#555b6e':blue?'#496a8f':'#c1a88a';
    const lit=grey?'#80899c':blue?'#7996b5':'#ead6b1';
    const bottom=grey?'M27 20L31 19L26 58L19 57L21 32L18 20Z M37 20L33 19L38 58L45 57L43 32L46 20Z':
      'M19 6L45 6Q49 16 48 25L45 57L35 57L32 21L29 57L19 57L16 25Q15 15 19 6Z';
    let s=path(bottom,main,ink,1.3)+line('M23 24L22 51M41 24L42 51',lit,1.6)+
      line('M21 33L26 35M38 35L43 33',ink,.9);
    if(grey)return s+path('M18 6L46 6L49 23L34 25L32 20L30 25L15 23Z','#2a314a','#171e32')+
      line('M19 10H45M18 21L28 22M36 22L46 21','#677085');
    s+=line('M18 11H46M32 11V20M18 18Q25 17 25 11M46 18Q39 17 39 11',ink,1.25)+
      line('M21 8H43',lit,1.5)+dot(32,8,1.1,'#edd199');
    if(blue)return s+line('M18 53L29 53M35 53L46 53',lit,3.6)+line('M17 24L20 51M47 24L44 51','#ddb48d',.8);
    return s+line('M23 14L24 49M41 14L40 49','#8b725e',1.15)+line('M19 54L28 54M36 54L45 54',ink);
  }
  function shoe(id){
    const bow=id==='bow',lace=id==='lace';
    const base=bow?'#303448':lace?'#f5eddf':'#854e3d',light=bow?'#686f85':lace?'#fffdf7':'#bb8163';
    const ink=lace?'#9d8976':bow?'#131c2d':'#44252b',sole=lace?'#d8c6aa':ink;
    let s=path('M5 40L59 29L58 39L47 42L44 40Q30 50 10 48Q4 47 5 40Z',sole,ink)+
      path('M6 38Q9 34 24 31L42 20Q56 15 58 24L59 33Q41 44 12 45Q2 44 6 38Z',base,ink,1.25)+
      path('M24 31L42 20Q54 16 55 22Q47 33 30 35Z',ink)+
      path('M28 31Q42 23 53 22Q45 30 32 33Z',lace?'#bea98d':'#af846d')+
      line('M8 38Q14 35 21 35M47 32L55 27',light,2);
    if(lace)return s+path('M19 33L36 18L47 22L37 36L24 39Z',base,ink)+
      line('M24 30L33 35M27 27L36 32M30 24L39 29M33 21L42 26',ink,1.7)+
      line('M9 43Q30 45 57 32',light,2.8);
    if(!bow)return s+path('M20 30L28 27L36 38L26 41Z',base,ink)+
      line('M10 40Q15 34 22 36L26 40M24 32L30 37',light,1.3)+
      path('M23 31L27 29L32 35L27 37Z','none','#f4c883',1.8);
    return s+path('M20 34Q6 27 12 23Q18 22 21 32Q26 22 31 27Q33 32 20 34Z',light,ink,1.4)+
      line('M21 32L16 40M21 32L28 39',ink,1.7)+dot(21,32,2.3,'#dbbb81');
  }
  function scarf(blue){
    const base=blue?'#496d86':'#97394e',dark=blue?'#234259':'#632439',lit=blue?'#91b4c0':'#d28686';
    return path('M20 21L35 25L30 51L13 47Z',base,dark)+
      path('M34 20L48 21L51 44L38 47Z',dark,dark)+
      path('M11 14Q29 5 53 13L55 22Q54 28 34 31Q18 30 9 23Z',base,dark,1.5)+
      path('M15 15Q31 11 49 14Q39 23 15 15Z',dark)+
      line('M12 19Q24 26 43 23M18 31L15 42',lit,2)+line('M16 41L30 44M15 44L30 47M38 41L49 39','#e5c292',1.7)+
      line('M15 47L13 52M19 48L17 54M23 49L21 55M27 50L25 56M30 50L29 56M39 46L40 51M44 45L45 50M48 44L49 49',dark,2.5);
  }
  function flight(){
    const leather='#a16342',dark='#603d33',shear='#fff1d8';
    return path('M22 13Q6 13 4 39L6 48L15 50L19 35L17 49L47 49L45 35L49 50L58 48L60 39Q58 13 42 13Z',leather,dark,1.4)+
      path('M20 20Q14 35 16 45L19 44M45 25L47 44L49 45M18 43Q32 48 46 43L46 49H18Z','#804a35')+
      path('M19 10Q32 6 45 10L41 22L32 28L22 19Z',dark,dark)+
      path('M19 10Q30 13 32 26L20 22L16 18ZM45 10Q34 13 32 26L44 22L48 18ZM4 43L16 46L14 52L3 49ZM48 46L60 43L61 49L50 52ZM17 46Q32 50 47 46L47 53L17 53Z',shear,dark)+
      line('M32 26V48M24 34L19 41M40 34L45 41',dark,2)+line('M31 26V47M23 34L18 41M39 35L44 42','#ffd49b')+dot(33,29,1.5,'#deaf67');
  }
  function wide(){
    return path('M19 6H45L49 17L54 56L35 58L32 25L29 58L10 56L15 17Z','#f7edda','#796254',1.5)+
      path('M28 13L23 57H29L32 25L35 57H39L34 13ZM44 12L50 56H54L49 17Z','#d5c2a9')+
      line('M18 12H46M19 14L15 22M45 14L49 22M32 12V21L29 23M24 14L19 56M40 14L44 56M10 53L28 55M36 55L54 53','#ad9681',1.1)+dot(32,9,1.4,'#795849');
  }
  function chelsea(){
    return path('M31 8V16L30 29Q24 37 9 41C4 42 2 45 4 49L21 55L42 48L46 52L58 48L58 32L55 13Z','#382e30','#181724',1.3)+
      path('M4 46Q11 54 26 50L58 40L58 49L46 54L44 49L24 57Q8 58 4 51Z','#211922','#1c161c')+
      path('M41 14L51 15L52 31Q48 37 42 32Z','#211b25','#5f4a43')+
      line('M31 11H55M56 15L56 7H52V13M11 43Q21 39 25 40M30 30Q37 32 38 38M5 47Q14 55 26 51L57 41','#88685a',1.5);
  }
  return id=>{
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 64 64');svg.setAttribute('aria-hidden','true');
    svg.innerHTML=id==='none'?'<circle cx="32" cy="32" r="18" fill="none" stroke="currentColor" stroke-width="3"/>'+line('M19 45L45 19','currentColor',3)
      :id==='flight'?flight():id==='wide'?wide():id==='chelsea'?chelsea()
      :id==='berry'||id==='fjord'?scarf(id==='fjord')
      :id==='ash'||id==='oat'?coat(id==='oat')
      :['bow','loafer','lace'].includes(id)?shoe(id):pants(id);
    return svg;
  };
})();
