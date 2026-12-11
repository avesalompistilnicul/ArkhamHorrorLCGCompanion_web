import { forwardRef, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
import { List, ZoomIn, ZoomOut } from 'lucide-react';
import { DOCS, type RulesDocument, type RulesTarget } from '../model/rules';
import { MenuButton, Sheet } from '../ui';

/** The two bundled PDFs, readable at any time. */
export function RulesViewer({ target, onClose }: { target: RulesTarget; onClose: () => void }) {
  const [docId, setDocId] = useState<RulesDocument>(target.document);
  const [request, setRequest] = useState({ page: target.page, n: 0 });
  const [currentPage, setCurrentPage] = useState(target.page);
  const [zoom, setZoom] = useState(1);
  const d = DOCS[docId];

  const switchDoc = (id: RulesDocument) => {
    if (id === docId) return;
    setDocId(id);
    setRequest((r) => ({ page: 1, n: r.n + 1 }));
    setCurrentPage(1);
  };

  return (
    <Sheet onClose={onClose} label={d.title}>
      <header className="topbar">
        <div className="side">
          <MenuButton label="Sections" items={d.bookmarks.map(([title, p]) => ({ label: `${title} · p. ${p}`, onSelect: () => setRequest((r) => ({ page: p, n: r.n + 1 })) }))}>
            <List size={20} /> <span style={{ fontSize: 15 }}>Sections</span>
          </MenuButton>
        </div>
        <div className="title">
          <div className="main">{d.title}</div>
          <div className="sub">Page {currentPage}</div>
        </div>
        <div className="side right">
          <button className="icon-btn" aria-label="Zoom out" disabled={zoom <= 1} onClick={() => setZoom((z) => Math.max(1, z - 0.5))}><ZoomOut size={19} /></button>
          <button className="icon-btn" aria-label="Zoom in" disabled={zoom >= 3} onClick={() => setZoom((z) => Math.min(3, z + 0.5))}><ZoomIn size={19} /></button>
          <button className="text-btn" onClick={onClose}>Done</button>
        </div>
      </header>
      <div style={{ padding: '8px 16px', background: 'var(--parchment-deep)' }}>
        <div className="segmented" role="tablist">
          {(Object.keys(DOCS) as RulesDocument[]).map((id) => (
            <button key={id} role="tab" aria-selected={id === docId} className={id === docId ? 'on' : ''} onClick={() => switchDoc(id)}>{DOCS[id].short}</button>
          ))}
        </div>
      </div>
      <PdfPages key={docId} docId={docId} request={request} zoom={zoom} onPageChange={setCurrentPage} />
    </Sheet>
  );
}

function PdfPages({ docId, request, zoom, onPageChange }: {
  docId: RulesDocument; request: { page: number; n: number }; zoom: number; onPageChange: (p: number) => void;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [aspect, setAspect] = useState(1.294);
  const [error, setError] = useState(false);
  const [width, setWidth] = useState(0);
  const pageEls = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    let live = true;
    import('../pdf').then(({ openDocument }) => openDocument(docId)).then(async (pdf) => {
      const p1 = await pdf.getPage(1);
      const vp = p1.getViewport({ scale: 1 });
      if (!live) return;
      setAspect(vp.height / vp.width);
      setDoc(pdf);
    }).catch(() => live && setError(true));
    return () => { live = false; };
  }, [docId]);

  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const pageWidth = Math.max(200, Math.min(width - 24, 900)) * zoom;

  // Jump to the requested page (bookmark or link), not while the user scrolls.
  useEffect(() => {
    if (!doc || !width) return;
    const el = pageEls.current[request.page - 1];
    if (el && scroller.current) scroller.current.scrollTop = el.offsetTop - 8;
    onPageChange(request.page);
  }, [doc, request, width > 0]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keep the same page in view when the zoom changes.
  const zoomRef = useRef(zoom);
  useLayoutEffect(() => {
    const s = scroller.current;
    if (!s || zoomRef.current === zoom) return;
    s.scrollTop = s.scrollTop * (zoom / zoomRef.current);
    zoomRef.current = zoom;
  }, [zoom]);

  const onScroll = useCallback(() => {
    const s = scroller.current;
    if (!s) return;
    const mid = s.scrollTop + s.clientHeight / 3;
    const els = pageEls.current;
    let lo = 0, hi = els.length - 1;
    while (lo < hi) {
      const m = (lo + hi + 1) >> 1;
      if ((els[m]?.offsetTop ?? 0) <= mid) lo = m; else hi = m - 1;
    }
    onPageChange(lo + 1);
  }, [onPageChange]);

  if (error) return <div style={{ padding: 30, textAlign: 'center', color: 'var(--blood)' }}>The PDF couldn't be loaded. Check your connection and try again.</div>;

  return (
    <div ref={scroller} className="scroll flex1 pdf-pages" style={{ overflowX: zoom > 1 ? 'auto' : 'hidden' }} onScroll={onScroll}>
      {!doc && <div className="row" style={{ justifyContent: 'center', padding: 40 }}><div className="spinner" /></div>}
      {doc && width > 0 && Array.from({ length: doc.numPages }, (_, i) => (
        <PdfPage key={i} doc={doc} index={i} width={pageWidth} aspect={aspect} root={scroller}
          ref={(el) => { pageEls.current[i] = el; }} />
      ))}
    </div>
  );
}


const PdfPage = forwardRef<HTMLDivElement, { doc: PDFDocumentProxy; index: number; width: number; aspect: number; root: React.RefObject<HTMLDivElement | null> }>(
  function PdfPage({ doc, index, width, aspect, root }, ref) {
    const box = useRef<HTMLDivElement | null>(null);
    const canvas = useRef<HTMLCanvasElement>(null);
    const [visible, setVisible] = useState(false);
    const [pageAspect, setPageAspect] = useState(aspect);
    const [rendered, setRendered] = useState(false);

    useEffect(() => {
      const el = box.current;
      if (!el) return;
      const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { root: root.current, rootMargin: '150% 0px' });
      io.observe(el);
      return () => io.disconnect();
    }, [root]);

    useEffect(() => {
      if (!visible) { setRendered(false); return; }
      let task: RenderTask | null = null;
      let live = true;
      (async () => {
        const page = await doc.getPage(index + 1);
        const base = page.getViewport({ scale: 1 });
        if (!live) return;
        const a = base.height / base.width;
        setPageAspect(a);
        const c = canvas.current;
        if (!c) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        const vp = page.getViewport({ scale: (width / base.width) * dpr });
        c.width = Math.floor(vp.width);
        c.height = Math.floor(vp.height);
        task = page.render({ canvas: c, viewport: vp });
        try { await task.promise; if (live) setRendered(true); } catch { /* cancelled */ }
      })();
      return () => { live = false; task?.cancel(); };
    }, [visible, width, doc, index]);

    return (
      <div ref={(el) => { box.current = el; if (typeof ref === 'function') ref(el); else if (ref) ref.current = el; }}
        className="pdf-page" style={{ width, height: width * pageAspect }} aria-label={`Page ${index + 1}`}>
        {visible && <canvas ref={canvas} style={{ opacity: rendered ? 1 : 0 }} />}
        {!rendered && <span className="pnum">{index + 1}</span>}
      </div>
    );
  },
);
