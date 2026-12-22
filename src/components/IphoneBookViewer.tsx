import React, { useEffect, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import ch1LabToolsImg from '../assets/images/iphone_lab_tools_1797932617400.jpg';
import ch3InternalArchImg from '../assets/images/iphone_internal_arch_1797932617804.jpg';
import ch4DisassemblyImg from '../assets/images/iphone_safe_disassembly_1797932617524.jpg';
import ch6DcDiagImg from '../assets/images/iphone_dc_diag_1797932619436.jpg';
import ch9ModulesImg from '../assets/images/iphone_faceid_modules_1797932619520.jpg';
import ch12MicroSolderImg from '../assets/images/iphone_micro_soldering_1797932620053.jpg';

const CHAPTER_VISUALS: Record<
  string,
  { src: string; alt: string; label: string; caption: string }
> = {
  'ch-1': {
    src: ch1LabToolsImg,
    alt: 'iPhone repair workbench with ESD mat, multimeter, precision screwdrivers, suction cup, and DC power supply',
    label: 'ফটো চিত্র ১.১ · ল্যাব সেটআপ',
    caption:
      'প্রফেশনাল আইফোন রিপেয়ার ওয়ার্কবেঞ্চ — অ্যান্টি-স্ট্যাটিক ম্যাট, ESD রিস্ট স্ট্র্যাপ, ম্যাগনেটিক স্ক্রু ম্যাট, Pentalobe/Tri-Point স্ক্রুড্রাইভার, মাল্টিমিটার ও DC পাওয়ার সাপ্লাই।',
  },
  'ch-3': {
    src: ch3InternalArchImg,
    alt: 'Opened iPhone internal architecture showing logic board, battery bay, Taptic Engine, wireless charging coil, and cameras',
    label: 'ফটো চিত্র ৩.১ · ইন্টারনাল আর্কিটেকচার',
    caption:
      'খোলা আইফোনের অভ্যন্তরীণ গঠন — লজিক বোর্ড, ব্যাটারি বে, Taptic Engine, ট্রিপল ক্যামেরা মডিউল, ওয়্যারলেস চার্জিং কয়েল ও উপরের Face ID সেন্সর ফ্লেক্স।',
  },
  'ch-4': {
    src: ch4DisassemblyImg,
    alt: 'Technician wearing ESD gloves safely lifting an iPhone display with plastic pick and suction cup on a warming mat',
    label: 'ফটো চিত্র ৪.১ · সেফ ডিসঅ্যাসেম্বলি',
    caption:
      '৭৫°C ওয়ার্মিং ম্যাট, সাকশন কাপ ও প্লাস্টিক পিক ব্যবহার করে ফ্লেক্স কেবল না টেনে নিরাপদে ডিসপ্লে খোলার সঠিক কৌশল (কাজের শুরুতে ESD গ্লাভস পরুন)।',
  },
  'ch-6': {
    src: ch6DcDiagImg,
    alt: 'Bench DC power supply set to 4.20V connected to exposed iPhone logic board in PCB holder during diagnosis',
    label: 'ফটো চিত্র ৬.১ · DC ডায়াগনসিস সেটআপ',
    caption:
      '৪.২০V DC পাওয়ার সাপ্লাই ও বুট কেবলের মাধ্যমে PCB হোল্ডারে রাখা লজিক বোর্ডে অ্যাম্পিয়ার রিডিং এবং মাল্টিমিটার দিয়ে ভোল্টেজ/শর্ট পরীক্ষার বাস্তব সেটআপ।',
  },
  'ch-9': {
    src: ch9ModulesImg,
    alt: 'Flat lay of iPhone triple camera, infrared Face ID sensors, earpiece flex, Lightning port flex, and EMI shields',
    label: 'ফটো চিত্র ৯.১ · মডিউল পরিচিতি',
    caption:
      'আইফোনের প্রধান সাব-সিস্টেম মডিউলসমূহ — ট্রিপল ক্যামেরা, TrueDepth/Face ID অ্যারে, ইয়ারপিস ফ্লেক্স, চার্জিং পোর্ট ফ্লেক্স ও EMI শিল্ড প্লেট।',
  },
  'ch-12': {
    src: ch12MicroSolderImg,
    alt: 'Macro view of BGA micro-soldering under a trinocular stereo microscope with hot air rework nozzle and stencil',
    label: 'ফটো চিত্র ১২.১ · BGA মাইক্রো-সোল্ডারিং',
    caption:
      'ট্রাইনোকুলার মাইক্রোস্কোপের নিচে হট এয়ার রিওয়ার্ক নজল, টাইটানিয়াম টুইজার, কপার ডিসোল্ডারিং উইক ও স্টেনসিল ব্যবহার করে নিখুঁত BGA IC রিবলিং ও রিপ্লেসমেন্ট।',
  },
};

export interface IphoneBookPageEntry {
  id: string;
  kind: 'cover' | 'preface' | 'toc' | 'chapter';
  chapterNumber?: number;
  labelBn: string;
  labelEn: string;
  html: string;
}

const SVG_TAG_NAMES = new Set([
  'svg',
  'g',
  'path',
  'circle',
  'ellipse',
  'rect',
  'line',
  'polyline',
  'polygon',
  'text',
  'tspan',
  'defs',
  'marker',
  'lineargradient',
  'radialgradient',
  'stop',
  'clippath',
  'mask',
  'pattern',
  'use',
  'title',
  'desc',
]);

const FORBIDDEN_TAGS = new Set([
  'script',
  'style',
  'iframe',
  'object',
  'embed',
  'form',
  'input',
  'textarea',
  'select',
  'link',
  'meta',
]);

const ATTR_MAP: Record<string, string> = {
  class: 'className',
  for: 'htmlFor',
  colspan: 'colSpan',
  rowspan: 'rowSpan',
  cellpadding: 'cellPadding',
  cellspacing: 'cellSpacing',
  tabindex: 'tabIndex',
  readonly: 'readOnly',
  maxlength: 'maxLength',
  'stroke-width': 'strokeWidth',
  'stroke-linecap': 'strokeLinecap',
  'stroke-linejoin': 'strokeLinejoin',
  'stroke-dasharray': 'strokeDasharray',
  'stroke-dashoffset': 'strokeDashoffset',
  'stroke-opacity': 'strokeOpacity',
  'stroke-miterlimit': 'strokeMiterlimit',
  'fill-opacity': 'fillOpacity',
  'fill-rule': 'fillRule',
  'clip-rule': 'clipRule',
  'clip-path': 'clipPath',
  'marker-end': 'markerEnd',
  'marker-start': 'markerStart',
  'marker-mid': 'markerMid',
  'text-anchor': 'textAnchor',
  'dominant-baseline': 'dominantBaseline',
  'alignment-baseline': 'alignmentBaseline',
  'font-family': 'fontFamily',
  'font-size': 'fontSize',
  'font-weight': 'fontWeight',
  'font-style': 'fontStyle',
  'letter-spacing': 'letterSpacing',
  'stop-color': 'stopColor',
  'stop-opacity': 'stopOpacity',
  'markerwidth': 'markerWidth',
  'markerheight': 'markerHeight',
  'refx': 'refX',
  'refy': 'refY',
  'markerunits': 'markerUnits',
  'viewbox': 'viewBox',
  'preserveaspectratio': 'preserveAspectRatio',
  'gradientunits': 'gradientUnits',
  'gradienttransform': 'gradientTransform',
  'xmlns': 'xmlns',
  'aria-hidden': 'aria-hidden',
  'aria-label': 'aria-label',
};

const VOID_TAGS = new Set([
  'br',
  'hr',
  'img',
  'col',
  'area',
  'base',
  'source',
  'track',
  'wbr',
]);

function cssToStyleObject(rawStyle: string): React.CSSProperties {
  const result: Record<string, string> = {};
  rawStyle.split(';').forEach((decl) => {
    const colonIdx = decl.indexOf(':');
    if (colonIdx === -1) return;
    const prop = decl.slice(0, colonIdx).trim();
    const val = decl.slice(colonIdx + 1).trim();
    if (!prop || !val) return;
    const lowerVal = val.toLowerCase();
    if (lowerVal.includes('javascript:') || lowerVal.includes('expression(')) {
      return;
    }
    const camel = prop.startsWith('--')
      ? prop
      : prop.replace(/-([a-z])/g, (_, ch: string) => ch.toUpperCase());
    result[camel] = val;
  });
  return result as React.CSSProperties;
}

function nodeToReact(
  node: Node,
  key: string,
  onJumpToChapter: (pageNumber: number) => void,
  hasUnlockedFull: boolean,
  isTocPage: boolean
): React.ReactNode {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return null;
  }

  const el = node as Element;
  const rawTag = el.tagName.toLowerCase();
  if (FORBIDDEN_TAGS.has(rawTag)) {
    return null;
  }

  const tag = SVG_TAG_NAMES.has(rawTag) ? rawTag : rawTag;
  const props: Record<string, unknown> = { key };

  let internalChapterTarget: number | null = null;

  // Wire TOC chapter jump buttons (01..15)
  if (isTocPage && rawTag === 'button') {
    const txt = (el.textContent || '').trim();
    const numMatch = /^(\d{2})\./.exec(txt);
    if (numMatch) {
      const chNum = parseInt(numMatch[1], 10);
      if (chNum >= 1 && chNum <= 17) {
        internalChapterTarget = chNum + 3;
        const locked = !hasUnlockedFull && chNum > 1;
        props.type = 'button';
        props.disabled = locked;
        if (!locked) {
          props.onClick = () => onJumpToChapter(chNum + 3);
        }
        props.title = locked
          ? 'Unlock full book with Access Token'
          : `Open Chapter ${chNum}`;
      }
    }
  }

  for (let i = 0; i < el.attributes.length; i++) {
    const attr = el.attributes[i];
    const lowerName = attr.name.toLowerCase();
    const val = attr.value;

    // Strip any inline event handlers defensively
    if (lowerName.startsWith('on')) continue;

    if (lowerName === 'style') {
      props.style = cssToStyleObject(val);
      continue;
    }

    if (lowerName === 'href') {
      const chMatch = /^#ch-(\d+)$/.exec(val.trim());
      if (chMatch) {
        const chNum = parseInt(chMatch[1], 10);
        if (chNum >= 1 && chNum <= 17) {
          internalChapterTarget = chNum + 3;
          props.href = `#ch-${chNum}`;
          props.onClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
            e.preventDefault();
            onJumpToChapter(chNum + 3);
          };
          continue;
        }
      }
      if (/^javascript:/i.test(val.trim())) continue;
      props.href = val;
      if (/^https?:\/\//i.test(val.trim())) {
        props.target = '_blank';
        props.rel = 'noopener noreferrer';
      }
      continue;
    }

    const mappedName =
      ATTR_MAP[lowerName] ||
      (lowerName.startsWith('data-') || lowerName.startsWith('aria-')
        ? lowerName
        : lowerName.includes('-')
        ? lowerName.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())
        : attr.name);

    props[mappedName] = val;
  }

  if (internalChapterTarget !== null && typeof props.className === 'string') {
    const locked = Boolean(props.disabled);
    props.className = locked
      ? `${props.className} opacity-55 cursor-not-allowed`
      : `${props.className} cursor-pointer`;
  }

  if (VOID_TAGS.has(rawTag)) {
    return React.createElement(tag, props);
  }

  const children: React.ReactNode[] = [];
  el.childNodes.forEach((child, idx) => {
    const rendered = nodeToReact(
      child,
      `${key}-${idx}`,
      onJumpToChapter,
      hasUnlockedFull,
      isTocPage
    );
    if (rendered !== null && rendered !== undefined) {
      children.push(rendered);
    }
  });

  return React.createElement(
    tag,
    props,
    children.length > 0 ? children : undefined
  );
}

interface IphoneBookViewerProps {
  pageNumber: number; // 1 = cover, 2 = preface, 3 = toc, 4..18 = ch-1..ch-15
  zoomMultiplier: number;
  onJumpToChapter: (pageNumber: number) => void;
  hasUnlockedFull: boolean;
  watermarkText: string;
}

export const IphoneBookViewer: React.FC<IphoneBookViewerProps> = ({
  pageNumber,
  zoomMultiplier,
  onJumpToChapter,
  hasUnlockedFull,
  watermarkText,
}) => {
  const [pages, setPages] = useState<IphoneBookPageEntry[] | null>(null);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let active = true;
    import('../data/iphoneBookPages.json')
      .then((mod) => {
        if (!active) return;
        setPages(mod.default as IphoneBookPageEntry[]);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(
          err instanceof Error
            ? err.message
            : 'Unable to load iPhone Diagnosis & Micro-Soldering Pro Edition.'
        );
      });
    return () => {
      active = false;
    };
  }, []);

  const currentEntry = useMemo(() => {
    if (!pages || pages.length === 0) return null;
    const idx = Math.max(0, Math.min(pages.length - 1, pageNumber - 1));
    return pages[idx];
  }, [pages, pageNumber]);

  const renderedTree = useMemo(() => {
    if (!currentEntry || typeof DOMParser === 'undefined') return null;
    const parser = new DOMParser();
    const doc = parser.parseFromString(currentEntry.html, 'text/html');
    const root = doc.body.firstElementChild;
    if (!root) return null;
    return nodeToReact(
      root,
      `ip-${currentEntry.id}`,
      onJumpToChapter,
      hasUnlockedFull,
      currentEntry.kind === 'toc'
    );
  }, [currentEntry, onJumpToChapter, hasUnlockedFull]);

  if (loadError) {
    return (
      <div className="my-10 mx-auto max-w-md bg-white border border-rose-200 rounded-md p-5 text-center text-sm text-rose-800">
        {loadError}
      </div>
    );
  }

  if (!pages || !renderedTree) {
    return (
      <div className="min-h-[55vh] flex flex-col items-center justify-center gap-3 text-slate-600">
        <Loader2 className="w-7 h-7 animate-spin text-[#1E3A5F]" />
        <span className="text-sm font-medium">
          Loading iPhone Diagnosis &amp; Micro-Soldering Pro Edition...
        </span>
      </div>
    );
  }

  // Clamp zoom nicely for readable reflowing Bengali editorial pages
  const maxWidthPx = Math.round(Math.max(420, Math.min(1280, 880 * zoomMultiplier)));
  const fontScale = Math.max(0.88, Math.min(1.25, zoomMultiplier));
  const chapterVisual = currentEntry ? CHAPTER_VISUALS[currentEntry.id] : undefined;

  return (
    <div
      className="mx-auto w-full relative select-none"
      style={{
        maxWidth: `${maxWidthPx}px`,
        fontSize: `${Math.round(fontScale * 100)}%`,
      }}
    >
      {/* Rendered Declarative React Manual Section */}
      <div className="iphone-manual-surface overflow-x-auto rounded-lg space-y-4">
        {chapterVisual && (
          <figure className="overflow-hidden rounded-lg border border-[#DCD9CE] bg-white shadow-sm">
            <div className="relative bg-[#FAF9F5]">
              <img
                src={chapterVisual.src}
                alt={chapterVisual.alt}
                referrerPolicy="no-referrer"
                draggable={false}
                loading="eager"
                className="w-full h-auto aspect-video object-cover block"
              />
              <span className="absolute top-3 left-3 inline-flex items-center px-2.5 py-1 rounded bg-[#1E3A5F]/90 text-white text-[11px] font-semibold tracking-wide">
                {chapterVisual.label}
              </span>
            </div>
            <figcaption className="px-4 py-2.5 bg-[#FAF9F5] border-t border-[#E5E3DC] text-xs sm:text-[13px] text-[#3F3F46] leading-relaxed">
              {chapterVisual.caption}
            </figcaption>
          </figure>
        )}
        {renderedTree}
      </div>

      {/* Subtle Security License Watermark Overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex flex-col items-center justify-around overflow-hidden"
      >
        <div className="-rotate-24 text-slate-900/[0.045] font-mono text-xs sm:text-base font-bold tracking-widest uppercase whitespace-nowrap select-none">
          {watermarkText}
        </div>
        <div className="-rotate-24 text-slate-900/[0.045] font-mono text-xs sm:text-base font-bold tracking-widest uppercase whitespace-nowrap select-none">
          {watermarkText}
        </div>
      </div>
    </div>
  );
};
