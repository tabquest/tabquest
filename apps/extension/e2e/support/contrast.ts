import type { Page } from '@playwright/test';

type Box = [left: number, top: number, right: number, bottom: number];

interface TextLine {
  text: string;
  box: Box;
  color: string;
  /** The contrast WCAG AA asks for at this size. */
  needed: number;
}

export interface ContrastReport {
  /** How many lines of text were measured. */
  checked: number;
  /** One readable message per line that is too hard to read. */
  bad: string[];
}

/** Runs in the page. Finds every visible line of text in the newest dialog, or in the page if none is open. */
const collectLines = (): TextLine[] => {
  const root = [...document.querySelectorAll('[role="dialog"]')].at(-1) ?? document.body;
  const lines: TextLine[] = [];

  /** The part of the window that no scrolling or clipped parent hides. */
  const visibleArea = (element: Element) => {
    let area = { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
    for (let parent: Element | null = element; parent; parent = parent.parentElement) {
      if (getComputedStyle(parent).overflow === 'visible') continue;
      const { left, top, right, bottom } = parent.getBoundingClientRect();
      area = {
        left: Math.max(area.left, left),
        top: Math.max(area.top, top),
        right: Math.min(area.right, right),
        bottom: Math.min(area.bottom, bottom),
      };
    }
    return area;
  };

  const addLines = (text: string, element: Element, rects: Iterable<DOMRectReadOnly>, color: string) => {
    const style = getComputedStyle(element);
    if (style.visibility === 'hidden' || element.closest(':disabled, .sr-only')) return;
    // A letter under its loaded icon.
    if ([...element.children].some((child) => child instanceof HTMLImageElement && child.naturalWidth))
      return;
    const size = Number.parseFloat(style.fontSize);
    const isLarge = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
    const area = visibleArea(element);
    for (const rect of rects) {
      const box: Box = [
        Math.round(Math.max(rect.left, area.left)),
        Math.round(Math.max(rect.top, area.top)),
        Math.round(Math.min(rect.right, area.right)),
        Math.round(Math.min(rect.bottom, area.bottom)),
      ];
      if (box[2] - box[0] > 2 && box[3] - box[1] > 2)
        lines.push({ text: text.trim().slice(0, 40), box, color, needed: isLarge ? 3 : 4.5 });
    }
  };

  const texts = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) {
    const node = texts.currentNode;
    const parent = node.parentElement;
    if (!node.textContent?.trim() || !parent?.checkVisibility()) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    addLines(node.textContent, parent, range.getClientRects(), getComputedStyle(parent).color);
  }
  const fields = root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
    'input[placeholder], textarea[placeholder]',
  );
  for (const field of fields) {
    if (field.value || !field.placeholder || !field.checkVisibility()) continue;
    const { left, top, width, height } = field.getBoundingClientRect();
    const inside = new DOMRect(left + 6, top + 6, width - 12, height - 12);
    addLines(field.placeholder, field, [inside], getComputedStyle(field, '::placeholder').color);
  }
  return lines;
};

/** Runs in the page. Compares each line's colour with every pixel of the picture under it. */
const findUnreadable = async ({
  lines,
  screenshot,
}: {
  lines: TextLine[];
  screenshot: string;
}): Promise<string[]> => {
  const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${screenshot}`)).blob());
  const context = new OffscreenCanvas(image.width, image.height).getContext('2d', {
    willReadFrequently: true,
  });
  if (!context) throw new Error('No canvas.');
  context.drawImage(image, 0, 0);

  const toLinear = (channel: number) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  const luminance = ([red = 0, green = 0, blue = 0]: ArrayLike<number> & Iterable<number>) =>
    0.2126 * toLinear(red) + 0.7152 * toLinear(green) + 0.0722 * toLinear(blue);

  /** Lets the browser read the colour, whatever way the stylesheet wrote it. */
  const inkContext = new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true });
  if (!inkContext) throw new Error('No canvas.');
  const readInk = (color: string) => {
    inkContext.fillStyle = color;
    inkContext.fillRect(0, 0, 1, 1);
    return luminance(inkContext.getImageData(0, 0, 1, 1).data);
  };

  const bad: string[] = [];
  for (const { text, box, color, needed } of lines) {
    const [left, top, right, bottom] = box;
    const ink = readInk(color);
    const { data } = context.getImageData(left, top, right - left, bottom - top);
    let worst = 21;
    for (let i = 0; i < data.length; i += 4) {
      const paper = luminance(data.subarray(i, i + 3));
      worst = Math.min(worst, (Math.max(ink, paper) + 0.05) / (Math.min(ink, paper) + 0.05));
    }
    if (worst < needed) bad.push(`"${text}" ${worst.toFixed(2)} of ${needed}`);
  }
  return bad;
};

/**
 * Runs in the page. Waits until nothing is moving, so text is measured where it comes to rest.
 * One movement can start the next, such as the tour opening a panel, so it must stay still for a while.
 */
const settle = async (): Promise<void> => {
  for (let stillFrames = 0; stillFrames < 10; stillFrames++) {
    const moving = document.getAnimations().filter((animation) => animation.playState !== 'finished');
    if (moving.length) stillFrames = 0;
    await Promise.allSettled(moving.map((animation) => animation.finished));
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
};

/**
 * Measures text contrast on the page as drawn: hides the text, photographs what is behind it, and compares
 * every pixel under every line of text. Reports the lines below WCAG AA (4.5:1, or 3:1 for large text).
 */
export const measureContrast = async (page: Page): Promise<ContrastReport> => {
  await page.evaluate(settle);
  const lines = await page.evaluate(collectLines);
  const hideText = await page.addStyleTag({
    content:
      '*,*::placeholder{color:transparent!important;transition:none!important;caret-color:transparent!important}',
  });
  // Two frames, so the page has been drawn without its text.
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
  const screenshot = (await page.screenshot({ scale: 'css' })).toString('base64');
  await hideText.evaluate((element: Element) => element.remove());
  return { checked: lines.length, bad: await page.evaluate(findUnreadable, { lines, screenshot }) };
};
