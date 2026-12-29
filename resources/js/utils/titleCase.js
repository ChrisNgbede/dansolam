// Keep deliberate capitals (PayPal, SPF) and measurements (250ml) intact.
const conjunctions = new Set([
  'and', 'but', 'or', 'nor', 'for', 'so', 'yet', 'although', 'because',
  'unless', 'whereas', 'whether', 'while', 'though', 'if',
]);

export function titleCase(value) {
  if (typeof value !== 'string') return value;
  return value.replace(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu, word => {
    const lower = word.toLowerCase();
    if (conjunctions.has(lower)) return lower;
    return word.charAt(0).toUpperCase() + word.slice(1);
  });
}

// Only touch heading text in rich content, leaving links, markup and prose alone.
export function withTitleCaseHeadings(html) {
  if (!html || !/<h[1-6]\b/i.test(html)) return html;
  const template = document.createElement('template');
  template.innerHTML = html;
  for (const heading of template.content.querySelectorAll('h1,h2,h3,h4,h5,h6')) {
    const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      walker.currentNode.data = titleCase(walker.currentNode.data);
    }
  }
  return template.innerHTML;
}
