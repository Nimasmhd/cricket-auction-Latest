import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Trophy, Users, UserCircle, Play, Pause, ArrowLeft,
  Check, X, ChevronUp, ChevronDown, Clock, Download,
  RefreshCw, AlertCircle, BarChart3, Maximize, Minimize, Sun, Moon, Undo2
} from 'lucide-react';
import { auctionApi, playerApi, teamApi } from '@/lib/api';
import { Auction, Player, Team, AuctionSummary } from '@/lib/types';
import Card from '../common/Card';
import Button from '../common/Button';
import Loading from '../common/Loading';
import Modal from '../common/Modal';
import toast from 'react-hot-toast';
import { saveAs } from 'file-saver';

// Type for tracking bid history for undo functionality
interface BidHistoryEntry {
  type: 'sold' | 'unsold';
  player: Player;
  team?: Team; // Only for sold players
  soldPrice?: number; // Only for sold players
  previousPendingPlayers: Player[];
  previousPlayerIndex: number;
}

const BiddingDashboard = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [auction, setAuction] = useState<Auction | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [pendingPlayers, setPendingPlayers] = useState<Player[]>([]);
  const [currentPlayer, setCurrentPlayer] = useState<Player | null>(null);
  const [currentPlayerIndex, setCurrentPlayerIndex] = useState(0);
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  const [currentBid, setCurrentBid] = useState(0);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  // Sold/Unsold animation state
  const [playerStatus, setPlayerStatus] = useState<'bidding' | 'sold' | 'unsold'>('bidding');
  const [soldToTeam, setSoldToTeam] = useState<Team | null>(null);

  // Timer
  const [elapsedTime, setElapsedTime] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Modals
  const [summaryModal, setSummaryModal] = useState(false);
  const [endModal, setEndModal] = useState(false);
  const [unsoldModal, setUnsoldModal] = useState(false);
  const [undoModal, setUndoModal] = useState(false);
  const [summary, setSummary] = useState<AuctionSummary | null>(null);

  // Fullscreen state
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Dark/Light mode state
  const [isDarkMode, setIsDarkMode] = useState(true);

  // *** UNDO FUNCTIONALITY - Bid History Stack ***
  const [bidHistory, setBidHistory] = useState<BidHistoryEntry[]>([]);

  // Fullscreen toggle function
  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => {
        setIsFullscreen(true);
      }).catch((err) => {
        toast.error(`Fullscreen error: ${err.message}`);
      });
    } else {
      document.exitFullscreen().then(() => {
        setIsFullscreen(false);
      });
    }
  }, []);

  // Listen for fullscreen change events
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  // Keyboard shortcuts (F11 for fullscreen, F2 for theme toggle, Ctrl+Z for undo)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F11') {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key === 'F2') {
        e.preventDefault();
        setIsDarkMode(prev => !prev);
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault();
        if (bidHistory.length > 0 && !processing && playerStatus === 'bidding') {
          setUndoModal(true);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [toggleFullscreen, bidHistory.length, processing, playerStatus]);

  useEffect(() => {
    if (id) {
      fetchData();
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [id]);

  useEffect(() => {
    // Start timer when auction loads
    if (auction?.startTime) {
      const startTime = new Date(auction.startTime).getTime();
      timerRef.current = setInterval(() => {
        setElapsedTime(Math.floor((Date.now() - startTime) / 1000));
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [auction?.startTime]);

  const fetchData = async () => {
    try {
      const [auctionRes, teamsRes, playersRes] = await Promise.all([
        auctionApi.getById(id!),
        teamApi.getByAuction(id!),
        playerApi.getPending(id!),
      ]);

      setAuction(auctionRes.data);
      setTeams(teamsRes.data);
      setPendingPlayers(playersRes.data);

      if (playersRes.data.length > 0) {
        setCurrentPlayer(playersRes.data[0]);
        setCurrentBid(auctionRes.data.minimumBid);
      }
    } catch (error) {
      toast.error('Failed to load auction data');
      navigate('/auctions');
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getBidIncrement = (bid: number): number => {
    if (!auction) return 0;

    // Check custom rules in reverse order (highest amount first)
    const sortedRules = [...(auction.bidRules || [])].sort((a, b) => b.afterAmount - a.afterAmount);

    for (const rule of sortedRules) {
      if (bid >= rule.afterAmount) {
        return rule.increaseBy;
      }
    }

    return auction.bidIncreaseBy;
  };

  const canTeamBid = (team: Team): boolean => {
    if (!auction) return false;

    const teamPlayersCount = team.players?.length || 0;
  
    if (teamPlayersCount >= auction.playersPerTeam) {
      return false;
    }
  
    const isFirstBid = selectedTeam === null;
  
    const nextBid = isFirstBid
      ? currentBid
      : currentBid + getBidIncrement(currentBid);
  
  
    // Reserve points for remaining players
    const remainingSlots =
      auction.playersPerTeam - teamPlayersCount - 1;
  
    const minReserve =
      remainingSlots > 0
        ? remainingSlots * auction.minimumBid
        : 0;

    return team.remainingPoints >= nextBid + minReserve;
  };

  // Get reason why team can't bid
  const getTeamBidStatus = (team: Team): { canBid: boolean; reason?: string } => {
    if (!auction) return { canBid: false, reason: 'No auction data' };

    const teamPlayersCount = team.players?.length || 0;

    // NEW RULE: If team has reached max players AND has any points remaining, they can't bid
    if (teamPlayersCount >= auction.playersPerTeam && team.remainingPoints > 0) {
      return { canBid: false, reason: 'Team full (max players reached)' };
    }

    // If team already has max players, they can't bid
    if (teamPlayersCount >= auction.playersPerTeam) {
      return { canBid: false, reason: 'Team full' };
    }
    const isFirstBid = selectedTeam === null;

    const nextBid = isFirstBid
      ? currentBid
      : currentBid + getBidIncrement(currentBid);

    // const increment = getBidIncrement(currentBid);
    // const nextBid = currentBid + increment;

    // Calculate minimum reserve for remaining players
    const remainingSlots = auction.playersPerTeam - teamPlayersCount - 1;
    const minReserve = remainingSlots > 0 ? remainingSlots * auction.minimumBid : 0;

    if (team.remainingPoints < nextBid + minReserve) {
      return { canBid: false, reason: 'Insufficient points' };
    }

    return { canBid: true };
  };

  const handleTeamSelect = (team: Team) => {
    const status = getTeamBidStatus(team);
    if (!status.canBid) {
      toast.error(`${team.name}: ${status.reason}`);
      return;
    }

    // Only increase bid if a different team is bidding (not the first selection)
    if (selectedTeam && selectedTeam._id !== team._id) {
      // Different team is bidding - increase the bid
      const increment = getBidIncrement(currentBid);
      setCurrentBid(currentBid + increment);
    }
    // If no team was selected before (first bid) or same team clicked, keep current bid

    setSelectedTeam(team);
  };

  const handleSold = async () => {
    if (!currentPlayer || !selectedTeam) {
      toast.error('Please select a team first');
      return;
    }

    setProcessing(true);
    try {
      // *** Save current state to history BEFORE making API call ***
      const historyEntry: BidHistoryEntry = {
        type: 'sold',
        player: currentPlayer,
        team: selectedTeam,
        soldPrice: currentBid,
        previousPendingPlayers: [...pendingPlayers],
        previousPlayerIndex: currentPlayerIndex,
      };

      await playerApi.sell(currentPlayer._id, selectedTeam._id, currentBid);

      // Add to history stack after successful API call
      setBidHistory(prev => [...prev, historyEntry]);

      // Show sold animation
      setSoldToTeam(selectedTeam);
      setPlayerStatus('sold');
      toast.success(`${currentPlayer.firstName} ${currentPlayer.lastName} SOLD to ${selectedTeam.name} for ${currentBid}!`);

      // Wait for animation then move to next player
      setTimeout(async () => {
        moveToNextPlayer();
        setPlayerStatus('bidding');
        setSoldToTeam(null);

        // Refresh teams data
        const teamsRes = await teamApi.getByAuction(id!);
        setTeams(teamsRes.data);
      }, 2000);
    } catch (error) {
      toast.error('Failed to complete sale');
    } finally {
      setProcessing(false);
    }
  };

  const handleUnsold = async () => {
    if (!currentPlayer) return;

    setProcessing(true);
    try {
      // *** Save current state to history BEFORE making API call ***
      const historyEntry: BidHistoryEntry = {
        type: 'unsold',
        player: currentPlayer,
        previousPendingPlayers: [...pendingPlayers],
        previousPlayerIndex: currentPlayerIndex,
      };

      await playerApi.unsold(currentPlayer._id);

      // Add to history stack after successful API call
      setBidHistory(prev => [...prev, historyEntry]);

      // Show unsold animation
      setPlayerStatus('unsold');
      toast.error(`${currentPlayer.firstName} ${currentPlayer.lastName} UNSOLD`);

      // Wait for animation then move to next player
      setTimeout(() => {
        moveToNextPlayer();
        setPlayerStatus('bidding');
      }, 2000);
    } catch (error) {
      toast.error('Failed to mark as unsold');
    } finally {
      setProcessing(false);
    }
  };

  // *** UNDO FUNCTIONALITY - Handle Undo ***
  const handleUndo = async () => {
    if (bidHistory.length === 0) {
      toast.error('Nothing to undo');
      return;
    }

    setProcessing(true);
    setUndoModal(false);

    try {
      const lastEntry = bidHistory[bidHistory.length - 1];

      if (lastEntry.type === 'sold') {
        // Undo a sold player - call API to reverse the sale
        await playerApi.undoSale(lastEntry.player._id);

        toast.success(`Undo: ${lastEntry.player.firstName} ${lastEntry.player.lastName} sale reversed`);
      } else {
        // Undo an unsold player - call API to reset to pending
        await playerApi.resetToPending(lastEntry.player._id);

        toast.success(`Undo: ${lastEntry.player.firstName} ${lastEntry.player.lastName} returned to bidding`);
      }

      // Restore previous state
      setPendingPlayers(lastEntry.previousPendingPlayers);
      setCurrentPlayer(lastEntry.player);
      setCurrentPlayerIndex(lastEntry.previousPlayerIndex);
      setCurrentBid(auction?.minimumBid || 0);
      setSelectedTeam(null);
      setPlayerStatus('bidding');

      // Remove the last entry from history
      setBidHistory(prev => prev.slice(0, -1));

      // Refresh teams data
      const teamsRes = await teamApi.getByAuction(id!);
      setTeams(teamsRes.data);

    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to undo action');
    } finally {
      setProcessing(false);
    }
  };

  const moveToNextPlayer = () => {
    const newPending = pendingPlayers.filter((p) => p._id !== currentPlayer?._id);
    setPendingPlayers(newPending);

    if (newPending.length > 0) {
      const nextIndex = Math.min(currentPlayerIndex, newPending.length - 1);
      setCurrentPlayer(newPending[nextIndex]);
      setCurrentPlayerIndex(nextIndex);
      setCurrentBid(auction?.minimumBid || 0);
      setSelectedTeam(null);
    } else {
      setCurrentPlayer(null);
      setSelectedTeam(null);
    }
  };

  const handleViewSummary = async () => {
    try {
      const res = await playerApi.getSummary(id!);
      setSummary(res.data);
      setSummaryModal(true);
    } catch (error) {
      toast.error('Failed to load summary');
    }
  };

  const handleEndAuction = async () => {
    try {
      await auctionApi.end(id!);
      toast.success('Auction ended!');
      navigate(`/auctions/${id}`);
    } catch (error) {
      toast.error('Failed to end auction');
    }
  };

  const handleResetUnsold = async () => {
    try {
      await playerApi.resetUnsold(id!);
      toast.success('Unsold players reset to pending');
      fetchData();
      setUnsoldModal(false);
      // Clear bid history when resetting unsold (optional - you may want to keep it)
      setBidHistory([]);
    } catch (error) {
      toast.error('Failed to reset unsold players');
    }
  };

  const handleExportResults = async () => {
    try {
      const res = await playerApi.exportExcel(id!);
      saveAs(res.data, `${auction?.name}_results.xlsx`);
      toast.success('Results exported');
    } catch (error) {
      toast.error('Failed to export results');
    }
  };

  // Get the last undo entry for display
  const getLastUndoInfo = (): string => {
    if (bidHistory.length === 0) return '';
    const last = bidHistory[bidHistory.length - 1];
    if (last.type === 'sold') {
      return `${last.player.firstName} ${last.player.lastName} → ${last.team?.name} (${last.soldPrice})`;
    }
    return `${last.player.firstName} ${last.player.lastName} (Unsold)`;
  };

  if (loading) return <Loading size="lg" text="Loading auction..." />;
  if (!auction) return null;

  // Theme classes
  const themeClasses = isDarkMode
    ? 'bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900'
    : 'bg-gradient-to-br from-gray-100 via-white to-gray-200';

  const textPrimaryClass = isDarkMode ? 'text-white' : 'text-slate-800';
  const textSecondaryClass = isDarkMode ? 'text-white/60' : 'text-slate-500';
  const cardBgClass = isDarkMode ? 'bg-white/10' : 'bg-white shadow-lg';
  const cardBorderClass = isDarkMode ? 'border-white/10' : 'border-slate-200';
  const buttonBgClass = isDarkMode ? 'bg-white/10 hover:bg-white/20' : 'bg-slate-100 hover:bg-slate-200';

  return (
    <div className={`min-h-screen ${themeClasses} -m-4 lg:-m-6 p-4 lg:p-6 flex flex-col transition-colors duration-300`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate(`/auctions/${id}`)}
            className={`p-2 rounded-xl ${buttonBgClass} transition-colors`}
          >
            <ArrowLeft size={24} className={textPrimaryClass} />
          </button>

          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center overflow-hidden">
              {auction.logo ? (
                <img src={auction.logo} alt={auction.name} className="w-full h-full object-cover" />
              ) : (
                <Trophy className="text-white" size={24} />
              )}
            </div>
            <div>
              <h1 className={`text-xl font-bold ${textPrimaryClass}`}>{auction.name}</h1>
              <p className={`${textSecondaryClass} text-sm`}>Live Auction</p>
            </div>
          </div>
        </div>

        {/* Timer */}
        <div className={`flex items-center gap-2 ${buttonBgClass} px-4 py-2 rounded-xl`}>
          <Clock className="text-amber-400" size={20} />
          <span className={`text-2xl font-mono font-bold ${textPrimaryClass}`}>{formatTime(elapsedTime)}</span>
        </div>

        <div className="flex gap-3">
          {/* *** UNDO BUTTON *** */}
          <button
            onClick={() => setUndoModal(true)}
            disabled={bidHistory.length === 0 || processing || playerStatus !== 'bidding'}
            className={`p-2 rounded-xl transition-colors flex items-center gap-2 ${
              bidHistory.length > 0 && playerStatus === 'bidding'
                ? 'bg-orange-500/20 hover:bg-orange-500/30 text-orange-400 border border-orange-500/30'
                : isDarkMode
                ? 'bg-white/5 text-white/20 cursor-not-allowed'
                : 'bg-slate-100 text-slate-300 cursor-not-allowed'
            }`}
            title={bidHistory.length > 0 ? `Undo: ${getLastUndoInfo()} (Ctrl+Z)` : 'Nothing to undo'}
          >
            <Undo2 size={20} />
            {bidHistory.length > 0 && (
              <span className="text-sm font-medium">{bidHistory.length}</span>
            )}
          </button>

          {/* Dark/Light Mode Toggle */}
          <button
            onClick={() => setIsDarkMode(!isDarkMode)}
            className={`p-2 rounded-xl ${buttonBgClass} transition-colors`}
            title={isDarkMode ? 'Switch to Light Mode (F2)' : 'Switch to Dark Mode (F2)'}
          >
            {isDarkMode ? (
              <Sun size={24} className="text-amber-400" />
            ) : (
              <Moon size={24} className="text-slate-600" />
            )}
          </button>

          {/* Fullscreen Toggle */}
          <button
            onClick={toggleFullscreen}
            className={`p-2 rounded-xl ${buttonBgClass} transition-colors`}
            title={isFullscreen ? 'Exit Fullscreen (F11)' : 'Enter Fullscreen (F11)'}
          >
            {isFullscreen ? (
              <Minimize size={24} className={textPrimaryClass} />
            ) : (
              <Maximize size={24} className={textPrimaryClass} />
            )}
          </button>


          <Button variant="outline" icon={<BarChart3 size={18} />} onClick={handleViewSummary}>
            Summary
          </Button>
          <Button variant="danger" icon={<X size={18} />} onClick={() => setEndModal(true)}>
            End Auction
          </Button>
        </div>
      </div>

      {/* Main Content Area */}
      {currentPlayer ? (
        <div className="flex-1 flex flex-col">
          {/* Main 3-Column Layout */}
          <div className="flex-1 grid grid-cols-12 gap-6 mb-6">

            {/* LEFT - Full Player Image */}
            <div className="col-span-4 flex items-center justify-center">
              <div className="relative w-full max-w-md">
                <div
                  className={`relative w-[450px] h-[500px] rounded-3xl overflow-hidden transition-all duration-500 ${
                    playerStatus === 'sold'
                      ? 'border-4 border-green-400 shadow-[0_0_30px_rgba(74,222,128,0.6),0_0_60px_rgba(74,222,128,0.4),0_0_90px_rgba(74,222,128,0.2)]'
                      : playerStatus === 'unsold'
                      ? 'border-4 border-red-500 shadow-[0_0_30px_rgba(239,68,68,0.6),0_0_60px_rgba(239,68,68,0.4),0_0_90px_rgba(239,68,68,0.2)]'
                      : isDarkMode
                      ? 'border-4 border-white/20'
                      : 'border-4 border-slate-300'
                  }`}
                  style={{
                    animation: playerStatus !== 'bidding' ? 'pulse-glow 1s ease-in-out infinite' : 'none'
                  }}
                >
                  {currentPlayer.picture ? (
                    <img
                      src={currentPlayer.picture}
                      alt={currentPlayer.firstName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center">
                      <UserCircle className="text-white" size={150} />
                    </div>
                  )}

                  {/* Sold Overlay */}
                  {playerStatus === 'sold' && soldToTeam && (
                    <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center animate-fade-in">
                      <div className="w-32 h-32 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center overflow-hidden mb-4 border-4 border-green-400">
                        {soldToTeam.logo ? (
                          <img src={soldToTeam.logo} alt={soldToTeam.name} className="w-full h-full object-cover" />
                        ) : (
                          <Users className="text-white" size={60} />
                        )}
                      </div>
                      <p className="text-3xl font-bold text-green-400 uppercase tracking-wider">SOLD</p>
                      <p className="text-xl text-white mt-2">{soldToTeam.name}</p>
                    </div>
                  )}

                  {/* Unsold Overlay */}
                  {playerStatus === 'unsold' && (
                    <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center animate-fade-in">
                      <X className="text-red-500 mb-4" size={100} />
                      <p className="text-4xl font-bold text-red-500 uppercase tracking-wider">UNSOLD</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* CENTER - Player Info & Actions */}
            <div className="col-span-5 flex flex-col justify-center">
              <div className={`${cardBgClass} backdrop-blur rounded-3xl p-8`}>
                {/* Player Name */}
                <h2 className={`text-5xl font-bold ${textPrimaryClass} mb-4 text-center`}>
                  {currentPlayer.firstName} {currentPlayer.lastName}
                </h2>

                {/* Player Details Grid */}
                <div className="grid grid-cols-2 gap-4 mb-6">
                  {currentPlayer.clubName && (
                    <div className={`${isDarkMode ? 'bg-white/10' : 'bg-slate-100'} rounded-xl p-4 text-center`}>
                      <p className={`${textSecondaryClass} text-sm mb-1`}>Club</p>
                      <p className={`${textPrimaryClass} font-semibold text-lg`}>{currentPlayer.clubName}</p>
                    </div>
                  )}
                  {currentPlayer.age && (
                    <div className={`${isDarkMode ? 'bg-white/10' : 'bg-slate-100'} rounded-xl p-4 text-center`}>
                      <p className={`${textSecondaryClass} text-sm mb-1`}>Age</p>
                      <p className={`${textPrimaryClass} font-semibold text-lg`}>{currentPlayer.age} years</p>
                    </div>
                  )}
                  <div className="bg-gradient-to-br from-blue-500/30 to-indigo-600/30 rounded-xl p-4 text-center">
                    <p className={`${textSecondaryClass} text-sm mb-1`}>Category</p>
                    <p className="text-blue-300 font-bold text-lg">{currentPlayer.category}</p>
                  </div>
                  {currentPlayer.note && (
                    <div className={`${isDarkMode ? 'bg-white/10' : 'bg-slate-100'} rounded-xl p-4 text-center`}>
                      <p className={`${textSecondaryClass} text-sm mb-1`}>Note</p>
                      <p className={`${isDarkMode ? 'text-white/80' : 'text-slate-600'} text-sm italic`}>"{currentPlayer.note}"</p>
                    </div>
                  )}
                </div>

                {/* Current Bid Display */}
                <div className="bg-gradient-to-br from-amber-500/20 to-orange-500/20 rounded-2xl p-6 mb-6 text-center border border-amber-500/30">
                  <p className={`${textSecondaryClass} text-sm mb-2`}>Current Bid</p>
                  <p className="text-6xl font-bold text-amber-400">{currentBid.toLocaleString()}</p>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-4">
                  <button
                    onClick={handleSold}
                    disabled={!selectedTeam || processing || playerStatus !== 'bidding'}
                    className={`flex-1 py-5 rounded-2xl text-2xl font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-3 ${
                      selectedTeam && playerStatus === 'bidding'
                        ? 'bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white shadow-lg shadow-green-500/30 hover:shadow-green-500/50'
                        : isDarkMode
                        ? 'bg-white/10 text-white/30 cursor-not-allowed'
                        : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <Check size={28} />
                    SOLD
                  </button>
                  <button
                    onClick={handleUnsold}
                    disabled={processing || playerStatus !== 'bidding'}
                    className={`flex-1 py-5 rounded-2xl text-2xl font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-3 ${
                      playerStatus === 'bidding'
                        ? 'bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-600 hover:to-rose-700 text-white shadow-lg shadow-red-500/30 hover:shadow-red-500/50'
                        : isDarkMode
                        ? 'bg-white/10 text-white/30 cursor-not-allowed'
                        : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <X size={28} />
                    UNSOLD
                  </button>
                </div>
              </div>
            </div>

            {/* RIGHT - Selected Team Info */}
            <div className="col-span-3 flex items-center">
              <div className={`w-full ${cardBgClass} backdrop-blur rounded-3xl p-6 border ${cardBorderClass}`}>
                <h3 className={`${textSecondaryClass} text-sm uppercase tracking-wider mb-4 text-center`}>
                  Current Bidding Team
                </h3>

                {selectedTeam ? (
                  <div className="text-center">
                    {/* Team Logo */}
                    <div className="w-28 h-28 mx-auto rounded-2xl bg-gradient-to-br from-amber-500/30 to-orange-500/30 flex items-center justify-center overflow-hidden mb-4 border-2 border-amber-500/50">
                      {selectedTeam.logo ? (
                        <img src={selectedTeam.logo} alt={selectedTeam.name} className="w-full h-full object-cover" />
                      ) : (
                        <Users className="text-amber-400" size={50} />
                      )}
                    </div>

                    {/* Team Name */}
                    <h4 className={`text-2xl font-bold ${textPrimaryClass} mb-6`}>{selectedTeam.name}</h4>

                    {/* Stats */}
                    <div className="space-y-4">
                      <div className={`${isDarkMode ? 'bg-white/10' : 'bg-slate-100'} rounded-xl p-4`}>
                        <p className={`${textSecondaryClass} text-xs uppercase mb-1`}>Remaining Budget</p>
                        <p className="text-2xl font-bold text-amber-400">
                          {(selectedTeam.remainingPoints - currentBid).toLocaleString()}
                        </p>
                        <p className={`${isDarkMode ? 'text-white/40' : 'text-slate-400'} text-xs mt-1`}>after this bid</p>
                      </div>

                      <div className={`${isDarkMode ? 'bg-white/10' : 'bg-slate-100'} rounded-xl p-4`}>
                        <p className={`${textSecondaryClass} text-xs uppercase mb-1`}>Players Acquired</p>
                        <p className="text-2xl font-bold text-emerald-400">
                          {selectedTeam.players?.length || 0}
                        </p>
                        <p className={`${isDarkMode ? 'text-white/40' : 'text-slate-400'} text-xs mt-1`}>
                          of {auction.playersPerTeam} max
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <div className={`w-20 h-20 mx-auto rounded-2xl ${isDarkMode ? 'bg-white/5' : 'bg-slate-100'} flex items-center justify-center mb-4`}>
                      <Users className={isDarkMode ? 'text-white/20' : 'text-slate-300'} size={40} />
                    </div>
                    <p className={isDarkMode ? 'text-white/30' : 'text-slate-400'}>Select a team to bid</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* BOTTOM - Teams Navigation Bar */}
          <div className={`${isDarkMode ? 'bg-white/5' : 'bg-white shadow-lg'} backdrop-blur rounded-2xl p-4`}>
            <div className="flex gap-3 overflow-x-auto pb-2">
              {teams.map((team) => {
                const isSelected = selectedTeam?._id === team._id;
                const bidStatus = getTeamBidStatus(team);
                const canBid = bidStatus.canBid;
                const playerCount = team.players?.length || 0;
                const isTeamFull = playerCount >= auction.playersPerTeam;

                return (
                  <button
                    key={team._id}
                    onClick={() => currentPlayer && playerStatus === 'bidding' && handleTeamSelect(team)}
                    disabled={!canBid || playerStatus !== 'bidding'}
                    className={`flex-shrink-0 p-4 rounded-xl transition-all min-w-[180px] relative ${
                      isSelected
                        ? 'bg-gradient-to-br from-amber-500 to-orange-500 scale-105 shadow-xl shadow-amber-500/30'
                        : canBid && playerStatus === 'bidding'
                        ? isDarkMode
                          ? 'bg-white/10 hover:bg-white/20 hover:scale-102'
                          : 'bg-slate-100 hover:bg-slate-200 hover:scale-102'
                        : isDarkMode
                        ? 'bg-white/5 opacity-50 cursor-not-allowed'
                        : 'bg-slate-50 opacity-50 cursor-not-allowed'
                    }`}
                    title={!canBid ? bidStatus.reason : ''}
                  >
                    {/* Team Full Badge */}
                    {isTeamFull && (
                      <div className="absolute -top-2 -right-2 bg-red-500 text-white text-xs px-2 py-1 rounded-full font-bold">
                        FULL
                      </div>
                    )}
                    <div className="flex items-center gap-3">
                      <div className={`w-14 h-14 rounded-xl ${isDarkMode ? 'bg-white/20' : 'bg-slate-200'} flex items-center justify-center overflow-hidden flex-shrink-0`}>
                        {team.logo ? (
                          <img src={team.logo} alt={team.name} className="w-full h-full object-cover" />
                        ) : (
                          <Users className={isSelected ? 'text-white' : textPrimaryClass} size={24} />
                        )}
                      </div>
                      <div className="text-left">
                        <p className={`${isSelected ? 'text-white' : textPrimaryClass} font-bold text-base truncate`}>{team.name}</p>
                        <p className={`text-sm font-bold ${isSelected ? 'text-white' : 'text-amber-400'}`}>
                          {team.remainingPoints.toLocaleString()}
                        </p>
                        <p className={`text-xs ${isSelected ? 'text-white/80' : textSecondaryClass}`}>
                          {playerCount}/{auction.playersPerTeam} players
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        /* No More Players */
        <Card className={`p-12 text-center ${cardBgClass} backdrop-blur border-0 flex-1 flex flex-col items-center justify-center`}>
          <Trophy className="w-20 h-20 text-amber-400 mx-auto mb-4" />
          <h2 className={`text-2xl font-bold ${textPrimaryClass} mb-2`}>All Players Processed!</h2>
          <p className={`${textSecondaryClass} mb-6`}>The auction round is complete.</p>
          <div className="flex gap-4 justify-center">
            {/* Undo button for when all players processed */}
            {bidHistory.length > 0 && (
              <Button
                variant="outline"
                icon={<Undo2 size={18} />}
                onClick={() => setUndoModal(true)}
                className="border-orange-500/50 text-orange-400 hover:bg-orange-500/10"
              >
                Undo Last ({bidHistory.length})
              </Button>
            )}
            <Button variant="outline" icon={<BarChart3 size={18} />} onClick={handleViewSummary}>
              View Summary
            </Button>
            <Button icon={<RefreshCw size={18} />} onClick={() => setUnsoldModal(true)}>
              Re-auction Unsold
            </Button>
            <Button variant="danger" icon={<X size={18} />} onClick={() => setEndModal(true)}>
              End Auction
            </Button>
          </div>
        </Card>
      )}

      {/* Summary Modal */}
      <Modal isOpen={summaryModal} onClose={() => setSummaryModal(false)} title="Auction Summary" size="xl">
        {summary && (
          <div className="space-y-6">
            {/* Stats */}
            <div className="grid grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-slate-100 text-center">
                <p className="text-2xl font-bold text-slate-800">{summary.totalPlayers}</p>
                <p className="text-sm text-slate-500">Total</p>
              </div>
              <div className="p-4 rounded-xl bg-emerald-100 text-center">
                <p className="text-2xl font-bold text-emerald-700">{summary.soldCount}</p>
                <p className="text-sm text-emerald-600">Sold</p>
              </div>
              <div className="p-4 rounded-xl bg-red-100 text-center">
                <p className="text-2xl font-bold text-red-700">{summary.unsoldCount}</p>
                <p className="text-sm text-red-600">Unsold</p>
              </div>
              <div className="p-4 rounded-xl bg-blue-100 text-center">
                <p className="text-2xl font-bold text-blue-700">{summary.pendingCount}</p>
                <p className="text-sm text-blue-600">Pending</p>
              </div>
            </div>

            {/* Teams with Players */}
            <div>
              <h3 className="font-semibold text-slate-800 mb-3">Teams</h3>
              <div className="space-y-3">
                {summary.teams.map((team) => (
                  <div key={team._id} className="p-4 rounded-xl border border-slate-200">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center overflow-hidden">
                          {team.logo ? (
                            <img src={team.logo} alt={team.name} className="w-full h-full object-cover" />
                          ) : (
                            <Users className="text-white" size={18} />
                          )}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-800">{team.name}</p>
                          <p className="text-sm text-slate-500">
                            {team.players?.length || 0} players | {team.remainingPoints.toLocaleString()} points left
                          </p>
                        </div>
                      </div>
                    </div>
                    {team.players && team.players.length > 0 && (
                      <div className="mt-2 pl-13 flex flex-wrap gap-2">
                        {team.players.map((player: any) => (
                          <span key={player._id} className="px-2 py-1 rounded-lg bg-slate-100 text-xs text-slate-600">
                            {player.firstName} {player.lastName} ({player.soldPrice})
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <Button icon={<Download size={18} />} onClick={handleExportResults} className="w-full">
              Download Results (Excel)
            </Button>
          </div>
        )}
      </Modal>

      {/* End Auction Modal */}
      <Modal isOpen={endModal} onClose={() => setEndModal(false)} title="End Auction" size="sm">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <p className="text-slate-600 mb-6">
            Are you sure you want to end this auction? This action cannot be undone.
          </p>
          <div className="flex gap-3">
            <Button variant="outline" className="flex-1" onClick={() => setEndModal(false)}>
              Cancel
            </Button>
            <Button variant="danger" className="flex-1" onClick={handleEndAuction}>
              End Auction
            </Button>
          </div>
        </div>
      </Modal>

      {/* Unsold Modal */}
      <Modal isOpen={unsoldModal} onClose={() => setUnsoldModal(false)} title="Re-auction Unsold Players" size="sm">
        <div className="text-center">
          <RefreshCw className="w-16 h-16 text-amber-500 mx-auto mb-4" />
          <p className="text-slate-600 mb-6">
            This will move all unsold players back to the pending queue for another round of bidding.
          </p>
          <div className="flex gap-3">
            <Button variant="outline" className="flex-1" onClick={() => setUnsoldModal(false)}>
              Cancel
            </Button>
            <Button className="flex-1" onClick={handleResetUnsold}>
              Re-auction
            </Button>
          </div>
        </div>
      </Modal>

      {/* *** UNDO CONFIRMATION MODAL *** */}
      <Modal isOpen={undoModal} onClose={() => setUndoModal(false)} title="Undo Last Action" size="sm">
        <div className="text-center">
          <Undo2 className="w-16 h-16 text-orange-500 mx-auto mb-4" />
          {bidHistory.length > 0 && (
            <>
              <p className="text-slate-800 font-semibold mb-2">
                {bidHistory[bidHistory.length - 1].type === 'sold' ? 'Reverse Sale:' : 'Reverse Unsold:'}
              </p>
              <div className="p-4 rounded-xl bg-slate-100 mb-4">
                <p className="text-lg font-bold text-slate-800">
                  {bidHistory[bidHistory.length - 1].player.firstName} {bidHistory[bidHistory.length - 1].player.lastName}
                </p>
                {bidHistory[bidHistory.length - 1].type === 'sold' && (
                  <p className="text-sm text-slate-600">
                    Sold to {bidHistory[bidHistory.length - 1].team?.name} for {bidHistory[bidHistory.length - 1].soldPrice?.toLocaleString()}
                  </p>
                )}
                {bidHistory[bidHistory.length - 1].type === 'unsold' && (
                  <p className="text-sm text-slate-600">Marked as Unsold</p>
                )}
              </div>
              <p className="text-slate-600 mb-6">
                This will revert the player back to bidding status and restore the previous state.
              </p>
            </>
          )}
          <div className="flex gap-3">
            <Button variant="outline" className="flex-1" onClick={() => setUndoModal(false)}>
              Cancel
            </Button>
            <Button
              className="flex-1 bg-orange-500 hover:bg-orange-600"
              onClick={handleUndo}
              disabled={processing}
            >
              {processing ? 'Undoing...' : 'Confirm Undo'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Custom Animations */}
      <style>{`
        @keyframes pulse-glow {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.8; }
        }

        @keyframes fade-in {
          from { opacity: 0; transform: scale(0.9); }
          to { opacity: 1; transform: scale(1); }
        }

        .animate-fade-in {
          animation: fade-in 0.3s ease-out forwards;
        }

        .hover\:scale-102:hover {
          transform: scale(1.02);
        }
      `}</style>
    </div>
  );
};

export default BiddingDashboard;
