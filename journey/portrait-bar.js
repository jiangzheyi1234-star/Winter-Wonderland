// 人物近景。图标共用一笔侧分的发梢和脸部轮廓，眉、眼、嘴分别勾勒。
(()=>{
  const outline='M6 20.2C3.7 8.8 10.1 3.6 17.3 4c6.8.3 11.6 6.2 9.2 15.6M8.1 17.1c-.1 6.2 5.3 10.6 8 10.5 3-.1 7.8-4.4 8-10.7M5.8 14.8c5.1-.8 9.6-3.4 11.9-7.2-.1 2.2-1.1 3.9-2.6 5.1M20.3 9.2q1.2 3.3 5.9 5.2';
  const eyes='M12.2 16.4v1.4m7.6-1.5v1.4';
  const moods=[
    ['auto','自然',eyes+'M14.7 22q1.4.5 2.8-.1M26.9 2v4.8m-2.4-2.4h4.8'],
    ['soft','浅笑','M10.7 17.7q1.2-2.3 3-.6m4.7 0q1.8-1.9 3 .4M13.8 21.3q2.3 2.4 4.7-.2'],
    ['joy','欢喜','M10.3 17.6q1.2-3.6 3.3-.5m4.8-.1q1.9-3.1 3.3.4M13 20q3.1 1 6.2-.1c-.5 5.6-5.1 5.8-6.2.1M3.1 6.6 5 8M7 3.2l.9 2.1'],
    ['awe','惊叹',eyes+'M10.9 14.2l2-.7m6.3-.1 2 .7M16.1 20.5c-2.5 0-2.3 3.8-.1 3.8 2.3 0 2.3-3.8.1-3.8M28.7 4l-1 3.2m2.8 1.2-1.5.8'],
    ['shy','害羞','M10.3 16.8q1.5 1.8 3.2.5m4.4 0q1.6 1.2 3-.6M13.9 22q1.1 1.1 2.6 0M11.7 19.7l-.9 1.3m3-1.2-.8 1.1m6.8-1.4-.9 1.4m3-1.6-.9 1.3'],
    ['sad','低落','M10.1 15.8q2-.1 3.5-1.7m4.7 0q1.8 1.5 3.5 1.6M10.7 18q1.6.8 2.9-.5m4.9 0q1.5 1.3 2.9.4M14.6 23q1.4-1.6 3-.1M25.5 22.7q-3.6 4.1-.2 4.2 3.1-.1.2-4.2'],
    ['focus','专注',eyes+'M10.1 14.3l3.9 1.1m4.1 0 3.9-1.3M14.3 22l3.3-.2']
  ];

  const css=`#portraitBar{
  position:absolute;left:var(--left);right:var(--right);bottom:var(--bot);
  display:flex;align-items:center;justify-content:center;
  color:var(--ivory);font:500 13px/1.4 "PingFang SC","Microsoft YaHei",sans-serif;
}
body.clean #portraitBar,body.meeting #portraitBar{display:none}
body:has(#panel[open]) #portraitBar{display:none}
#portraitBar button{border:0;background:none;color:inherit;box-shadow:none;filter:none;white-space:nowrap}
#portraitBar button:focus-visible{outline:2px solid #ffda9f;outline-offset:1px}
#portraitBar .moods,#portraitBar .leave{
  pointer-events:auto;cursor:default;
  border:1px solid #fefbfa67;background:linear-gradient(160deg,#345169a8,#1e354cd1);
  -webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);
  box-shadow:0 4px 14px #16283a24,inset 0 1px #fffffe15;
}
#portraitBar .moods{
  display:grid;grid-template-columns:repeat(7,minmax(0,1fr));
  width:min(100%,510px);padding:5px;gap:2px;border-radius:32px;
}
#portraitBar .moods button{
  flex-direction:column;gap:2px;height:64px;border-radius:26px;min-width:0;
  transition:background-color .18s,color .18s,transform .15s;
}
#portraitBar .moods svg{width:30px;height:30px;stroke-width:1.55}
#portraitBar .moods span{display:flex;align-items:baseline;gap:5px;letter-spacing:.04em}
#portraitBar kbd{
  min-width:auto;border:0;background:none;color:inherit;opacity:.78;padding:0;
  font:500 11px/1 "Segoe UI",system-ui,sans-serif;
}
#portraitBar .leave{
  position:absolute;right:0;cursor:pointer;gap:6px;
  padding-inline:16px 19px;min-height:44px;font-size:14px;letter-spacing:.05em;
}
#portraitBar .leave svg{width:18px;height:18px}
@media(hover:hover){
  #portraitBar .moods button:hover{background-color:#f5fafd23}
  #portraitBar .leave:hover{background-color:#435f75}
}
#portraitBar .moods button[aria-pressed=true]{background-color:#fff7e8;color:#233f56;box-shadow:0 1px 6px #192d4540}
@media(max-width:840px),(max-height:520px){
  #portraitBar{gap:10px}
  #portraitBar .leave{position:static;flex:none;padding-inline:11px 14px;font-size:13px}
  #portraitBar .moods{width:min(100%,422px);padding:4px;border-radius:26px}
  #portraitBar .moods button{height:54px;gap:1px;border-radius:22px}
  #portraitBar .moods svg{width:27px;height:27px}
  #portraitBar kbd{display:none}
}
@media(max-width:600px){
  #portraitBar{
    left:max(9px,env(safe-area-inset-left));right:max(9px,env(safe-area-inset-right));
    font-size:12px;gap:6px;
  }
  #portraitBar .leave{flex-direction:column;gap:2px;padding:0;width:48px;height:60px;font-size:12px;border-radius:22px}
  #portraitBar .leave svg{width:21px;height:21px}
  #portraitBar .leave span span{display:none}
  #portraitBar .moods{gap:0;padding:3px;border-radius:22px}
  #portraitBar .moods button{border-radius:18px}
}
@media(max-width:389px) and (min-height:481px){
  #portraitBar .leave{
    position:absolute;bottom:calc(100% + 8px);width:auto;height:44px;
    flex-direction:row;gap:5px;padding-inline:12px 16px;font-size:13px;
  }
  #portraitBar .leave span span{display:inline}
}
@media(max-height:480px){
  #portraitBar{bottom:max(6px,env(safe-area-inset-bottom));font-size:12px}
  #portraitBar .moods{padding:3px}
  #portraitBar .moods button{height:46px;gap:0;border-radius:18px}
  #portraitBar .moods svg{width:24px;height:24px}
  #portraitBar .leave{height:48px}
}
@media(prefers-reduced-motion:reduce){
  #portraitBar .moods button,#portraitBar .leave{transition:none;transform:none}
}`;

  window.createPortraitBar=({select,close})=>{
    const bar=document.createElement('div');
    bar.id='portraitBar';
    bar.hidden=true;
    bar.innerHTML=`<style>${css}</style>
      <div class="moods" role="group" aria-label="人物近景，切换表情">
        ${moods.map(([name,label,d],i)=>`
          <button type="button" data-mood="${name}" aria-keyshortcuts="${i+1}" aria-label="${label}">
            <svg viewBox="0 0 32 32" aria-hidden="true"><path d="${outline}"/><path d="${d}"/></svg>
            <span><kbd aria-hidden="true">${i+1}</kbd>${label}</span>
          </button>`).join('')}
      </div>
      <button type="button" class="leave" aria-label="退出近景">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5-6 6 6 6M4 11h10q7 0 7 7v1"/></svg>
        <span>退出<span>近景</span></span>
      </button>`;
    document.getElementById('stage').append(bar);
    const buttons=Array.from(bar.querySelectorAll('[data-mood]'));
    let current;
    function sync(name){
      const selected=buttons.find(b=>b.dataset.mood===name)||buttons[0];
      if(current===selected)return;
      current=selected;
      for(const b of buttons)b.setAttribute('aria-pressed',String(b===selected));
    }
    function active(){
      return !bar.hidden&&bar.isConnected&&!document.body.matches('.clean,.meeting')&&!document.querySelector('#panel[open]');
    }
    function choose(button){
      if(!active())return;
      const name=button.dataset.mood;
      sync(name);
      select(name);
    }
    function shortcut(e){
      if(bar.hidden||e.repeat||e.isComposing||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
      const match=/^(?:Digit|Numpad)?([1-7])$/.exec(e.code||e.key);
      if(!match||e.target.isContentEditable||e.target.closest?.('input,textarea,select,dialog,[role="dialog"]'))return;
      choose(buttons[Number(match[1])-1]);
    }
    // 按钮间的空隙也属于工具条，点到留白时不要拖动镜头。
    bar.addEventListener('pointerdown',e=>{if(!e.target.closest('button'))e.stopPropagation();});
    buttons.forEach(button=>button.onclick=()=>choose(button));
    bar.querySelector('.leave').onclick=()=>{if(active())close();};
    sync('auto');
    window.addEventListener('keydown',shortcut,true);
    return {
      show(){bar.hidden=false;},
      hide(){bar.hidden=true;},
      sync,
      destroy(){
        window.removeEventListener('keydown',shortcut,true);
        bar.remove();
      }
    };
  };
})();
