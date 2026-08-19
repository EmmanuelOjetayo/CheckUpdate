import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, FilePlus, Newspaper, Image as ImageIcon, Megaphone,
  Send, Eye, EyeOff,Trash2, ExternalLink, RefreshCw, Menu, X, ChevronRight, BarChart3, CheckCircle
} from 'lucide-react';
import ReactQuill, { Quill } from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import { databases, storage } from '../App';
import { account } from '../App';

import { ID, Query } from 'appwrite';
import logo from "../assets/logo.jpg";
import LoadingAlone from '../assets/loadingAlone.png';
import Loadinglogo from '../assets/loading-logo.png'; 
import Swal from 'sweetalert2';

const DATABASE_ID = import.meta.env.VITE_APPWRITE_DATABASE_ID;
const COLLECTION_ID = import.meta.env.VITE_APPWRITE_NEWS;
const BUCKET_ID = import.meta.env.VITE_APPWRITE_IMAGES;
const BANNER_COLLECTION_ID = import.meta.env.VITE_APPWRITE_BANNERS;

// Slot 0 = Top, 1 = Middle, 2 = Bottom — mirrors arrangeBanners() in UserDashboard.jsx
const POSITION_LABELS = ['Top', 'Middle', 'Bottom'];
const MAX_BANNERS = 3;

export default function AdminDashboard() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [loginData, setLoginData] = useState({ email: '', password: '' });
const [showPassword, setShowPassword] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0); // For the progress bar
  const [posts, setPosts] = useState([]);
  const [editId, setEditId] = useState(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // ── Sponsored banner state ────────────────────────────────────────────────────
  const [banners, setBanners] = useState([]);
  const [bannerLoading, setBannerLoading] = useState(false);
  const [editBannerId, setEditBannerId] = useState(null);
  const [bannerForm, setBannerForm] = useState({
    title: '', clickUrl: '', ctaText: '', position: 0, expiresAt: '',
    imageFile: null, imageUrl: null, imageFileId: null, active: true
  });

  // 1. Registering the 'Marquee' for scrolling text
const Inline = Quill.import('blots/inline');
class MarqueeBlot extends Inline {}
MarqueeBlot.blotName = 'marquee';
MarqueeBlot.tagName = 'marquee';
Quill.register(MarqueeBlot);

// 2. Registering 'BorderBox' for highlighted news sections
class BorderBoxBlot extends Inline {}
BorderBoxBlot.blotName = 'borderbox';
BorderBoxBlot.tagName = 'div';
BorderBoxBlot.className = 'news-accent-box';
Quill.register(BorderBoxBlot);

// 3. Registering Custom Font Sizes (Huge for headlines)
const Size = Quill.import('formats/size');
Size.whitelist = ['small', 'large', 'huge', 'massive'];
Quill.register(Size, true);
const customColors = [
  "#e11d48", "#1e293b", "#2563eb", "#059669", "#d97706", "#7c3aed", 
  "#ffffff", "#f1f5f9", "#fff1f2", "#f0f9ff", "#f0fdf4", "#fffbeb"
];

const modules = {
  toolbar: {
    container: [
      [{ 'header': [1, 2, 3, 4, 5, 6, false] }],
      [{ 'font': [] }, { 'size': ['small', false, 'large', 'huge', 'massive'] }],
      
      ['bold', 'italic', 'underline', 'strike'], 
      [{ 'color': customColors }, { 'background': customColors }],
      
      [{ 'list': 'ordered'}, { 'list': 'bullet' }],
      [{ 'script': 'sub'}, { 'script': 'super' }],
      [{ 'indent': '-1'}, { 'indent': '+1' }],
      [{ 'align': [] }],
      
      ['blockquote', 'code-block'],
      ['link', 'image', 'video', 'formula'], // Formula added for science news
      
      // CUSTOM NEWS TOOLS
      ['marquee', 'borderbox'], 
      
      ['clean']
    ],
  },
  clipboard: { matchVisual: false }, // Prevents extra spacing when pasting
  history: { delay: 1000, maxStack: 500, userOnly: true } // Robust Undo/Redo
};
  
  const [formData, setFormData] = useState({
    title: '', slug: '', summary: '', content: '', applyLink: '',
    category: 'Politics', author: '', sponsored: false, imageFile: null, image: null
  });

  useEffect(() => { fetchPosts(); }, [activeTab]);

  const fetchPosts = async () => {
    try {
      const res = await databases.listDocuments(DATABASE_ID, COLLECTION_ID, [Query.orderDesc('$createdAt')]);
      setPosts(res.documents);
    } catch (err) { console.error(err); }
  };

  // Analytics Logic
const getStats = () => {
  const now = new Date();
  
  // Start of today (00:00:00)
  const startOfToday = new Date(now.setHours(0, 0, 0, 0));
  
  // Start of this month
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const postsToday = posts.filter(p => new Date(p.$createdAt) >= startOfToday).length;
  const postsThisMonth = posts.filter(p => new Date(p.$createdAt) >= startOfMonth).length;
  
  // Minimum of 5 logic: if less than 5, we can show a "Target" or just the count
  const dailyStatus = postsToday >= 5 ? "Goal Met" : `${5 - postsToday} more needed`;

  return { postsToday, postsThisMonth, dailyStatus };
};

const { postsToday, postsThisMonth, dailyStatus } = getStats();



  const generateSlug = (title) => title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');


const handleDelete = async (post) => {
  // 1. Premium Confirmation Modal
  const result = await Swal.fire({
    title: 'Delete Article?',
    text: `"${post.title}" will be permanently removed from CheckUpdate.`,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#C83232', // Our Brand Red
    cancelButtonColor: '#f3f4f6',
    confirmButtonText: 'Yes, delete it!',
    cancelButtonText: 'Cancel',
    customClass: {
      popup: 'rounded-[32px]',
      confirmButton: 'rounded-xl px-6 py-3 font-bold',
      cancelButton: 'rounded-xl px-6 py-3 font-bold text-gray-500'
    }
  });

  if (result.isConfirmed) {
    setLoading(true);
    setUploadProgress(40);

    try {
      // 2. Storage Cleanup (Extracting File ID)
      if (post.image) {
        try {
          const fileId = post.image.split('/files/')[1]?.split('/')[0];
          if (fileId) await storage.deleteFile(BUCKET_ID, fileId);
        } catch (e) { console.warn("Image already gone from storage"); }
      }

      setUploadProgress(80);

      // 3. Database Deletion
      await databases.deleteDocument(DATABASE_ID, COLLECTION_ID, post.$id);
      
      // 4. Update UI State immediately
      setPosts(prev => prev.filter(p => p.$id !== post.$id));
      
      setUploadProgress(100);

      // 5. Success Toast
      Swal.fire({
        icon: 'success',
        title: 'Deleted!',
        text: 'The story has been removed.',
        timer: 2000,
        showConfirmButton: false,
        customClass: { popup: 'rounded-[24px]' }
      });

    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Oops...',
        text: error.message,
        confirmButtonColor: '#C83232'
      });
    } finally {
      setLoading(false);
      setTimeout(() => setUploadProgress(0), 500);
    }
  }
};

  const handlePublish = async (e) => {
  e.preventDefault();
  if (loading) return;

  setLoading(true);
  setUploadProgress(20);

  try {
    let finalImageUrl = formData.image; 

    // 1. UPLOAD TO BUCKET
    if (formData.imageFile) {
      setUploadProgress(40);
      
      const fileUpload = await storage.createFile(
        BUCKET_ID, 
        ID.unique(), 
        formData.imageFile
      );
      
      setUploadProgress(70);

      // 2. GENERATE THE URL (Correct Method)
      // Note: getFileView returns an object with a .href property in newer SDKs
      // In some older versions, it returns the string directly.
      const result = storage.getFileView(BUCKET_ID, fileUpload.$id);
      
      // Safety check: if result is an object, get .href. If it's a string, use it.
      finalImageUrl = result?.href || result;

      // Final fallback if both fail
      if (!finalImageUrl) {
        finalImageUrl = `https://cloud.appwrite.io/v1/storage/buckets/${BUCKET_ID}/files/${fileUpload.$id}/view?project=${import.meta.env.VITE_APPWRITE_PROJECT_ID}`;
      }
      
      console.log("Verified Image URL:", finalImageUrl);
    }

    // 3. PREPARE PAYLOAD
    const payload = {
      title: formData.title,
      slug: formData.slug || generateSlug(formData.title),
      summary: formData.summary,
      content: formData.content,
      image: finalImageUrl || null, // No more 'undefined'
      category: formData.category,
      author: formData.author?.trim() || 'CheckUpdate Staff Writer',
      applyLink: formData.applyLink,
      sponsored: formData.sponsored,
      views: editId ? Number(formData.views) : 0
    };

    setUploadProgress(85);

    // 4. SYNC TO DATABASE
    if (editId) {
      await databases.updateDocument(DATABASE_ID, COLLECTION_ID, editId, payload);
    } else {
      await databases.createDocument(DATABASE_ID, COLLECTION_ID, ID.unique(), payload);
    }
    
    setUploadProgress(100);
    
    setTimeout(() => {
      setUploadProgress(0);
      resetForm();
      setActiveTab('posts');
      setLoading(false);
    }, 800);

  } catch (error) { 
      console.error("Critical Upload Error:", error);
      setUploadProgress(0);
      setLoading(false);
      alert("Sync Failed: " + error.message); 
  }
};

  const handleEdit = (post) => {
    setEditId(post.$id);
    setFormData({ ...post, imageFile: null, applyLink: post.applyLink || '', });
    setActiveTab('create');
    setIsMobileMenuOpen(false);
  };

  const resetForm = () => {
    setEditId(null);
    setFormData({ title: '', slug: '', summary: '', content: '', category: 'Politics', author: '', sponsored: false, imageFile: null, image: null });
  };

  // ═══════════════════════════════════════════════════════════════════════════
  // SPONSORED BANNER MANAGEMENT
  // Collection: BANNER_COLLECTION_ID (env: VITE_APPWRITE_BANNERS)
  // Fields: title, imageUrl, imageFileId, clickUrl, ctaText, position (0-2),
  //         active (bool), expiresAt (datetime | null)
  // Images live in the same BUCKET_ID as news cover images.
  // ═══════════════════════════════════════════════════════════════════════════

  useEffect(() => {
    if (activeTab === 'banners') fetchBanners();
  }, [activeTab]);

  const resetBannerForm = () => {
    setEditBannerId(null);
    setBannerForm({
      title: '', clickUrl: '', ctaText: '', position: 0, expiresAt: '',
      imageFile: null, imageUrl: null, imageFileId: null, active: true
    });
  };

  const toDatetimeLocalValue = (iso) => {
    if (!iso) return '';
    const d = new Date(iso);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const getBannerStatus = (banner) => {
    if (!banner.active) return { label: 'Inactive', color: 'gray' };
    if (!banner.expiresAt) return { label: 'Active · No expiry', color: 'green' };
    const diff = new Date(banner.expiresAt) - new Date();
    if (diff <= 0) return { label: 'Expired', color: 'red' };
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    if (days <= 1) {
      const hours = Math.max(1, Math.ceil(diff / (1000 * 60 * 60)));
      return { label: `Active · Expires in ${hours}h`, color: 'amber' };
    }
    return { label: `Active · Expires in ${days}d`, color: 'green' };
  };

  // Lazy "cron": every time the admin opens the Banners tab, any banner whose
  // expiresAt has passed gets flipped to active=false AND its image is
  // deleted from storage. This runs client-side on admin visits — for
  // guaranteed real-time deactivation regardless of admin logins, pair this
  // with an Appwrite Function on a scheduled trigger that runs the same logic.
  const deactivateExpiredBanners = async (docs) => {
    const now = new Date();
    const updated = [];
    for (const doc of docs) {
      if (doc.active && doc.expiresAt && new Date(doc.expiresAt) <= now) {
        try {
          if (doc.imageFileId) {
            try { await storage.deleteFile(BUCKET_ID, doc.imageFileId); }
            catch (e) { console.warn('Banner image already removed from storage'); }
          }
          await databases.updateDocument(DATABASE_ID, BANNER_COLLECTION_ID, doc.$id, {
            active: false, imageUrl: null, imageFileId: null
          });
          updated.push({ ...doc, active: false, imageUrl: null, imageFileId: null });
        } catch (e) {
          console.error('Failed to auto-deactivate banner', e);
          updated.push(doc);
        }
      } else {
        updated.push(doc);
      }
    }
    setBanners(updated);
  };

  const fetchBanners = async () => {
    try {
      const res = await databases.listDocuments(DATABASE_ID, BANNER_COLLECTION_ID, [Query.orderAsc('position')]);
      await deactivateExpiredBanners(res.documents);
    } catch (err) { console.error('Banner fetch error:', err); }
  };

  const handleBannerEdit = (banner) => {
    setEditBannerId(banner.$id);
    setBannerForm({
      title: banner.title || '',
      clickUrl: banner.clickUrl || '',
      ctaText: banner.ctaText || '',
      position: banner.position,
      expiresAt: toDatetimeLocalValue(banner.expiresAt),
      imageFile: null,
      imageUrl: banner.imageUrl || null,
      imageFileId: banner.imageFileId || null,
      active: banner.active,
    });
  };

  const handleBannerDelete = async (banner) => {
    const result = await Swal.fire({
      title: 'Remove Banner?',
      text: `"${banner.title || 'This banner'}" will be permanently removed and its slot freed up.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#C83232',
      cancelButtonColor: '#f3f4f6',
      confirmButtonText: 'Yes, remove it!',
      cancelButtonText: 'Cancel',
      customClass: {
        popup: 'rounded-[32px]',
        confirmButton: 'rounded-xl px-6 py-3 font-bold',
        cancelButton: 'rounded-xl px-6 py-3 font-bold text-gray-500'
      }
    });
    if (!result.isConfirmed) return;

    try {
      if (banner.imageFileId) {
        try { await storage.deleteFile(BUCKET_ID, banner.imageFileId); }
        catch (e) { console.warn('Banner image already gone from storage'); }
      }
      await databases.deleteDocument(DATABASE_ID, BANNER_COLLECTION_ID, banner.$id);
      setBanners(prev => prev.filter(b => b.$id !== banner.$id));
      Swal.fire({
        icon: 'success', title: 'Removed', timer: 1500, showConfirmButton: false,
        customClass: { popup: 'rounded-[24px]' }
      });
    } catch (err) {
      Swal.fire({ icon: 'error', title: 'Oops...', text: err.message, confirmButtonColor: '#C83232' });
    }
  };

  const handleBannerSubmit = async (e) => {
    e.preventDefault();
    if (bannerLoading) return;

    // Enforce max 3 banner slots total
    if (!editBannerId && banners.length >= MAX_BANNERS) {
      Swal.fire({
        icon: 'warning', title: 'Limit Reached',
        text: `Only ${MAX_BANNERS} sponsored banner slots are available. Delete an existing banner to add a new one.`,
        confirmButtonColor: '#C83232', customClass: { popup: 'rounded-[24px]' }
      });
      return;
    }

    // Enforce one active banner per position
    const positionTaken = banners.find(
      (b) => b.position === Number(bannerForm.position) && b.active && b.$id !== editBannerId
    );
    if (positionTaken) {
      Swal.fire({
        icon: 'warning', title: 'Slot Occupied',
        text: `The ${POSITION_LABELS[bannerForm.position]} slot is already used by "${positionTaken.title || 'another banner'}". Edit that banner or choose a different slot.`,
        confirmButtonColor: '#C83232', customClass: { popup: 'rounded-[24px]' }
      });
      return;
    }

    if (!bannerForm.imageFile && !bannerForm.imageUrl) {
      Swal.fire({
        icon: 'warning', title: 'Image Required', text: 'Please upload a banner image.',
        confirmButtonColor: '#C83232', customClass: { popup: 'rounded-[24px]' }
      });
      return;
    }

    setBannerLoading(true);
    try {
      let finalImageUrl = bannerForm.imageUrl;
      let finalImageFileId = bannerForm.imageFileId;

      if (bannerForm.imageFile) {
        // Replacing an existing image — clean up the old file first
        if (finalImageFileId) {
          try { await storage.deleteFile(BUCKET_ID, finalImageFileId); } catch (e) {}
        }
        const uploaded = await storage.createFile(BUCKET_ID, ID.unique(), bannerForm.imageFile);
        const result = storage.getFileView(BUCKET_ID, uploaded.$id);
        finalImageUrl = result?.href || result
          || `https://cloud.appwrite.io/v1/storage/buckets/${BUCKET_ID}/files/${uploaded.$id}/view?project=${import.meta.env.VITE_APPWRITE_PROJECT_ID}`;
        finalImageFileId = uploaded.$id;
      }

      const payload = {
        title: bannerForm.title,
        clickUrl: bannerForm.clickUrl,
        ctaText: bannerForm.ctaText,
        position: Number(bannerForm.position),
        expiresAt: bannerForm.expiresAt ? new Date(bannerForm.expiresAt).toISOString() : null,
        active: true,
        imageUrl: finalImageUrl,
        imageFileId: finalImageFileId,
      };

      if (editBannerId) {
        await databases.updateDocument(DATABASE_ID, BANNER_COLLECTION_ID, editBannerId, payload);
      } else {
        await databases.createDocument(DATABASE_ID, BANNER_COLLECTION_ID, ID.unique(), payload);
      }

      Swal.fire({
        icon: 'success', title: 'Saved', timer: 1500, showConfirmButton: false,
        customClass: { popup: 'rounded-[24px]' }
      });
      resetBannerForm();
      fetchBanners();
    } catch (err) {
      Swal.fire({ icon: 'error', title: 'Error', text: err.message, confirmButtonColor: '#C83232' });
    } finally {
      setBannerLoading(false);
    }
  };

  // QUILL MODULES (Ensures image handling is enabled)
  const quillModules = {
    toolbar: [
      [{ 'header': [1, 2, false] }],
      ['bold', 'italic', 'underline', 'strike'],
      [{ 'list': 'ordered'}, { 'list': 'bullet' }],
      ['link', 'image'], // Image button included
      ['clean']
    ],
  };

  useEffect(() => {
    checkUser();
  }, []);

  const checkUser = async () => {
    try {
      const session = await account.get();
      setUser(session);
    } catch (err) {
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  };

const handleLogin = async (e) => {
  e.preventDefault();
  setLoading(true);

  try {
    // 1. Clear any existing session first
    try {
      await account.deleteSession('current');
    } catch (err) {
      // Silence error: This just means there was no active session to delete
      console.log("No active session to clear.");
    }

    // 2. Create the new session
    await account.createEmailPasswordSession(loginData.email, loginData.password);
    
    // 3. Fetch user details and update state
    const session = await account.get();
    setUser(session);

    Swal.fire({
      icon: 'success',
      title: 'Access Granted',
      text: 'Welcome to CheckUpdate Admin',
      timer: 1500,
      showConfirmButton: false,
      customClass: { popup: 'rounded-[24px]' }
    });

  } catch (error) {
    console.error("Login Error:", error);
    Swal.fire({
      icon: 'error',
      title: 'Authentication Failed',
      text: error.message,
      confirmButtonColor: '#C83232',
      customClass: { popup: 'rounded-[24px]' }
    });
  } finally {
    setLoading(false);
  }
};

  const handleLogout = async () => {
    await account.deleteSession('current');
    setUser(null);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFAFA]">
        <img src={LoadingAlone} className="w-16 h-16 animate-pulse" alt="Loading" />
      </div>
    );
  }
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFAFA] p-6">
        <div className="w-full max-w-md bg-white rounded-[40px] shadow-xl shadow-red-100/50 p-10 border border-gray-100">
          <div className="text-center mb-8">
         <img 
              src={Loadinglogo} 
              alt="Logo" 
              className="h-12 w-auto mx-auto mb-8 object-contain" 
            />
            <h1 className="text-2xl font-black tracking-tighter uppercase text-gray-900">Admin Portal</h1>
            <p className="text-gray-400 text-sm font-medium">Please sign in to continue</p>
          </div>

<form onSubmit={handleLogin} className="space-y-4">
  <input 
    type="email" 
    placeholder="Email Address" 
    required
    className="w-full bg-gray-50 border border-gray-100 p-4 rounded-2xl outline-none focus:border-red-600 focus:ring-4 focus:ring-red-50 transition-all font-medium"
    onChange={(e) => setLoginData({...loginData, email: e.target.value})}
  />

  <div className="relative">
    <input 
      type={showPassword ? "text" : "password"} 
      placeholder="Password" 
      required
      className="w-full bg-gray-50 border border-gray-100 p-4 pr-12 rounded-2xl outline-none focus:border-red-600 focus:ring-4 focus:ring-red-50 transition-all font-medium"
      onChange={(e) => setLoginData({...loginData, password: e.target.value})}
    />
    <button
      type="button"
      onClick={() => setShowPassword(!showPassword)}
      className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
    >
      {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
    </button>
  </div>

  <button 
    disabled={loading}
    className="w-full bg-[#C83232] text-white py-4 rounded-2xl font-black uppercase tracking-widest text-xs active:scale-95 transition-all disabled:opacity-50"
  >
    {loading ? 'Authenticating...' : 'Sign In'}
  </button>
</form>
        </div>
      </div>
    );
  }


  const NavLinks = () => (
    <nav className="flex-1 px-4 space-y-1.5 mt-8">
      {[
        { id: 'dashboard', icon: <LayoutDashboard size={18}/>, label: 'Overview' },
        { id: 'create', icon: <FilePlus size={18}/>, label: 'Write News' },
        { id: 'posts', icon: <Newspaper size={18}/>, label: 'Archive' },
        { id: 'banners', icon: <Megaphone size={18}/>, label: 'Ad Banners' }
      ].map((item) => (
        <button 
          key={item.id}
          onClick={() => { if(item.id === 'create') resetForm(); if(item.id === 'banners') resetBannerForm(); setActiveTab(item.id); setIsMobileMenuOpen(false)}} 
          className={`w-full flex items-center justify-between px-5 py-3.5 rounded-xl font-bold transition-all text-sm ${activeTab === item.id ? 'bg-[#FEECEC] text-[#C83232]' : 'text-gray-500 hover:bg-gray-50'}`}
        >
          <div className="flex items-center gap-3">{item.icon} {item.label}</div>
          {activeTab === item.id && <ChevronRight size={14} />}
        </button>
      ))}
    </nav>
  );

  

  return (
    <div className="flex min-h-screen bg-[#FAFAFA] text-gray-900 selection:bg-red-100 font-sans">
      
      {/* TOP PROGRESS BAR */}
      {uploadProgress > 0 && (
        <div className="fixed top-0 left-0 right-0 h-1.5 z-[100] bg-gray-100">
           <div 
             className="h-full bg-[#C83232] transition-all duration-300 ease-out shadow-[0_0_10px_rgba(200,50,50,0.5)]" 
             style={{ width: `${uploadProgress}%` }}
           />
        </div>
      )}

      {/* SIDEBAR (Desktop) */}
      <aside className="w-64 bg-white border-r border-gray-100 hidden lg:flex flex-col sticky h-screen top-0">
        <div className="p-8 flex items-center gap-3">
          <img src={logo} alt="Logo" className="w-9 h-9 rounded-xl object-cover shadow-sm" />
          <span className="font-black text-xl tracking-tighter uppercase text-[#C83232]">ADMIN</span>
        </div>
        <NavLinks />
      </aside>

      {/* MOBILE HEADER */}
      <div className="lg:hidden fixed top-0 left-0 right-0 bg-white/90 backdrop-blur-md border-b border-gray-100 p-4 z-50 flex justify-between items-center">
        <img src={Loadinglogo} alt="Logo" className="h-8 w-auto rounded" />
        <button onClick={() => setIsMobileMenuOpen(true)} className="p-2.5 bg-gray-50 rounded-xl active:scale-95 transition-transform">
          <Menu size={20} />
        </button>
      </div>

      {/* MOBILE DRAWER */}
      {isMobileMenuOpen && (
        <>
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[60] animate-in fade-in duration-300" onClick={() => setIsMobileMenuOpen(false)} />
          <div className="fixed top-0 left-0 h-full w-72 bg-white z-[70] shadow-2xl animate-in slide-in-from-left duration-500 p-6 flex flex-col">
            <div className="flex items-center justify-between mb-10">
              <img src={Loadinglogo} alt="Logo" className="h-9 rounded-lg" />
              <button onClick={() => setIsMobileMenuOpen(false)} className="p-2 hover:bg-gray-100 rounded-full"><X size={24}/></button>
            </div>
            <NavLinks />
            <div className="mt-auto p-4 bg-gray-50 rounded-2xl flex items-center gap-3" onClick={handleLogout}>
               <div className="w-10 h-10 rounded-full bg-red-600 flex items-center justify-center text-white font-black">CU</div>
               <p className="text-xs font-bold text-gray-500">Logout</p>
            </div>
          </div>
        </>
      )}

      <main className="flex-1 w-full max-w-[100vw] p-5 md:p-12 mt-16 lg:mt-0">
        
        {/* DASHBOARD STATS */}
        {activeTab === 'dashboard' && (
          <div className="max-w-5xl mx-auto space-y-10 animate-in fade-in duration-700">
           <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
       <div>
          {/* PERSONALIZED GREETING */}
          <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-[#C83232] mb-1">
             <span className="w-6 h-[2px] bg-[#C83232]"></span>
             Verified Editor
          </div>
          <h1 className="text-3xl md:text-5xl font-black tracking-tight text-gray-900">
            Welcome, <span className="text-[#C83232]">{user?.name || 'Admin'}</span>
          </h1>
          <p className="text-gray-400 font-medium">Real-time performance of your news hub.</p>
       </div>
       <button onClick={fetchPosts} className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-[#C83232] bg-red-50 px-5 py-2.5 rounded-full hover:bg-red-100 transition-colors">
          <RefreshCw size={14} /> Refresh Data
       </button>
       <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
  {/* DAILY STAT (Min 5 Goal) */}
  <div className="bg-white p-6 rounded-[30px] border border-gray-100 shadow-sm relative overflow-hidden">
    <div className="flex justify-between items-start relative z-10">
      <div>
        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Today's Volume</p>
        <h2 className="text-4xl font-black">{postsToday}</h2>
      </div>
      <span className={`text-[8px] font-black px-2 py-1 rounded-md uppercase ${postsToday >= 5 ? 'bg-green-100 text-green-600' : 'bg-amber-100 text-amber-600'}`}>
        {dailyStatus}
      </span>
    </div>
    <div className="mt-4 h-1 w-full bg-gray-50 rounded-full overflow-hidden">
      <div 
        className="h-full bg-[#C83232] transition-all duration-500" 
        style={{ width: `${Math.min((postsToday / 5) * 100, 100)}%` }}
      />
    </div>
  </div>

  {/* MONTHLY STAT */}
  <div className="bg-white p-6 rounded-[30px] border border-gray-100 shadow-sm">
    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Monthly Output</p>
    <h2 className="text-4xl font-black">{postsThisMonth}</h2>
    <p className="text-[10px] text-gray-400 font-bold mt-2 uppercase italic">Since {new Date().toLocaleString('default', { month: 'long' })} 1st</p>
  </div>

</div>
    </header>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="bg-white p-8 rounded-[35px] border border-gray-100 shadow-sm relative overflow-hidden group">
                <Newspaper className="absolute -right-4 -bottom-4 text-gray-50 w-32 h-32 rotate-12" />
                <p className="text-[11px] font-bold text-gray-400 uppercase tracking-[0.2em] mb-2">Live Articles</p>
                <h2 className="text-5xl font-black relative z-10">{posts.length}</h2>
              </div>
              <div className="bg-[#C83232] p-8 rounded-[35px] text-white shadow-xl shadow-red-100 relative overflow-hidden">
                <BarChart3 className="absolute -right-4 -bottom-4 text-white/10 w-32 h-32" />
                <p className="text-[11px] font-bold text-white/60 uppercase tracking-[0.2em] mb-2">Total Impressions</p>
                <h2 className="text-5xl font-black relative z-10">{posts.reduce((a,b) => a + (b.views || 0), 0).toLocaleString()}</h2>
              </div>
            </div>
          </div>
        )}

        {/* CREATE/EDIT FORM */}
        {activeTab === 'create' && (
           <div className="max-w-3xl mx-auto animate-in zoom-in-95 duration-500 pb-20">
             <form onSubmit={handlePublish} className="space-y-8">
                <div className="flex items-center gap-4">
                   <div className="h-px flex-1 bg-gray-100"></div>
                   <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{editId ? 'Editing Article' : 'Drafting Mode'}</span>
                   <div className="h-px flex-1 bg-gray-100"></div>
                </div>

                <input required value={formData.title} onChange={(e)=>setFormData({...formData, title: e.target.value})} placeholder="Write your headline..." className="text-3xl md:text-6xl font-black w-full bg-transparent outline-none tracking-tighter placeholder:text-gray-400" />
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
  {/* AUTHOR INPUT */}
  <input 
    value={formData.author} 
    onChange={(e) => setFormData({...formData, author: e.target.value})} 
    className="bg-white border border-gray-100 p-4.5 rounded-2xl outline-none focus:border-red-600 focus:ring-4 focus:ring-red-50 transition-all font-medium" 
    placeholder="Author Name" 
  />

  {/* PROFESSIONAL CATEGORY SELECT */}
  <div className="relative">
<select 
  value={formData.category} 
  onChange={(e) => setFormData({...formData, category: e.target.value})} 
  className="w-full bg-white border border-gray-100 p-4.5 rounded-2xl font-bold text-gray-600 outline-none focus:border-red-600 focus:ring-4 focus:ring-red-50 transition-all appearance-none cursor-pointer"
>
  <option value="" disabled>Select Category</option>
  <option value="BreakingNews">Breaking News — Latest</option>
  <option value="Politics">Politics — National & Int'l</option>
  <option value="Business">Business — Startups & Economy</option>
  <option value="Tech">Tech — Innovations</option>
  <option value="Lifestyle">Lifestyle — Travel & Health</option>
  <option value="Entertainment">Entertainment — Music & Movies</option>
  <option value="Opportunities">Opportunities — Grants & More</option>
  <option value="Jobs">Jobs — Vacancies</option>
  <option value="Society">Society — Community & People</option>
  <option value="Scholarship">Scholarships — Education</option>
</select>
    
    {/* Custom Dropdown Arrow */}
    <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2 4L6 8L10 4"/>
      </svg>
    </div>
  </div>
                </div>

                {/* COVER IMAGE UPLOAD */}
                <div className="group border-2 border-dashed border-gray-200 rounded-[40px] p-12 text-center relative hover:border-red-300 hover:bg-red-50/20 transition-all cursor-pointer">
                   {(formData.imageFile || formData.image) ? (
                     <div className="relative group">
                       <img 
                          src={formData.imageFile ? URL.createObjectURL(formData.imageFile) : formData.image} 
                          className="h-56 mx-auto rounded-[30px] object-cover shadow-lg" 
                          alt="Cover"
                       />
                       <div className="absolute inset-0 bg-black/20 rounded-[30px] opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <p className="text-white font-bold text-sm bg-black/50 px-4 py-2 rounded-full">Change Cover</p>
                       </div>
                     </div>
                   ) : (
                     <div className="py-4">
                        <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:bg-white group-hover:shadow-md transition-all">
                           <ImageIcon size={28} className="text-gray-300" />
                        </div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Main Story Image (Recommended 16:9)</p>
                     </div>
                   )}
                   <input type="file" onChange={(e)=>setFormData({...formData, imageFile: e.target.files[0]})} className="absolute inset-0 opacity-0 cursor-pointer" />
                </div>

                {/* RICH TEXT EDITOR */}
                <div className="bg-white rounded-[35px] border border-gray-100 shadow-sm overflow-hidden min-h-[500px]">
                   <ReactQuill 
                     theme="snow" 
                     value={formData.content} 
                     onChange={(v)=>setFormData({...formData, content: v})} 
                     modules={quillModules}
                     className="h-[400px] text-lg" 
                     placeholder="Unfold the story here..."
                   />
                </div>
                {/* EXTERNAL APPLY LINK */}
<div className="space-y-2">
  <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-2">Optional: "Apply Link"</label>
  <input 
    value={formData.applyLink|| ''} 
    onChange={(e) => setFormData({...formData, applyLink: e.target.value})} 
    className="w-full bg-white border border-gray-100 p-4.5 rounded-2xl outline-none focus:border-red-600 focus:ring-4 focus:ring-red-50 transition-all font-medium" 
    placeholder="https://example.com/apply" 
  />
</div>

                <button 
                  disabled={loading} 
                  className="w-full bg-[#C83232] text-white py-6 rounded-[28px] font-black uppercase tracking-[0.3em] text-[11px] flex items-center justify-center gap-3 shadow-2xl shadow-red-200 active:scale-[0.98] transition-all disabled:opacity-50"
                >
                  {loading ? <RefreshCw className="animate-spin" size={18}/> : <CheckCircle size={18}/>} 
                  {editId ? 'Apply Updates' : 'Publish Article'}
                </button>
             </form>
           </div>
        )}

        {/* LIBRARY / ARCHIVE */}
       {activeTab === 'posts' && (
  <div className="max-w-5xl mx-auto space-y-6 animate-in slide-in-from-right-4 duration-500 px-4 md:px-0">
    <div className="flex justify-between items-end">
      <h2 className="text-2xl font-black tracking-tight uppercase italic">Story Archive</h2>
      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest hidden sm:block">
        {posts.length} Articles Total
      </p>
    </div>

    {/* CONTAINER: White background card */}
    <div className="bg-white rounded-[2.5rem] md:rounded-[35px] border border-gray-100 overflow-hidden shadow-sm">
      
      {/* 1. MOBILE VIEW: Stacked Cards (Hidden on MD+) */}
      <div className="md:hidden divide-y divide-gray-50">
        {posts.map(post => (
          <div 
            key={post.$id} 
            className="p-6 active:bg-gray-50 transition-colors"
          >
            <div className="flex gap-4 items-start mb-4" onClick={() => window.location.href = `/news/${post.slug}`}>
              {post.image ? (
                <img src={post.image} className="w-16 h-16 rounded-2xl object-cover" alt="" />
              ) : (
                <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center text-gray-200 border border-gray-100"><ImageIcon size={20}/></div>
              )}
              <div className="flex-1">
                <span className="text-[8px] font-black bg-red-50 text-red-600 px-2 py-0.5 rounded uppercase tracking-wider">
                  {post.category}
                </span>
                <p className="font-bold text-gray-900 mt-1 line-clamp-2 leading-tight uppercase text-sm">{post.title}</p>
                <p className="text-[10px] text-gray-400 mt-1 font-medium">{post.views || 0} Views • {new Date(post.$createdAt).toDateString()}</p>
              </div>
            </div>
            
            {/* Mobile Actions: Large touch targets */}
            <div className="grid grid-cols-3 gap-2 mt-4">
              <button onClick={() => window.location.href = `/news/${post.slug}`} className="flex justify-center items-center py-2.5 bg-green-50 text-green-600 rounded-xl"><ExternalLink size={16}/></button>
              <button onClick={() => handleEdit(post)} className="flex justify-center items-center py-2.5 bg-blue-50 text-blue-600 rounded-xl"><RefreshCw size={16}/></button>
              <button onClick={() => handleDelete(post)} className="flex justify-center items-center py-2.5 bg-red-50 text-red-600 rounded-xl"><Trash2 size={16}/></button>
            </div>
          </div>
        ))}
      </div>

      {/* 2. DESKTOP VIEW: Full Table (Hidden on SM) */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-gray-50/80">
            <tr className="text-[9px] font-black text-gray-400 uppercase tracking-widest">
              <th className="p-7">Article Content</th>
              <th className="p-7 text-center">Engagement</th>
              <th className="p-7 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {posts.map(post => (
              <tr key={post.$id} className="group hover:bg-gray-50/40 transition-colors cursor-pointer">
                {/* Clicking the content column redirects */}
                <td className="p-7" onClick={() => window.location.href = `/news/${post.slug}`}>
                  <div className="flex items-center gap-5">
                    <div className="relative">
                      {post.image ? (
                        <img src={post.image} className="w-14 h-14 rounded-2xl object-cover shadow-sm ring-4 ring-white group-hover:ring-gray-100 transition-all" alt="Thumb" />
                      ) : (
                        <div className="w-14 h-14 bg-gray-50 rounded-2xl flex items-center justify-center text-gray-200 border border-gray-100"><ImageIcon size={20}/></div>
                      )}
                    </div>
                    <div>
                       <p className="font-bold text-gray-900 group-hover:text-red-600 transition-colors line-clamp-1 uppercase text-sm tracking-tight">{post.title}</p>
                       <div className="flex items-center gap-2 mt-1.5">
                          <span className="text-[8px] font-black bg-gray-100 px-2.5 py-1 rounded-md text-gray-400 uppercase tracking-tighter group-hover:bg-red-50 group-hover:text-red-600 transition-colors">{post.category}</span>
                          <span className="text-[8px] font-bold text-gray-300 uppercase">{new Date(post.$createdAt).toLocaleDateString()}</span>
                       </div>
                    </div>
                  </div>
                </td>
                <td className="p-7 text-center">
                   <div className="flex flex-col items-center">
                      <span className="text-lg font-black tracking-tighter">{post.views || 0}</span>
                      <span className="text-[8px] font-bold text-gray-400 uppercase tracking-widest">Analytics</span>
                   </div>
                </td>
                <td className="p-7 text-right">
                   <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-all translate-x-2 group-hover:translate-x-0">
                      <a href={`/news/${post.slug}`} className="p-2.5 bg-green-50 text-green-600 rounded-xl hover:bg-green-600 hover:text-white transition-all"><ExternalLink size={16}/></a>
                      <button onClick={()=>handleEdit(post)} className="p-2.5 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-600 hover:text-white transition-all"><RefreshCw size={16}/></button>
                      <button onClick={()=>handleDelete(post)} className="p-2.5 bg-red-50 text-red-600 rounded-xl hover:bg-red-600 hover:text-white transition-all"><Trash2 size={16}/></button>
                   </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  </div>
)}

        {/* ═══════════════════════════════════════════════════════════════
            AD BANNERS — sponsored slot management (max 3, one per position)
        ═══════════════════════════════════════════════════════════════ */}
        {activeTab === 'banners' && (
          <div className="max-w-5xl mx-auto space-y-10 animate-in fade-in duration-500 pb-20">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-black tracking-tight uppercase italic">Sponsored Banners</h2>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-1">
                  {banners.length}/{MAX_BANNERS} Slots Used · Auto-checked for expiry on load
                </p>
              </div>
            </div>

            {/* FORM */}
            <form onSubmit={handleBannerSubmit} className="bg-white rounded-[35px] border border-gray-100 shadow-sm p-6 md:p-8 space-y-6">
              <div className="flex items-center gap-4">
                <div className="h-px flex-1 bg-gray-100"></div>
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                  {editBannerId ? 'Editing Banner' : 'New Banner'}
                </span>
                <div className="h-px flex-1 bg-gray-100"></div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <input
                  value={bannerForm.title}
                  onChange={(e) => setBannerForm({ ...bannerForm, title: e.target.value })}
                  placeholder="Internal label (e.g. GTBank Q3 Promo)"
                  className="bg-gray-50 border border-gray-100 p-4 rounded-2xl outline-none focus:border-red-600 focus:ring-4 focus:ring-red-50 transition-all font-medium"
                />
                <input
                  required
                  type="url"
                  value={bannerForm.clickUrl}
                  onChange={(e) => setBannerForm({ ...bannerForm, clickUrl: e.target.value })}
                  placeholder="https://advertiser-website.com"
                  className="bg-gray-50 border border-gray-100 p-4 rounded-2xl outline-none focus:border-red-600 focus:ring-4 focus:ring-red-50 transition-all font-medium"
                />
                <input
                  value={bannerForm.ctaText}
                  onChange={(e) => setBannerForm({ ...bannerForm, ctaText: e.target.value })}
                  placeholder='Call to action (e.g. "Apply Now", "Visit Website")'
                  className="bg-gray-50 border border-gray-100 p-4 rounded-2xl outline-none focus:border-red-600 focus:ring-4 focus:ring-red-50 transition-all font-medium"
                />
                <div>
                  <input
                    type="datetime-local"
                    value={bannerForm.expiresAt}
                    onChange={(e) => setBannerForm({ ...bannerForm, expiresAt: e.target.value })}
                    className="w-full bg-gray-50 border border-gray-100 p-4 rounded-2xl outline-none focus:border-red-600 focus:ring-4 focus:ring-red-50 transition-all font-medium"
                  />
                  <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mt-1.5 ml-2">Leave blank for no expiry</p>
                </div>
              </div>

              {/* POSITION PICKER */}
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-2 mb-2 block">
                  Slot Position
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {POSITION_LABELS.map((label, idx) => {
                    const takenBy = banners.find(b => b.position === idx && b.active && b.$id !== editBannerId);
                    const disabled = !!takenBy;
                    const selected = Number(bannerForm.position) === idx;
                    return (
                      <button
                        type="button"
                        key={idx}
                        disabled={disabled}
                        onClick={() => setBannerForm({ ...bannerForm, position: idx })}
                        className={`p-4 rounded-2xl border-2 text-left transition-all ${
                          selected
                            ? 'border-red-600 bg-red-50'
                            : disabled
                              ? 'border-gray-100 bg-gray-50 opacity-50 cursor-not-allowed'
                              : 'border-gray-100 hover:border-red-200'
                        }`}
                      >
                        <p className="text-xs font-black uppercase">{label}</p>
                        <p className="text-[9px] font-bold text-gray-400 mt-1 uppercase tracking-wider">
                          {disabled ? `Taken · ${takenBy.title || 'Untitled'}` : 'Available'}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* IMAGE UPLOAD */}
              <div className="group border-2 border-dashed border-gray-200 rounded-[32px] p-8 text-center relative hover:border-red-300 hover:bg-red-50/20 transition-all cursor-pointer">
                {(bannerForm.imageFile || bannerForm.imageUrl) ? (
                  <img
                    src={bannerForm.imageFile ? URL.createObjectURL(bannerForm.imageFile) : bannerForm.imageUrl}
                    className="h-32 mx-auto rounded-2xl object-cover shadow-lg"
                    alt="Banner preview"
                  />
                ) : (
                  <div className="py-4">
                    <ImageIcon size={24} className="text-gray-300 mx-auto mb-2" />
                    <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Banner Image (Recommended 1200×300)</p>
                  </div>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setBannerForm({ ...bannerForm, imageFile: e.target.files[0] })}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={bannerLoading}
                  className="flex-1 bg-[#C83232] text-white py-4 rounded-2xl font-black uppercase tracking-[0.2em] text-[11px] flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-50"
                >
                  {bannerLoading ? <RefreshCw className="animate-spin" size={16}/> : <CheckCircle size={16}/>}
                  {editBannerId ? 'Update Banner' : 'Publish Banner'}
                </button>
                {editBannerId && (
                  <button
                    type="button"
                    onClick={resetBannerForm}
                    className="px-6 py-4 rounded-2xl font-black uppercase tracking-[0.2em] text-[11px] bg-gray-100 text-gray-500"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            {/* LIST */}
            <div className="space-y-4">
              {banners.length === 0 && (
                <p className="text-center text-sm text-gray-400 font-medium py-10">No sponsored banners yet.</p>
              )}
              {banners.map((banner) => {
                const status = getBannerStatus(banner);
                return (
                  <div key={banner.$id} className="bg-white rounded-[28px] border border-gray-100 shadow-sm p-5 flex flex-col sm:flex-row gap-4 items-center">
                    {banner.imageUrl ? (
                      <img src={banner.imageUrl} className="w-full sm:w-40 h-24 rounded-2xl object-cover" alt="" />
                    ) : (
                      <div className="w-full sm:w-40 h-24 rounded-2xl bg-gray-50 flex items-center justify-center text-gray-200">
                        <ImageIcon size={24}/>
                      </div>
                    )}
                    <div className="flex-1 w-full">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[9px] font-black bg-gray-100 px-2.5 py-1 rounded-md uppercase tracking-wider text-gray-500">
                          {POSITION_LABELS[banner.position] ?? 'Unassigned'} Slot
                        </span>
                        <span className={`text-[9px] font-black px-2.5 py-1 rounded-md uppercase tracking-wider ${
                          status.color === 'green' ? 'bg-green-100 text-green-600'
                            : status.color === 'red' ? 'bg-red-100 text-red-600'
                            : status.color === 'amber' ? 'bg-amber-100 text-amber-600'
                            : 'bg-gray-100 text-gray-500'
                        }`}>
                          {status.label}
                        </span>
                      </div>
                      <p className="font-bold text-gray-900 mt-2">{banner.title || 'Untitled Banner'}</p>
                      <a href={banner.clickUrl} target="_blank" rel="noopener noreferrer" className="text-[11px] text-blue-500 font-medium break-all hover:underline">
                        {banner.clickUrl}
                      </a>
                    </div>
                    <div className="flex gap-2 self-start sm:self-center">
                      <button onClick={() => handleBannerEdit(banner)} className="p-2.5 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-600 hover:text-white transition-all"><RefreshCw size={16}/></button>
                      <button onClick={() => handleBannerDelete(banner)} className="p-2.5 bg-red-50 text-red-600 rounded-xl hover:bg-red-600 hover:text-white transition-all"><Trash2 size={16}/></button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}