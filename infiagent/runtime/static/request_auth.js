(() => {
  const token=()=>sessionStorage.getItem('infiagent-runtime-token')||'';
  const applies=input=>{try{const u=new URL(typeof input==='string'?input:input.url,location.href);return u.origin===location.origin&&u.pathname.startsWith('/api/');}catch{return false;}};
  const original=window.fetch.bind(window);
  window.fetch=(input,options={})=>{if(token()&&applies(input)){const headers=new Headers(options.headers||(input instanceof Request?input.headers:undefined));headers.set('Authorization','Bearer '+token());options={...options,headers};}return original(input,options);};
  const open=XMLHttpRequest.prototype.open,send=XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open=function(method,url,...rest){this._infiagentUrl=url;return open.call(this,method,url,...rest);};
  XMLHttpRequest.prototype.send=function(body){if(token()&&applies(this._infiagentUrl))this.setRequestHeader('Authorization','Bearer '+token());return send.call(this,body);};
  document.addEventListener('click', async event => {
    const link = event.target.closest?.('a[download], a.hc-file-btn');
    if (!link || !applies(link.href)) return;
    event.preventDefault();
    try {
      const url = new URL(link.href);
      const response = await fetch(url.href);
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const data = await response.blob();
      const preview = link.target === '_blank' && data.type.startsWith('text/');
      if (preview) {
        const dialog = document.createElement('dialog');
        const close = document.createElement('button');
        close.textContent = '关闭';
        close.onclick = () => dialog.close();
        const pre = document.createElement('pre');
        pre.textContent = await data.text();
        dialog.append(close, pre);
        dialog.addEventListener('close', () => dialog.remove(), {once:true});
        document.body.append(dialog);
        dialog.showModal();
        return;
      }
      const name = url.searchParams.get('path') || url.searchParams.get('value') || 'file';
      const download = document.createElement('a');
      download.href = URL.createObjectURL(new Blob([data], {type:'application/octet-stream'}));
      download.download = link.download || name.split('/').pop();
      download.click();
      setTimeout(() => URL.revokeObjectURL(download.href), 30000);
    } catch (error) {
      window.alert('读取文件失败：' + error.message);
    }
  });
  document.addEventListener('DOMContentLoaded',()=>{const host=document.querySelector('.runtime-card')||document.getElementById('usage-auth');if(!host)return;const section=document.createElement('details');const summary=document.createElement('summary');section.open=!token();summary.textContent='运行时访问令牌';const field=document.createElement('input');field.type='password';field.autocomplete='off';field.placeholder='仅保存在当前标签页';field.value=token();const save=document.createElement('button');save.className='secondary';save.textContent='应用并刷新';save.onclick=()=>{if(field.value)sessionStorage.setItem('infiagent-runtime-token',field.value);else sessionStorage.removeItem('infiagent-runtime-token');location.reload();};section.append(summary,field,save);host.append(section);});
})();
