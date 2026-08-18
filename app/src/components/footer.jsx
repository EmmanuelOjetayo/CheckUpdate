import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { FaXTwitter, FaLinkedin, FaInstagram, FaTiktok } from "react-icons/fa6";
import { Sun, Moon } from "lucide-react";
import Loadinglogo from "../assets/loading-logo.png"; // adjusted to actual asset filename

const CheckUpdateFooter = () => {
  const [darkMode, setDarkMode] = useState(() => {
    const stored = localStorage.getItem('theme');
    if (stored) return stored === 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);
  return (
    /* ── FOOTER ── */
    <footer className="bg-[#0a0a0a] pt-8 pb-6 border-zinc-900/50">
      {/* ── SOCIAL ROW (top) ── */}
      <div className="max-w-[1400px] mx-auto px-6 flex justify-center sm:justify-start gap-4 pb-8">
        {[
          { name: "X", url: "https://x.com/CheckUpdateng", Icon: FaXTwitter },
          { name: "LinkedIn", url: "https://www.linkedin.com/company/checkupdate-ng", Icon: FaLinkedin },
          { name: "Instagram", url: "https://www.instagram.com/checkupdate.ng/", Icon: FaInstagram },
          { name: "TikTok", url: "https://vm.tiktok.com/ZS9Rw2rgGxfao-XsvwN/", Icon: FaTiktok },
        ].map(({ name, url, Icon }) => (
          <a
            key={name}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={name}
            className="w-9 h-9 rounded-full border border-[#ba0014] flex items-center justify-center text-white hover:bg-[#ba0014] transition-colors"
          >
            <Icon size={16} />
          </a>
        ))}
      </div>

      <div className="max-w-[1400px] mx-auto px-6">
        {/* ── LOGO ── */}
        <div className="pb-8">
          <Link to="/">
            <img src={Loadinglogo} alt="CheckUpdate" className="h-8 w-auto cursor-pointer" />
          </Link>
        </div>

        {/* ── LINK COLUMNS ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-8 gap-y-8">
          {/* Categories - Split into 2 columns on desktop */}
          <div className="sm:col-span-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
              <div>
                <h4 className="text-[9px] font-black uppercase tracking-[0.15em] text-zinc-500 mb-3">
                  Categories
                </h4>
                <ul className="space-y-1">
                  <li><Link to="/" className="text-[11px] font-bold text-white hover:text-red-500 transition-colors">All</Link></li>
                  <li><Link to="/" className="text-[11px] font-bold text-white hover:text-red-500 transition-colors">Breaking News</Link></li>
                  <li><Link to="/" className="text-[11px] font-bold text-white hover:text-red-500 transition-colors">Politics</Link></li>
                  <li><Link to="/" className="text-[11px] font-bold text-white hover:text-red-500 transition-colors">Business</Link></li>
                  <li><Link to="/" className="text-[11px] font-bold text-white hover:text-red-500 transition-colors">Tech</Link></li>
                  <li><Link to="/" className="text-[11px] font-bold text-white hover:text-red-500 transition-colors">Lifestyle</Link></li>
                </ul>
              </div>
              <div>
                <ul className="space-y-1">
                  <li><Link to="/" className="text-[11px] font-bold text-white hover:text-red-500 transition-colors">Entertainment</Link></li>
                  <li><Link to="/" className="text-[11px] font-bold text-white hover:text-red-500 transition-colors">Opportunities</Link></li>
                  <li><Link to="/" className="text-[11px] font-bold text-white hover:text-red-500 transition-colors">Jobs</Link></li>
                  <li><Link to="/" className="text-[11px] font-bold text-white hover:text-red-500 transition-colors">Society</Link></li>
                  <li><Link to="/" className="text-[11px] font-bold text-white hover:text-red-500 transition-colors">Scholarships</Link></li>
                </ul>
              </div>
            </div>
          </div>

          {/* Company */}
          <div className="space-y-2">
            <h4 className="text-[9px] font-black uppercase tracking-[0.15em] text-zinc-500">
              Company
            </h4>
            <ul className="space-y-1">
              <li><Link to="/about-us" className="text-[11px] font-bold text-white hover:text-red-500 transition-colors">About us</Link></li>
              <li><Link to="/" className="text-[11px] font-bold text-white hover:text-red-500 transition-colors">Advertise with us</Link></li>
              <li><Link to="/" className="text-[11px] font-bold text-white hover:text-red-500 transition-colors">Careers</Link></li>
            </ul>
          </div>

          {/* Legal */}
          <div className="space-y-2">
            <h4 className="text-[9px] font-black uppercase tracking-[0.15em] text-zinc-500">
              Legal
            </h4>
            <ul className="space-y-1">
              <li><Link to="/terms-conditions" className="text-[11px] font-bold text-white hover:text-red-500 transition-colors">Terms & Conditions</Link></li>
              <li><Link to="/editorial-policy" className="text-[11px] font-bold text-white hover:text-red-500 transition-colors">Editorial Policy</Link></li>
              <li><Link to="/privacy-policy" className="text-[11px] font-bold text-white hover:text-red-500 transition-colors">Privacy Policy</Link></li>
            </ul>
          </div>
        </div>

        {/* ── BOTTOM ROW ── */}
        <div className="flex items-center justify-between pt-8 mt-8 border-t border-zinc-900/50">
          <p className="text-[11px] font-bold text-zinc-500">
            © {new Date().getFullYear()} CheckUpdate. All rights reserved.
          </p>
          <button
            onClick={() => setDarkMode(!darkMode)}
            aria-label="Toggle dark mode"
            className="p-2 text-red-600 hover:scale-110 transition-transform"
          >
            {darkMode ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>
      </div>
    </footer>
  );
};

export default CheckUpdateFooter;