import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, Users, UserCircle, Calendar, Play, Clock, CheckCircle, Edit, Trash2 } from 'lucide-react';
import { auctionApi } from '@/lib/api';
import { DashboardStats, Auction } from '@/lib/types';
import Card from '../common/Card';
import Loading from '../common/Loading';
import Button from '../common/Button';
import Footer from './Footer';

const Dashboard = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const res = await auctionApi.getDashboard();
      setStats(res.data);
    } catch (error) {
      console.error('Error fetching dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <Loading size="lg" text="Loading dashboard..." />;

  const statCards = [
    {
      label: 'Total Auctions',
      value: stats?.totalAuctions || 0,
      icon: Trophy,
      color: 'from-amber-500 to-orange-500',
      bgColor: 'bg-amber-50',
    },
    {
      label: 'Registered Players',
      value: stats?.totalPlayers || 0,
      icon: UserCircle,
      color: 'from-blue-500 to-indigo-500',
      bgColor: 'bg-blue-50',
    },
    {
      label: 'Registered Teams',
      value: stats?.totalTeams || 0,
      icon: Users,
      color: 'from-emerald-500 to-teal-500',
      bgColor: 'bg-emerald-50',
    },
  ];

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'upcoming':
        return (
          <span className="px-3 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-700 flex items-center gap-1">
            <Calendar size={12} /> Upcoming
          </span>
        );
      case 'in_progress':
        return (
          <span className="px-3 py-1 text-xs font-semibold rounded-full bg-amber-100 text-amber-700 flex items-center gap-1">
            <Play size={12} /> In Progress
          </span>
        );
      case 'completed':
        return (
          <span className="px-3 py-1 text-xs font-semibold rounded-full bg-emerald-100 text-emerald-700 flex items-center gap-1">
            <CheckCircle size={12} /> Completed
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col min-h-screen">
    <div className="flex-1 overflow-auto p-6 pb-24 space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">{stat.label}</p>
                  <p className="text-3xl font-bold text-slate-800 mt-1">{stat.value}</p>
                </div>
                <div className={`w-14 h-14 rounded-2xl ${stat.bgColor} flex items-center justify-center`}>
                  <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center`}>
                    <Icon className="text-white" size={20} />
                  </div>
                </div>
              </div>
            </Card>
          
          );
        })}
      </div>

      {/* Auctions List */}
      <Card className="overflow-hidden">
        <div className="p-6 border-b border-slate-200">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-800">Auction Overview</h2>
            <Link to="/auctions">
              <Button variant="outline" size="sm">View All</Button>
            </Link>
          </div>
        </div>

        <div className="divide-y divide-slate-200">
          {/* In Progress */}
          {stats?.inProgressAuctions && stats.inProgressAuctions.length > 0 && (
            <div className="p-4 bg-amber-50/50">
              <h3 className="text-sm font-semibold text-amber-700 mb-3 flex items-center gap-2">
                <Play size={16} /> In Progress
              </h3>
              {stats.inProgressAuctions.map((auction) => (
                <AuctionRow key={auction._id} auction={auction} getStatusBadge={getStatusBadge} />
              ))}
            </div>
          )}

          {/* Upcoming */}
          {stats?.upcomingAuctions && stats.upcomingAuctions.length > 0 && (
            <div className="p-4">
              <h3 className="text-sm font-semibold text-blue-700 mb-3 flex items-center gap-2">
                <Calendar size={16} /> Upcoming
              </h3>
              {stats.upcomingAuctions.slice(0, 5).map((auction) => (
                <AuctionRow key={auction._id} auction={auction} getStatusBadge={getStatusBadge} />
              ))}
            </div>
          )}

          {/* Completed */}
          {stats?.completedAuctions && stats.completedAuctions.length > 0 && (
            <div className="p-4 bg-slate-50/50">
              <h3 className="text-sm font-semibold text-emerald-700 mb-3 flex items-center gap-2">
                <CheckCircle size={16} /> Completed
              </h3>
              {stats.completedAuctions.slice(0, 3).map((auction) => (
                <AuctionRow key={auction._id} auction={auction} getStatusBadge={getStatusBadge} />
              ))}
            </div>
          )}

          {!stats?.totalAuctions && (
            <div className="p-12 text-center">
              <Trophy className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500">No auctions yet. Create your first auction!</p>
              <Link to="/auctions">
                <Button className="mt-4">Create Auction</Button>
              </Link>
            </div>
          )}
        </div>
      </Card>
      </div>
       <Footer/>
    </div>
  );
};

const AuctionRow = ({ auction, getStatusBadge }: { auction: Auction; getStatusBadge: (status: string) => React.ReactNode }) => (
  <Link to={`/auctions/${auction._id}`} className="block">
    <div className="flex items-center justify-between p-3 rounded-xl hover:bg-white/80 transition-colors">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center overflow-hidden">
          {auction.logo ? (
            <img src={auction.logo} alt={auction.name} className="w-full h-full object-cover" />
          ) : (
            <Trophy className="text-white" size={24} />
          )}
        </div>
        <div>
          <p className="font-semibold text-slate-800">{auction.name}</p>
          <p className="text-sm text-slate-500">
            {new Date(auction.date).toLocaleDateString('en-US', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}
          </p>
        </div>
      </div>
      {getStatusBadge(auction.status)}

       
    </div>
  </Link>
  
);

export default Dashboard;
