import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Trophy, Calendar, Edit, Trash2, Play, CheckCircle } from 'lucide-react';
import { auctionApi } from '@/lib/api';
import { Auction } from '@/lib/types';
import Card from '../common/Card';
import Button from '../common/Button';
import Loading from '../common/Loading';
import Modal from '../common/Modal';
import toast from 'react-hot-toast';

const AuctionList = () => {
  const navigate = useNavigate();
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteModal, setDeleteModal] = useState<{ open: boolean; auction: Auction | null }>({
    open: false,
    auction: null,
  });

  useEffect(() => {
    fetchAuctions();
  }, []);

  const fetchAuctions = async () => {
    try {
      const res = await auctionApi.getAll();
      setAuctions(res.data);
    } catch (error) {
      toast.error('Failed to fetch auctions');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteModal.auction) return;
    try {
      await auctionApi.delete(deleteModal.auction._id);
      toast.success('Auction deleted successfully');
      fetchAuctions();
      setDeleteModal({ open: false, auction: null });
    } catch (error) {
      toast.error('Failed to delete auction');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'upcoming':
        return (
          <span className="px-3 py-1.5 text-xs font-semibold rounded-full bg-blue-100 text-blue-700 flex items-center gap-1.5">
            <Calendar size={14} /> Upcoming
          </span>
        );
      case 'in_progress':
        return (
          <span className="px-3 py-1.5 text-xs font-semibold rounded-full bg-amber-100 text-amber-700 flex items-center gap-1.5">
            <Play size={14} /> In Progress
          </span>
        );
      case 'completed':
        return (
          <span className="px-3 py-1.5 text-xs font-semibold rounded-full bg-emerald-100 text-emerald-700 flex items-center gap-1.5">
            <CheckCircle size={14} /> Completed
          </span>
        );
      default:
        return null;
    }
  };

  if (loading) return <Loading size="lg" text="Loading auctions..." />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">My Auctions</h1>
          <p className="text-slate-500 mt-1">Manage all your cricket auctions</p>
        </div>
        <Link to="/auctions/new">
          <Button icon={<Plus size={18} />}>Add Auction</Button>
        </Link>
      </div>

      {/* Auctions Grid */}
      {auctions.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {auctions.map((auction) => (
            <Card key={auction._id} hover className="overflow-hidden">
              <div
                className="cursor-pointer"
                onClick={() => navigate(`/auctions/${auction._id}`)}
              >
                {/* Cover */}
                <div className="h-32 bg-gradient-to-br from-amber-400 via-orange-500 to-red-500 relative">
                  {auction.logo && (
                    <img
                      src={auction.logo}
                      alt={auction.name}
                      className="w-full h-full object-cover"
                    />
                  )}
                  <div className="absolute top-3 right-3">{getStatusBadge(auction.status)}</div>
                </div>

                {/* Content */}
                <div className="p-5">
                  <h3 className="font-bold text-lg text-slate-800 mb-2">{auction.name}</h3>
                  <div className="space-y-2 text-sm text-slate-500">
                    <p className="flex items-center gap-2">
                      <Calendar size={16} />
                      {new Date(auction.date).toLocaleDateString('en-US', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </p>
                    <p>Points per Team: <span className="font-semibold text-slate-700">{auction.pointsPerTeam.toLocaleString()}</span></p>
                    <p>Min Bid: <span className="font-semibold text-slate-700">{auction.minimumBid.toLocaleString()}</span></p>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="px-5 pb-5 flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  icon={<Edit size={16} />}
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/auctions/${auction._id}/edit`);
                  }}
                >
                  Edit
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  icon={<Trash2 size={16} />}
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteModal({ open: true, auction });
                  }}
                />
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="p-12 text-center">
          <Trophy className="w-20 h-20 text-slate-300 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-slate-700 mb-2">No Auctions Yet</h3>
          <p className="text-slate-500 mb-6">Create your first cricket auction to get started</p>
          <Link to="/auctions/new">
            <Button icon={<Plus size={18} />}>Create Auction</Button>
          </Link>
        </Card>
      )}

      {/* Delete Modal */}
      <Modal
        isOpen={deleteModal.open}
        onClose={() => setDeleteModal({ open: false, auction: null })}
        title="Delete Auction"
        size="sm"
      >
        <div className="text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Trash2 className="w-8 h-8 text-red-500" />
          </div>
          <p className="text-slate-600 mb-6">
            Are you sure you want to delete <strong>{deleteModal.auction?.name}</strong>?
            This will also delete all players and teams in this auction.
          </p>
          <div className="flex gap-3">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => setDeleteModal({ open: false, auction: null })}
            >
              Cancel
            </Button>
            <Button variant="danger" className="flex-1" onClick={handleDelete}>
              Delete
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default AuctionList;
