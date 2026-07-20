import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Trophy, Users, UserCircle, Play, Settings, Edit, ArrowLeft,
  Plus, Download, Upload, Trash2, Clock, AlertCircle, CheckCircle, Search
} from 'lucide-react';
import { auctionApi, playerApi, teamApi } from '@/lib/api';
import { Auction, Player, Team } from '@/lib/types';
import Card from '../common/Card';
import Button from '../common/Button';
import Loading from '../common/Loading';
import Modal from '../common/Modal';
import Alert from '../common/Alert';
import PlayerForm from '../player/PlayerForm';
import TeamForm from '../team/TeamForm';
import BidRulesForm from './BidRulesForm';
import toast from 'react-hot-toast';
import { saveAs } from 'file-saver';
import RegistrationFormManager from '../RegistrationFormManager';

const AuctionDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [auction, setAuction] = useState<Auction | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'players' | 'teams' | 'rules'>('players');

  // Player search and filter states
  const [playerSearchQuery, setPlayerSearchQuery] = useState('');
  const [playerStatusFilter, setPlayerStatusFilter] = useState<'all' | 'sold' | 'unsold' | 'pending'>('all');

  // Modals
  const [playerModal, setPlayerModal] = useState<{ open: boolean; player: Player | null }>({
    open: false,
    player: null,
  });
  const [teamModal, setTeamModal] = useState<{ open: boolean; team: Team | null }>({
    open: false,
    team: null,
  });
  const [bulkModal, setBulkModal] = useState(false);
  const [rulesModal, setRulesModal] = useState(false);
  const [deletePlayerModal, setDeletePlayerModal] = useState<{ open: boolean; player: Player | null }>({
    open: false,
    player: null,
  });
  const [deleteTeamModal, setDeleteTeamModal] = useState<{ open: boolean; team: Team | null }>({
    open: false,
    team: null,
  });

  useEffect(() => {
    if (id) {
      fetchData();
    }
  }, [id]);

  const fetchData = async () => {
    try {
      const [auctionRes, playersRes, teamsRes] = await Promise.all([
        auctionApi.getById(id!),
        playerApi.getByAuction(id!),
        teamApi.getByAuction(id!),
      ]);
      setAuction(auctionRes.data);
      setPlayers(playersRes.data);
      setTeams(teamsRes.data);
    } catch (error) {
      toast.error('Failed to fetch auction details');
      navigate('/auctions');
    } finally {
      setLoading(false);
    }
  };

  // Filter players based on search query and status filter
  const filteredPlayers = players.filter((player) => {
    // Search filter - matches from the beginning of first name or last name
    const searchLower = playerSearchQuery.toLowerCase();
    const matchesSearch =
      playerSearchQuery === '' ||
      player.firstName.toLowerCase().startsWith(searchLower) ||
      player.lastName.toLowerCase().startsWith(searchLower) ||
      `${player.firstName} ${player.lastName}`.toLowerCase().startsWith(searchLower);

    // Status filter
    const matchesStatus =
      playerStatusFilter === 'all' ||
      player.status === playerStatusFilter;

    return matchesSearch && matchesStatus;
  });

  const handleStartAuction = async () => {
    if (!auction) return;
    try {
      await auctionApi.start(auction._id);
      toast.success('Auction started!');
      navigate(`/auctions/${auction._id}/bid`);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to start auction');
    }
  };

  const handleBulkImport = async (file: File) => {
    try {
      await playerApi.bulkImport(id!, file);
      toast.success('Players imported successfully');
      fetchData();
      setBulkModal(false);
    } catch (error) {
      toast.error('Failed to import players');
    }
  };

  const handleExportPlayers = async () => {
    try {
      const res = await playerApi.exportExcel(id!);
      saveAs(res.data, `${auction?.name}_players.xlsx`);
      toast.success('Players exported successfully');
    } catch (error) {
      toast.error('Failed to export players');
    }
  };

  const handleDeletePlayer = async () => {
    if (!deletePlayerModal.player) return;
    try {
      await playerApi.delete(deletePlayerModal.player._id);
      toast.success('Player deleted');
      fetchData();
      setDeletePlayerModal({ open: false, player: null });
    } catch (error) {
      toast.error('Failed to delete player');
    }
  };

  const handleDeleteTeam = async () => {
    if (!deleteTeamModal.team) return;
    try {
      await teamApi.delete(deleteTeamModal.team._id);
      toast.success('Team deleted');
      fetchData();
      setDeleteTeamModal({ open: false, team: null });
    } catch (error) {
      toast.error('Failed to delete team');
    }
  };

  if (loading) return <Loading size="lg" text="Loading auction..." />;
  if (!auction) return null;

  const canStartAuction = players.length > 0 && teams.length > 0;

  // Count players by status for filter badges
  const soldCount = players.filter(p => p.status === 'sold').length;
  const unsoldCount = players.filter(p => p.status === 'unsold').length;
  const pendingCount = players.filter(p => p.status === 'pending').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/auctions')}
          className="p-2 rounded-xl hover:bg-slate-200 transition-colors"
        >
          <ArrowLeft size={24} className="text-slate-600" />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center overflow-hidden">
              {auction.logo ? (
                <img src={auction.logo} alt={auction.name} className="w-full h-full object-cover" />
              ) : (
                <Trophy className="text-white" size={28} />
              )}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-800">{auction.name}</h1>
              <p className="text-slate-500">
                {new Date(auction.date).toLocaleDateString('en-US', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </p>
            </div>
          </div>
        </div>
        <div className="flex gap-3">
          <Link to={`/auctions/${auction._id}/edit`}>
            <Button variant="outline" icon={<Edit size={18} />}>Edit</Button>
          </Link>
          {auction.status === 'in_progress' ? (
            <Link to={`/auctions/${auction._id}/bid`}>
              <Button icon={<Play size={18} />}>Continue Auction</Button>
            </Link>
          ) : auction.status === 'upcoming' && (
            <Button
              icon={<Play size={18} />}
              onClick={handleStartAuction}
              disabled={!canStartAuction}
            >
              Start Auction
            </Button>
          )}
        </div>
      </div>

      {/* Alert if cannot start */}
      {auction.status === 'upcoming' && !canStartAuction && (
        <Alert
          type="warning"
          message={
            players.length === 0 && teams.length === 0
              ? 'Add at least one player and one team to start the auction'
              : players.length === 0
              ? 'Add at least one player to start the auction'
              : 'Add at least one team to start the auction'
          }
        />
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
              <UserCircle className="text-blue-600" size={20} />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-800">{players.length}</p>
              <p className="text-sm text-slate-500">Players</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center">
              <Users className="text-emerald-600" size={20} />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-800">{teams.length}</p>
              <p className="text-sm text-slate-500">Teams</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center">
              <Trophy className="text-amber-600" size={20} />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-800">{auction.pointsPerTeam.toLocaleString()}</p>
              <p className="text-sm text-slate-500">Points/Team</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-100 flex items-center justify-center">
              <Settings className="text-purple-600" size={20} />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-800">{auction.bidRules?.length || 0}</p>
              <p className="text-sm text-slate-500">Bid Rules</p>
            </div>
          </div>
        </Card>
      </div>
          {/* Registration Form Section */}
          <RegistrationFormManager
            auctionId={auction._id}
            auctionName={auction.name}
            auctionStatus={auction.status}
          />
      {/* Tabs */}
      <Card className="overflow-hidden">
        <div className="flex border-b border-slate-200">
          <button
            className={`flex-1 px-6 py-4 text-sm font-semibold transition-colors ${
              activeTab === 'players'
                ? 'text-amber-600 border-b-2 border-amber-500 bg-amber-50/50'
                : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
            }`}
            onClick={() => setActiveTab('players')}
          >
            <UserCircle size={18} className="inline mr-2" />
            Players ({players.length})
          </button>
          <button
            className={`flex-1 px-6 py-4 text-sm font-semibold transition-colors ${
              activeTab === 'teams'
                ? 'text-amber-600 border-b-2 border-amber-500 bg-amber-50/50'
                : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
            }`}
            onClick={() => setActiveTab('teams')}
          >
            <Users size={18} className="inline mr-2" />
            Teams ({teams.length})
          </button>
          <button
            className={`flex-1 px-6 py-4 text-sm font-semibold transition-colors ${
              activeTab === 'rules'
                ? 'text-amber-600 border-b-2 border-amber-500 bg-amber-50/50'
                : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
            }`}
            onClick={() => setActiveTab('rules')}
          >
            <Settings size={18} className="inline mr-2" />
            Bid Rules ({auction.bidRules?.length || 0})
          </button>
        </div>

        {/* Players Tab */}
        {activeTab === 'players' && (
          <div className="p-6">
            <div className="flex gap-3 mb-6">
              <Button
                icon={<Plus size={18} />}
                onClick={() => setPlayerModal({ open: true, player: null })}
              >
                Add Player
              </Button>
              <Button
                variant="outline"
                icon={<Upload size={18} />}
                onClick={() => setBulkModal(true)}
              >
                Bulk Import
              </Button>
              <Button
                variant="outline"
                icon={<Download size={18} />}
                onClick={handleExportPlayers}
                disabled={players.length === 0}
              >
                Export Excel
              </Button>
            </div>

            {/* Search Bar and Filter */}
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              {/* Search Input */}
              <div className="relative flex-1">
                <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search players by name..."
                  value={playerSearchQuery}
                  onChange={(e) => setPlayerSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none transition-all text-slate-700 placeholder:text-slate-400"
                />
                {playerSearchQuery && (
                  <button
                    onClick={() => setPlayerSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="18" y1="6" x2="6" y2="18"></line>
                      <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                  </button>
                )}
              </div>

              {/* Status Filter Buttons */}
              <div className="flex gap-2 flex-wrap">
                <button
                  onClick={() => setPlayerStatusFilter('all')}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                    playerStatusFilter === 'all'
                      ? 'bg-slate-800 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  All ({players.length})
                </button>
                <button
                  onClick={() => setPlayerStatusFilter('pending')}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                    playerStatusFilter === 'pending'
                      ? 'bg-blue-500 text-white'
                      : 'bg-blue-50 text-blue-600 hover:bg-blue-100'
                  }`}
                >
                  Pending ({pendingCount})
                </button>
                <button
                  onClick={() => setPlayerStatusFilter('sold')}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                    playerStatusFilter === 'sold'
                      ? 'bg-emerald-500 text-white'
                      : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
                  }`}
                >
                  Sold ({soldCount})
                </button>
                <button
                  onClick={() => setPlayerStatusFilter('unsold')}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                    playerStatusFilter === 'unsold'
                      ? 'bg-red-500 text-white'
                      : 'bg-red-50 text-red-600 hover:bg-red-100'
                  }`}
                >
                  Unsold ({unsoldCount})
                </button>
              </div>
            </div>

            {/* Results count when filtering */}
            {(playerSearchQuery || playerStatusFilter !== 'all') && (
              <p className="text-sm text-slate-500 mb-4">
                Showing {filteredPlayers.length} of {players.length} players
                {playerSearchQuery && ` matching "${playerSearchQuery}"`}
              </p>
            )}

            {players.length > 0 ? (
              filteredPlayers.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredPlayers.map((player) => (
                    <div
                      key={player._id}
                      className={`p-4 rounded-xl border-2 transition-all ${
                        player.status === 'sold'
                          ? 'border-emerald-300 bg-emerald-50'
                          : player.status === 'unsold'
                          ? 'border-red-300 bg-red-50'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center overflow-hidden flex-shrink-0">
                          {player.picture ? (
                            <img src={player.picture} alt={player.firstName} className="w-full h-full object-cover" />
                          ) : (
                            <UserCircle className="text-white" size={28} />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-slate-800 truncate">
                            {player.firstName} {player.lastName}
                          </h3>
                          <p className="text-sm text-slate-500">{player.category}</p>
                          {player.clubName && (
                            <p className="text-xs text-slate-400">{player.clubName}</p>
                          )}
                          {player.status === 'sold' && player.soldTo && (
                            <p className="text-xs text-emerald-600 font-medium mt-1">
                              Sold to {player.soldTo.name} - {player.soldPrice}
                            </p>
                          )}
                          {player.status === 'unsold' && (
                            <p className="text-xs text-red-600 font-medium mt-1">Unsold</p>
                          )}
                        </div>
                        {auction.status === 'upcoming' && (
                          <div className="flex gap-1">
                            <button
                              onClick={() => setPlayerModal({ open: true, player })}
                              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
                            >
                              <Edit size={16} />
                            </button>
                            <button
                              onClick={() => setDeletePlayerModal({ open: true, player })}
                              className="p-1.5 rounded-lg hover:bg-red-100 text-red-500"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Search className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                  <p className="text-slate-500">No players found matching your search</p>
                  <button
                    onClick={() => {
                      setPlayerSearchQuery('');
                      setPlayerStatusFilter('all');
                    }}
                    className="mt-2 text-amber-600 hover:text-amber-700 text-sm font-medium"
                  >
                    Clear filters
                  </button>
                </div>
              )
            ) : (
              <div className="text-center py-12">
                <UserCircle className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500">No players added yet</p>
              </div>
            )}
          </div>
        )}

        {/* Teams Tab */}
        {activeTab === 'teams' && (
          <div className="p-6">
            <div className="flex gap-3 mb-6">
              <Button
                icon={<Plus size={18} />}
                onClick={() => setTeamModal({ open: true, team: null })}
              >
                Add Team
              </Button>
            </div>

            {teams.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {teams.map((team) => (
                  <div
                    key={team._id}
                    className="p-4 rounded-xl border-2 border-slate-200 bg-white hover:border-slate-300 transition-all"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center overflow-hidden flex-shrink-0">
                        {team.logo ? (
                          <img src={team.logo} alt={team.name} className="w-full h-full object-cover" />
                        ) : (
                          <Users className="text-white" size={28} />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-slate-800 truncate">{team.name}</h3>
                        <p className="text-sm text-slate-500">
                          Points: {team.remainingPoints.toLocaleString()} / {team.totalPoints.toLocaleString()}
                        </p>
                        <p className="text-xs text-slate-400">{team.players?.length || 0} players</p>
                      </div>
                      {auction.status === 'upcoming' && (
                        <div className="flex gap-1">
                          <button
                            onClick={() => setTeamModal({ open: true, team })}
                            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
                          >
                            <Edit size={16} />
                          </button>
                          <button
                            onClick={() => setDeleteTeamModal({ open: true, team })}
                            className="p-1.5 rounded-lg hover:bg-red-100 text-red-500"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <Users className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500">No teams added yet</p>
              </div>
            )}
          </div>
        )}

        {/* Rules Tab */}
        {activeTab === 'rules' && (
          <div className="p-6">
            <div className="flex gap-3 mb-6">
              <Button icon={<Plus size={18} />} onClick={() => setRulesModal(true)}>
                Add Rule
              </Button>
            </div>

            <div className="space-y-3">
              <div className="p-4 rounded-xl bg-slate-100 border border-slate-200">
                <p className="text-sm text-slate-600">
                  <strong>Default:</strong> Bid increases by{' '}
                  <span className="text-amber-600 font-bold">{auction.bidIncreaseBy}</span> starting from{' '}
                  <span className="text-amber-600 font-bold">{auction.minimumBid}</span>
                </p>
              </div>

              {auction.bidRules?.map((rule, index) => (
                <div key={rule._id} className="p-4 rounded-xl bg-white border border-slate-200 flex items-center justify-between">
                  <p className="text-sm text-slate-600">
                    After <span className="text-amber-600 font-bold">{rule.afterAmount}</span>, increase by{' '}
                    <span className="text-amber-600 font-bold">{rule.increaseBy}</span>
                  </p>
                  <button
                    onClick={async () => {
                      try {
                        await auctionApi.deleteBidRule(auction._id, rule._id);
                        toast.success('Rule deleted');
                        fetchData();
                      } catch (error) {
                        toast.error('Failed to delete rule');
                      }
                    }}
                    className="p-1.5 rounded-lg hover:bg-red-100 text-red-500"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}

              {(!auction.bidRules || auction.bidRules.length === 0) && (
                <p className="text-center text-slate-500 py-4">No custom bid rules added</p>
              )}
            </div>
          </div>
        )}
      </Card>

      {/* Player Modal */}
      <Modal
        isOpen={playerModal.open}
        onClose={() => setPlayerModal({ open: false, player: null })}
        title={playerModal.player ? 'Edit Player' : 'Add Player'}
        size="lg"
      >
        <PlayerForm
          auctionId={id!}
          player={playerModal.player}
          onSuccess={() => {
            setPlayerModal({ open: false, player: null });
            fetchData();
          }}
          onCancel={() => setPlayerModal({ open: false, player: null })}
        />
      </Modal>

      {/* Team Modal */}
      <Modal
        isOpen={teamModal.open}
        onClose={() => setTeamModal({ open: false, team: null })}
        title={teamModal.team ? 'Edit Team' : 'Add Team'}
      >
        <TeamForm
          auctionId={id!}
          team={teamModal.team}
          totalPoints={auction.pointsPerTeam}
          onSuccess={() => {
            setTeamModal({ open: false, team: null });
            fetchData();
          }}
          onCancel={() => setTeamModal({ open: false, team: null })}
        />
      </Modal>

      {/* Bulk Import Modal */}
      <Modal isOpen={bulkModal} onClose={() => setBulkModal(false)} title="Bulk Import Players">
        <div className="space-y-4">
          <p className="text-slate-600">
            Upload an Excel file with player details. The file should have columns:
          </p>
          <div className="bg-slate-100 p-4 rounded-xl text-sm">
            <code>First Name, Last Name, Category, Phone, Club, Age, Note</code>
          </div>
          <input
            type="file"
            accept=".xlsx,.xls"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleBulkImport(file);
            }}
            className="w-full"
          />
        </div>
      </Modal>

      {/* Rules Modal */}
      <Modal isOpen={rulesModal} onClose={() => setRulesModal(false)} title="Add Bid Rule">
        <BidRulesForm
          auctionId={id!}
          onSuccess={() => {
            setRulesModal(false);
            fetchData();
          }}
          onCancel={() => setRulesModal(false)}
        />
      </Modal>

      {/* Delete Player Modal */}
      <Modal
        isOpen={deletePlayerModal.open}
        onClose={() => setDeletePlayerModal({ open: false, player: null })}
        title="Delete Player"
        size="sm"
      >
        <div className="text-center">
          <p className="text-slate-600 mb-6">
            Are you sure you want to delete{' '}
            <strong>
              {deletePlayerModal.player?.firstName} {deletePlayerModal.player?.lastName}
            </strong>
            ?
          </p>
          <div className="flex gap-3">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => setDeletePlayerModal({ open: false, player: null })}
            >
              Cancel
            </Button>
            <Button variant="danger" className="flex-1" onClick={handleDeletePlayer}>
              Delete
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete Team Modal */}
      <Modal
        isOpen={deleteTeamModal.open}
        onClose={() => setDeleteTeamModal({ open: false, team: null })}
        title="Delete Team"
        size="sm"
      >
        <div className="text-center">
          <p className="text-slate-600 mb-6">
            Are you sure you want to delete <strong>{deleteTeamModal.team?.name}</strong>?
          </p>
          <div className="flex gap-3">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => setDeleteTeamModal({ open: false, team: null })}
            >
              Cancel
            </Button>
            <Button variant="danger" className="flex-1" onClick={handleDeleteTeam}>
              Delete
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default AuctionDetail;
