// Google Analytics 4, shared by every page. ?ref=<name> on a shared link becomes the session source (medium "ref") and the ref_source user property.
window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());
(function(){
var p=new URLSearchParams(location.search),ref=(p.get('ref')||'').toLowerCase().replace(/[^a-z0-9_-]/g,'').slice(0,40),cfg={};
if(ref&&!p.get('utm_source')){cfg.campaign_source=ref;cfg.campaign_medium='ref';gtag('set','user_properties',{ref_source:ref});}
gtag('config','G-1ZNGTPF459',cfg);
if(ref){gtag('event','referral_visit',{ref:ref});}
document.addEventListener('click',function(e){
var a=e.target.closest&&e.target.closest('a[href^="mailto:"]');
if(a){gtag('event','contact_click',{method:'email',page_path:location.pathname});}
});
})();
