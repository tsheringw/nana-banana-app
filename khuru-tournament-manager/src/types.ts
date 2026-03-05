export interface Member {
  id: string | number;
  team_id: string | number;
  name: string;
}

export interface Team {
  id: string | number;
  name: string;
  members: Member[];
}

export interface Match {
  id: string | number;
  name: string;
  date: string;
  isLocked?: boolean;
}

export interface Range {
  id: string | number;
  match_id: string | number;
  range_number: number;
  teams: Team[];
}

export interface IndividualScore {
  id: string | number;
  range_id: string | number;
  member_id: string | number;
  k: number;
  kk: number;
  kb: number;
  kkb: number;
  kkbb: number;
}

export interface TeamPerformance {
  id: string | number;
  range_id: string | number;
  team_id: string | number;
  total_score: number;
}

export interface MemberStats {
  id: string | number;
  name: string;
  team_name: string;
  total_k: number;
  total_kk: number;
  total_kb: number;
  total_kkb: number;
  total_kkbb: number;
}

export interface TeamStats {
  id: string | number;
  name: string;
  total_points: number;
}

export interface User {
  id: string | number;
  username: string;
  role: 'admin' | 'pointer';
}
