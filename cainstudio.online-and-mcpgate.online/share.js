
(function(){
  function copy(text, btn){
    var done=function(){ if(!btn) return; var o=btn.textContent; btn.textContent='Copied ✓'; setTimeout(function(){btn.textContent=o;},1600); };
    if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, done);
    else { var ta=document.createElement('textarea'); ta.value=text; document.body.appendChild(ta); ta.select(); try{document.execCommand('copy');}catch(e){} document.body.removeChild(ta); done(); }
  }
  document.querySelectorAll('[data-copy-target]').forEach(function(b){
    b.addEventListener('click', function(){
      var el=document.getElementById(b.getAttribute('data-copy-target'));
      if(el) copy(el.textContent.trim(), b);
    });
  });
})();
