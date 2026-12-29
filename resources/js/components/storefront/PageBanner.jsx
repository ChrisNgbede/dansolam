import { titleCase } from '../../utils/titleCase';
import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft, BookOpenText, FileText, Images, MailOpen, MessageCircleQuestion,
  PackageCheck, ShieldCheck, ShoppingBag, Star, Truck,
} from 'lucide-react';

const motifs = {
  shop: ShoppingBag, reviews: Star, blog: BookOpenText, gallery: Images,
  contact: MailOpen, tracking: PackageCheck, shipping: Truck,
  privacy: ShieldCheck, policy: FileText, faq: MessageCircleQuestion,
};

function Illustration({ variant }) {
  const Motif = motifs[variant];
  return (
    <svg aria-hidden="true" viewBox="0 0 420 300" fill="none" stroke="currentColor"
      className="absolute right-0 bottom-0 h-full max-w-[75%] md:max-w-[27%] text-[#F4D3AF] opacity-10 md:opacity-40 pointer-events-none">
      <circle cx="266" cy="158" r="135" opacity=".45" />
      {Motif && (
        <g strokeWidth="1.4">
          <Motif x="201" y="78" width="148" height="148" strokeWidth={0.26} />
          <path d="M359 64 q0 15 12 15 q-12 0 -12 15 q0 -15 -12 -15 q12 0 12 -15Z M176 96v16m-8 -8h16 M330 223v12m-6 -6h12" />
        </g>
      )}
      <g transform={Motif ? 'translate(-42 96) scale(.69)' : undefined}>
        <path d="M110 320 Q241 233 289 84" strokeWidth="1.6" />
        {[[177,267,-72],[214,226,72],[236,194,-58],[258,151,63],[274,120,-44],[289,84,36]].map(([x,y,angle], i) => (
          <g key={x} transform={`translate(${x} ${y}) rotate(${angle}) scale(${1.35-i*.115})`}>
            <path d="M0 0 C-36 -26 -21 -68 10 -96 C8 -62 38 -37 0 0Z" fill="currentColor" fillOpacity=".07" />
            <path d="M0 0 Q-7 -48 10 -96 M-1 -23 Q9 -30 14 -46 M-1 -36 Q-13 -46 -14 -58 M1 -52 Q8 -58 11 -71" />
          </g>
        ))}
      </g>
    </svg>
  );
}

export default function PageBanner({ variant, title, eyebrow, description, image, action, beforeTitle, children }) {
  return (
    <section className="storefront-banner relative rounded-[28px] sm:rounded-[36px] bg-gradient-to-br from-[#30193F] via-[#48265C] to-[#743E66] text-white text-left min-h-[220px] sm:min-h-[260px] flex">
      <div className="absolute inset-0 overflow-hidden rounded-[inherit] pointer-events-none">
        {image && <img src={image} alt="" fetchPriority="high" decoding="async" className="absolute inset-0 w-full h-full object-cover opacity-20" />}
        <Illustration variant={variant} />
      </div>
      <div className="relative z-10 flex flex-col justify-between gap-6 w-full p-5 sm:p-7 md:p-10">
        <div className="flex flex-wrap gap-2 justify-between items-center">
          <Link to="/" className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 text-[11px] font-bold transition-colors btn-spring">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
          </Link>
          {action}
        </div>
        {beforeTitle}
        <div className="banner-copy" key={title}>
          {eyebrow && <span className="inline-block text-[10px] font-extrabold uppercase tracking-[.18em] text-[#F3D2A9] mb-2">{eyebrow}</span>}
          <h1 className="max-w-3/4 text-3xl sm:text-4xl lg:text-[54px] leading-tight wrap-anywhere">{titleCase(title)}</h1>
          {description && <p className="text-sm md:text-base max-w-3/4 wrap-anywhere text-white/90 mt-3 leading-relaxed">{description}</p>}
        </div>
        {children}
      </div>
    </section>
  );
}
