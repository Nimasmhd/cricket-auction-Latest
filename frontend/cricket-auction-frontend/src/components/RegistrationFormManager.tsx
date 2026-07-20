import { useState, useEffect } from 'react';
import {
  Link2, Copy, ExternalLink, RefreshCw, X, CheckCircle,
  Users, QrCode, Share2, Clock, AlertCircle
} from 'lucide-react';
import { registrationApi } from '@/lib/api'; // You'll need to add this to your api.ts
import Button from './common/Button';
import Modal from './common/Modal';
import toast from 'react-hot-toast';
import QRCode from 'qrcode'; // npm install qrcode @types/qrcode

interface RegistrationFormManagerProps {
  auctionId: string;
  auctionName: string;
  auctionStatus: 'upcoming' | 'in_progress' | 'completed';
}

interface RegistrationFormData {
  formId: string;
  googleFormId: string;
  formUrl: string;
  responseUrl: string;
  status: 'active' | 'closed';
  registeredCount: number;
  lastSyncAt?: string;
}

const RegistrationFormManager = ({
  auctionId,
  auctionName,
  auctionStatus,
}: RegistrationFormManagerProps) => {
  const [formData, setFormData] = useState<RegistrationFormData | null>(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [shareModal, setShareModal] = useState(false);
  const [qrCodeUrl, setQrCodeUrl] = useState<string>('');
  const [deleteModal, setDeleteModal] = useState(false);

  useEffect(() => {
    fetchFormData();
  }, [auctionId]);

  useEffect(() => {
    if (formData?.formUrl) {
      generateQRCode(formData.formUrl);
    }
  }, [formData?.formUrl]);

  const fetchFormData = async () => {
    try {
      const response = await registrationApi.getForm(auctionId);
      setFormData(response.data);
    } catch (error: any) {
      if (error.response?.status !== 404) {
        console.error('Error fetching form:', error);
      }
      setFormData(null);
    } finally {
      setLoading(false);
    }
  };

  const generateQRCode = async (url: string) => {
    try {
      const qr = await QRCode.toDataURL(url, {
        width: 256,
        margin: 2,
        color: {
          dark: '#1e293b',
          light: '#ffffff',
        },
      });
      setQrCodeUrl(qr);
    } catch (error) {
      console.error('Error generating QR code:', error);
    }
  };

  const handleCreateForm = async () => {
    setCreating(true);
    try {
      const response = await registrationApi.createForm(auctionId, {
        description: `Register as a player for ${auctionName}. Fill in your details and upload your photo.`,
      });
      setFormData(response.data);
      toast.success('Registration form created!');
      setShareModal(true);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to create form');
    } finally {
      setCreating(false);
    }
  };

  const handleSyncResponses = async () => {
    setSyncing(true);
    try {
      const response = await registrationApi.syncResponses(auctionId);
      toast.success(`Synced ${response.data.newPlayers} new players!`);
      fetchFormData();
    } catch (error: any) {
      toast.error('Failed to sync responses');
    } finally {
      setSyncing(false);
    }
  };

  const handleCloseForm = async () => {
    try {
      await registrationApi.closeForm(auctionId);
      toast.success('Registration closed');
      fetchFormData();
    } catch (error) {
      toast.error('Failed to close registration');
    }
  };

  const handleOpenForm = async () => {
    try {
      await registrationApi.openForm(auctionId);
      toast.success('Registration reopened');
      fetchFormData();
    } catch (error) {
      toast.error('Failed to reopen registration');
    }
  };

  const handleDeleteForm = async () => {
    try {
      await registrationApi.deleteForm(auctionId);
      toast.success('Registration form deleted');
      setFormData(null);
      setDeleteModal(false);
    } catch (error) {
      toast.error('Failed to delete form');
    }
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Link copied to clipboard!');
    } catch (error) {
      toast.error('Failed to copy');
    }
  };

  const shareLink = async () => {
    if (!formData?.formUrl) return;

    if (navigator.share) {
      try {
        await navigator.share({
          title: `Player Registration - ${auctionName}`,
          text: `Register as a player for ${auctionName}`,
          url: formData.formUrl,
        });
      } catch (error) {
        copyToClipboard(formData.formUrl);
      }
    } else {
      copyToClipboard(formData.formUrl);
    }
  };

  if (loading) {
    return (
      <div className="p-6 bg-white rounded-2xl border border-slate-200 animate-pulse">
        <div className="h-6 bg-slate-200 rounded w-1/3 mb-4"></div>
        <div className="h-4 bg-slate-200 rounded w-1/2"></div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-white rounded-2xl border border-slate-200">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center">
            <Link2 className="text-white" size={20} />
          </div>
          <div>
            <h3 className="font-semibold text-slate-800">Player Registration</h3>
            <p className="text-sm text-slate-500">
              {formData ? 'Registration form active' : 'Create a form for player registration'}
            </p>
          </div>
        </div>

        {formData && (
          <div className="flex items-center gap-2">
            <span
              className={`px-3 py-1 rounded-full text-xs font-medium ${formData.status === 'active'
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-slate-100 text-slate-600'
                }`}
            >
              {formData.status === 'active' ? 'Open' : 'Closed'}
            </span>
          </div>
        )}
      </div>

      {!formData ? (
        /* No Form - Show Create Button */
        <div className="text-center py-8">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-purple-100 flex items-center justify-center">
            <Users className="text-purple-600" size={32} />
          </div>
          <p className="text-slate-600 mb-4">
            Create a registration form that players can fill out to join this auction.
          </p>
          <Button
            icon={<Link2 size={18} />}
            onClick={handleCreateForm}
            disabled={creating || auctionStatus !== 'upcoming'}
          >
            {creating ? 'Creating...' : 'Generate Registration Link'}
          </Button>
          {auctionStatus !== 'upcoming' && (
            <p className="text-sm text-amber-600 mt-2">
              <AlertCircle size={14} className="inline mr-1" />
              Registration can only be created for upcoming auctions
            </p>
          )}
        </div>
      ) : (
        /* Form Exists - Show Management Options */
        <div className="space-y-4">
          {/* Stats Row */}
          <div className="grid grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-purple-50 text-center">
              <p className="text-2xl font-bold text-purple-700">{formData.registeredCount}</p>
              <p className="text-sm text-purple-600">Registered</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 text-center">
              <p className="text-sm font-medium text-slate-700">Last Sync</p>
              <p className="text-xs text-slate-500">
                {formData.lastSyncAt
                  ? new Date(formData.lastSyncAt).toLocaleString()
                  : 'Never'}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 text-center">
              <p className="text-sm font-medium text-slate-700">Status</p>
              <p className={`text-sm font-semibold ${formData.status === 'active' ? 'text-emerald-600' : 'text-slate-500'
                }`}>
                {formData.status === 'active' ? 'Accepting Entries' : 'Closed'}
              </p>
            </div>
          </div>

          {/* Registration Link */}
          <div className="p-4 rounded-xl bg-slate-100 flex items-center gap-3">
            <input
              type="text"
              value={formData.formUrl}
              readOnly
              className="flex-1 bg-transparent text-slate-700 text-sm outline-none truncate"
            />
            <button
              onClick={() => copyToClipboard(formData.formUrl)}
              className="p-2 rounded-lg hover:bg-slate-200 text-slate-600 transition-colors"
              title="Copy link"
            >
              <Copy size={18} />
            </button>
            <a
              href={formData.formUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 rounded-lg hover:bg-slate-200 text-slate-600 transition-colors"
              title="Open form"
            >
              <ExternalLink size={18} />
            </a>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-3">
            <Button
              variant="outline"
              icon={<Share2 size={18} />}
              onClick={() => setShareModal(true)}
            >
              Share
            </Button>
            <Button
              variant="outline"
              icon={<RefreshCw size={18} className={syncing ? 'animate-spin' : ''} />}
              onClick={handleSyncResponses}
              disabled={syncing || formData.status !== 'active'}
            >
              {syncing ? 'Syncing...' : 'Sync Responses'}
            </Button>
            <a
              href={formData.responseUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button variant="outline" icon={<ExternalLink size={18} />}>
                View Responses
              </Button>
            </a>
            {formData.status === 'active' ? (
              <Button
                variant="outline"
                icon={<X size={18} />}
                onClick={handleCloseForm}
                className="text-amber-600 border-amber-300 hover:bg-amber-50"
              >
                Close Registration
              </Button>
            ) : (
              <Button
                variant="outline"
                icon={<RefreshCw size={18} />}
                onClick={handleOpenForm}
                className="text-emerald-600 border-emerald-300 hover:bg-emerald-50"
              >
                Reopen Registration
              </Button>
            )}
            <Button
              variant="danger"
              icon={<X size={18} />}
              onClick={() => setDeleteModal(true)}
            >
              Delete
            </Button>
          </div>
        </div>
      )}

      {/* Share Modal with QR Code */}
      <Modal
        isOpen={shareModal}
        onClose={() => setShareModal(false)}
        title="Share Registration Link"
        size="sm"
      >
        <div className="text-center space-y-4">
          {/* QR Code */}
          {qrCodeUrl && (
            <div className="flex justify-center">
              <div className="p-4 bg-white rounded-2xl shadow-lg border border-slate-200">
                <img src={qrCodeUrl} alt="QR Code" className="w-48 h-48" />
              </div>
            </div>
          )}

          <p className="text-slate-600">
            Players can scan this QR code or use the link below to register
          </p>

          {/* Link */}
          <div className="p-3 rounded-xl bg-slate-100 text-sm text-slate-700 break-all">
            {formData?.formUrl}
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <Button
              variant="outline"
              icon={<Copy size={18} />}
              className="flex-1"
              onClick={() => formData && copyToClipboard(formData.formUrl)}
            >
              Copy Link
            </Button>
            <Button
              icon={<Share2 size={18} />}
              className="flex-1"
              onClick={shareLink}
            >
              Share
            </Button>
          </div>

          {/* Download QR */}
          {qrCodeUrl && (
            <a
              href={qrCodeUrl}
              download={`registration-qr-${auctionId}.png`}
              className="block text-sm text-purple-600 hover:text-purple-700 font-medium"
            >
              Download QR Code
            </a>
          )}
        </div>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={deleteModal}
        onClose={() => setDeleteModal(false)}
        title="Delete Registration Form"
        size="sm"
      >
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <p className="text-slate-600 mb-6">
            Are you sure you want to delete this registration form? This will not delete already registered players.
          </p>
          <div className="flex gap-3">
            <Button variant="outline" className="flex-1" onClick={() => setDeleteModal(false)}>
              Cancel
            </Button>
            <Button variant="danger" className="flex-1" onClick={handleDeleteForm}>
              Delete Form
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default RegistrationFormManager;
