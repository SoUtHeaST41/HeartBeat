(function(){
  function build(url){
    return 'https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=' + encodeURIComponent(url||'');
  }
  function open(){
    const overlay=document.createElement('div');
    overlay.style.position='fixed';
    overlay.style.left='0';
    overlay.style.top='0';
    overlay.style.right='0';
    overlay.style.bottom='0';
    overlay.style.background='rgba(0,0,0,0.6)';
    overlay.style.zIndex='1000';
    const panel=document.createElement('div');
    panel.style.position='absolute';
    panel.style.left='50%';
    panel.style.top='50%';
    panel.style.transform='translate(-50%,-50%)';
    panel.style.background='rgba(20,20,20,0.9)';
    panel.style.border='1px solid rgba(255,255,255,0.2)';
    panel.style.borderRadius='12px';
    panel.style.padding='16px';
    panel.style.width='320px';
    panel.style.boxShadow='0 8px 30px rgba(0,0,0,0.6)';
    const title=document.createElement('div');
    title.textContent='扫描二维码打开入口';
    title.style.color='#ff69b4';
    title.style.fontWeight='bold';
    title.style.textAlign='center';
    title.style.margin='6px 0 10px';
    const img=document.createElement('img');
    img.style.display='block';
    img.style.width='240px';
    img.style.height='240px';
    img.style.margin='0 auto';
    img.style.background='rgba(255,255,255,0.06)';
    img.style.borderRadius='8px';
    const row=document.createElement('div');
    row.style.display='flex';
    row.style.gap='8px';
    row.style.margin='12px 0 0';
    const input=document.createElement('input');
    input.type='text';
    input.placeholder='分享地址';
    input.style.flex='1';
    input.style.padding='8px 10px';
    input.style.borderRadius='8px';
    input.style.border='1px solid rgba(255,255,255,0.25)';
    input.style.background='rgba(255,255,255,0.08)';
    input.style.color='#fff';
    const copy=document.createElement('button');
    copy.textContent='复制';
    copy.style.padding='8px 14px';
    copy.style.border='none';
    copy.style.borderRadius='8px';
    copy.style.cursor='pointer';
    copy.style.background='rgba(255,105,180,0.9)';
    copy.style.color='#fff';
    const close=document.createElement('div');
    close.textContent='×';
    close.style.position='absolute';
    close.style.right='10px';
    close.style.top='6px';
    close.style.color='#fff';
    close.style.cursor='pointer';
    close.style.fontSize='20px';
    panel.appendChild(close);
    panel.appendChild(title);
    panel.appendChild(img);
    row.appendChild(input);
    row.appendChild(copy);
    panel.appendChild(row);
    overlay.appendChild(panel);
    document.body.appendChild(overlay);
    async function setUrl(u){
      input.value=u;
      if(/^https?:\/\//i.test(u)){
        img.src = `/api/qr?url=${encodeURIComponent(u)}&size=400`;
      } else {
        img.src = build(u);
      }
    }
    let def=window.location.href||'';
    if(def.startsWith('file:')) def='';
    if(def){ setUrl(def); } else { input.placeholder='请填写可访问的网址（含http/https）'; }
    input.addEventListener('input',function(){ setUrl(input.value.trim()); });
    copy.addEventListener('click',function(){
      const u=input.value.trim();
      if(!u) return;
      navigator.clipboard&&navigator.clipboard.writeText(u);
    });
    close.onclick=function(){ document.body.removeChild(overlay); };
  }
  function mount(){
    const btn=document.createElement('div');
    btn.textContent='二维码';
    btn.style.position='fixed';
    btn.style.right='20px';
    btn.style.bottom='20px';
    btn.style.zIndex='900';
    btn.style.background='rgba(255,105,180,0.9)';
    btn.style.color='#fff';
    btn.style.padding='10px 14px';
    btn.style.borderRadius='999px';
    btn.style.cursor='pointer';
    btn.style.boxShadow='0 6px 20px rgba(255,105,180,0.45)';
    btn.onclick=open;
    document.body.appendChild(btn);
  }
  if(document.readyState==='loading'){ document.addEventListener('DOMContentLoaded',mount); } else { mount(); }
})();
