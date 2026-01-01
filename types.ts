
export interface WeightedItem {
  id: string;
  text: string;
  weight: number; // 1-10
}

export interface Decision {
  id: string;
  dilemma: string;
  pros: WeightedItem[];
  cons: WeightedItem[];
  mode: 'Standard' | 'Quick';
  recommendation?: string;
  explanation?: string;
  confidence?: number;
  outcome?: 'Followed' | 'Ignored' | 'Pending';
  createdAt: number;
}

export interface DecisionResult {
  recommendation: string;
  explanation: string;
  confidence: number;
}
