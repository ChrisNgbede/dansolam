import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight, ArrowUpRight, BookOpen, CircleHelp, FileText, Leaf, Loader2,
  MessageCircle, Search, ShoppingBag, Star, Truck, X,
} from 'lucide-react';
import { titleCase } from '../../utils/titleCase';
import { formatPrice } from '../../utils/currency';

const shortcuts = [
  ['Shop Catalogue', '/shop', ShoppingBag],
  ['About Dansolam', '/pages/about-us', Leaf],
  ['Customer Reviews', '/reviews', Star],
  ['Shipping & Delivery', '/pages/shipping-delivery', Truck],
  ['FAQs', '/pages/faq', CircleHelp],
  ['Contact Us', '/contact', MessageCircle],
];

const groups = [
  ['products', 'Products', '/product/', ShoppingBag],
  ['pages', 'Pages', '/pages/', FileText],
  ['articles', 'Articles', '/blog/', BookOpen],
];

export default function StoreSearch({ onClose }) {
  const dialog = useRef(null);
  const input = useRef(null);
  const navigate = useNavigate();
  const [value, setValue] = useState('');
  const term = value.trim();
  const [query, setQuery] = useState('');

  useEffect(() => {
    const panel = dialog.current;
    panel.showModal();
    input.current.focus();
    return () => panel.close();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(term), 250);
    return () => clearTimeout(timer);
  }, [term]);

  const { data, isPending, isError } = useQuery({
    queryKey: ['store-search', query],
    enabled: term.length >= 2 && term === query,
    staleTime: 60_000,
    retry: false,
    queryFn: async ({ signal }) => {
      const response = await fetch('/api/search-all?q=' + encodeURIComponent(query), { signal });
      if (!response.ok) throw new Error('Search failed');
      const result = await response.json();
      if (!result.success) throw new Error('Search failed');
      return result.data;
    },
  });

  function submit(event) {
    event.preventDefault();
    if (!term) return;
    onClose();
    navigate('/shop?search=' + encodeURIComponent(term));
  }

  const searching = term.length >= 2 && (term !== query || isPending);
  const hasResults = groups.some(([key]) => data?.[key]?.length);

  return (
    <dialog ref={dialog} className="store-search" aria-labelledby="store-search-title"
      onCancel={onClose} onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="flex flex-col max-h-[82dvh]">
        <div className="search-heading shrink-0">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 id="store-search-title">Search Dansolam</h2>
            <button className="search-close" onClick={onClose} aria-label="Close search"><X size={19} /></button>
          </div>
          <form role="search" className="search-box" onSubmit={submit}>
            <Search size={20} aria-hidden="true" className="shrink-0" />
            <input ref={input} value={value} onChange={event => setValue(event.target.value)}
              placeholder="Products, articles…" aria-label="Search products, articles and pages"
              autoComplete="off" enterKeyHint="search" />
            {value && <button type="button" aria-label="Clear search" className="p-2" onClick={() => {
              setValue('');
              input.current.focus();
            }}><X size={16} /></button>}
            <button type="submit" className="search-submit" disabled={!term} aria-label="Search shop">
              <ArrowRight size={19} />
            </button>
          </form>
        </div>
        <div key={term} className="search-body overflow-y-auto overscroll-contain">
          {term.length < 2 ? (
            <>
              <h3>Suggested Searches</h3>
              <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 mb-6">
                {['Body cream', 'Black soap', 'Body scrub', 'Perfume'].map(word => (
                  <button key={word} className="search-suggestion justify-center" onClick={() => {
                    setValue(word);
                    input.current.focus();
                  }}>{word}</button>
                ))}
              </div>
              <h3>Quick Links</h3>
              <div className="grid sm:grid-cols-2 gap-2">
                {shortcuts.map(([label, path, Icon]) => (
                  <Link key={path} to={path} onClick={onClose} className="search-shortcut">
                    <Icon size={18} aria-hidden="true" />
                    {label}
                    <ArrowUpRight size={15} aria-hidden="true" className="ml-auto opacity-60" />
                  </Link>
                ))}
              </div>
            </>
          ) : searching ? (
            <p role="status" className="flex items-center justify-center gap-2 py-8 text-sm">
              <Loader2 size={18} className="motion-safe:animate-spin" /> Searching…
            </p>
          ) : isError || !hasResults ? (
            <div role="status" className="py-7 text-center text-sm">
              <p className="font-bold mb-2">{isError ? 'Search is unavailable right now.' : 'No matches found.'}</p>
              {isError ? <Link to="/shop" onClick={onClose} className="underline">Browse the shop</Link>
                : 'Try a shorter product name or check the spelling.'}
            </div>
          ) : (
            groups.map(([key, label, path, Icon]) => data[key]?.length > 0 && (
              <section key={key} className="mb-5 last:mb-0">
                <h3>{label}</h3>
                {data[key].map(item => (
                  <Link key={item.id} to={path + item.slug} className="search-result" onClick={onClose}>
                    {key === 'products' ? (
                      <img src={item.images?.[0]?.image_url || '/images/placeholder-product.svg'} alt=""
                        className="size-12 rounded-xl object-cover shrink-0" />
                    ) : <Icon size={20} aria-hidden="true" className="shrink-0" />}
                    <span className="flex-1 min-w-0">
                      <strong className="line-clamp-2">{titleCase(item.name || item.title)}</strong>
                      <span className="block truncate text-xs opacity-75 mt-1">{item.short_description || item.excerpt}</span>
                    </span>
                    {key === 'products' ? <strong>{formatPrice(item.sale_price || item.price)}</strong>
                      : <ArrowRight size={16} aria-hidden="true" />}
                  </Link>
                ))}
              </section>
            ))
          )}
        </div>
      </div>
    </dialog>
  );
}
