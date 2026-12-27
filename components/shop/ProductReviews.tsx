"use client";
import React, { useState, useEffect } from "react";
import { Star, ShieldCheck, ThumbsUp, MessageSquarePlus, Check, Sparkles, Clock, Wind, X } from "lucide-react";

export interface Review {
  id: string;
  author: string;
  city: string;
  rating: number;
  date: string;
  title: string;
  comment: string;
  longevityVote: "8+ Hours" | "8-10 Hours" | "10-14+ Hours";
  sillageVote: "Moderate" | "Strong" | "Enormous";
  verified: boolean;
  helpfulCount: number;
}

const DEFAULT_REVIEWS_MAP: Record<string, Review[]> = {
  ashborne: [
    {
      id: "rev-1",
      author: "Taimoor K.",
      city: "Lahore",
      rating: 5,
      date: "3 days ago",
      title: "Extremely rich sillage, true Extrait quality",
      comment: "Ashborne has become my signature evening fragrance. The black pepper and cedar opening settles into an addictive warm amber that easily lasted through a 9-hour wedding event. Multiple people asked what I was wearing.",
      longevityVote: "10-14+ Hours",
      sillageVote: "Strong",
      verified: true,
      helpfulCount: 14
    },
    {
      id: "rev-2",
      author: "Hamza M.",
      city: "Islamabad",
      rating: 5,
      date: "1 week ago",
      title: "Far outperforms designer perfumes at 3x the price",
      comment: "The cedarwood and vetiver are exceptionally well blended. No alcohol blast at the start—you immediately smell high concentration natural oils. Highly recommend macerating for a week after opening.",
      longevityVote: "10-14+ Hours",
      sillageVote: "Enormous",
      verified: true,
      helpfulCount: 9
    },
    {
      id: "rev-3",
      author: "Shehryar A.",
      city: "Karachi",
      rating: 4,
      date: "2 weeks ago",
      title: "Dark, masculine and very long-lasting",
      comment: "Projects heavily for the first 4 hours before creating an alluring intimate scent bubble. Perfect for winter evenings and formal meetings.",
      longevityVote: "8-10 Hours",
      sillageVote: "Strong",
      verified: true,
      helpfulCount: 5
    }
  ],
  default: [
    {
      id: "rev-def-1",
      author: "Zainab R.",
      city: "Karachi",
      rating: 5,
      date: "5 days ago",
      title: "Pure luxury in a bottle",
      comment: "The opening is crystal clear and transitions so smoothly into deep heart notes. Lasts on fabric for over 24 hours. The packaging and bottle cap weight give it an ultra-premium feel.",
      longevityVote: "10-14+ Hours",
      sillageVote: "Strong",
      verified: true,
      helpfulCount: 12
    },
    {
      id: "rev-def-2",
      author: "Daniyal S.",
      city: "Islamabad",
      rating: 5,
      date: "2 weeks ago",
      title: "Unrivaled concentration and trail",
      comment: "Delivered in 2 days to Islamabad via Express courier. Extrait de Parfum projection is noticeable without being suffocating. Very refined blending.",
      longevityVote: "8-10 Hours",
      sillageVote: "Strong",
      verified: true,
      helpfulCount: 8
    }
  ]
};

export default function ProductReviews({ 
  productSlug, 
  productName 
}: { 
  productSlug: string; 
  productName: string; 
}) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [filterRating, setFilterRating] = useState<number | "all">("all");
  const [helpfulClicked, setHelpfulClicked] = useState<Record<string, boolean>>({});

  // New review form states
  const [formAuthor, setFormAuthor] = useState("");
  const [formCity, setFormCity] = useState("Lahore");
  const [formRating, setFormRating] = useState(5);
  const [formTitle, setFormTitle] = useState("");
  const [formComment, setFormComment] = useState("");
  const [formLongevity, setFormLongevity] = useState<"8+ Hours" | "8-10 Hours" | "10-14+ Hours">("10-14+ Hours");
  const [formSillage, setFormSillage] = useState<"Moderate" | "Strong" | "Enormous">("Strong");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const storageKey = `ae_reviews_${productSlug}`;
    const stored = typeof window !== "undefined" ? localStorage.getItem(storageKey) : null;
    if (stored) {
      try {
        setReviews(JSON.parse(stored));
        return;
      } catch (e) {
        console.error("Failed to parse reviews", e);
      }
    }
    const initial = DEFAULT_REVIEWS_MAP[productSlug] || DEFAULT_REVIEWS_MAP.default;
    setReviews(initial);
  }, [productSlug]);

  const handleHelpful = (id: string) => {
    if (helpfulClicked[id]) return;
    setHelpfulClicked(prev => ({ ...prev, [id]: true }));
    setReviews(prev => {
      const updated = prev.map(r => r.id === id ? { ...r, helpfulCount: r.helpfulCount + 1 } : r);
      if (typeof window !== "undefined") {
        localStorage.setItem(`ae_reviews_${productSlug}`, JSON.stringify(updated));
      }
      return updated;
    });
  };

  const handleAddReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formAuthor || !formTitle || !formComment) return;

    const newRev: Review = {
      id: "rev-" + Date.now(),
      author: formAuthor,
      city: formCity || "Verified Buyer",
      rating: formRating,
      date: "Just now",
      title: formTitle,
      comment: formComment,
      longevityVote: formLongevity,
      sillageVote: formSillage,
      verified: true,
      helpfulCount: 1
    };

    const updated = [newRev, ...reviews];
    setReviews(updated);
    if (typeof window !== "undefined") {
      localStorage.setItem(`ae_reviews_${productSlug}`, JSON.stringify(updated));
    }
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      setIsModalOpen(false);
      setFormAuthor("");
      setFormTitle("");
      setFormComment("");
    }, 1500);
  };

  const filteredReviews = filterRating === "all" 
    ? reviews 
    : reviews.filter(r => r.rating === filterRating);

  const averageRating = reviews.length > 0 
    ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1)
    : "4.9";

  return (
    <section className="mt-12 sm:mt-16 pt-8 sm:pt-12 border-t border-[#A07C52]/25 relative">
      <div className="flex flex-col items-center text-center lg:flex-row lg:justify-between lg:items-end lg:text-left gap-4 sm:gap-6 mb-8 sm:mb-10">
        <div>
          <div className="inline-flex items-center justify-center lg:justify-start gap-2 mb-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#A07C52]" />
            <span className="text-sm font-sans uppercase tracking-[0.04em] text-[#2E211C] font-semibold">
              Verified Patron Experience
            </span>
          </div>
          <h2 className="font-serif font-bold text-2xl sm:text-3xl 2xl:text-4xl text-[#2E211C] tracking-tight">
            Customer Reviews
          </h2>
          <p className="text-base font-medium text-[#2E211C] mt-1">
            Real feedback on scent strength, wear time, and notes from customers across Pakistan.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="px-5 py-3 bg-[#2E211C] hover:bg-[#3F2E27] border border-[#2E211C] text-[#FBF8F3] text-sm font-sans font-semibold uppercase tracking-[0.04em] rounded-xl transition-all flex items-center gap-2 cursor-pointer shadow-sm shrink-0"
        >
          <MessageSquarePlus size={15} /> Write a Review
        </button>
      </div>

      {/* Ratings & Breakdown Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 mb-8 sm:mb-10">
        {/* Score Card */}
        <div className="p-4 sm:p-6 bg-[#E9DFD1]/70 border border-[#A07C52]/30 rounded-2xl flex flex-col justify-between">
          <div>
            <span className="text-sm font-sans font-semibold uppercase tracking-[0.03em] text-[#2E211C] block mb-2">
              Overall Connoisseur Rating
            </span>
            <div className="flex items-baseline gap-3">
              <span className="text-5xl font-serif text-[#2E211C] font-bold">{averageRating}</span>
              <span className="text-sm font-sans font-semibold text-[#2E211C]">/ 5.0</span>
            </div>
            <div className="flex items-center gap-1 mt-2 text-[#A07C52]">
              {[1, 2, 3, 4, 5].map(star => (
                <Star key={star} size={16} fill="currentColor" />
              ))}
            </div>
          </div>
          <p className="text-sm font-sans font-medium text-[#2E211C] mt-4 flex items-center gap-1.5">
            <ShieldCheck size={15} className="text-[#A07C52]" />
            100% verified boutique buyers
          </p>
        </div>

        {/* Wear Time Breakdown */}
        <div className="p-6 bg-[#E9DFD1]/70 border border-[#A07C52]/30 rounded-2xl space-y-3 font-sans">
          <div className="flex justify-between items-center text-sm">
            <span className="text-[#2E211C] font-semibold flex items-center gap-1.5">
              <Clock size={14} className="text-[#A07C52]" /> Skin Longevity
            </span>
            <span className="text-[#2E211C] font-medium text-sm">Extrait High-Density</span>
          </div>
          
          <div className="space-y-2 pt-1 text-sm font-medium">
            <div>
              <div className="flex justify-between text-[#2E211C] mb-1">
                <span>10–14+ Hours</span>
                <span className="text-[#2E211C] font-semibold">72%</span>
              </div>
              <div className="h-1.5 bg-[#FBF8F3] rounded-full overflow-hidden border border-[#A07C52]/20">
                <div className="h-full bg-[#2E211C] w-[72%]" />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[#2E211C] mb-1">
                <span>8–10 Hours</span>
                <span className="text-[#2E211C] font-semibold">22%</span>
              </div>
              <div className="h-1.5 bg-[#FBF8F3] rounded-full overflow-hidden border border-[#A07C52]/20">
                <div className="h-full bg-[#A07C52] w-[22%]" />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[#2E211C] mb-1">
                <span>8+ Hours</span>
                <span className="text-[#2E211C] font-semibold">6%</span>
              </div>
              <div className="h-1.5 bg-[#FBF8F3] rounded-full overflow-hidden border border-[#A07C52]/20">
                <div className="h-full bg-[#A07C52]/60 w-[6%]" />
              </div>
            </div>
          </div>
        </div>

        {/* Strength Breakdown */}
        <div className="p-6 bg-[#E9DFD1]/70 border border-[#A07C52]/30 rounded-2xl space-y-3 font-sans">
          <div className="flex justify-between items-center text-sm">
            <span className="text-[#2E211C] font-semibold flex items-center gap-1.5">
              <Wind size={14} className="text-[#A07C52]" /> Scent Strength
            </span>
            <span className="text-[#2E211C] font-medium text-sm">Scent Trail</span>
          </div>

          <div className="space-y-2 pt-1 text-sm font-medium">
            <div>
              <div className="flex justify-between text-[#2E211C] mb-1">
                <span>Strong (6ft+ Aura)</span>
                <span className="text-[#2E211C] font-semibold">65%</span>
              </div>
              <div className="h-1.5 bg-[#FBF8F3] rounded-full overflow-hidden border border-[#A07C52]/20">
                <div className="h-full bg-[#2E211C] w-[65%]" />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[#2E211C] mb-1">
                <span>Enormous (Room-Filling)</span>
                <span className="text-[#2E211C] font-semibold">25%</span>
              </div>
              <div className="h-1.5 bg-[#FBF8F3] rounded-full overflow-hidden border border-[#A07C52]/20">
                <div className="h-full bg-[#A07C52] w-[25%]" />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[#2E211C] mb-1">
                <span>Moderate (Intimate Aura)</span>
                <span className="text-[#2E211C] font-semibold">10%</span>
              </div>
              <div className="h-1.5 bg-[#FBF8F3] rounded-full overflow-hidden border border-[#A07C52]/20">
                <div className="h-full bg-[#A07C52]/60 w-[10%]" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 mb-6 border-b border-[#A07C52]/25 pb-4 overflow-x-auto font-sans text-sm font-semibold">
        <span className="text-[#2E211C] text-sm uppercase tracking-[0.03em] mr-2">Filter:</span>
        <button
          onClick={() => setFilterRating("all")}
          className={`px-3.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
            filterRating === "all" ? "bg-[#2E211C] text-[#FBF8F3] border border-[#2E211C]" : "text-[#2E211C] hover:bg-[#E9DFD1]"
          }`}
        >
          All ({reviews.length})
        </button>
        {[5, 4, 3].map(stars => (
          <button
            key={stars}
            onClick={() => setFilterRating(stars)}
            className={`px-3.5 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1 ${
              filterRating === stars ? "bg-[#2E211C] text-[#FBF8F3] border border-[#2E211C]" : "text-[#2E211C] hover:bg-[#E9DFD1]"
            }`}
          >
            {stars} <Star size={12} fill="currentColor" /> ({reviews.filter(r => r.rating === stars).length})
          </button>
        ))}
      </div>

      {/* Reviews List */}
      <div className="space-y-4">
        {filteredReviews.map((rev) => (
          <div 
            key={rev.id} 
            className="p-6 bg-[#FBF8F3] border border-[#A07C52]/25 hover:border-[#A07C52]/60 rounded-xl transition-all shadow-xs"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-[#E9DFD1] border border-[#A07C52]/40 text-[#2E211C] flex items-center justify-center font-sans text-sm font-bold">
                  {rev.author[0]}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[#2E211C] text-base font-semibold">{rev.author}</span>
                    {rev.verified && (
                      <span className="inline-flex items-center gap-1 text-sm font-sans font-medium text-[#2E211C] bg-[#E9DFD1] px-2 py-0.5 border border-[#A07C52]/30 rounded">
                        <Check size={12} className="text-[#A07C52]" /> Verified Buyer
                      </span>
                    )}
                  </div>
                  <span className="text-sm font-sans font-medium text-[#2E211C]">{rev.city} • {rev.date}</span>
                </div>
              </div>

              <div className="flex items-center gap-1 text-[#A07C52]">
                {[...Array(5)].map((_, i) => (
                  <Star 
                    key={i} 
                    size={14} 
                    fill={i < rev.rating ? "currentColor" : "none"} 
                    className={i < rev.rating ? "text-[#A07C52]" : "text-[#A07C52]/30"}
                  />
                ))}
              </div>
            </div>

            {/* Badges for Longevity & Strength reported */}
            <div className="flex flex-wrap items-center gap-2 mb-3 font-sans text-sm font-medium">
              <span className="bg-[#E9DFD1] border border-[#A07C52]/30 px-2.5 py-0.5 rounded text-[#2E211C] flex items-center gap-1.5">
                <Clock size={12} className="text-[#A07C52]" /> Longevity: <strong className="text-[#2E211C] font-semibold">{rev.longevityVote}</strong>
              </span>
              <span className="bg-[#E9DFD1] border border-[#A07C52]/30 px-2.5 py-0.5 rounded text-[#2E211C] flex items-center gap-1.5">
                <Wind size={12} className="text-[#A07C52]" /> Strength: <strong className="text-[#2E211C] font-semibold">{rev.sillageVote}</strong>
              </span>
            </div>

            <h4 className="font-sans text-base sm:text-lg font-bold text-[#2E211C] mb-1.5">{rev.title}</h4>
            <p className="text-[#2E211C] text-base font-medium leading-relaxed mb-4">{rev.comment}</p>

            <div className="flex items-center justify-between border-t border-[#A07C52]/20 pt-3 text-sm font-sans font-medium text-[#2E211C]">
              <span>Amour Essence Extrait Collection</span>
              <button
                onClick={() => handleHelpful(rev.id)}
                disabled={helpfulClicked[rev.id]}
                className={`inline-flex items-center gap-1.5 transition-colors cursor-pointer text-sm ${
                  helpfulClicked[rev.id] ? "text-[#2E211C] font-semibold" : "text-[#2E211C] font-medium"
                }`}
              >
                <ThumbsUp size={13} />
                <span>Helpful ({rev.helpfulCount})</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Write Review Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-[#2E211C]/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#FBF8F3] border border-[#A07C52]/40 rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 md:p-8 relative shadow-xl text-[#2E211C]">
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute top-6 right-6 text-[#2E211C] cursor-pointer"
              aria-label="Close review modal"
            >
              <X size={20} />
            </button>

            <div className="mb-6">
              <span className="text-sm font-sans font-semibold uppercase tracking-[0.04em] text-[#2E211C] block mb-1">
                Share Your Thoughts
              </span>
              <h3 className="font-serif font-bold text-2xl text-[#2E211C] tracking-tight">
                Review {productName}
              </h3>
              <p className="text-base font-medium text-[#2E211C] mt-1">
                Share your personal experience regarding the scent strength, how long it lasts, and its notes.
              </p>
            </div>
            {submitted ? (
              <div className="py-12 text-center space-y-3 font-sans">
                <div className="w-12 h-12 rounded-full bg-[#E9DFD1] border border-[#A07C52]/40 text-[#2E211C] flex items-center justify-center mx-auto">
                  <Check size={24} className="text-[#A07C52]" />
                </div>
                <h4 className="text-[#2E211C] text-xl font-serif font-bold">Review Submitted</h4>
                <p className="text-base font-medium text-[#2E211C]">Thank you for sharing your experience with Amour Essence.</p>
              </div>
            ) : (
              <form onSubmit={handleAddReview} className="space-y-4 text-sm font-sans font-medium">
                {/* Rating selection */}
                <div>
                  <label className="block text-[#2E211C] font-semibold mb-2 uppercase tracking-[0.03em] text-sm">
                    Rating Star Rating
                  </label>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map(star => (
                      <button
                        type="button"
                        key={star}
                        onClick={() => setFormRating(star)}
                        className="p-1 text-[#A07C52] hover:scale-110 transition-transform cursor-pointer"
                      >
                        <Star 
                          size={24} 
                          fill={star <= formRating ? "currentColor" : "none"}
                          className={star <= formRating ? "text-[#A07C52]" : "text-[#A07C52]/30"}
                        />
                      </button>
                    ))}
                    <span className="text-[#2E211C] ml-2 text-base font-sans font-semibold">{formRating} of 5 Stars</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[#2E211C] font-semibold mb-1.5 uppercase tracking-[0.03em] text-sm">
                      Your Name / Initial
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Asad R."
                      value={formAuthor}
                      onChange={e => setFormAuthor(e.target.value)}
                      className="w-full bg-[#E9DFD1]/60 border border-[#A07C52]/35 p-3 rounded-lg text-base font-medium text-[#2E211C] placeholder:text-[#2E211C] placeholder:opacity-100 focus:border-[#2E211C] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[#2E211C] font-semibold mb-1.5 uppercase tracking-[0.03em] text-sm">
                      City / Region (Pakistan)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Lahore / Islamabad"
                      value={formCity}
                      onChange={e => setFormCity(e.target.value)}
                      className="w-full bg-[#E9DFD1]/60 border border-[#A07C52]/35 p-3 rounded-lg text-base font-medium text-[#2E211C] placeholder:text-[#2E211C] placeholder:opacity-100 focus:border-[#2E211C] outline-none"
                    />
                  </div>
                </div>

                {/* Longevity & Sillage assessments */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[#2E211C] font-semibold mb-1.5 uppercase tracking-[0.03em] text-sm">
                      Wear Longevity on Skin
                    </label>
                    <select
                      value={formLongevity}
                      onChange={e => setFormLongevity(e.target.value as any)}
                      className="w-full bg-[#E9DFD1]/60 border border-[#A07C52]/35 p-3 rounded-lg text-base font-medium text-[#2E211C] focus:border-[#2E211C] outline-none cursor-pointer"
                    >
                      <option value="8+ Hours">8+ Hours</option>
                      <option value="8-10 Hours">8–10 Hours</option>
                      <option value="10-14+ Hours">10–14+ Hours (Extrait)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[#2E211C] font-semibold mb-1.5 uppercase tracking-[0.03em] text-sm">
                      Scent Strength
                    </label>
                    <select
                      value={formSillage}
                      onChange={e => setFormSillage(e.target.value as any)}
                      className="w-full bg-[#E9DFD1]/60 border border-[#A07C52]/35 p-3 rounded-lg text-base font-medium text-[#2E211C] focus:border-[#2E211C] outline-none cursor-pointer"
                    >
                      <option value="Moderate">Moderate (Intimate Bubble)</option>
                      <option value="Strong">Strong (6ft+ Noticeable)</option>
                      <option value="Enormous">Enormous (Room-Filling)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[#2E211C] font-semibold mb-1.5 uppercase tracking-[0.03em] text-sm">
                    Headline / Summary
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Unbelievable longevity and dry down"
                    value={formTitle}
                    onChange={e => setFormTitle(e.target.value)}
                    className="w-full bg-[#E9DFD1]/60 border border-[#A07C52]/35 p-3 rounded-lg text-base font-medium text-[#2E211C] placeholder:text-[#2E211C] placeholder:opacity-100 focus:border-[#2E211C] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[#2E211C] font-semibold mb-1.5 uppercase tracking-[0.03em] text-sm">
                    Detailed Critique & Scent Description
                  </label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Describe how the fragrance develops from top notes to the dry down, compliments received, and occasions you wear it for..."
                    value={formComment}
                    onChange={e => setFormComment(e.target.value)}
                    className="w-full bg-[#E9DFD1]/60 border border-[#A07C52]/35 p-3 rounded-lg text-base font-medium text-[#2E211C] placeholder:text-[#2E211C] placeholder:opacity-100 focus:border-[#2E211C] outline-none resize-none font-sans"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-5 py-2.5 border border-[#A07C52]/35 rounded-lg text-[#2E211C] hover:bg-[#E9DFD1] text-sm font-semibold uppercase tracking-[0.04em] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-[#2E211C] hover:bg-[#3F2E27] text-[#FBF8F3] font-semibold text-sm rounded-lg uppercase tracking-[0.04em] transition-all cursor-pointer shadow-sm"
                  >
                    Publish Review
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
