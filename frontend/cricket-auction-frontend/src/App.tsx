import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Layout from './components/layout/Layout';
import Dashboard from './components/dashboard/Dashboard';
import AuctionList from './components/auction/AuctionList';
import AuctionForm from './components/auction/AuctionForm';
import AuctionDetail from './components/auction/AuctionDetail';
import BiddingDashboard from './components/auction/BiddingDashboard';
import DeveloperPage from './components/layout/DeveloperPage';
import Sidebar from './components/layout/Sidebar';
import SidebarOnlyLayout from './components/layout/SidebarOnly';


function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            background: '#1e293b',
            color: '#fff',
            borderRadius: '12px',
          },
          success: {
            iconTheme: {
              primary: '#10b981',
              secondary: '#fff',
            },
          },
          error: {
            iconTheme: {
              primary: '#ef4444',
              secondary: '#fff',
            },
          },
        }}
      />
      <Routes>
        {/* Bidding Dashboard - Full Screen */}
        <Route path="/auctions/:id/bid" element={<BiddingDashboard />} />

        {/* Main Layout Routes */}
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/auctions" element={<AuctionList />} />
          <Route path="/auctions/new" element={<AuctionForm />} />
          <Route path="/auctions/:id" element={<AuctionDetail />} />
          <Route path="/auctions/:id/edit" element={<AuctionForm />} />
          
          </Route>
         
          <Route element={<SidebarOnlyLayout />}>
          <Route path="/developer" element={<DeveloperPage />} />
          </Route>
          </Routes>
    </BrowserRouter>
  );
}

export default App;
