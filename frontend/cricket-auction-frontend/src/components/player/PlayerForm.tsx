import { useState } from 'react';
import { playerApi } from '@/lib/api';
import { Player } from '@/lib/types';
import Button from '../common/Button';
import Input from '../common/Input';
import Select from '../common/Select';
import { Image as ImageIcon } from 'lucide-react';
import toast from 'react-hot-toast';

interface PlayerFormProps {
  auctionId: string;
  player: Player | null;
  onSuccess: () => void;
  onCancel: () => void;
}

const PlayerForm = ({ auctionId, player, onSuccess, onCancel }: PlayerFormProps) => {
  const isEdit = Boolean(player);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    firstName: player?.firstName || '',
    lastName: player?.lastName || '',
    picture: player?.picture || '',
    category: player?.category || 'Batsman',
    phoneNumber: player?.phoneNumber || '',
    clubName: player?.clubName || '',
    age: player?.age || '',
    note: player?.note || '',
  });

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData({ ...formData, picture: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const data = {
      ...formData,
      auctionId,
      age: formData.age ? Number(formData.age) : undefined,
    };

    try {
      if (isEdit && player) {
        await playerApi.update(player._id, data);
        toast.success('Player updated');
      } else {
        await playerApi.create(data);
        toast.success('Player added');
      }
      onSuccess();
    } catch (error) {
      toast.error(isEdit ? 'Failed to update player' : 'Failed to add player');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Image Upload */}
      <div className="flex justify-center">
        <label className="cursor-pointer">
          <div className="w-24 h-24 rounded-xl border-2 border-dashed border-slate-300 hover:border-amber-500 transition-colors flex flex-col items-center justify-center overflow-hidden">
            {formData.picture ? (
              <img src={formData.picture} alt="Player" className="w-full h-full object-cover" />
            ) : (
              <>
                <ImageIcon className="text-slate-400" size={24} />
                <span className="text-xs text-slate-400 mt-1">Photo</span>
              </>
            )}
          </div>
          <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
        </label>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Input
          label="First Name *"
          placeholder="Enter first name"
          value={formData.firstName}
          onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
          required
        />
        <Input
          label="Last Name *"
          placeholder="Enter last name"
          value={formData.lastName}
          onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
          required
        />
      </div>

      <Select
        label="Category *"
        value={formData.category}
        onChange={(e) => setFormData({ ...formData, category: e.target.value as 'Batsman' | 'Bowler' | 'All Rounder' | 'Wicket Keeper' })}
        options={[
          { value: 'Batsman', label: 'Batsman' },
          { value: 'Bowler', label: 'Bowler' },
          { value: 'All Rounder', label: 'All Rounder' },
          { value: 'Wicket Keeper', label: 'Wicket Keeper' },
        ]}
      />

      <div className="grid grid-cols-2 gap-4">
        <Input
          label="Phone Number"
          placeholder="Enter phone"
          value={formData.phoneNumber}
          onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
        />
        <Input
          label="Age"
          type="number"
          placeholder="Enter age"
          value={formData.age}
          onChange={(e) => setFormData({ ...formData, age: e.target.value })}
        />
      </div>

      <Input
        label="Club Name"
        placeholder="Enter club/representation"
        value={formData.clubName}
        onChange={(e) => setFormData({ ...formData, clubName: e.target.value })}
      />

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">Note</label>
        <textarea
          className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition-all"
          rows={3}
          placeholder="Any additional notes..."
          value={formData.note}
          onChange={(e) => setFormData({ ...formData, note: e.target.value })}
        />
      </div>

      <div className="flex gap-3 pt-2">
        <Button type="button" variant="outline" className="flex-1" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" className="flex-1" loading={loading}>
          {isEdit ? 'Update' : 'Add'} Player
        </Button>
      </div>
    </form>
  );
};

export default PlayerForm;
