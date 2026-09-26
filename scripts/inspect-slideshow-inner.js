async function run() {
  const res = await fetch('https://feelnueveryday.com/');
  const html = await res.text();
  
  const startIdx = html.indexOf('id="shopify-section-template--21994465525923__section-slideshow-0"');
  if (startIdx !== -1) {
    const nextSectionIdx = html.indexOf('id="shopify-section-', startIdx + 50);
    console.log(html.slice(startIdx, nextSectionIdx));
  }
}
run();
