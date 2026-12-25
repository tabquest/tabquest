/**
 * Measures text contrast on the page as drawn: hides the text, photographs what is behind it, and compares every pixel
 * under every line of text. Returns the lines below WCAG AA (4.5:1, or 3:1 for large text).
 */
export const lowContrast = async (page) => {
  const lines = await page.evaluate(() => {
    const dialogs = document.querySelectorAll('dialog[open]');
    const top = dialogs[dialogs.length - 1] ?? document.body;
    const found = [];
    const add = (text, el, rects, color) => {
      const style = getComputedStyle(el);
      if (style.visibility === 'hidden' || el.closest(':disabled, .sr-only')) return;
      if ([...el.children].some((x) => x.tagName === 'IMG' && x.naturalWidth)) return; // a letter under its loaded icon
      const px = parseFloat(style.fontSize);
      let clip = { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
      for (let p = el; p; p = p.parentElement)
        if (getComputedStyle(p).overflow !== 'visible') {
          const b = p.getBoundingClientRect();
          clip = { left: Math.max(clip.left, b.left), top: Math.max(clip.top, b.top), right: Math.min(clip.right, b.right), bottom: Math.min(clip.bottom, b.bottom) };
        }
      for (const r of rects) {
        const box = [Math.max(r.left, clip.left), Math.max(r.top, clip.top), Math.min(r.right, clip.right), Math.min(r.bottom, clip.bottom)].map(Math.round);
        if (box[2] - box[0] > 2 && box[3] - box[1] > 2) found.push({ text: text.trim().slice(0, 40), box, color, need: px >= 24 || (px >= 18.66 && style.fontWeight >= 700) ? 3 : 4.5 });
      }
    };
    const walk = document.createTreeWalker(top, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const node = walk.currentNode;
      if (!node.data.trim() || !node.parentElement.checkVisibility()) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      add(node.data, node.parentElement, range.getClientRects(), getComputedStyle(node.parentElement).color);
    }
    for (const el of top.querySelectorAll('input[placeholder], textarea[placeholder]'))
      if (!el.value && el.placeholder && el.checkVisibility()) add(el.placeholder, el, [el.getBoundingClientRect()].map((r) => ({ left: r.left + 6, right: r.right - 6, top: r.top + 6, bottom: r.bottom - 6 })), getComputedStyle(el, '::placeholder').color);
    return found;
  });
  const hide = await page.addStyleTag({ content: '*,*::placeholder{color:transparent!important;transition:none!important;caret-color:transparent!important}' });
  await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)))); // until it is drawn
  const shot = (await page.screenshot({ scale: 'css' })).toString('base64');
  await hide.evaluate((el) => el.remove());
  return page.evaluate(
    async ([lines, shot]) => {
      const img = await createImageBitmap(await (await fetch(`data:image/png;base64,${shot}`)).blob());
      const ctx = new OffscreenCanvas(img.width, img.height).getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0);
      const lum = (c) => {
        const [r, g, b] = c.map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const bad = [];
      for (const { text, box, color, need } of lines) {
        const fg = lum(color.match(/[\d.]+/g).slice(0, 3).map(Number));
        const { data } = ctx.getImageData(box[0], box[1], box[2] - box[0], box[3] - box[1]);
        let worst = 21;
        for (let i = 0; i < data.length; i += 4) {
          const bg = lum([data[i], data[i + 1], data[i + 2]]);
          worst = Math.min(worst, (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05));
        }
        if (worst < need) bad.push(`"${text}" ${worst.toFixed(2)} of ${need}`);
      }
      return { checked: lines.length, bad };
    },
    [lines, shot],
  );
};
