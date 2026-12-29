import { titleCase } from '../../utils/titleCase';
import PageBanner from '../../components/storefront/PageBanner';
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useQuery, useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Star, Plus, Loader2, CheckCircle, AlertCircle, X, ChevronDown } from 'lucide-react';
import SEO from '../../components/seo/SEO';
import FacelessAvatar from '../../components/ui/FacelessAvatar';
import ReviewReplies from '../../components/storefront/ReviewReplies';
import { useLiveValidation } from '../../hooks/useLiveValidation';
import { FieldMessage, PasswordStrength } from '../../components/ui/FieldMessage';
import * as rules from '../../utils/validators';

const RATING_WORDS = { 1: 'Poor', 2: 'Fair', 3: 'Good', 4: 'Very good', 5: 'Excellent' };
const REVIEW_LABEL = 'text-[13px] font-semibold text-[#221B2B] dark:text-[#F3EFF6]';
const REVIEW_FIELD = 'w-full px-4';

export default function Reviews() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [activeFilter, setActiveFilter] = useState('recent'); // 'recent', 'highest', 'photos', 'verified'

  // Submit Review Form States
  const [selectedProductId, setSelectedProductId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [reviewTitle, setReviewTitle] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [hoverRating, setHoverRating] = useState(null);

  // UI Messages
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const v = useLiveValidation({ customerName, reviewTitle, comment }, {
    customerName: [rules.required('Enter your name as you would like it shown.'), rules.maxLength(255)],
    reviewTitle: [rules.maxLength(120)],
    comment: [rules.required('Tell us about your experience.'), rules.minLength(10, 'Please write at least 10 characters.'), rules.maxLength(2000)],
  }, { fieldMap: { customer_name: 'customerName' } });

  // Lock background body scroll when review modal is open
  useEffect(() => {
    if (showForm) {
      document.body.style.overflow = 'hidden';
      const handleKeyDown = (e) => {
        if (e.key === 'Escape') setShowForm(false);
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        document.body.style.overflow = '';
        window.removeEventListener('keydown', handleKeyDown);
      };
    } else {
      document.body.style.overflow = '';
    }
  }, [showForm]);

  // 1. Fetch live public reviews with dynamic infinite scroll and filtering
  const {
    data: infiniteData,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading: feedLoading
  } = useInfiniteQuery({
    queryKey: ['public-reviews-dynamic-feed', activeFilter],
    queryFn: ({ pageParam = 1 }) => {
      let url = `/api/reviews?page=${pageParam}&limit=12`;
      if (activeFilter === 'highest') {
        url += '&sort=highest';
      } else if (activeFilter === 'photos') {
        url += '&with_photos=true';
      } else if (activeFilter === 'verified') {
        url += '&verified=true';
      }
      return fetch(url).then(res => res.json());
    },
    getNextPageParam: (lastPage) => {
      const paginator = lastPage?.data;
      if (paginator && paginator.current_page < paginator.last_page) {
        return paginator.current_page + 1;
      }
      return undefined;
    }
  });

  // Extract reviews list dynamically from paginated backend responses
  const reviews = infiniteData?.pages?.flatMap(page => page?.data?.data || []) || [];

  // Extract live metrics summary directly from API response
  const latestSummary = infiniteData?.pages?.[0]?.summary;
  const totalCount = latestSummary?.total_count || reviews.length || 0;
  const avgRating = latestSummary?.average_rating
    ? Number(latestSummary.average_rating).toFixed(1)
    : (totalCount > 0 ? '5.0' : '0.0');
  
  const starCounts = latestSummary?.star_counts || { 5: totalCount, 4: 0, 3: 0, 2: 0, 1: 0 };

  const getPercent = (count) => {
    if (totalCount === 0) return 0;
    return Math.round((count / totalCount) * 100);
  };

  // 2. Products for review submission dropdown
  const { data: productsRes } = useQuery({
    queryKey: ['public-products-review-dropdown'],
    queryFn: () => fetch('/api/products?limit=500').then(res => res.json()),
    enabled: showForm
  });
  const products = Array.isArray(productsRes?.data)
    ? productsRes.data
    : (productsRes?.data?.data || []);

  // 3. Submit mutation
  const submitMutation = useMutation({
    mutationFn: ({ productId, payload }) => {
      const endpoint = productId ? `/api/products/${productId}/reviews` : '/api/reviews';
      return fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(payload)
      }).then(res => res.json());
    },
    onSuccess: (data) => {
      if (data.success) {
        v.reset();
        setSuccessMsg(data.message || 'Review submitted successfully! Thank you for sharing your experience.');
        setCustomerName('');
        setReviewTitle('');
        setComment('');
        setRating(5);
        setSelectedProductId('');

        queryClient.invalidateQueries({ queryKey: ['public-reviews-dynamic-feed'] });

        setTimeout(() => {
          setShowForm(false);
          setSuccessMsg('');
        }, 2500);
      } else if (!v.applyServerErrors(data.errors)) {
        setErrorMsg(data.message || 'Error submitting review.');
      }
    },
    onError: () => {
      setErrorMsg('Network error submitting review. Please try again.');
    }
  });

  const handleFormSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!v.validateAll()) return;

    const fullComment = reviewTitle.trim() ? `${reviewTitle.trim()} — ${comment.trim()}` : comment.trim();

    submitMutation.mutate({
      productId: selectedProductId || null,
      payload: {
        customer_name: customerName,
        rating,
        comment: fullComment
      }
    });
  };

  // Helper to extract headline and body from comment
  const parseReviewContent = (rev) => {
    const raw = rev.comment || '';
    if (raw.includes(' — ')) {
      const parts = raw.split(' — ');
      return { title: parts[0], body: parts.slice(1).join(' — ') };
    }
    if (raw.length > 50 && raw.includes('.')) {
      const firstDot = raw.indexOf('.');
      return {
        title: raw.substring(0, firstDot),
        body: raw.substring(firstDot + 1).trim()
      };
    }
    return {
      title: rev.product?.name ? `Review for ${rev.product.name}` : 'Verified Client Experience',
      body: raw
    };
  };

  return (
    <div className="bg-white dark:bg-[#17101F] min-h-screen font-sans pb-24 transition-colors duration-300 text-left">
      <SEO
        title="Reviews & Testimonials"
        description="Real feedback from Dansolam customers on our organic creams, oils, scrubs and soaps."
      />

      <div className="banner-layout mx-auto pt-20 sm:pt-22 md:pt-24 pb-12 flex flex-col gap-6">
        
        {/* ─── HERO SUBHEADER BANNER (Standard Width across all pages) ─── */}
        <PageBanner
          variant="reviews"
          eyebrow="Client Love"
          title="Customer Reviews & Testimonials"
          description="What our customers say about our organic creams, oils, scrubs and soaps."
          action={(
            <button
              type="button"
              onClick={() => {
                setShowForm(true);
                setErrorMsg('');
                setSuccessMsg('');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#EC268F] hover:bg-[#C9166F] text-white text-[11px] font-bold shadow-md hover:scale-105 active:scale-95 transition-all btn-spring cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Write a Review</span>
            </button>
          )}
        />

        {/* ─── SECTION 1: DYNAMIC STATS & RATING BREAKDOWN CARD ─── */}
        <div className="bg-white dark:bg-[#1E1528] rounded-[28px] sm:rounded-[32px] border border-[#EADBEE] dark:border-white/10 p-6 sm:p-10 shadow-sm">
          
          <div className="flex flex-col gap-2 text-left">
            <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-white dark:bg-[#1E1528] text-[#5D3E85] dark:text-[#E5C158] text-[10px] sm:text-[11px] font-extrabold tracking-widest  border border-[#EADBEE] dark:border-white/10 shadow-xs self-start">
              Reviews & Ratings
            </span>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-serif text-gray-900 dark:text-white font-normal tracking-tight">
              {totalCount.toLocaleString()} Customer Reviews
            </h2>
          </div>

          {/* Top Summary Grid: Score (Left) & Dynamic Bar Breakdown (Right) */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-16 items-center mt-8 pb-10 border-b border-gray-100 dark:border-white/10">
            
            {/* Left: Score & Write Review Button */}
            <div className="md:col-span-5 flex flex-col items-start gap-4">
              <div className="flex items-center gap-3">
                <span className="text-4xl sm:text-5xl font-bold text-gray-900 dark:text-white tracking-tight">
                  {avgRating}
                </span>
                <div className="flex items-center gap-1 text-[#EC268F]">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className="w-4 h-4 fill-[#EC268F] text-[#EC268F]"
                    />
                  ))}
                </div>
              </div>

              <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">
                Average across all products
              </p>

              <button
                type="button"
                onClick={() => {
                  setShowForm(true);
                  setErrorMsg('');
                  setSuccessMsg('');
                }}
                className="px-6 py-2.5 bg-[#5D3E85] hover:bg-[#EC268F] text-white text-xs font-semibold rounded-full shadow-sm hover:shadow-md transition-all duration-300 cursor-pointer btn-spring mt-2"
              >
                Write a review
              </button>
            </div>

            {/* Right: Dynamic Star Breakdown Bars */}
            <div className="md:col-span-7 flex flex-col gap-2.5 w-full">
              {[5, 4, 3, 2, 1].map((stars) => {
                const count = starCounts[stars] || 0;
                const pct = getPercent(count);
                return (
                  <div key={stars} className="flex items-center gap-4 text-xs text-gray-600 dark:text-gray-300">
                    <span className="w-10 text-xs text-gray-500 dark:text-gray-400 shrink-0 font-medium">
                      {stars} star
                    </span>
                    
                    <div className="flex-1 h-2 bg-gray-100 dark:bg-white/10 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#5D3E85] dark:bg-[#EC268F] rounded-full transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <span className="w-12 text-right text-xs text-gray-500 dark:text-gray-400 font-mono shrink-0">
                      {count.toLocaleString()}
                    </span>
                  </div>
                );
              })}
            </div>

          </div>

          {/* ─── SECTION 2: FILTER PILLS BAR ─── */}
          <div className="pt-8 pb-4 flex flex-wrap gap-2.5 items-center">
            <button
              type="button"
              onClick={() => setActiveFilter('recent')}
              className={`px-4 py-2 rounded-full text-xs font-medium transition-all cursor-pointer ${
                activeFilter === 'recent'
                  ? 'bg-[#181320] text-white dark:bg-white dark:text-gray-900 shadow-xs'
                  : 'border border-gray-200 dark:border-white/10 text-gray-700 dark:text-gray-300 hover:border-gray-300 dark:hover:border-white/20'
              }`}
            >
              Most recent
            </button>

            <button
              type="button"
              onClick={() => setActiveFilter('highest')}
              className={`px-4 py-2 rounded-full text-xs font-medium transition-all cursor-pointer ${
                activeFilter === 'highest'
                  ? 'bg-[#181320] text-white dark:bg-white dark:text-gray-900 shadow-xs'
                  : 'border border-gray-200 dark:border-white/10 text-gray-700 dark:text-gray-300 hover:border-gray-300 dark:hover:border-white/20'
              }`}
            >
              Highest rated
            </button>

            <button
              type="button"
              onClick={() => setActiveFilter('photos')}
              className={`px-4 py-2 rounded-full text-xs font-medium transition-all cursor-pointer ${
                activeFilter === 'photos'
                  ? 'bg-[#181320] text-white dark:bg-white dark:text-gray-900 shadow-xs'
                  : 'border border-gray-200 dark:border-white/10 text-gray-700 dark:text-gray-300 hover:border-gray-300 dark:hover:border-white/20'
              }`}
            >
              With photos
            </button>

            <button
              type="button"
              onClick={() => setActiveFilter('verified')}
              className={`px-4 py-2 rounded-full text-xs font-medium transition-all cursor-pointer ${
                activeFilter === 'verified'
                  ? 'bg-[#181320] text-white dark:bg-white dark:text-gray-900 shadow-xs'
                  : 'border border-gray-200 dark:border-white/10 text-gray-700 dark:text-gray-300 hover:border-gray-300 dark:hover:border-white/20'
              }`}
            >
              Verified purchase
            </button>
          </div>

          {/* ─── SECTION 3: REVIEWS LIST (100% Dynamic from Backend) ─── */}
          {feedLoading && reviews.length === 0 ? (
            <div className="flex flex-col gap-6 py-12">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="animate-pulse bg-gray-50 dark:bg-white/5 rounded-2xl h-28 w-full" />
              ))}
            </div>
          ) : reviews.length > 0 ? (
            <div className="flex flex-col divide-y divide-gray-100 dark:divide-white/10 mt-2">
              {reviews.map((rev) => {
                const { title, body } = parseReviewContent(rev);
                const dateStr = rev.created_at
                  ? new Date(rev.created_at).toLocaleDateString('en-GB', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric'
                    })
                  : 'Verified Order';

                return (
                  <div
                    key={rev.id}
                    className="py-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-start animate-fade-in text-left"
                  >
                    
                    {/* Column 1: Customer Avatar & Name & Date (approx 3 cols) */}
                    <div className="md:col-span-3 flex items-center gap-3.5">
                      <FacelessAvatar
                        src={rev.avatar_url}
                        name={rev.customer_name}
                        className="w-10 h-10"
                      />

                      <div className="flex flex-col">
                        <span className="font-bold text-xs text-gray-900 dark:text-white">
                          {rev.customer_name || 'Verified Client'}
                        </span>
                        <span className="text-[11px] text-gray-400 dark:text-gray-400 mt-0.5">
                          {dateStr}
                        </span>
                      </div>
                    </div>

                    {/* Column 2: Stars, Headline & Comment Body (approx 6 cols) */}
                    <div className="md:col-span-6 flex flex-col gap-2">
                      <div className="flex items-center gap-1 text-[#EC268F]">
                        {[...Array(rev.rating || 5)].map((_, i) => (
                          <Star
                            key={i}
                            className="w-3.5 h-3.5 fill-[#EC268F] text-[#EC268F]"
                          />
                        ))}
                      </div>

                      <h3 className="font-bold text-sm text-gray-900 dark:text-white leading-snug">
                        {titleCase(title)}
                      </h3>

                      <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed font-normal">
                        {body}
                      </p>

                      {/* Optional Review Image */}
                      {rev.image_url && (
                        <a href={rev.image_url} target="_blank" rel="noopener noreferrer" className="mt-2 self-start group/img">
                          <img
                            src={rev.image_url}
                            alt={`Photo shared by ${rev.customer_name || 'a customer'}`}
                            loading="lazy"
                            decoding="async"
                            width="112"
                            height="144"
                            className="w-28 h-36 rounded-xl object-cover object-top border border-gray-200 dark:border-white/10 transition-transform duration-300 group-hover/img:scale-105"
                          />
                        </a>
                      )}

                      <ReviewReplies replies={rev.replies} />
                    </div>

                    {/* Column 3: Verification Badge & Product Name (approx 3 cols) */}
                    <div className="md:col-span-3 md:text-right flex md:flex-col md:items-end justify-between items-center gap-1.5">
                      {rev.verified_purchase !== false && (
                        <span className="inline-block text-[9px] font-extrabold tracking-wider text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-white/10 px-2 py-0.5 rounded ">
                          Verified
                        </span>
                      )}

                      {rev.product?.slug ? (
                        <Link
                          to={`/product/${rev.product.slug}`}
                          className="text-xs text-gray-500 dark:text-gray-400 hover:text-[#5D3E85] dark:hover:text-[#EC268F] font-normal truncate max-w-[200px] block transition-colors"
                        >
                          {rev.product.name}
                        </Link>
                      ) : (
                        <span className="text-xs text-gray-500 dark:text-gray-400 font-normal truncate max-w-[200px] block">
                          {rev.product?.name || 'Dansolam'}
                        </span>
                      )}
                    </div>

                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-16 text-center text-gray-400 text-xs italic">
              No customer reviews matched this filter.
            </div>
          )}

          {/* Load More Button / Indicator */}
          {hasNextPage && (
            <div className="pt-8 flex justify-center border-t border-gray-100 dark:border-white/10">
              <button
                type="button"
                onClick={() => fetchNextPage()}
                disabled={isFetchingNextPage}
                className="px-6 py-2.5 rounded-full border border-gray-200 dark:border-white/15 text-xs font-bold hover:bg-gray-50 dark:hover:bg-white/5 transition-all flex items-center gap-2 cursor-pointer btn-spring"
              >
                {isFetchingNextPage ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#5D3E85]" />
                    <span>Loading more reviews...</span>
                  </>
                ) : (
                  <span>Load More Reviews</span>
                )}
              </button>
            </div>
          )}

        </div>

      </div>

      {/* ─── WRITE A REVIEW DIALOG (portal, so it sits above every layer) ─── */}
      {showForm && createPortal(
        <div
          className="fixed inset-0 z-[99999] flex items-end sm:items-center justify-center sm:p-6 bg-[#17101F]/60 backdrop-blur-sm animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="review-dialog-title"
        >
          <div className="absolute inset-0" onClick={() => setShowForm(false)} />

          <div className="relative w-full sm:max-w-[560px] max-h-[92dvh] flex flex-col overflow-hidden rounded-t-[28px] sm:rounded-[28px] bg-white dark:bg-[#1E1528] text-[#221B2B] dark:text-[#F3EFF6] text-left shadow-[0_30px_80px_-20px_rgba(23,16,31,0.55)] animate-scale-up">
            <div className="shrink-0 flex items-start justify-between gap-4 px-5 sm:px-8 pt-6 pb-4">
              <div>
                <h3 id="review-dialog-title" className="font-serif text-2xl sm:text-[28px] leading-tight">Write A Review</h3>
                <p className="mt-1 text-sm text-[#6B6274] dark:text-[#C9BED4]">Tell other customers how it worked for you.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="w-10 h-10 shrink-0 rounded-full bg-[#F1EDF2] dark:bg-white/10 text-[#6B6274] dark:text-[#C9BED4] hover:text-[#221B2B] dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Close"
              >
                <X className="w-[18px] h-[18px]" />
              </button>
            </div>

            {successMsg ? (
              <div role="status" className="flex flex-col items-center gap-4 px-8 pt-8 pb-14 text-center">
                <span className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-400/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <CheckCircle className="w-8 h-8" />
                </span>
                <p className="text-lg font-bold">Thank you for your review</p>
                <p className="max-w-xs text-sm leading-relaxed text-[#6B6274] dark:text-[#C9BED4]">{successMsg}</p>
              </div>
            ) : (
              <form onSubmit={handleFormSubmit} noValidate className="flex flex-col min-h-0">
                <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 sm:px-8 pt-1 pb-6 flex flex-col gap-5">

                  {/* Rating */}
                  <fieldset className="rounded-[20px] bg-[#F8F4FA] dark:bg-white/5 px-4 py-4 flex flex-col items-center gap-1">
                    <legend className="sr-only">Your rating</legend>
                    <div className="flex items-center" onMouseLeave={() => setHoverRating(null)}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <label key={star} onMouseEnter={() => setHoverRating(star)} className="p-1.5 rounded-xl cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[#5D3E85] dark:has-[:focus-visible]:outline-[#C4A4F0]">
                          <input
                            type="radio"
                            name="review-rating"
                            value={star}
                            checked={rating === star}
                            onChange={() => setRating(star)}
                            className="sr-only"
                          />
                          <span className="sr-only">{star} {star === 1 ? 'star' : 'stars'}</span>
                          <Star aria-hidden="true" className={`w-8 h-8 transition-colors ${star <= (hoverRating || rating) ? 'fill-[#EC268F] text-[#EC268F]' : 'fill-transparent text-[#CFC4D6] dark:text-white/25'}`} />
                        </label>
                      ))}
                    </div>
                    <span aria-hidden="true" className="text-sm font-bold text-[#5D3E85] dark:text-[#C4A4F0]">{RATING_WORDS[hoverRating || rating]}</span>
                  </fieldset>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-4">
                    {/* Name */}
                    <div className="min-w-0 flex flex-col gap-1.5">
                      <label htmlFor={v.bind('customerName').id} className={REVIEW_LABEL}>Your name</label>
                      <input
                        {...v.bind('customerName')}
                        type="text"
                        autoComplete="name"
                        value={customerName}
                        onChange={e => setCustomerName(e.target.value)}
                        placeholder="e.g. Blessing O."
                        className={`${REVIEW_FIELD} h-12 ${v.stateClass('customerName')}`}
                      />
                      <FieldMessage {...v.message('customerName')} />
                    </div>

                    {/* Product */}
                    <div className="min-w-0 flex flex-col gap-1.5">
                      <label htmlFor="review-product" className={REVIEW_LABEL}>What are you reviewing?</label>
                      <div className="relative">
                        <select
                          id="review-product"
                          value={selectedProductId}
                          onChange={e => setSelectedProductId(e.target.value)}
                          className={`${REVIEW_FIELD} h-12 pr-10! appearance-none truncate cursor-pointer`}
                        >
                          <option value="">My overall experience</option>
                          {products.map(p => (
                            <option key={p.id} value={p.id}>{p.name}</option>
                          ))}
                        </select>
                        <ChevronDown aria-hidden="true" className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B6274] dark:text-[#C9BED4] pointer-events-none" />
                      </div>
                    </div>
                  </div>

                  {/* Headline */}
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor={v.bind('reviewTitle').id} className={REVIEW_LABEL}>
                      Headline <span className="font-normal text-[#6B6274] dark:text-[#C9BED4]">(optional)</span>
                    </label>
                    <input
                      {...v.bind('reviewTitle')}
                      type="text"
                      value={reviewTitle}
                      onChange={e => setReviewTitle(e.target.value)}
                      placeholder="e.g. My skin has never felt softer"
                      className={`${REVIEW_FIELD} h-12 ${v.stateClass('reviewTitle')}`}
                    />
                    <FieldMessage {...v.message('reviewTitle')} />
                  </div>

                  {/* Review */}
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor={v.bind('comment').id} className={REVIEW_LABEL}>Your review</label>
                    <textarea
                      {...v.bind('comment')}
                      value={comment}
                      onChange={e => setComment(e.target.value)}
                      placeholder="How did it feel on your skin, and what changed?"
                      className={`${REVIEW_FIELD} h-32 py-3 leading-relaxed ${v.stateClass('comment')}`}
                    />
                    <FieldMessage {...v.message('comment', comment ? `${comment.length}/2000` : 'At least 10 characters.')} />
                  </div>

                  {errorMsg && (
                    <div role="alert" className="rounded-2xl bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 px-4 py-3 text-sm font-semibold flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      {errorMsg}
                    </div>
                  )}
                </div>

                <div className="shrink-0 flex items-center justify-between gap-4 border-t border-[#E8E2E9] dark:border-white/10 px-5 sm:px-8 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
                  <p className="hidden sm:block text-xs leading-snug text-[#6B6274] dark:text-[#C9BED4]">We check every review before it appears.</p>
                  <button
                    type="submit"
                    disabled={submitMutation.isPending}
                    className="w-full sm:w-auto shrink-0 h-12 px-8 rounded-full bg-[#5D3E85] hover:bg-[#4A2B68] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-70 disabled:cursor-default"
                  >
                    {submitMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                    {submitMutation.isPending ? 'Submitting...' : 'Submit Review'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>,
        document.body
      )}

    </div>
  );
}
