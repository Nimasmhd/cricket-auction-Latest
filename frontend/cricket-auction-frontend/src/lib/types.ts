export interface Auction {
  _id: string;
  name: string;
  logo: string;
  date: string;
  sportType: string;
  pointsPerTeam: number;
  minimumBid: number;
  bidIncreaseBy: number;
  playersPerTeam: number;
  status: 'upcoming' | 'in_progress' | 'completed';
  startTime?: string;
  endTime?: string;
  bidRules: BidRule[];
  createdAt: string;
}

export interface BidRule {
  _id: string;
  afterAmount: number;
  increaseBy: number;
}

export interface Player {
  _id: string;
  auctionId: string;
  firstName: string;
  lastName: string;
  picture: string;
  category: 'Batsman' | 'Bowler' | 'All Rounder' | 'Wicket Keeper';
  phoneNumber?: string;
  clubName?: string;
  age?: number;
  note?: string;
  status: 'pending' | 'sold' | 'unsold';
  soldTo?: Team;
  soldPrice: number;
  createdAt: string;
}

export interface Team {
  _id: string;
  auctionId: string;
  name: string;
  logo: string;
  totalPoints: number;
  remainingPoints: number;
  players: Player[];
  createdAt: string;
}

export interface DashboardStats {
  totalAuctions: number;
  totalPlayers: number;
  totalTeams: number;
  upcomingAuctions: Auction[];
  inProgressAuctions: Auction[];
  completedAuctions: Auction[];
}

export interface AuctionSummary {
  totalPlayers: number;
  soldCount: number;
  unsoldCount: number;
  pendingCount: number;
  soldPlayers: Player[];
  unsoldPlayers: Player[];
  pendingPlayers: Player[];
  teams: Team[];
}
