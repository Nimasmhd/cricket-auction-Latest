import { useState } from 'react';
import { auctionApi } from '@/lib/api';
import Button from '../common/Button';
import Input from '../common/Input';
import toast from 'react-hot-toast';

interface BidRulesFormProps {
  auctionId: string;
  onSuccess: () => void;
  onCancel: () => void;
}

const BidRulesForm = ({ auctionId, onSuccess, onCancel }: BidRulesFormProps) => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    afterAmount: 0,
    increaseBy: 0,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.afterAmount <= 0 || formData.increaseBy <= 0) {
      toast.error('Please enter valid values');
      return;
    }

    setLoading(true);
    try {
      await auctionApi.addBidRule(auctionId, formData);
      toast.success('Bid rule added');
      onSuccess();
    } catch (error) {
      toast.error('Failed to add bid rule');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label="After Amount (Bid reaches this value)"
        type="number"
        placeholder="e.g., 1000"
        value={formData.afterAmount || ''}
        onChange={(e) => setFormData({ ...formData, afterAmount: Number(e.target.value) })}
        required
      />

      <Input
        label="New Bid Increase By"
        type="number"
        placeholder="e.g., 100"
        value={formData.increaseBy || ''}
        onChange={(e) => setFormData({ ...formData, increaseBy: Number(e.target.value) })}
        required
      />

      <div className="bg-amber-50 p-4 rounded-xl">
        <p className="text-sm text-amber-800">
          <strong>Example:</strong> If you set "After Amount" to 1000 and "New Bid Increase By" to 100,
          then once the bid reaches 1000, each subsequent bid will increase by 100 instead of the default.
        </p>
      </div>

      <div className="flex gap-3 pt-2">
        <Button type="button" variant="outline" className="flex-1" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" className="flex-1" loading={loading}>
          Add Rule
        </Button>
      </div>
    </form>
  );
};

export default BidRulesForm;
