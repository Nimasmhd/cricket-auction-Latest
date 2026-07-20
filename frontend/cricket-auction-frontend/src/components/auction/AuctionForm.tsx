import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Trophy, Save, X, Image as ImageIcon } from 'lucide-react';
import { auctionApi } from '@/lib/api';
import { Auction } from '@/lib/types';
import Card from '../common/Card';
import Button from '../common/Button';
import Input from '../common/Input';
import Select from '../common/Select';
import Loading from '../common/Loading';
import toast from 'react-hot-toast';

const AuctionForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    logo: '',
    date: new Date().toISOString().split('T')[0],
    sportType: 'Cricket',
    pointsPerTeam: 10000,
    minimumBid: 100,
    bidIncreaseBy: 50,
    playersPerTeam: 15,
  });

  useEffect(() => {
    if (isEdit && id) {
      fetchAuction(id);
    }
  }, [id, isEdit]);

  const fetchAuction = async (auctionId: string) => {
    try {
      const res = await auctionApi.getById(auctionId);
      const auction = res.data;
      setFormData({
        name: auction.name,
        logo: auction.logo || '',
        date: new Date(auction.date).toISOString().split('T')[0],
        sportType: auction.sportType,
        pointsPerTeam: auction.pointsPerTeam,
        minimumBid: auction.minimumBid,
        bidIncreaseBy: auction.bidIncreaseBy,
        playersPerTeam: auction.playersPerTeam,
      });
    } catch (error) {
      toast.error('Failed to fetch auction');
      navigate('/auctions');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      if (isEdit && id) {
        await auctionApi.update(id, formData);
        toast.success('Auction updated successfully');
      } else {
        const res = await auctionApi.create(formData);
        toast.success('Auction created successfully');
        navigate(`/auctions/${res.data._id}`);
        return;
      }
      navigate('/auctions');
    } catch (error) {
      toast.error(isEdit ? 'Failed to update auction' : 'Failed to create auction');
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData({ ...formData, logo: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  if (loading) return <Loading size="lg" text="Loading auction..." />;

  return (
    <div className="max-w-2xl mx-auto">
      <Card className="overflow-hidden">
        {/* Header */}
        <div className="p-6 bg-gradient-to-r from-amber-500 to-orange-500">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
              <Trophy className="text-white" size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">
                {isEdit ? 'Edit Auction' : 'Create New Auction'}
              </h1>
              <p className="text-white/80 text-sm">
                {isEdit ? 'Update auction details' : 'Set up your cricket auction'}
              </p>
            </div>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Logo Upload */}
          <div className="flex justify-center">
            <label className="cursor-pointer">
              <div className="w-32 h-32 rounded-2xl border-2 border-dashed border-slate-300 hover:border-amber-500 transition-colors flex flex-col items-center justify-center overflow-hidden">
                {formData.logo ? (
                  <img src={formData.logo} alt="Logo" className="w-full h-full object-cover" />
                ) : (
                  <>
                    <ImageIcon className="text-slate-400" size={32} />
                    <span className="text-sm text-slate-400 mt-2">Add Logo</span>
                  </>
                )}
              </div>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleImageUpload}
              />
            </label>
          </div>

          <Input
            label="Auction Name *"
            placeholder="Enter auction name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
          />

          <Input
            label="Auction Date *"
            type="date"
            value={formData.date}
            onChange={(e) => setFormData({ ...formData, date: e.target.value })}
            required
          />

          <Select
            label="Sport Type"
            value={formData.sportType}
            onChange={(e) => setFormData({ ...formData, sportType: e.target.value })}
            options={[
              { value: 'Cricket', label: 'Cricket' },
            ]}
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Points per Team *"
              type="number"
              placeholder="10000"
              value={formData.pointsPerTeam}
              onChange={(e) => setFormData({ ...formData, pointsPerTeam: Number(e.target.value) })}
              required
            />

            <Input
              label="Minimum Bid *"
              type="number"
              placeholder="100"
              value={formData.minimumBid}
              onChange={(e) => setFormData({ ...formData, minimumBid: Number(e.target.value) })}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Bid Increase By *"
              type="number"
              placeholder="50"
              value={formData.bidIncreaseBy}
              onChange={(e) => setFormData({ ...formData, bidIncreaseBy: Number(e.target.value) })}
              required
            />

            <Input
              label="Players per Team *"
              type="number"
              placeholder="15"
              value={formData.playersPerTeam}
              onChange={(e) => setFormData({ ...formData, playersPerTeam: Number(e.target.value) })}
              required
            />
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              icon={<X size={18} />}
              onClick={() => navigate('/auctions')}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1"
              icon={<Save size={18} />}
              loading={saving}
            >
              {isEdit ? 'Update' : 'Save'} Auction
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};

export default AuctionForm;
