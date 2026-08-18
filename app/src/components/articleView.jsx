import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { databases } from '../App';
import { Query } from 'appwrite';
import { Calendar, User, ArrowLeft, ChevronRight,  ArrowUpRight, Loader2, Eye, Sun, Moon, Share2, Mail, CheckCircle2, ExternalLink } from 'lucide-react';
import Loadinglogo from '../assets/loading-logo.png';
import Footer from './footer';
export default function ArticleView() {
  const { slug } = useParams();
  const navigate = useNavigate();

  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('theme') === 'dark');
  const [subscribed, setSubscribed] = useState(false);
  const [related, setRelated] = useState([]);
  const DB_ID = '69c1867e002abde047a2';
  const COLL_ID = 'news';

  useEffect(() => {
    localStorage.setItem('theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    const loadContent = async () => {
      try {
        const res = await databases.listDocuments(DB_ID, COLL_ID, [Query.equal('slug', slug)]);
        if (res.documents.length > 0) {
          const doc = res.documents[0];
          setArticle(doc);
          try {
            const relatedRes = await databases.listDocuments(DB_ID, COLL_ID, [
              Query.equal('category', doc.category),
              Query.notEqual('$id', doc.$id), // Don't show the current article
              Query.limit(3),
              Query.orderDesc('$createdAt')
            ]);
            setRelated(relatedRes.documents);
          } catch (err) { console.error("Related fetch error:", err); }

          if (!localStorage.getItem("viewed-" + doc.$id)) {
            await databases.updateDocument(DB_ID, COLL_ID, doc.$id, { views: (doc.views || 0) + 1 });
            localStorage.setItem("viewed-" + doc.$id, "true");
          }
        }
      } catch (err) { console.error(err); }
      setLoading(false);
    };
    loadContent();
    
  }, [slug]);

  const handleShare = async () => {
    if (navigator.share) {
      try { await navigator.share({ title: article?.title, url: window.location.href }); } catch (e) {}
    } else {
      navigator.clipboard.writeText(window.location.href);
      alert("Link copied!");
    }
  };

  if (loading) return (
    <div className={`h-screen w-full flex items-center justify-center ${darkMode ? 'bg-[#0f1113]' : 'bg-white'}`}>
      <Loader2 className="animate-spin text-red-600" size={40} />
    </div>
  );

  return (
    <div className={`${darkMode ? 'bg-[#0f1113] text-gray-100' : 'bg-white text-gray-900'} min-h-screen w-full overflow-x-hidden transition-colors duration-300`}>
<style>{`
  /* PREVENT HORIZONTAL OVERFLOW */
  html, body { 
    max-width: 100%; 
    overflow-x: hidden; 
    position: relative;
    touch-action: pan-y; /* Enhances mobile vertical scrolling feel */
  }

  * { box-sizing: border-box; }
  
  .news-content {
    width: 100%;
    max-width: 100%;
    /* STOP WORD BREAKING 'bu-t' */
    word-break: normal !important;
    overflow-wrap: break-word !important;
    hyphens: none !important;
    
    /* READER COMPACT TYPOGRAPHY */
    font-family: 'Inter', -apple-system, sans-serif;
    /* Scales between 16px on mobile and 18px on desktop */
    font-size: clamp(1rem, 0.95rem + 0.25vw, 1.125rem); 
    line-height: 1.7; /* Compact but breathable */
    letter-spacing: -0.011em;
    color: ${darkMode ? 'rgba(255, 255, 255, 0.85)' : '#334155'};
    text-rendering: optimizeLegibility;
  }

  /* THE LIST FIX (Crucial for ReactQuill) */
  .news-content ul, 
  .news-content ol {
    display: block !important;
    margin: 1.2rem 0 !important;
    padding-left: 1.5rem !important; /* Forces bullets into view */
    list-style-position: outside !important;
  }

  .news-content ul { 
    list-style-type: disc !important; 
  }
  
  .news-content ol { 
    list-style-type: decimal !important; 
  }

  .news-content li {
    display: list-item !important;
    margin-bottom: 0.5rem !important;
    padding-left: 0.5rem;
    white-space: normal !important;
  }

  /* COMPACT PARAGRAPHS */
  .news-content p {
    margin-bottom: 1.25rem !important;
    display: block !important;
  }
    
  /* JUSTIFIED ALIGNMENT LOGIC */
  .news-content p {
    text-align: justify;
    /* Prevents the last line of a paragraph from stretching awkwardly */
    text-align-last: left; 
    /* Modern browsers: helps distribute spacing better in justified text */
    text-justify: inter-word; 
  }

  /* OPTIONAL: Disable justification on mobile to avoid "rivers" of white space */
  @media (max-width: 640px) {
    .news-content p {
      text-align: left;
      text-align-last: left;
    }
  }

  /* Ensure headers and other elements stay clean */
  .news-content h1, 
  .news-content h2, 
  .news-content h3, 
  .news-content blockquote {
    text-align: left !important;
  }
  /* IMAGE BOXING */
  .news-content img {
    max-width: 100% !important;
    height: auto !important;
    border-radius: 12px;
    margin: 1.5rem 0;
    display: block;
  }

  /* LINKS - Keep them from breaking the layout */
  .news-content a {
    color: #dc2626;
    text-decoration: underline;
    word-break: break-all !important; /* Only break links if they are super long */
  }

  /* BOLD TEXT FIX */
  .news-content strong, .news-content b {
    font-weight: 800;
    color: ${darkMode ? '#ffffff' : '#0f172a'};
  }
`}</style>

  {/* APPLY LINK */}
<style>{`
  /* The "Breathe" Animation */
  .apply-button-glow {
    animation: button-pulse 3s infinite;
  }

  @keyframes button-pulse {
    0% {
      box-shadow: 0 0 0 0 rgba(200, 50, 50, 0.4);
    }
    70% {
      box-shadow: 0 0 0 15px rgba(200, 50, 50, 0);
    }
    100% {
      box-shadow: 0 0 0 0 rgba(200, 50, 50, 0);
    }
  }

  /* Ensure the button looks sharp on high-res mobile screens */
  .apply-button-glow {
    -webkit-font-smoothing: antialiased;
    backface-visibility: hidden;
  }
`}</style>


      {/* NAVIGATION */}
      <nav className={`sticky top-0 z-50 w-full backdrop-blur-md ${darkMode ? 'bg-[#0f1113]/90' : 'bg-white/90'} px-4 md:px-12 py-4`}>
        <div className="max-w-5xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-4">
            <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-all">
              <ArrowLeft size={24} />
            </button>
          <img 
            src={Loadinglogo} 
            alt="CheckUpdate" 
            /* Navigation logic for the footer logo */
            onClick={() => {
              window.scrollTo({ top: 0, behavior: 'smooth' }); // Smooth scroll to top
              navigate('/'); // Take the user home
            }}
            /* Removed 'brightness-0 invert' to show the original logo colors */
            className="h-9 md:h-12 w-auto rounded object-contain opacity-95 hover:opacity-100 transition-all cursor-pointer active:scale-95" 
          />
          </div>
          <button onClick={() => setDarkMode(!darkMode)} className="p-2 text-red-600 hover:scale-110 transition-transform">
            {darkMode ? <Sun size={22} /> : <Moon size={22} />}
          </button>
        </div>
      </nav>

  <main className={`w-full max-w-[100vw] px-4 sm:px-10 md:px-16 lg:px-0 transition-colors duration-500 ${darkMode ? 'bg-[#0a0505] text-white' : 'bg-white text-black'}`}>
  <div className="max-w-4xl mx-auto pt-8 md:pt-16 pb-20">
    
    {/* HEADER */}
    <header className="mb-8 md:mb-12">
      <span className="text-red-600 text-xs font-black uppercase tracking-[0.25em] block mb-4">
        {article.category}
      </span>
      <h1 className={`text-3xl md:text-5xl lg:text-6xl font-black tracking-tight leading-[1.1] mb-8 break-words uppercase ${darkMode ? 'text-white' : 'text-black'}`}>
        {article.title}
      </h1>
      <div className={`flex flex-wrap items-center gap-4 text-[11px] font-bold uppercase tracking-widest ${darkMode ? 'text-zinc-500' : 'text-gray-400'}`}>
         <div className="flex items-center gap-2">
            <User size={14} className="text-red-600" />
            <span>{article.author}</span>
         </div>
         <span className="hidden sm:inline opacity-30">|</span>
         <div className="flex items-center gap-2">
            <Calendar size={14} />
            <span>{new Date(article.$createdAt).toDateString()}</span>
         </div>
      </div>
    </header>

    {/* MAIN IMAGE */}
    {article.image && (
      <div className={`w-full mb-10 md:mb-14 overflow-hidden rounded-2xl md:rounded-[40px] shadow-2xl ${darkMode ? 'shadow-none' : 'shadow-black/5'}`}>
        <img 
          src={article.image} 
          className="w-full aspect-video md:aspect-[21/9] object-cover object-top" 
          alt="featured" 
        />
      </div>
    )}

    {/* SUMMARY BLOCK */}
    {article.summary && (
      <blockquote className="mb-12 md:mb-16 border-l-4 border-red-600 pl-6">
        <p className={`text-xl md:text-3xl font-bold leading-tight italic ${darkMode ? 'text-zinc-400' : 'text-zinc-500'}`}>
          {article.summary}
        </p>
      </blockquote>
    )}

    {/* CONTENT SECTION */}
    <div 
      className={`news-content prose-lg max-w-none font-medium leading-relaxed ${darkMode ? 'text-white' : 'text-black'}`}
      dangerouslySetInnerHTML={{ 
        __html: article.content
          .replace(/&nbsp;/g, ' ')
          .replace(/\s\s+/g, ' ')
      }} 
    />

    {article.applyLink && (
      <div className={`mt-12 mb-10 pt-8 border-t ${darkMode ? 'border-white/10' : 'border-gray-100'}`}>
        <div className={`rounded-[32px] p-6 md:p-10 text-center ${darkMode ? 'bg-red-950/20' : 'bg-red-50/50'}`}>
          <a 
            href={article.applyLink}
            target="_blank" 
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center w-full md:w-auto px-10 py-5 bg-[#ba0014] text-white rounded-2xl font-black uppercase tracking-[0.15em] text-xs transition-all hover:bg-black hover:-translate-y-1 active:scale-95 shadow-xl"
          >
            Apply Now
            <ExternalLink size={18} className="ml-3" />
          </a>
        </div>
      </div>
    )}

    {/* RELATED ARTICLES */}
    {related.length > 0 && (
      <section className={`mt-24 pt-16 border-t ${darkMode ? 'border-white/10' : 'border-gray-100'}`}>
        <div className="mb-12">
          <div className="inline-flex items-center gap-2 mb-4">
            <span className="w-6 h-[1px] bg-red-600"></span>
            <h4 className="text-red-600 text-[10px] font-black uppercase tracking-[0.4em]">Up Next</h4>
          </div>
          <h2 className={`text-3xl font-black tracking-tighter uppercase leading-none  ${darkMode ? 'text-white' : 'text-black'}`}>
            Related Stories
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-x-10 gap-y-16">
          {related.map((post) => (
            <article 
              key={post.$id} 
              onClick={() => {
                window.location.href = `/news/${post.slug}`;
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="group cursor-pointer flex flex-col"
            >
              <div className={`relative aspect-video overflow-hidden rounded-xl mb-6 border ${darkMode ? 'bg-white/5 border-white/5' : 'bg-gray-100 border-gray-100'}`}>
                <img 
                  src={post.image} 
                  className="w-full h-full object-cover transition-all duration-700 group-hover:scale-110" 
                  alt={post.title} 
                />
              </div>
              <h3 className={`text-lg font-bold leading-tight group-hover:text-red-600 transition-colors line-clamp-2 uppercase tracking-tight ${darkMode ? 'text-white' : 'text-black'}`}>
                {post.title}
              </h3>
            </article>
          ))}
        </div>
      </section>
    )}

    {/* BACK TO TOP */}
    <div className="flex flex-col items-center gap-4 py-10">
       <button 
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className={`w-12 h-12 rounded-full border flex items-center justify-center hover:bg-red-600 hover:text-white hover:border-red-600 transition-all ${darkMode ? 'border-white/10 text-white' : 'border-gray-200 text-black'}`}
       >
          ↑
       </button>
       <span className={`text-[10px] font-black uppercase tracking-[0.3em] ${darkMode ? 'text-zinc-600' : 'text-gray-400'}`}>
          Back to Top
       </span>
    </div>
  </div>
</main>

      {/* FOOTER */}
      <Footer />
    </div>
  );
}