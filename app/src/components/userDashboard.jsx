import React, { useState, useEffect, useCallback } from 'react';
import { Search, X, Menu, Moon, Sun } from 'lucide-react';
import { databases } from '../App';
import { Query } from 'appwrite';
import LoadingAlone from '../assets/loadingAlone.png';
import Loadinglogo from '../assets/loading-logo.png';
import { useNavigate } from 'react-router-dom';
import AdBanner from '../components/AdBanner';
import Footer from './footer';

// ── Responsive limits ──────────────────────────────────────────────────────────
// isMobile = viewport < 1024px (lg breakpoint, matches Tailwind lg:)
const getLimits = (isMobile) => ({
  ITEMS_PER_PAGE:  isMobile ? 90  : 150,
  BREAKING_LIMIT:  isMobile ? 15  : 30,
  UPDATES_LIMIT:   isMobile ? 30  : 45,
  TRENDING_LIMIT:  isMobile ? 30  : 45,
  FEATURED_LIMIT:  isMobile ? 30  : 45,
  // finalFeed gets whatever remains after the four sections above consume their quota
});

// ── Sponsored banner slot arrangement ────────────────────────────────────────
// position is stored on each banner doc: 0 = Top, 1 = Middle, 2 = Bottom
// 1 banner  -> takes the top (only) slot, regardless of its stored position
// 2 banners -> lower position -> top slot, higher position -> bottom slot
// 3 banners -> position 0 -> top, 1 -> middle, 2 -> bottom
function arrangeBanners(list) {
  const sorted = [...list].sort((a, b) => a.position - b.position);
  if (sorted.length === 0) return { top: null, middle: null, bottom: null };
  if (sorted.length === 1) return { top: sorted[0], middle: null, bottom: null };
  if (sorted.length === 2) return { top: sorted[0], middle: null, bottom: sorted[1] };
  return { top: sorted[0], middle: sorted[1], bottom: sorted[2] };
}

export default function UserDashboard() {
  // ── Viewport detection ───────────────────────────────────────────────────────
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < 1024);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 1024);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const limits = getLimits(isMobile);

  // ── Core state ───────────────────────────────────────────────────────────────
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState("All");
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(0);
  const [breakingPage, setBreakingPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [darkMode, setDarkMode] = useState(
    localStorage.theme === 'dark' ||
    (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)
  );

  // ── Sponsored banners ─────────────────────────────────────────────────────────
  const [banners, setBanners] = useState([]);

  const navigate = useNavigate();

  const fetchLimit = Math.max(
    limits.ITEMS_PER_PAGE * 2,
    limits.BREAKING_LIMIT + limits.UPDATES_LIMIT + limits.TRENDING_LIMIT + limits.FEATURED_LIMIT + 5
  );

  // ── Sort ALL fetched posts newest-first ──────────────────────────────────────
  const sortedPosts = [...posts].sort((a, b) => new Date(b.$createdAt) - new Date(a.$createdAt));

  // 1. Breaking News — all breaking newest-first, own pagination (5 mobile / 10 desktop per page)
  const allBreaking = sortedPosts.filter(p => p.category === "BreakingNews");
  const breakingTotalPages = Math.ceil(allBreaking.length / limits.BREAKING_LIMIT);
  const breakingPosts = allBreaking.slice(
    breakingPage * limits.BREAKING_LIMIT,
    breakingPage * limits.BREAKING_LIMIT + limits.BREAKING_LIMIT
  );
  // All breaking IDs excluded from every section below regardless of which page
  const usedIds = new Set(allBreaking.map(p => p.$id));

  // 2. Latest Updates — newest rep per category, max UPDATES_LIMIT
  const categoryMap = new Map();
  sortedPosts.forEach(p => {
    if (!usedIds.has(p.$id) && !categoryMap.has(p.category) && p.category !== "BreakingNews") {
      categoryMap.set(p.category, p);
    }
  });
  const latestUpdates = Array.from(categoryMap.values())
    .sort((a, b) => new Date(b.$createdAt) - new Date(a.$createdAt))
    .slice(0, limits.UPDATES_LIMIT);
  latestUpdates.forEach(p => usedIds.add(p.$id));

  // 3. Trending — newest-first, eligible categories, max TRENDING_LIMIT
  const trendingPosts = sortedPosts
    .filter(p => !usedIds.has(p.$id) && ["Opportunities", "Jobs", "Scholarship", "Society"].includes(p.category))
    .slice(0, limits.TRENDING_LIMIT);
  trendingPosts.forEach(p => usedIds.add(p.$id));

  // 4. More News — newest-first, eligible categories, max FEATURED_LIMIT
  const featuredStories = sortedPosts
    .filter(p => !usedIds.has(p.$id) && ["Politics", "Business", "Tech", "Lifestyle", "Entertainment"].includes(p.category))
    .slice(0, limits.FEATURED_LIMIT);
  featuredStories.forEach(p => usedIds.add(p.$id));

  // 5. Final Feed — everything remaining, newest-first
  // This is whatever is left after the four sections above consumed their quota,
  // making the page total reach ITEMS_PER_PAGE (30 mobile / 50 desktop)
  const finalFeed = sortedPosts.filter(p => !usedIds.has(p.$id));

  // ── Sponsored banner slots for this render ───────────────────────────────────
  const { top: topBanner, middle: middleBanner, bottom: bottomBanner } = arrangeBanners(banners);

  // ── Utilities ────────────────────────────────────────────────────────────────
  const formatTimeAgo = (dateString) => {
    const now = new Date();
    const past = new Date(dateString);
    const diff = now - past;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    if (days >= 1) return past.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
    if (hours > 0) return hours === 1 ? '1 Hour ago' : `${hours} Hours ago`;
    if (minutes > 0) return minutes === 1 ? '1 Minute ago' : `${minutes} Minutes ago`;
    return "JUST NOW";
  };

  // ── Effects ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.theme = darkMode ? 'dark' : 'light';
  }, [darkMode]);

  useEffect(() => {
    const fetchNews = async () => {
      setLoading(true);
      try {
        const queries = [
          Query.orderDesc('$createdAt'),
          Query.limit(limits.ITEMS_PER_PAGE),
          Query.offset(currentPage * limits.ITEMS_PER_PAGE),
        ];
        if (activeCategory !== "All") {
          queries.push(Query.equal('category', activeCategory.toLowerCase()));
        }
        const res = await databases.listDocuments(
          import.meta.env.VITE_APPWRITE_DATABASE_ID,
          import.meta.env.VITE_APPWRITE_NEWS,
          queries
        );
        setPosts(res.documents);
        setTotal(res.total);
      } catch (err) {
        console.error("Appwrite Error:", err);
      }
      setLoading(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    fetchNews();
  }, [activeCategory, currentPage, limits.ITEMS_PER_PAGE]);

  // Re-fetch when viewport crosses the lg breakpoint (page size changed)
  useEffect(() => {
    setCurrentPage(0);
    setBreakingPage(0);
  }, [isMobile]);

  useEffect(() => {
    setCurrentPage(0);
    setBreakingPage(0);
  }, [activeCategory]);

  // Fetch sponsored banners once. Independent of post pagination/category —
  // these are ad slots, not content, so they don't need to refresh per page.
  useEffect(() => {
    const fetchBanners = async () => {
      try {
        const res = await databases.listDocuments(
          import.meta.env.VITE_APPWRITE_DATABASE_ID,
          import.meta.env.VITE_APPWRITE_BANNERS,
          [
            Query.equal('active', true),
            Query.orderAsc('position'),
            Query.limit(3),
          ]
        );
        // Belt-and-braces client-side expiry filter: a banner may still be
        // flagged active=true in the DB if no admin has visited the Banners
        // tab since it expired (that's what actually flips the flag and
        // cleans up storage). We never filter it out silently — we just make
        // sure the public site never shows an expired ad.
        const now = new Date();
        const validBanners = res.documents.filter(
          (b) => !b.expiresAt || new Date(b.expiresAt) > now
        );
        setBanners(validBanners);
      } catch (err) {
        console.error("Banner fetch error:", err);
      }
    };
    fetchBanners();
  }, []);

  useEffect(() => {
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({
        google_ad_client: "ca-pub-1775509409627546",
        enable_page_level_ads: true,
      });
    } catch (e) {}
  }, []);

  // ── Loading ──────────────────────────────────────────────────────────────────
  if (loading) return (
    <div className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-[#FDFDFD]">
      <div className="relative">
        <img src={LoadingAlone} alt="CheckUpdate Loading" className="h-20 w-auto rounded-2xl object-contain" />
        <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 w-12 h-[2px] bg-gray-100 overflow-hidden">
          <div className="h-full bg-red-600 w-1/2 animate-[loading-bar_1.5s_infinite_ease-in-out]" />
        </div>
      </div>
    </div>
  );

  // ── Shared micro-components ──────────────────────────────────────────────────
  const SectionBadge = ({ label }) => (
    <div className="relative flex items-center justify-center mt-4 mb-10">
      <div className={`absolute inset-x-0 h-px ${darkMode ? 'bg-white/10' : 'bg-black/10'}`} />
      <span className={`relative px-6 py-1 z-10 ${darkMode ? 'bg-white text-black' : 'bg-red-600 text-white'}`}>
        <span className="font-['Franklin_Gothic_Heavy'] font-black text-[10px] uppercase tracking-[0.3em]">{label}</span>
      </span>
    </div>
  );

  const Meta = ({ category, date, small = false }) => (
    <div className={`flex items-center gap-2 font-['Franklin_Gothic_Heavy'] font-black uppercase tracking-wider ${small ? 'text-[9px]' : 'text-[11px]'} ${darkMode ? 'text-white/50' : 'text-black/50'}`}>
      <span className="text-red-600">{category}</span>
      <span className="opacity-30">/</span>
      <span>{formatTimeAgo(date)}</span>
    </div>
  );

  // Sponsored banner card — pulls imageUrl/clickUrl/ctaText straight from the
  // Banner collection document. Clicking the image OR the CTA pill opens
  // clickUrl in a new tab; nothing here is hardcoded per-advertiser.
const SponsoredBanner = ({ banner, size = 'normal', darkMode = false }) => {
  if (!banner || !banner.imageUrl) return null;

  const stageHeight =
    size === 'large'
      ? 'h-[130px] sm:h-[170px] md:h-[210px] lg:h-[240px]'
      : 'h-[100px] sm:h-[125px] md:h-[150px] lg:h-[170px]';

  return (
    <div className="max-w-7xl mx-auto px-4 my-8">
      <div
        className={`relative rounded-2xl overflow-hidden border shadow-sm hover:shadow-lg transition-shadow duration-300 ${
          darkMode ? 'border-zinc-800 bg-zinc-900' : 'border-gray-100 bg-white'
        }`}
      >
        <span className="absolute top-3 left-3 z-20 bg-black/70 backdrop-blur-sm text-white text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full">
          Sponsored
        </span>

        <a
          href={banner.clickUrl}
          target="_blank"
          rel="noopener noreferrer sponsored"
          className="block w-full group"
        >
          {/* Image stage — blurred backdrop fills the frame, the real image
              sits on top with object-contain so nothing is ever cut off,
              no matter the source aspect ratio or screen width. */}
          <div className={`relative w-full ${stageHeight} overflow-hidden ${darkMode ? 'bg-zinc-950' : 'bg-gray-50'}`}>
            <img
              src={banner.imageUrl}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-40"
            />
            <img
              src={banner.imageUrl}
              alt={banner.title || 'Advertisement'}
              className="relative w-full h-full object-contain group-hover:scale-[1.02] transition-transform duration-500"
            />
          </div>

          {/* Caption bar — this is where banner.title actually gets used,
              separated from the image so the CTA never sits awkwardly over it */}
          {(banner.title || banner.ctaText) && (
            <div
              className={`flex items-center justify-between gap-3 px-4 py-3 border-t ${
                darkMode ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-gray-100'
              }`}
            >
              {banner.title ? (
                <p className={`text-[11px] md:text-[13px] font-bold truncate ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                  {banner.title}
                </p>
              ) : (
                <span />
              )}
              {banner.ctaText && (
                <span className="flex-shrink-0 bg-red-600 text-white text-[9px] md:text-[10px] font-black uppercase tracking-widest px-4 py-2 rounded-full shadow-sm group-hover:bg-black transition-colors">
                  {banner.ctaText}
                </span>
              )}
            </div>
          )}
        </a>
      </div>
    </div>
  );
};

  // Mobile flat cards — strictly sequential, no column splitting
  const MobileHero = ({ post }) => (
    <div
      className={`group cursor-pointer pb-4 border-b ${darkMode ? 'border-zinc-800' : 'border-gray-100'}`}
      onClick={() => navigate(`/news/${post.slug}`)}
    >
      <div className="w-full aspect-video overflow-hidden mb-3 bg-gray-100 dark:bg-zinc-900">
        <img src={post.image} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" alt="" />
      </div>
      <Meta category={post.category} date={post.$createdAt} />
      <h2 className={`mt-2 font-['Franklin_Gothic_Heavy'] font-black text-[22px] uppercase leading-tight line-clamp-3 group-hover:text-red-600 transition-colors ${darkMode ? 'text-white' : 'text-black'}`}>
        {post.title}
      </h2>
    </div>
  );

  const MobileCard = ({ post }) => (
    <div
      className={`flex gap-3 group cursor-pointer pb-4 border-b ${darkMode ? 'border-zinc-800' : 'border-gray-100'}`}
      onClick={() => navigate(`/news/${post.slug}`)}
    >
      <div className="w-24 h-20 flex-shrink-0 overflow-hidden bg-gray-100 dark:bg-zinc-900">
        <img src={post.image} className="w-full h-full object-cover" alt="" />
      </div>
      <div className="flex flex-col justify-center min-w-0">
        <Meta category={post.category} date={post.$createdAt} small />
        <h3 className={`mt-1 font-['Franklin_Gothic_Heavy'] font-black text-[14px] uppercase leading-snug line-clamp-2 group-hover:text-red-600 transition-colors ${darkMode ? 'text-white' : 'text-black'}`}>
          {post.title}
        </h3>
      </div>
    </div>
  );

  // ── Pagination ───────────────────────────────────────────────────────────────
  const totalPages = Math.ceil(total / limits.ITEMS_PER_PAGE);

  const Pagination = () => {
    if (total <= limits.ITEMS_PER_PAGE) return null;
    return (
      <div className="border-t border-white/10 py-12 bg-black">
        <div className="flex flex-col items-center gap-4">
          <div className="flex items-center gap-2 flex-wrap justify-center">
            <button
              onClick={() => { setCurrentPage(p => Math.max(0, p - 1)); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
              disabled={currentPage === 0}
              className="w-9 h-9 flex items-center justify-center border border-white/20 text-white text-lg font-bold disabled:opacity-30 hover:border-red-600 hover:text-red-600 transition-all"
            >‹</button>

            {Array.from({ length: totalPages }).map((_, i) => (
              <button
                key={i}
                onClick={() => { setCurrentPage(i); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                className={`w-9 h-9 text-[11px] font-black transition-all border ${
                  currentPage === i
                    ? 'bg-red-600 text-white border-red-600'
                    : 'border-white/20 text-white hover:border-red-600 hover:text-red-600'
                }`}
              >{i + 1}</button>
            ))}

            <button
              onClick={() => { setCurrentPage(p => Math.min(totalPages - 1, p + 1)); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
              disabled={currentPage === totalPages - 1}
              className="w-9 h-9 flex items-center justify-center border border-white/20 text-white text-lg font-bold disabled:opacity-30 hover:border-red-600 hover:text-red-600 transition-all"
            >›</button>
          </div>
          <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500">
            Page {currentPage + 1} of {totalPages}
          </p>
        </div>
      </div>
    );
  };

  // ── Breaking News — own pagination ───────────────────────────────────────────
  const BreakingPagination = () => {
    if (breakingTotalPages <= 1) return null;
    return (
      <div className="flex flex-col items-center gap-3 px-4 py-6">
        <div className="flex items-center gap-2 flex-wrap justify-center">
          <button
            onClick={() => setBreakingPage(p => Math.max(0, p - 1))}
            disabled={breakingPage === 0}
            className={`w-9 h-9 flex items-center justify-center border text-lg font-bold transition-all disabled:opacity-30 ${darkMode ? 'border-white/20 text-white hover:border-red-600 hover:text-red-600' : 'border-zinc-300 text-zinc-500 hover:border-red-600 hover:text-red-600'}`}
          >‹</button>
          {Array.from({ length: breakingTotalPages }).map((_, i) => (
            <button
              key={i}
              onClick={() => setBreakingPage(i)}
              className={`w-9 h-9 text-[11px] font-black transition-all border ${
                breakingPage === i
                  ? 'bg-red-600 text-white border-red-600'
                  : darkMode
                    ? 'border-white/20 text-white hover:border-red-600 hover:text-red-600'
                    : 'border-zinc-300 text-zinc-500 hover:border-red-600 hover:text-red-600'
              }`}
            >{i + 1}</button>
          ))}
          <button
            onClick={() => setBreakingPage(p => Math.min(breakingTotalPages - 1, p + 1))}
            disabled={breakingPage === breakingTotalPages - 1}
            className={`w-9 h-9 flex items-center justify-center border text-lg font-bold transition-all disabled:opacity-30 ${darkMode ? 'border-white/20 text-white hover:border-red-600 hover:text-red-600' : 'border-zinc-300 text-zinc-500 hover:border-red-600 hover:text-red-600'}`}
          >›</button>
        </div>
        <p className={`text-[10px] font-black uppercase tracking-widest ${darkMode ? 'text-zinc-500' : 'text-zinc-400'}`}>
          Page {breakingPage + 1} of {breakingTotalPages}
        </p>
      </div>
    );
  };

  const CATS = [
    { id: "All", label: "All" },
    { id: "BreakingNews", label: "Breaking News" },
    { id: "Politics", label: "Politics" },
    { id: "Business", label: "Business" },
    { id: "Tech", label: "Tech" },
    { id: "Lifestyle", label: "Lifestyle" },
    { id: "Entertainment", label: "Entertainment" },
    { id: "Opportunities", label: "Opportunities" },
    { id: "Jobs", label: "Jobs" },
    { id: "Society", label: "Society" },
    { id: "Scholarship", label: "Scholarships" },
  ];

  return (
    <div className="min-h-screen bg-[#FDFDFD] text-[#1A1A1A] font-sans selection:bg-red-100">

      {/* ══════════ NAVBAR ══════════ */}
      <nav className="sticky top-0 z-[100] w-full shadow-md font-sans">

        {/* Red top bar */}
        <div className="bg-red-600 h-14 md:h-20 flex items-center px-4 md:px-10 relative text-white border-b border-red-700">
          <div className="hidden md:flex items-center gap-3">
            <a href="https://www.linkedin.com/company/checkupdate-ng" className="w-8 h-8 bg-white rounded-full flex items-center justify-center hover:scale-110 transition-transform">
              <img src="https://cdn.simpleicons.org/linkedin/dc2626" alt="LinkedIn" className="w-4 h-4" />
            </a>
            <a href="https://x.com/CheckUpdateng" className="w-8 h-8 bg-white rounded-full flex items-center justify-center hover:scale-110 transition-transform">
              <img src="https://cdn.simpleicons.org/x/dc2626" alt="X" className="w-4 h-4" />
            </a>
          </div>
          <button className="lg:hidden absolute left-4 hover:bg-white/10 p-1 rounded-lg transition-colors" onClick={() => setIsMenuOpen(!isMenuOpen)}>
            <Menu size={28} strokeWidth={2.5} />
          </button>
          <div className="mx-auto cursor-pointer" onClick={() => { setActiveCategory("All"); navigate('/'); }}>
            <img src={Loadinglogo} alt="Logo" className="h-8 md:h-12 w-auto brightness-0 invert transition-transform active:scale-95" />
          </div>
          <button className="lg:hidden absolute right-4 hover:bg-white/10 p-1 rounded-lg transition-colors" onClick={() => setIsSearchOpen(!isSearchOpen)}>
            <Search size={26} strokeWidth={3} />
          </button>
        </div>

        {/* Desktop category bar */}
        <div className="hidden lg:flex bg-white dark:bg-zinc-950 border-b border-gray-200 dark:border-zinc-800 h-12 items-center px-10 justify-between">
          <div className="flex items-center gap-8">
            <Menu size={20} className="text-zinc-400 cursor-pointer hover:text-red-600 transition-colors" />
            <div className="flex gap-6">
              {CATS.map((cat) => (
                <button key={cat.id} onClick={() => setActiveCategory(cat.id)}
                  className={`text-[10px] font-black uppercase tracking-widest transition-all relative py-3 ${activeCategory === cat.id ? "text-red-600" : "text-zinc-500 hover:text-red-600"}`}>
                  {cat.label}
                  {activeCategory === cat.id && <span className="absolute bottom-0 left-0 w-full h-[3px] bg-red-600 rounded-t-full shadow-[0_-2px_10px_rgba(220,38,38,0.3)]" />}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-5">
            <Search size={18} className="text-zinc-400 cursor-pointer hover:text-red-600 transition-all" onClick={() => setIsSearchOpen(!isSearchOpen)} />
            <button onClick={() => setDarkMode(!darkMode)} className="flex items-center justify-center w-8 h-8 rounded-full bg-zinc-100 dark:bg-zinc-900 hover:bg-red-50 dark:hover:bg-red-950/30 text-zinc-500 hover:text-red-600 transition-all">
              {darkMode ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>
        </div>

        {/* Search drawer */}
        <div className={`absolute top-full left-0 w-full bg-white dark:bg-zinc-950 border-b border-gray-100 dark:border-zinc-900 p-4 transition-all duration-300 shadow-2xl ${isSearchOpen ? 'translate-y-0 opacity-100' : '-translate-y-5 opacity-0 pointer-events-none'}`}>
          <div className="max-w-4xl mx-auto">
            <form onSubmit={async (e) => {
              e.preventDefault();
              if (!searchTerm.trim()) return;
              try {
                const res = await databases.listDocuments(
                  import.meta.env.VITE_APPWRITE_DATABASE_ID,
                  import.meta.env.VITE_APPWRITE_NEWS,
                  [Query.or([
                    Query.contains('title', searchTerm),
                    Query.contains('summary', searchTerm),
                    Query.contains('content', searchTerm),
                    Query.contains('slug', searchTerm),
                  ]), Query.limit(20)]
                );
                setPosts(res.documents);
                setIsSearchOpen(false);
                setSearchTerm("");
              } catch (err) { console.error("Search Error:", err); }
            }} className="flex gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={16} />
                <input type="text" placeholder="Search news..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-zinc-50 dark:bg-zinc-900 dark:text-white pl-12 pr-4 py-3 rounded-2xl text-[13px] font-bold outline-none border border-transparent focus:border-red-600 transition-all" />
              </div>
              <button type="submit" className="bg-red-600 text-white px-8 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-zinc-900 transition-all active:scale-95">Search</button>
            </form>
          </div>
        </div>

        {/* Mobile backdrop + sidebar */}
        <div className={`fixed inset-0 bg-black/60 backdrop-blur-sm z-[110] transition-opacity ${isMenuOpen ? "opacity-100" : "opacity-0 pointer-events-none"}`} onClick={() => setIsMenuOpen(false)} />
        <div className={`fixed top-0 left-0 h-full w-[80%] max-w-[300px] z-[120] bg-white dark:bg-zinc-950 transition-transform duration-500 ease-in-out shadow-2xl ${isMenuOpen ? "translate-x-0" : "-translate-x-full"}`}>
          <div className="p-6 h-full flex flex-col">
            <div className="flex justify-between items-center mb-8 border-b dark:border-zinc-800 pb-4">
              <span className="font-black text-red-600 tracking-tighter uppercase text-sm">Navigation</span>
              <X onClick={() => setIsMenuOpen(false)} className="text-zinc-400 cursor-pointer hover:text-red-600 transition-colors" />
            </div>
            <div className="flex flex-col overflow-y-auto flex-1">
              {CATS.map((cat) => (
                <button key={cat.id}
                  onClick={() => { setActiveCategory(cat.id); setIsMenuOpen(false); if (window.location.pathname !== '/') navigate('/'); }}
                  className={`py-4 text-left font-bold uppercase text-[11px] border-b border-zinc-50 dark:border-zinc-900 tracking-[0.2em] transition-colors ${activeCategory === cat.id ? "text-red-600" : "text-zinc-500 dark:text-zinc-400"}`}>
                  {cat.label}
                </button>
              ))}
            </div>
            <button onClick={() => setDarkMode(!darkMode)} className="mt-auto pt-6 flex items-center gap-3 text-[10px] font-black uppercase tracking-widest text-zinc-400 hover:text-red-600 transition-colors">
              {darkMode ? <Sun size={16} /> : <Moon size={16} />} {darkMode ? 'Light' : 'Dark'} Mode
            </button>
          </div>
        </div>
      </nav>

      {/* ══════════ MAIN ══════════ */}
      <main className={`w-full min-h-screen transition-colors duration-500 font-sans ${darkMode ? "bg-zinc-950 text-white" : "bg-white text-gray-900"}`}>
        <div className="max-w-[1440px] mx-auto border-x border-gray-200 dark:border-zinc-800">

          {/* ════════════════════════════════════════
              TOP SPONSORED BANNER — slot 0
          ════════════════════════════════════════ */}
          <SponsoredBanner banner={topBanner} size="large" />

          {/* ════════════════════════════════════════
              BREAKING NEWS
          ════════════════════════════════════════ */}
          {breakingPosts.length > 0 && (
            <section className={`max-w-7xl mx-auto  mt-10 pb-10 ${darkMode ? 'border-white/20' : 'border-black'}`}>
              <SectionBadge label="Breaking News" />

              {/* MOBILE — hero + small list */}
              <div className="lg:hidden px-4 space-y-8">
                {breakingPosts[0] && (
                  <div className={`group cursor-pointer mb-6 ${darkMode ? 'border-white/10' : 'border-black/10'} border-b`} onClick={() => navigate(`/news/${breakingPosts[0].slug}`)}>
                    <div className="w-full aspect-video overflow-hidden mb-4 bg-black/5">
                      <img src={breakingPosts[0].image} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" alt="" />
                    </div>
                    <Meta category={breakingPosts[0].category} date={breakingPosts[0].$createdAt} />
                    <h2 className={`mt-3 font-['Franklin_Gothic_Heavy'] font-black text-[22px] uppercase leading-tight line-clamp-3 group-hover:text-red-600 transition-colors ${darkMode ? 'text-white' : 'text-black'}`}>
                      {breakingPosts[0].title}
                    </h2>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {breakingPosts.slice(2).filter((_, i) => i % 2 === 0).map(post => (
                    <div key={post.$id} className="group cursor-pointer flex flex-col" onClick={() => navigate(`/news/${post.slug}`)}>
                      <div className="aspect-video w-full overflow-hidden mb-3 bg-black/5">
                        <img src={post.image} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" alt="" />
                      </div>
                      <Meta category={post.category} date={post.$createdAt} small />
                      <h3 className={`font-['Franklin_Gothic_Heavy'] font-black text-[15px] uppercase leading-tight line-clamp-3 group-hover:text-red-600 transition-colors ${darkMode ? 'text-white' : 'text-black'}`}>
                        {post.title}
                      </h3>
                    </div>
                  ))}
                </div>

                {breakingPosts[1] && (
                  <div className={`group cursor-pointer mt-6 pb-6 border-b ${darkMode ? 'border-white/10' : 'border-black/10'}`} onClick={() => navigate(`/news/${breakingPosts[1].slug}`)}>
                    <div className="w-full aspect-video overflow-hidden mb-4 bg-black/5">
                      <img src={breakingPosts[1].image} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" alt="" />
                    </div>
                    <Meta category={breakingPosts[1].category} date={breakingPosts[1].$createdAt} />
                    <h2 className={`mt-3 font-['Franklin_Gothic_Heavy'] font-black text-[22px] uppercase leading-tight line-clamp-3 group-hover:text-red-600 transition-colors ${darkMode ? 'text-white' : 'text-black'}`}>
                      {breakingPosts[1].title}
                    </h2>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {breakingPosts.slice(2).filter((_, i) => i % 2 !== 0).map(post => (
                    <div key={post.$id} className="group cursor-pointer flex flex-col" onClick={() => navigate(`/news/${post.slug}`)}>
                      <div className="aspect-video w-full overflow-hidden mb-3 bg-black/5">
                        <img src={post.image} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" alt="" />
                      </div>
                      <Meta category={post.category} date={post.$createdAt} small />
                      <h3 className={`font-['Franklin_Gothic_Heavy'] font-black text-[15px] uppercase leading-tight line-clamp-3 group-hover:text-red-600 transition-colors ${darkMode ? 'text-white' : 'text-black'}`}>
                        {post.title}
                      </h3>
                    </div>
                  ))}
                </div>
              </div>

              {/* DESKTOP — two-column hero */}
              <div className="hidden lg:grid grid-cols-12 gap-10 px-4 items-stretch">
                {/* LHS: posts[0] hero + even-indexed small cards */}
                <div className="col-span-6 flex flex-col">
                  {breakingPosts[0] && (
                    <div className={`group cursor-pointer pb-6 mb-6 border-b flex flex-col ${darkMode ? 'border-white/10' : 'border-black/10'}`} onClick={() => navigate(`/news/${breakingPosts[0].slug}`)}>
                      <div className="relative min-h-[350px] overflow-hidden mb-5 bg-black/5">
                        <img src={breakingPosts[0].image} className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" alt="" />
                      </div>
                      <Meta category={breakingPosts[0].category} date={breakingPosts[0].$createdAt} />
                      <h2 className={`mt-2 font-['Franklin_Gothic_Heavy'] font-black text-[28px] lg:text-[34px] uppercase leading-tight line-clamp-3 group-hover:text-red-600 transition-colors ${darkMode ? 'text-white' : 'text-black'}`}>
                        {breakingPosts[0].title}
                      </h2>
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-x-6 gap-y-6">
                    {breakingPosts.slice(2).filter((_, i) => i % 2 === 0).map(post => (
                      <div key={post.$id} className="group cursor-pointer flex flex-col" onClick={() => navigate(`/news/${post.slug}`)}>
                        <div className="aspect-video w-full overflow-hidden mb-3 bg-black/5">
                          <img src={post.image} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" alt="" />
                        </div>
                        <Meta category={post.category} date={post.$createdAt} small />
                        <h3 className={`mt-1 font-['Franklin_Gothic_Heavy'] font-black text-[15px] uppercase leading-tight line-clamp-3 group-hover:text-red-600 transition-colors ${darkMode ? 'text-white' : 'text-black'}`}>
                          {post.title}
                        </h3>
                      </div>
                    ))}
                  </div>
                </div>
                {/* RHS: posts[1] hero + odd-indexed small cards */}
                <div className="col-span-6 flex flex-col">
                  {breakingPosts[1] && (
                    <div className={`group cursor-pointer pb-6 mb-6 border-b flex flex-col ${darkMode ? 'border-white/10' : 'border-black/10'}`} onClick={() => navigate(`/news/${breakingPosts[1].slug}`)}>
                      <div className="relative min-h-[350px] overflow-hidden mb-5 bg-black/5">
                        <img src={breakingPosts[1].image} className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" alt="" />
                      </div>
                      <Meta category={breakingPosts[1].category} date={breakingPosts[1].$createdAt} />
                      <h2 className={`mt-2 font-['Franklin_Gothic_Heavy'] font-black text-[28px] lg:text-[34px] uppercase leading-[1] tracking-tight group-hover:text-red-600 transition-colors ${darkMode ? 'text-white' : 'text-black'}`}>
                        {breakingPosts[1].title}
                      </h2>
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-x-6 gap-y-6">
                    {breakingPosts.slice(2).filter((_, i) => i % 2 !== 0).map(post => (
                      <div key={post.$id} className="group cursor-pointer flex flex-col" onClick={() => navigate(`/news/${post.slug}`)}>
                        <div className="aspect-video w-full overflow-hidden mb-3 bg-black/5">
                          <img src={post.image} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" alt="" />
                        </div>
                        <Meta category={post.category} date={post.$createdAt} small />
                        <h3 className={`mt-1 font-['Franklin_Gothic_Heavy'] font-black text-[15px] uppercase leading-tight line-clamp-3 group-hover:text-red-600 transition-colors ${darkMode ? 'text-white' : 'text-black'}`}>
                          {post.title}
                        </h3>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <BreakingPagination />
            </section>
          )}

     

          {/* ════════════════════════════════════════
              LATEST UPDATES
          ════════════════════════════════════════ */}
          {latestUpdates.length > 0 && (
            <section className={`max-w-7xl mx-auto  pb-10 ${darkMode ? 'border-white/20' : 'border-gray-400'}`}>
              <SectionBadge label="Latest Updates" />

              {/* MOBILE */}
              <div className="lg:hidden px-4 space-y-8">
                {latestUpdates[0] && (
                  <div className={`group cursor-pointer mb-6 pb-6 border-b ${darkMode ? 'border-zinc-900' : 'border-gray-100'}`} onClick={() => navigate(`/news/${latestUpdates[0].slug}`)}>
                    <div className="w-full aspect-video overflow-hidden mb-4 bg-gray-100 dark:bg-zinc-900">
                      <img src={latestUpdates[0].image} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" alt="" />
                    </div>
                    <Meta category={latestUpdates[0].category} date={latestUpdates[0].$createdAt} />
                    <h2 className={`mt-2 font-['Franklin_Gothic_Heavy'] font-black text-[16px] uppercase leading-tight tracking-tight group-hover:text-red-600 transition-colors ${darkMode ? 'text-white' : 'text-black'}`}>
                      {latestUpdates[0].title}
                    </h2>
                    <p className={`mt-1 font-['Franklin_Gothic_Heavy'] text-[14px] leading-relaxed line-clamp-2 ${darkMode ? 'text-zinc-400' : 'text-zinc-600'}`}>
                      {latestUpdates[0].excerpt}
                    </p>
                  </div>
                )}

                <div className="space-y-6">
                  {latestUpdates.slice(2).map(post => (
                    <div key={post.$id} className="flex gap-4 group cursor-pointer" onClick={() => navigate(`/news/${post.slug}`)}>
                      <div className="w-24 h-20 flex-shrink-0 overflow-hidden bg-gray-100 dark:bg-zinc-900">
                        <img src={post.image} className="w-full h-full object-cover" alt="" />
                      </div>
                      <div className="flex flex-col justify-center">
                        <Meta category={post.category} date={post.$createdAt} small />
                        <h3 className={`mt-1 font-['Franklin_Gothic_Heavy'] font-black text-[16px] uppercase leading-snug group-hover:text-red-600 transition-colors line-clamp-2 ${darkMode ? 'text-white' : 'text-black'}`}>
                          {post.title}
                        </h3>
                      </div>
                    </div>
                  ))}
                </div>

                {latestUpdates[1] && (
                  <div className="group cursor-pointer mt-6" onClick={() => navigate(`/news/${latestUpdates[1].slug}`)}>
                    <div className="overflow-hidden mb-4 bg-gray-100 dark:bg-zinc-900">
                      <img src={latestUpdates[1].image} className="w-full h-auto object-cover transition-transform duration-700 group-hover:scale-[1.01]" alt="" />
                    </div>
                    <Meta category={latestUpdates[1].category} date={latestUpdates[1].$createdAt} />
                    <h1 className={`mt-2 font-['Franklin_Gothic_Heavy'] font-black text-[16px] uppercase leading-[0.95] tracking-tighter group-hover:text-red-600 transition-colors ${darkMode ? 'text-white' : 'text-black'}`}>
                      {latestUpdates[1].title}
                    </h1>
                  </div>
                )}
              </div>

              {/* DESKTOP */}
              <div className="hidden lg:grid grid-cols-12 gap-10 px-4">
                <div className="col-span-5 flex flex-col">
                  {latestUpdates[0] && (
                    <div className={`group cursor-pointer pb-6 mb-6 border-b ${darkMode ? 'border-zinc-900' : 'border-gray-100'}`} onClick={() => navigate(`/news/${latestUpdates[0].slug}`)}>
                      <div className="aspect-video overflow-hidden mb-5 bg-gray-100 dark:bg-zinc-900">
                        <img src={latestUpdates[0].image} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" alt="" />
                      </div>
                      <Meta category={latestUpdates[0].category} date={latestUpdates[0].$createdAt} />
                      <h2 className={`mt-2 font-['Franklin_Gothic_Heavy'] font-black text-[16px] uppercase leading-tight tracking-tight group-hover:text-red-600 transition-colors ${darkMode ? 'text-white' : 'text-black'}`}>
                        {latestUpdates[0].title}
                      </h2>
                      <p className={`mt-1 font-['Franklin_Gothic_Heavy'] text-[14px] leading-relaxed line-clamp-2 ${darkMode ? 'text-zinc-400' : 'text-zinc-600'}`}>
                        {latestUpdates[0].excerpt}
                      </p>
                    </div>
                  )}
                  <div className="space-y-4">
                    {latestUpdates.slice(2).map(post => (
                      <div key={post.$id} className="flex gap-4 group cursor-pointer" onClick={() => navigate(`/news/${post.slug}`)}>
                        <div className="w-24 h-20 flex-shrink-0 overflow-hidden bg-gray-100 dark:bg-zinc-900">
                          <img src={post.image} className="w-full h-full object-cover" alt="" />
                        </div>
                        <div className="flex flex-col justify-center">
                          <Meta category={post.category} date={post.$createdAt} small />
                          <h3 className={`mt-1 font-['Franklin_Gothic_Heavy'] font-black text-[15px] uppercase leading-snug group-hover:text-red-600 transition-colors line-clamp-2 ${darkMode ? 'text-white' : 'text-black'}`}>
                            {post.title}
                          </h3>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="col-span-7">
                  {latestUpdates[1] && (
                    <div className="group cursor-pointer" onClick={() => navigate(`/news/${latestUpdates[1].slug}`)}>
                      <div className="mb-6 overflow-hidden bg-gray-100 dark:bg-zinc-900">
                        <img src={latestUpdates[1].image} className="w-full h-auto object-cover transition-transform duration-700 group-hover:scale-[1.01]" alt="" />
                      </div>
                      <Meta category={latestUpdates[1].category} date={latestUpdates[1].$createdAt} />
                      <h1 className={`mt-2 font-['Franklin_Gothic_Heavy'] font-black text-[16px] uppercase leading-[0.95] tracking-tighter group-hover:text-red-600 transition-colors ${darkMode ? 'text-white' : 'text-black'}`}>
                        {latestUpdates[1].title}
                      </h1>
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}

      

          {/* ════════════════════════════════════════
              TRENDING NOW
          ════════════════════════════════════════ */}
          {trendingPosts.length > 0 && (
            <section className={`max-w-7xl mx-auto  pb-10 ${darkMode ? 'border-white/20' : 'border-gray-400'}`}>
              <SectionBadge label="Trending Now" />

              {/* MOBILE */}
              <div className="lg:hidden px-4 space-y-8">
                {trendingPosts[0] && (
                  <div className={`group cursor-pointer mb-6 pb-6 border-b ${darkMode ? 'border-zinc-900' : 'border-gray-100'}`} onClick={() => navigate(`/news/${trendingPosts[0].slug}`)}>
                    <div className="w-full aspect-video overflow-hidden mb-4 bg-gray-100 dark:bg-zinc-900">
                      <img src={trendingPosts[0].image} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" alt="" />
                    </div>
                    <Meta category={trendingPosts[0].category} date={trendingPosts[0].$createdAt} />
                    <h2 className={`mt-2 font-['Franklin_Gothic_Heavy'] font-black text-[16px] uppercase leading-tight tracking-tight group-hover:text-red-600 transition-colors ${darkMode ? 'text-white' : 'text-black'}`}>
                      {trendingPosts[0].title}
                    </h2>
                    <p className={`mt-1 font-['Franklin_Gothic_Heavy'] text-[15px] leading-relaxed line-clamp-2 ${darkMode ? 'text-zinc-400' : 'text-zinc-600'}`}>
                      {trendingPosts[0].excerpt}
                    </p>
                  </div>
                )}

                <div className="space-y-6">
                  {trendingPosts.slice(2).map(post => (
                    <div key={post.$id} className="flex gap-4 group cursor-pointer" onClick={() => navigate(`/news/${post.slug}`)}>
                      <div className="w-24 h-20 flex-shrink-0 overflow-hidden bg-gray-100 dark:bg-zinc-900">
                        <img src={post.image} className="w-full h-full object-cover" alt="" />
                      </div>
                      <div className="flex flex-col justify-center">
                        <Meta category={post.category} date={post.$createdAt} small />
                        <h3 className={`mt-1 font-['Franklin_Gothic_Heavy'] font-black text-[16px] uppercase leading-snug group-hover:text-red-600 transition-colors line-clamp-2 ${darkMode ? 'text-white' : 'text-black'}`}>
                          {post.title}
                        </h3>
                      </div>
                    </div>
                  ))}
                </div>

                {trendingPosts[1] && (
                  <div className="group cursor-pointer mt-6" onClick={() => navigate(`/news/${trendingPosts[1].slug}`)}>
                    <div className="overflow-hidden mb-4 bg-gray-100 dark:bg-zinc-900">
                      <img src={trendingPosts[1].image} className="w-full h-auto object-cover transition-transform duration-700 group-hover:scale-[1.01]" alt="" />
                    </div>
                    <Meta category={trendingPosts[1].category} date={trendingPosts[1].$createdAt} />
                    <h1 className={`mt-2 font-['Franklin_Gothic_Heavy'] font-black text-[16px] uppercase leading-[0.95] tracking-tighter group-hover:text-red-600 transition-colors ${darkMode ? 'text-white' : 'text-black'}`}>
                      {trendingPosts[1].title}
                    </h1>
                  </div>
                )}
              </div>

              {/* DESKTOP */}
              <div className="hidden lg:grid grid-cols-12 gap-10 px-4">
                <div className="col-span-5 flex flex-col">
                  {trendingPosts[0] && (
                    <div className={`group cursor-pointer pb-6 mb-6 border-b ${darkMode ? 'border-zinc-900' : 'border-gray-100'}`} onClick={() => navigate(`/news/${trendingPosts[0].slug}`)}>
                      <div className="aspect-video overflow-hidden mb-5 bg-gray-100 dark:bg-zinc-900">
                        <img src={trendingPosts[0].image} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" alt="" />
                      </div>
                      <Meta category={trendingPosts[0].category} date={trendingPosts[0].$createdAt} />
                      <h2 className={`mt-2 font-['Franklin_Gothic_Heavy'] font-black text-[16px] uppercase leading-tight tracking-tight group-hover:text-red-600 transition-colors ${darkMode ? 'text-white' : 'text-black'}`}>
                        {trendingPosts[0].title}
                      </h2>
                      <p className={`mt-1 font-['Franklin_Gothic_Heavy'] text-[15px] leading-relaxed line-clamp-2 ${darkMode ? 'text-zinc-400' : 'text-zinc-600'}`}>
                        {trendingPosts[0].excerpt}
                      </p>
                    </div>
                  )}
                  <div className="space-y-4">
                    {trendingPosts.slice(2).map(post => (
                      <div key={post.$id} className="flex gap-4 group cursor-pointer" onClick={() => navigate(`/news/${post.slug}`)}>
                        <div className="w-24 h-20 flex-shrink-0 overflow-hidden bg-gray-100 dark:bg-zinc-900">
                          <img src={post.image} className="w-full h-full object-cover" alt="" />
                        </div>
                        <div className="flex flex-col justify-center">
                          <Meta category={post.category} date={post.$createdAt} small />
                          <h3 className={`mt-1 font-['Franklin_Gothic_Heavy'] font-black text-[15px] uppercase leading-snug group-hover:text-red-600 transition-colors line-clamp-2 ${darkMode ? 'text-white' : 'text-black'}`}>
                            {post.title}
                          </h3>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="col-span-7">
                  {trendingPosts[1] && (
                    <div className="group cursor-pointer" onClick={() => navigate(`/news/${trendingPosts[1].slug}`)}>
                      <div className="mb-6 overflow-hidden bg-gray-100 dark:bg-zinc-900">
                        <img src={trendingPosts[1].image} className="w-full h-auto object-cover transition-transform duration-700 group-hover:scale-[1.01]" alt="" />
                      </div>
                      <Meta category={trendingPosts[1].category} date={trendingPosts[1].$createdAt} />
                      <h1 className={`mt-2 font-['Franklin_Gothic_Heavy'] font-black text-[16px] uppercase leading-[0.95] tracking-tighter group-hover:text-red-600 transition-colors ${darkMode ? 'text-white' : 'text-black'}`}>
                        {trendingPosts[1].title}
                      </h1>
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* ════════════════════════════════════════
              MIDDLE SPONSORED BANNER — slot 1 (in-feed)
          ════════════════════════════════════════ */}
          <SponsoredBanner banner={middleBanner} size="normal" />

          {/* ════════════════════════════════════════
              MORE NEWS  (max FEATURED_LIMIT)
          ════════════════════════════════════════ */}
          {featuredStories.length > 0 && (
            
            <section className={`max-w-7xl mx-auto  pb-10 ${darkMode ? 'border-white/20' : 'border-gray-400'}`}>
              
              <SectionBadge label="Trending News" />

              {/* MOBILE */}
              <div className="lg:hidden px-4 space-y-8">
                {featuredStories[0] && (
                  <div className={`group cursor-pointer mb-6 pb-6 border-b ${darkMode ? 'border-zinc-900' : 'border-gray-100'}`} onClick={() => navigate(`/news/${featuredStories[0].slug}`)}>
                    <div className="w-full aspect-video overflow-hidden mb-4 bg-gray-100 dark:bg-zinc-900">
                      <img src={featuredStories[0].image} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" alt="" />
                    </div>
                    <Meta category={featuredStories[0].category} date={featuredStories[0].$createdAt} />
                    <h2 className={`mt-2 font-['Franklin_Gothic_Heavy'] font-black text-[16px] uppercase leading-tight tracking-tight group-hover:text-red-600 transition-colors ${darkMode ? 'text-white' : 'text-black'}`}>
                      {featuredStories[0].title}
                    </h2>
                  </div>
                )}

                <div className="space-y-6">
                  {featuredStories.slice(2).map(post => (
                    <div key={post.$id} className="flex gap-4 group cursor-pointer" onClick={() => navigate(`/news/${post.slug}`)}>
                      <div className="w-24 h-20 flex-shrink-0 overflow-hidden bg-gray-100 dark:bg-zinc-900">
                        <img src={post.image} className="w-full h-full object-cover" alt="" />
                      </div>
                      <div className="flex flex-col justify-center">
                        <Meta category={post.category} date={post.$createdAt} small />
                        <h3 className={`mt-1 font-['Franklin_Gothic_Heavy'] font-black text-[16px] uppercase leading-snug group-hover:text-red-600 transition-colors line-clamp-2 ${darkMode ? 'text-white' : 'text-black'}`}>
                          {post.title}
                        </h3>
                      </div>
                    </div>
                  ))}
                </div>

                {featuredStories[1] && (
                  <div className="group cursor-pointer mt-6" onClick={() => navigate(`/news/${featuredStories[1].slug}`)}>
                    <div className="overflow-hidden mb-4 bg-gray-100 dark:bg-zinc-900">
                      <img src={featuredStories[1].image} className="w-full h-auto object-cover transition-transform duration-700 group-hover:scale-[1.01]" alt="" />
                    </div>
                    <Meta category={featuredStories[1].category} date={featuredStories[1].$createdAt} />
                    <h1 className={`mt-2 font-['Franklin_Gothic_Heavy'] font-black text-[16px] uppercase leading-[0.95] tracking-tighter group-hover:text-red-600 transition-colors ${darkMode ? 'text-white' : 'text-black'}`}>
                      {featuredStories[1].title}
                    </h1>
                  </div>
                )}
              </div>

              {/* DESKTOP */}
              <div className="hidden lg:grid grid-cols-12 gap-10 px-4">
                <div className="col-span-5 flex flex-col">
                  {featuredStories[0] && (
                    <div className={`group cursor-pointer pb-6 mb-6 border-b ${darkMode ? 'border-zinc-900' : 'border-gray-100'}`} onClick={() => navigate(`/news/${featuredStories[0].slug}`)}>
                      <div className="aspect-video overflow-hidden mb-5 bg-gray-100 dark:bg-zinc-900">
                        <img src={featuredStories[0].image} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" alt="" />
                      </div>
                      <Meta category={featuredStories[0].category} date={featuredStories[0].$createdAt} />
                      <h2 className={`mt-2 font-['Franklin_Gothic_Heavy'] font-black text-[16px] uppercase leading-tight tracking-tight group-hover:text-red-600 transition-colors ${darkMode ? 'text-white' : 'text-black'}`}>
                        {featuredStories[0].title}
                      </h2>
                    </div>
                  )}
                  <div className="space-y-4">
                    {featuredStories.slice(2).map(post => (
                      <div key={post.$id} className="flex gap-4 group cursor-pointer" onClick={() => navigate(`/news/${post.slug}`)}>
                        <div className="w-24 h-20 flex-shrink-0 overflow-hidden bg-gray-100 dark:bg-zinc-900">
                          <img src={post.image} className="w-full h-full object-cover" alt="" />
                        </div>
                        <div className="flex flex-col justify-center">
                          <Meta category={post.category} date={post.$createdAt} small />
                          <h3 className={`mt-1 font-['Franklin_Gothic_Heavy'] font-black text-[15px] uppercase leading-snug group-hover:text-red-600 transition-colors line-clamp-2 ${darkMode ? 'text-white' : 'text-black'}`}>
                            {post.title}
                          </h3>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="col-span-7">
                  {featuredStories[1] && (
                    <div className="group cursor-pointer" onClick={() => navigate(`/news/${featuredStories[1].slug}`)}>
                      <div className="mb-6 overflow-hidden bg-gray-100 dark:bg-zinc-900">
                        <img src={featuredStories[1].image} className="w-full h-auto object-cover transition-transform duration-700 group-hover:scale-[1.01]" alt="" />
                      </div>
                      <Meta category={featuredStories[1].category} date={featuredStories[1].$createdAt} />
                      <h1 className={`mt-2 font-['Franklin_Gothic_Heavy'] font-black text-[16px] uppercase leading-[0.95] tracking-tighter group-hover:text-red-600 transition-colors ${darkMode ? 'text-white' : 'text-black'}`}>
                        {featuredStories[1].title}
                      </h1>
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* ════════════════════════════════════════
              LATEST STORIES — final feed
              (fills remaining quota to hit 30/50)
          ════════════════════════════════════════ */}
          {finalFeed.length > 0 && (
            <section className={`max-w-7xl mx-auto  pb-10 ${darkMode ? 'border-white/20' : 'border-black'}`}>
              <SectionBadge label="More Feed" />

              {/* MOBILE — hero + small list */}
              <div className="lg:hidden px-4 space-y-8">
                {finalFeed[0] && (
                  <div className={`group cursor-pointer mb-6 ${darkMode ? 'border-white/10' : 'border-black/10'} border-b`} onClick={() => navigate(`/news/${finalFeed[0].slug}`)}>
                    <div className="w-full aspect-video overflow-hidden mb-4 bg-black/5">
                      <img src={finalFeed[0].image} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" alt="" />
                    </div>
                    <Meta category={finalFeed[0].category} date={finalFeed[0].$createdAt} />
                    <h2 className={`mt-3 font-['Franklin_Gothic_Heavy'] font-black text-[22px] uppercase leading-tight line-clamp-3 group-hover:text-red-600 transition-colors ${darkMode ? 'text-white' : 'text-black'}`}>
                      {finalFeed[0].title}
                    </h2>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {finalFeed.slice(2).filter((_, i) => i % 2 === 0).map(post => (
                    <div key={post.$id} className="group cursor-pointer flex flex-col" onClick={() => navigate(`/news/${post.slug}`)}>
                      <div className="aspect-video w-full overflow-hidden mb-3 bg-black/5">
                        <img src={post.image} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" alt="" />
                      </div>
                      <Meta category={post.category} date={post.$createdAt} small />
                      <h3 className={`font-['Franklin_Gothic_Heavy'] font-black text-[15px] uppercase leading-tight line-clamp-3 group-hover:text-red-600 transition-colors ${darkMode ? 'text-white' : 'text-black'}`}>
                        {post.title}
                      </h3>
                    </div>
                  ))}
                </div>

                {finalFeed[1] && (
                  <div className={`group cursor-pointer mt-6 pb-6 border-b ${darkMode ? 'border-white/10' : 'border-black/10'}`} onClick={() => navigate(`/news/${finalFeed[1].slug}`)}>
                    <div className="w-full aspect-video overflow-hidden mb-4 bg-black/5">
                      <img src={finalFeed[1].image} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" alt="" />
                    </div>
                    <Meta category={finalFeed[1].category} date={finalFeed[1].$createdAt} />
                    <h2 className={`mt-3 font-['Franklin_Gothic_Heavy'] font-black text-[22px] uppercase leading-tight line-clamp-3 group-hover:text-red-600 transition-colors ${darkMode ? 'text-white' : 'text-black'}`}>
                      {finalFeed[1].title}
                    </h2>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {finalFeed.slice(2).filter((_, i) => i % 2 !== 0).map(post => (
                    <div key={post.$id} className="group cursor-pointer flex flex-col" onClick={() => navigate(`/news/${post.slug}`)}>
                      <div className="aspect-video w-full overflow-hidden mb-3 bg-black/5">
                        <img src={post.image} className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500" alt="" />
                      </div>
                      <Meta category={post.category} date={post.$createdAt} small />
                      <h3 className={`font-['Franklin_Gothic_Heavy'] font-black text-[15px] uppercase leading-tight line-clamp-3 group-hover:text-red-600 transition-colors ${darkMode ? 'text-white' : 'text-black'}`}>
                        {post.title}
                      </h3>
                    </div>
                  ))}
                </div>
              </div>

              {/* DESKTOP — two-col big layout */}
              <div className="hidden lg:grid grid-cols-12 gap-10 px-4 items-stretch">
                <div className="col-span-6 flex flex-col">
                  {finalFeed[0] && (
                    <div className={`group cursor-pointer pb-6 mb-6 border-b flex flex-col ${darkMode ? 'border-white/10' : 'border-black/10'}`} onClick={() => navigate(`/news/${finalFeed[0].slug}`)}>
                      <div className="relative min-h-[350px] overflow-hidden mb-5 bg-black/5">
                        <img src={finalFeed[0].image} className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" alt="" />
                      </div>
                      <Meta category={finalFeed[0].category} date={finalFeed[0].$createdAt} />
                      <h2 className={`mt-2 font-['Franklin_Gothic_Heavy'] font-black text-[28px] lg:text-[34px] uppercase leading-[1] tracking-tight group-hover:text-red-600 transition-colors ${darkMode ? 'text-white' : 'text-black'}`}>
                        {finalFeed[0].title}
                      </h2>
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-x-6 gap-y-6">
                    {finalFeed.slice(2).filter((_, i) => i % 2 === 0).map(post => (
                      <div key={post.$id} className="group cursor-pointer flex flex-col" onClick={() => navigate(`/news/${post.slug}`)}>
                        <div className="aspect-video w-full overflow-hidden mb-3 bg-black/5">
                          <img src={post.image} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" alt="" />
                        </div>
                        <Meta category={post.category} date={post.$createdAt} small />
                        <h3 className={`mt-1 font-['Franklin_Gothic_Heavy'] font-black text-[15px] uppercase leading-tight line-clamp-3 group-hover:text-red-600 transition-colors ${darkMode ? 'text-white' : 'text-black'}`}>
                          {post.title}
                        </h3>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="col-span-6 flex flex-col">
                  {finalFeed[1] && (
                    <div className={`group cursor-pointer pb-6 mb-6 border-b flex flex-col ${darkMode ? 'border-white/10' : 'border-black/10'}`} onClick={() => navigate(`/news/${finalFeed[1].slug}`)}>
                      <div className="relative min-h-[350px] overflow-hidden mb-5 bg-black/5">
                        <img src={finalFeed[1].image} className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" alt="" />
                      </div>
                      <Meta category={finalFeed[1].category} date={finalFeed[1].$createdAt} />
                      <h2 className={`mt-2 font-['Franklin_Gothic_Heavy'] font-black text-[28px] lg:text-[34px] uppercase leading-[1] tracking-tight group-hover:text-red-600 transition-colors ${darkMode ? 'text-white' : 'text-black'}`}>
                        {finalFeed[1].title}
                      </h2>
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-x-6 gap-y-6">
                    {finalFeed.slice(2).filter((_, i) => i % 2 !== 0).map(post => (
                      <div key={post.$id} className="group cursor-pointer flex flex-col" onClick={() => navigate(`/news/${post.slug}`)}>
                        <div className="aspect-video w-full overflow-hidden mb-3 bg-black/5">
                          <img src={post.image} className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500" alt="" />
                        </div>
                        <Meta category={post.category} date={post.$createdAt} small />
                        <h3 className={`mt-1 font-['Franklin_Gothic_Heavy'] font-black text-[15px] uppercase leading-tight line-clamp-3 group-hover:text-red-600 transition-colors ${darkMode ? 'text-white' : 'text-black'}`}>
                          {post.title}
                        </h3>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* ════════════════════════════════════════
              BOTTOM SPONSORED BANNER — slot 2
          ════════════════════════════════════════ */}
          <SponsoredBanner banner={bottomBanner} size="large" />

          {/* ════════════════════════════════════════
              SINGLE PAGINATION — below Latest Stories
              controls the main fetch for ALL sections
          ════════════════════════════════════════ */}
          <Pagination />

        </div>
      </main>


      {/* ── NEWSLETTER ── */}
      <section className="w-full bg-white dark:bg-zinc-950 px-4 py-8 transition-colors">
        <div className="max-w-[1400px] mx-auto">
          <div className="relative overflow-hidden bg-zinc-900 dark:bg-zinc-900/50 rounded-[1.5rem] border border-gray-100 dark:border-zinc-800 p-6 md:p-10">
            <div className="absolute top-0 right-0 w-64 h-64 bg-red-600/10 blur-[100px] rounded-full -mr-20 -mt-20" />
            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
              <div>
                <h2 className="text-[10px] font-black uppercase tracking-[0.4em] text-red-600 mb-2 flex items-center gap-2">
                  <span className="w-6 h-[1px] bg-red-600" /> Stay Connected
                </h2>
                <h3 className="text-2xl md:text-4xl font-black text-white uppercase italic tracking-tighter leading-[0.9] mb-4">
                  Subscribe for more <br /><span className="text-red-600">Breaking</span> Updates.
                </h3>
                <p className="text-zinc-400 text-xs md:text-sm font-medium max-w-md leading-relaxed">
                  Join our elite circle of readers. Get the latest news and business insights delivered straight to your inbox.
                </p>
              </div>
              <div className="w-full">
                <form onSubmit={(e) => {
                  e.preventDefault();
                  const email = e.target.email.value;
                  window.location.href = `mailto:checkupdateng@gmail.com?subject=NEWS SUBSCRIPTION REQUEST&body=Hello CheckUpdate News Hub, I would like to subscribe to CheckUpdate news alerts. My email is: ${email}`;
                }} className="flex flex-col sm:flex-row items-center gap-2 bg-white/5 p-1.5 rounded-xl border border-white/10">
                  <input type="email" name="email" required placeholder="YOUR EMAIL ADDRESS"
                    className="w-full bg-transparent px-4 py-3 outline-none text-[10px] font-black text-white tracking-[0.2em] placeholder:text-zinc-600" />
                  <button type="submit" className="w-full sm:w-auto bg-red-600 hover:bg-white hover:text-black text-white px-8 py-3 rounded-lg font-black text-[10px] uppercase tracking-[0.2em] transition-all active:scale-95">Subscribe</button>
                </form>
                <div className="mt-4 flex items-center gap-4 opacity-40 grayscale">
                  <span className="text-[8px] font-black text-zinc-500 uppercase tracking-widest">Global Network</span>
                  <span className="text-[8px] font-black text-zinc-500 uppercase tracking-widest">Real-Time Alerts</span>
                  <span className="text-[8px] font-black text-zinc-500 uppercase tracking-widest">24/7 Coverage</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <Footer />

    </div>
  );
}