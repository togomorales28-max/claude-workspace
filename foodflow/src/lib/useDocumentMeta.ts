import { useEffect } from 'react';

/** Título, descripción y color de la barra del navegador por página. */
export function useDocumentMeta(title: string, opts: { description?: string; themeColor?: string } = {}) {
  useEffect(() => {
    document.title = title;
    const set = (selector: string, attr: string, value: string | undefined) => {
      if (!value) return;
      let el = document.head.querySelector<HTMLMetaElement>(selector);
      if (!el) {
        el = document.createElement('meta');
        const [k, v] = selector.replace(/^meta\[|\]$/g, '').split('=');
        el.setAttribute(k!, v!.replace(/"/g, ''));
        document.head.appendChild(el);
      }
      el.setAttribute(attr, value);
    };
    set('meta[name="description"]', 'content', opts.description);
    set('meta[property="og:title"]', 'content', title);
    set('meta[property="og:description"]', 'content', opts.description);
    set('meta[name="theme-color"]', 'content', opts.themeColor);
  }, [title, opts.description, opts.themeColor]);
}
