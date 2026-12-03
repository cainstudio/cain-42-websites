(function(){
  var f=document.getElementById('f-family'),v=document.getElementById('f-verify'),
      q=document.getElementById('f-q'),rows=[].slice.call(document.querySelectorAll('#t tbody tr')),
      c=document.getElementById('count');
  function apply(){
    var fam=f.value, ver=v.value, s=q.value.toLowerCase(), n=0;
    rows.forEach(function(r){
      var ok = (!fam||r.dataset.family===fam) && (!ver||r.dataset.verify===ver) &&
               (!s||r.dataset.search.indexOf(s)>=0);
      r.style.display = ok?'':'none'; if(ok)n++;
    });
    c.textContent = n+' of '+rows.length+' records shown';
  }
  [f,v].forEach(function(e){e&&e.addEventListener('change',apply)});
  q&&q.addEventListener('input',apply);
  apply();
})();