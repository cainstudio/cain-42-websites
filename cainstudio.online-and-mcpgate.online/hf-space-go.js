/* Sends a visitor to the Hugging Face Space, keeping the tool named after the # in the link. */
(function () {
  var h = location.hash;
  location.replace(h && h.length > 1 ? "https://vicentenoriega-cain-42.static.hf.space/index.html" + h
                                     : "https://huggingface.co/spaces/vicentenoriega/CAIN-42");
})();
