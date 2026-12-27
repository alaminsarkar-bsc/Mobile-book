import { useEffect } from 'react';
import { useLanguage } from './LanguageContext';
import {
  STATIC_UI_DICTIONARY,
  type NonDefaultUiLang,
} from './staticUiDictionary';

const SKIP_TAGS = new Set([
  'SCRIPT',
  'STYLE',
  'CODE',
  'PRE',
  'TEXTAREA',
  'INPUT',
  'SELECT',
  'OPTION',
]);

const TRANSLATABLE_ATTRS = ['placeholder', 'title', 'aria-label'] as const;

const originalTextMap = new WeakMap<Text, string>();
const lastAppliedTextMap = new WeakMap<Text, string>();
const originalAttrMap = new WeakMap<Element, Partial<Record<string, string>>>();

function shouldSkipElement(el: Element | null): boolean {
  if (!el) return true;
  if (SKIP_TAGS.has(el.tagName)) return true;
  if (el.getAttribute('contenteditable') === 'true') return true;
  if (el.closest('[data-no-translate="true"]')) return true;
  return false;
}

function normalizePhrase(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}

function preserveEdgeWhitespace(raw: string, translated: string): string {
  const leading = raw.match(/^\s*/)?.[0] ?? '';
  const trailing = raw.match(/\s*$/)?.[0] ?? '';
  return `${leading}${translated}${trailing}`;
}

function translateExact(raw: string, targetLang: NonDefaultUiLang): string | null {
  const key = normalizePhrase(raw);
  if (!key) return null;
  const entry = STATIC_UI_DICTIONARY[key];
  if (!entry) return null;
  const next = entry[targetLang];
  if (!next) return null;
  return preserveEdgeWhitespace(raw, next);
}

function processTextNode(node: Text, language: 'bn' | NonDefaultUiLang) {
  const parent = node.parentElement;
  if (shouldSkipElement(parent)) return;

  const currentValue = node.nodeValue ?? '';
  const savedOriginal = originalTextMap.get(node);
  const lastApplied = lastAppliedTextMap.get(node);

  // If React updated this node to a genuinely new string, re-evaluate from scratch
  if (
    savedOriginal !== undefined &&
    currentValue !== savedOriginal &&
    currentValue !== lastApplied
  ) {
    originalTextMap.delete(node);
    lastAppliedTextMap.delete(node);
  }

  if (!originalTextMap.has(node)) {
    const key = normalizePhrase(currentValue);
    if (!key || !STATIC_UI_DICTIONARY[key]) return;
    originalTextMap.set(node, currentValue);
  }

  const original = originalTextMap.get(node) ?? currentValue;
  if (language === 'bn') {
    if (currentValue !== original) {
      node.nodeValue = original;
    }
    lastAppliedTextMap.set(node, original);
    return;
  }

  const translated = translateExact(original, language);
  if (translated !== null) {
    if (currentValue !== translated) {
      node.nodeValue = translated;
    }
    lastAppliedTextMap.set(node, translated);
  }
}

function processElementAttrs(el: Element, language: 'bn' | NonDefaultUiLang) {
  if (el.closest('[data-no-translate="true"]')) return;
  if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE') return;

  let stored = originalAttrMap.get(el);
  for (const attr of TRANSLATABLE_ATTRS) {
    const val = el.getAttribute(attr);
    if (val === null) continue;

    if (!stored || !(attr in stored)) {
      const key = normalizePhrase(val);
      if (!key || !STATIC_UI_DICTIONARY[key]) continue;
      if (!stored) {
        stored = {};
        originalAttrMap.set(el, stored);
      }
      stored[attr] = val;
    }

    const original = stored[attr];
    if (original === undefined) continue;

    if (language === 'bn') {
      if (val !== original) {
        el.setAttribute(attr, original);
      }
    } else {
      const translated = translateExact(original, language);
      if (translated !== null && val !== translated) {
        el.setAttribute(attr, translated);
      }
    }
  }
}

function walkSubtree(root: Node, language: 'bn' | NonDefaultUiLang) {
  if (root.nodeType === Node.TEXT_NODE) {
    processTextNode(root as Text, language);
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE) return;

  const rootEl = root as Element;
  processElementAttrs(rootEl, language);

  const walker = document.createTreeWalker(
    rootEl,
    NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT
  );

  let current: Node | null = walker.nextNode();
  while (current) {
    if (current.nodeType === Node.TEXT_NODE) {
      processTextNode(current as Text, language);
    } else if (current.nodeType === Node.ELEMENT_NODE) {
      processElementAttrs(current as Element, language);
    }
    current = walker.nextNode();
  }
}

export function StaticUiTranslator() {
  const { language } = useLanguage();

  useEffect(() => {
    if (typeof document === 'undefined' || !document.body) return;

    let rafId: number | null = null;
    let applying = false;

    const runPass = (target: Node = document.body) => {
      if (applying) return;
      applying = true;
      try {
        walkSubtree(target, language);
      } finally {
        applying = false;
      }
    };

    runPass(document.body);

    const observer = new MutationObserver(() => {
      if (applying || rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        runPass(document.body);
      });
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    return () => {
      observer.disconnect();
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [language]);

  return null;
}
