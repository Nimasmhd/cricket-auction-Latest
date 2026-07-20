import { useState } from 'react';
import { teamApi } from '@/lib/api';
import { Team } from '@/lib/types';
import Button from '../common/Button';
import Input from '../common/Input';
import { Image as ImageIcon } from 'lucide-react';
import toast from 'react-hot-toast';

interface TeamFormProps {
  auctionId: string;
  team: Team | null;
  totalPoints: number;
  onSuccess: () => void;
  onCancel: () => void;
}

const TeamForm = ({ auctionId, team, totalPoints, onSuccess, onCancel }: TeamFormProps) => {
  const isEdit = Boolean(team);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: team?.name || '',
    logo: team?.logo || '',
  });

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const data = {
      ...formData,
      auctionId,
      totalPoints,
    };

    try {
      if (isEdit && team) {
        await teamApi.update(team._id, { name: formData.name, logo: formData.logo });
        toast.success('Team updated');
      } else {
        await teamApi.create(data);
        toast.success('Team added');
      }
      onSuccess();
    } catch (error) {
      toast.error(isEdit ? 'Failed to update team' : 'Failed to add team');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Logo Upload */}
      <div className="flex justify-center">
        <label className="cursor-pointer">
          <div className="w-24 h-24 rounded-xl border-2 border-dashed border-slate-300 hover:border-amber-500 transition-colors flex flex-col items-center justify-center overflow-hidden">
            {formData.logo ? (
              <img src={formData.logo} alt="Team Logo" className="w-full h-full object-cover" />
            ) : (
              <>
                <ImageIcon className="text-slate-400" size={24} />
                <span className="text-xs text-slate-400 mt-1">Logo</span>
              </>
            )}
          </div>
          <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
        </label>
      </div>

      <Input
        label="Team Name *"
        placeholder="Enter team name"
        value={formData.name}
        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
        required
      />

      <div className="bg-slate-100 p-4 rounded-xl">
        <p className="text-sm text-slate-600">
          Team will start with <strong className="text-amber-600">{totalPoints.toLocaleString()}</strong> points
        </p>
      </div>

      <div className="flex gap-3 pt-2">
        <Button type="button" variant="outline" className="flex-1" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" className="flex-1" loading={loading}>
          {isEdit ? 'Update' : 'Add'} Team
        </Button>
      </div>
    </form>
  );
};

export default TeamForm;
