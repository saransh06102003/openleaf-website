(function(){
  const APP_URL_KEY='ecopulse_app_url';
  const DEFAULT_APP_URL='https://merest-marcell-uncontrastably.ngrok-free.dev/index.html';

  function getAppUrl(){
    const queryOverride=new URLSearchParams(window.location.search).get('appUrl');
    if(queryOverride){
      try{
        const parsed=new URL(queryOverride);
        localStorage.setItem(APP_URL_KEY,parsed.toString());
      }catch(error){
        // ignore invalid URL
      }
    }

    const configured=window.ECOPULSE_APP_URL||localStorage.getItem(APP_URL_KEY)||DEFAULT_APP_URL;
    try{
      return new URL(configured).toString();
    }catch(error){
      return DEFAULT_APP_URL;
    }
  }

  function openEcoPulseApp(params={}){
    const target=new URL(getAppUrl());
    Object.entries(params).forEach(([key,value])=>{
      if(value!==undefined&&value!==null&&value!==''){
        target.searchParams.set(key,String(value));
      }
    });
    if(!target.searchParams.get('source')){
      target.searchParams.set('source','website');
    }
    if(!target.searchParams.get('site')){
      target.searchParams.set('site',window.location.origin);
    }
    window.location.href=target.toString();
  }

  function openAppCheckout(planId='starter'){
    openEcoPulseApp({intent:'billing',plan:String(planId).toLowerCase()});
  }

  function inferPlanFromCard(card){
    const tier=(card?.querySelector('.price-tier')?.textContent||'').trim().toLowerCase();
    if(tier.includes('professional')) return 'professional';
    if(tier.includes('enterprise')) return 'enterprise';
    return 'starter';
  }

  window.openEcoPulseApp=openEcoPulseApp;
  window.openAppCheckout=openAppCheckout;

  document.querySelectorAll('[data-tabs]').forEach((tabsRoot,tabsIndex)=>{
    const buttons=[...tabsRoot.querySelectorAll('[data-tab-btn]')];
    const panels=[...tabsRoot.querySelectorAll('[data-tab-panel]')];
    const tabList=tabsRoot.querySelector('.tabs');
    if(tabList){tabList.setAttribute('role','tablist');}

    function activate(button){
      const key=button.getAttribute('data-tab-btn');
      buttons.forEach((b,idx)=>{
        const selected=b===button;
        b.classList.toggle('active',selected);
        b.setAttribute('role','tab');
        b.setAttribute('aria-selected',selected?'true':'false');
        b.setAttribute('tabindex',selected?'0':'-1');
        if(!b.id){b.id=`tab-${tabsIndex}-${idx}`;}
      });

      panels.forEach((p,idx)=>{
        const isActive=p.getAttribute('data-tab-panel')===key;
        p.classList.toggle('active',isActive);
        p.setAttribute('role','tabpanel');
        p.setAttribute('tabindex','0');
        p.hidden=!isActive;
        if(!p.id){p.id=`panel-${tabsIndex}-${idx}`;}
      });

      const selectedIndex=buttons.indexOf(button);
      const selectedPanel=panels.find((p)=>p.getAttribute('data-tab-panel')===key);
      if(selectedPanel){
        button.setAttribute('aria-controls',selectedPanel.id);
        selectedPanel.setAttribute('aria-labelledby',button.id);
      }
    }

    buttons.forEach((btn,idx)=>{
      btn.setAttribute('type','button');
      if(!btn.id){btn.id=`tab-${tabsIndex}-${idx}`;}
      btn.addEventListener('click',()=>activate(btn));
      btn.addEventListener('keydown',(event)=>{
        const key=event.key;
        if(!['ArrowLeft','ArrowRight','Home','End'].includes(key)){return;}
        event.preventDefault();
        const currentIndex=buttons.indexOf(btn);
        let nextIndex=currentIndex;
        if(key==='ArrowRight'){nextIndex=(currentIndex+1)%buttons.length;}
        if(key==='ArrowLeft'){nextIndex=(currentIndex-1+buttons.length)%buttons.length;}
        if(key==='Home'){nextIndex=0;}
        if(key==='End'){nextIndex=buttons.length-1;}
        const nextBtn=buttons[nextIndex];
        activate(nextBtn);
        nextBtn.focus();
      });
    });

    const defaultActive=buttons.find((btn)=>btn.classList.contains('active'))||buttons[0];
    if(defaultActive){activate(defaultActive);}
  });

  document.querySelectorAll('.faq-q').forEach((q,idx)=>{
    const item=q.closest('.faq-item');
    const answer=item?.querySelector('.faq-a');
    if(!item||!answer){return;}
    const answerId=answer.id||`faq-answer-${idx}`;
    answer.id=answerId;
    q.setAttribute('aria-controls',answerId);
    q.setAttribute('aria-expanded',item.classList.contains('open')?'true':'false');
    q.setAttribute('type','button');
    answer.setAttribute('role','region');
    answer.setAttribute('aria-labelledby',q.id||`faq-question-${idx}`);
    if(!q.id){q.id=`faq-question-${idx}`;}

    q.addEventListener('click',()=>{
      item.classList.toggle('open');
      const isOpen=item.classList.contains('open');
      q.setAttribute('aria-expanded',isOpen?'true':'false');
      const sign=q.querySelector('span');
      if(sign){sign.textContent=isOpen?'−':'+';}
    });
  });

  document.querySelectorAll('[data-open-app]').forEach((el)=>{
    el.addEventListener('click',(event)=>{
      event.preventDefault();
      const intent=el.getAttribute('data-intent')||'dashboard';
      const plan=el.getAttribute('data-plan')||'';
      openEcoPulseApp({intent,plan});
    });
  });

  document.querySelectorAll('.price-card .no-app-redirect').forEach((btn)=>{
    const plan=inferPlanFromCard(btn.closest('.price-card'));
    btn.removeAttribute('onclick');
    btn.addEventListener('click',(event)=>{
      event.preventDefault();
      event.stopImmediatePropagation();
      openAppCheckout(plan);
    });
  });

  document.querySelectorAll('form[data-ajax-form]').forEach((form)=>{
    const submitBtn=form.querySelector('[type="submit"]');
    const statusEl=form.querySelector('[data-form-status]');
    form.addEventListener('submit',async(event)=>{
      event.preventDefault();
      if(submitBtn){submitBtn.disabled=true;}
      if(statusEl){
        statusEl.classList.remove('success','error');
        statusEl.textContent='Sending your request...';
      }

      try{
        const response=await fetch(form.action,{
          method:(form.method||'POST').toUpperCase(),
          body:new FormData(form),
          headers:{Accept:'application/json'}
        });

        if(!response.ok){throw new Error('Request failed');}
        form.reset();
        if(statusEl){
          statusEl.classList.add('success');
          statusEl.textContent='Request sent. We will contact you within one business day. You can also book instantly using Calendly.';
        }
      }catch(error){
        if(statusEl){
          statusEl.classList.add('error');
          statusEl.textContent='Could not send right now. Please email hello@ecopulse.ai or try again.';
        }
      }finally{
        if(submitBtn){submitBtn.disabled=false;}
      }
    });
  });
})();
