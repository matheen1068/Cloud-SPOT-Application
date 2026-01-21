
export interface Instance {
  id: string;
  type: string;
  lifecycle: 'spot' | 'on-demand';
  account: string;
  region: string;
  state: string;
  asg: string | null;
  launchTime: string;
}

export interface ASGData {
  name: string;
  account: string;
  desired: number;
  min: number;
  max: number;
  instanceTypes: string[];
  spotCount: number;
  onDemandCount: number;
}

export interface AccountSummary {
  id: string;
  asgs: ASGData[];
  totalSpot: number;
  totalOnDemand: number;
}

export interface TimeframeData {
  timestamp: string;
  spotCount: number;
  onDemandCount: number;
}

export enum TimeRange {
  ONE_DAY = '1D',
  SEVEN_DAYS = '7D'
}

export interface AuthState {
  isLoggedIn: boolean;
  username: string | null;
  email: string | null;
}
