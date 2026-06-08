export interface User {
  id: number;
  name: string;
  email: string;
  cigarettesPerPack?: number;
  pricePerPack?: number;
  cigarettesPerDayBaseline?: number;
  level?: number;
  experiencePoints?: number;
  xpForNextLevel?: number;
  createdAt?: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface SmokingRecord {
  id: number;
  user_id: number;
  smoked_at: string;
  notes: string | null;
  created_at: string;
}

export interface DashboardData {
  today: number;
  week: number;
  month: number;
  dailyLimit: number;
  dailyProgress: number;
  spentToday: number;
  spentWeek: number;
  spentMonth: number;
  savedMoney: number;
  smokeFreeTime: {
    days: number;
    hours: number;
    minutes: number;
    totalMinutes: number;
  };
  pricePerCigarette: number;
  level: number;
  experiencePoints: number;
}

export interface Goals {
  dailyLimit: number;
  weeklyLimit: number;
  gradualReductionEnabled: boolean;
  reductionPercentage: number;
  startDate: string;
  currentDailyLimit: number;
  todayCount: number;
  weekCount: number;
  dailyProgress: number;
  weeklyProgress: number;
}

export interface DailyStat {
  date: string;
  count: number;
}

export interface WeeklyStat {
  week: number;
  count: number;
  weekStart: string;
}

export interface MonthlyComparison {
  currentMonth: number;
  previousMonth: number;
  changePercent: number;
  trend: 'reducing' | 'increasing' | 'stable';
}

export interface Achievement {
  key: string;
  title: string;
  description: string;
  icon: string;
  unlockedAt?: string;
}

export interface GamificationData {
  level: number;
  experiencePoints: number;
  xpForNextLevel: number;
  achievements: Achievement[];
  lockedAchievements: Achievement[];
  personalRanking: {
    totalRecords: number;
    achievementsUnlocked: number;
    totalAchievements: number;
    smokeFreeDays: number;
    level: number;
    experiencePoints: number;
  };
}

export interface Notification {
  id: number;
  type: 'reminder' | 'motivational' | 'goal_alert' | 'achievement' | 'system';
  title: string;
  message: string;
  is_read: boolean;
  scheduled_at: string | null;
  created_at: string;
}

export interface EducationalContent {
  id: number;
  category: 'benefits' | 'anxiety' | 'techniques' | 'faq';
  title: string;
  content: string;
  sort_order: number;
}

export interface FinanceData {
  pricePerPack: number;
  cigarettesPerPack: number;
  pricePerCigarette: number;
  dailySpent: number;
  monthlySpent: number;
  projectedMonthly: number;
  accumulatedSavings: number;
  annualSavingsIfQuit: number;
  baselinePerDay: number;
}

export interface PaginatedRecords {
  records: SmokingRecord[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
