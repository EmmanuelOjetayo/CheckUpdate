import { useEffect, useState } from 'react';
import { Navigate, BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import UserDashboard from './components/userDashboard';
import Login from './components/login';
import AdminDashboard from './components/adminDashboard';
import ArticleView from './components/articleView';
import AboutUs from './components/footerFile/about_us';
import TermsAndConditions from './components/footerFile/terms_condition';
import EditorialPolicy from './components/footerFile/editorialPolicy';
import PrivacyPolicy from './components/footerFile/privacyPolicy';
import { Client, Databases, Storage, Account } from 'appwrite';
import Loadinglogo from './assets/loadingAlone.png'; // Ensure path is correct

// Appwrite Configuration
const client = new Client()
    .setEndpoint('https://cloud.appwrite.io/v1') 
    .setProject('69c1322b001b5fabbbdf'); 

export const account = new Account(client);
export const databases = new Databases(client);
export const storage = new Storage(client);
export { client };

function App() {
  
  // SECURE PROTECTED ROUTE COMPONENT
  const ProtectedRoute = ({ children }) => {
    const [isAdmin, setIsAdmin] = useState(null);

    useEffect(() => {
      const checkSession = async () => {
        try {
          await account.get(); // Verifies active session
          setIsAdmin(true);
        } catch (error) {
          setIsAdmin(false);
        }
      };
      checkSession();
    }, []);

if (isAdmin === null) return (
  <div className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-[#FDFDFD] dark:bg-zinc-950">
    <div className="relative">
      {/* Animated Logo */}
      <img 
        src={Loadinglogo} 
        className="h-20 w-auto animate-pulse rounded-2xl" 
        alt="Loading..." 
      />
      
      {/* Progress Line Container */}
      <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 w-12 h-[2px] bg-gray-100 dark:bg-zinc-800 overflow-hidden">
        {/* The Sliding Bar using the v4 custom animation */}
        <div className="h-full bg-red-600 w-1/2 animate-loading-bar" />
      </div>
    </div>
  </div>
);
    
    return isAdmin ? children : <Navigate to="/login" />;
  };

  return (
    <Router>
      <div className="min-h-screen bg-white dark:bg-zinc-950 transition-colors">
        <Routes>
          {/* Public News Hub */}
          <Route path="/" element={<UserDashboard />} />
          <Route path="/news/:slug" element={<ArticleView />} />
          <Route path="/about-us" element={<AboutUs />} />
          <Route path="/terms-conditions" element={<TermsAndConditions />} />
          <Route path="/editorial-policy" element={<EditorialPolicy />} />
          <Route path="/privacy-policy" element={<PrivacyPolicy />} />
          
          {/* Staff Login Page */}
          <Route path="/login" element={<Login />} />

          {/* Secure Admin Newsroom */}
          <Route 
            path="/admin" 
            element={
                <AdminDashboard />
            } 
          />

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;