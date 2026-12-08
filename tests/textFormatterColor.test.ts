import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  globalTextFormatter,
  rgbToHex,
  serializeHtmlToMarkdown,
} from '@core/rich-text/textFormatterEngine.js';

describe('Rich text floating color modal — selection color detection & exact HEX retention', () => {
  let host: HTMLDivElement;
  let editor: HTMLDivElement;

  beforeEach(() => {
    globalTextFormatter._createToolbar();
    host = document.createElement('div');
    host.style.backgroundColor = '#111111';
    editor = document.createElement('div');
    editor.className = 'rich-text-editor';
    editor.contentEditable = 'true';
    host.appendChild(editor);
    document.body.appendChild(host);
  });

  afterEach(() => {
    globalTextFormatter._toggleColorPopover(false);
    host.remove();
  });

  it('expands 3-digit hex and parses rgb() into 6-digit lowercase hex', () => {
    expect(rgbToHex('#abc')).toBe('#aabbcc');
    expect(rgbToHex('rgb(124, 103, 184)')).toBe('#7c67b8');
    expect(rgbToHex('#7C67B8')).toBe('#7c67b8');
  });

  it('detects exact color of re-selected colored word when browser places commonAncestorContainer outside the <span>', () => {
    editor.innerHTML = 'δ <span style="color: #7c67b8;">Hioides</span>';
    const prefixText = editor.firstChild as Text;
    const span = editor.querySelector('span') as HTMLSpanElement;
    const wordText = span.firstChild as Text;

    // Exact Chrome/Edge boundary shape: starts at end of "δ " (offset 2), ends at end of "Hioides" (offset 7)
    const boundaryRange = document.createRange();
    boundaryRange.setStart(prefixText, prefixText.length);
    boundaryRange.setEnd(wordText, wordText.length);
    expect(boundaryRange.commonAncestorContainer).toBe(editor);
    expect(globalTextFormatter._detectSelectionColor(boundaryRange, editor)).toBe('#7c67b8');

    // Element-level range wrapping the <span>
    const elementRange = document.createRange();
    elementRange.selectNode(span);
    expect(elementRange.commonAncestorContainer).toBe(editor);
    expect(globalTextFormatter._detectSelectionColor(elementRange, editor)).toBe('#7c67b8');

    // Interior partial selection inside the colored word
    const partialRange = document.createRange();
    partialRange.setStart(wordText, 1);
    partialRange.setEnd(wordText, 5);
    expect(globalTextFormatter._detectSelectionColor(partialRange, editor)).toBe('#7c67b8');

    // Selection including a leading space before the colored word
    const leadingSpaceRange = document.createRange();
    leadingSpaceRange.setStart(prefixText, 1); // " "
    leadingSpaceRange.setEnd(wordText, wordText.length);
    expect(globalTextFormatter._detectSelectionColor(leadingSpaceRange, editor)).toBe('#7c67b8');
  });

  it('detects color from <font color> and returns null for uncolored text (ignoring ancestor background-color)', () => {
    editor.innerHTML = 'Normal <font color="#38bdf8">Celeste</font>';
    const normalText = editor.firstChild as Text;
    const fontEl = editor.querySelector('font') as HTMLElement;

    const normalRange = document.createRange();
    normalRange.setStart(normalText, 0);
    normalRange.setEnd(normalText, 6);
    expect(globalTextFormatter._detectSelectionColor(normalRange, editor)).toBeNull();

    const fontRange = document.createRange();
    fontRange.selectNode(fontEl);
    expect(globalTextFormatter._detectSelectionColor(fontRange, editor)).toBe('#38bdf8');
  });

  it('retains exact HEX, RGB, and dot color in the popover modal when reopening on colored text (no white reset or HSV drift)', () => {
    editor.innerHTML = 'δ <span style="color: #7c67b8;">Hioides</span>';
    const prefixText = editor.firstChild as Text;
    const wordText = editor.querySelector('span')!.firstChild as Text;

    const range = document.createRange();
    range.setStart(prefixText, prefixText.length);
    range.setEnd(wordText, wordText.length);

    const sel = window.getSelection()!;
    sel.removeAllRanges();
    sel.addRange(range);

    globalTextFormatter.activeEditor = editor;
    globalTextFormatter.savedEditor = editor;
    globalTextFormatter.savedRange = range.cloneRange();
    globalTextFormatter._toggleColorPopover(true);

    const toolbar = globalTextFormatter.toolbarEl!;
    const hexInput = toolbar.querySelector('#tf-hex-input') as HTMLInputElement;
    const rgbR = toolbar.querySelector('#tf-rgb-r') as HTMLInputElement;
    const rgbG = toolbar.querySelector('#tf-rgb-g') as HTMLInputElement;
    const rgbB = toolbar.querySelector('#tf-rgb-b') as HTMLInputElement;
    const dot = toolbar.querySelector('#tf-color-dot') as HTMLElement;

    expect(globalTextFormatter._pickerHex).toBe('#7c67b8');
    expect(hexInput.value).toBe('#7C67B8');
    expect(rgbR.value).toBe('124');
    expect(rgbG.value).toBe('103');
    expect(rgbB.value).toBe('184');
    expect(rgbToHex(dot.style.backgroundColor)).toBe('#7c67b8');
  });

  it('flattens nested color spans cleanly during serialization when re-coloring text', () => {
    // Full re-color nested span -> inner color wins
    expect(
      serializeHtmlToMarkdown('<span style="color: #7c67b8;"><span style="color: #ef4444;">Hioides</span></span>')
    ).toBe('<span style="color: #ef4444;">Hioides</span>');

    // Partial re-color inside colored phrase -> splits cleanly preserving both colors
    expect(
      serializeHtmlToMarkdown('<span style="color: #7c67b8;">Hola <span style="color: #ef4444;">Hioides</span>!</span>')
    ).toBe('<span style="color: #7c67b8;">Hola </span><span style="color: #ef4444;">Hioides</span><span style="color: #7c67b8;">!</span>');
  });
});
