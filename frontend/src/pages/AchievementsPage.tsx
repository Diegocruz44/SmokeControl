import { useState, useEffect } from 'react';
import { Trophy, Star, Medal, Crown, Target, TrendingDown, Lock } from 'lucide-react';
import Layout from '../components/layout/Layout';
import Card from '../components/ui/Card';
import ProgressBar from '../components/ui/ProgressBar';
import { gamificationApi } from '../services/api';
import type { GamificationData } from '../types';

const iconMap: Record<string, React.ReactNode> = {
  star: <Star className="w-6 h-6" />,
  medal: <Medal className="w-6 h-6" />,
  trophy: <Trophy className="w-6 h-6" />,
  crown: <Crown className="w-6 h-6" />,
  target: <Target className="w-6 h-6" />,
  'trending-down': <TrendingDown className="w-6 h-6" />,
  chart: <Trophy className="w-6 h-6" />,
  level: <Star className="w-6 h-6" />,
};

/** Página de gamificação: níveis, conquistas e ranking */
export default function AchievementsPage() {
  const [data, setData] = useState<GamificationData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    gamificationApi.get().then(({ data: gamData }) => {
      setData(gamData);
      setLoading(false);
    });
  }, []);

  if (loading) {
    return (
      <Layout>
        <div className="flex justify-center h-64 items-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Conquistas</h1>
          <p className="text-gray-500">Seu progresso e medalhas</p>
        </div>

        {/* Nível e XP */}
        <Card title="Seu Nível">
          <div className="flex items-center gap-6">
            <div className="w-20 h-20 bg-gradient-to-br from-primary-500 to-primary-700 rounded-2xl flex items-center justify-center text-white text-3xl font-bold shadow-lg">
              {data?.level ?? 1}
            </div>
            <div className="flex-1">
              <p className="text-lg font-semibold">{data?.experiencePoints ?? 0} XP</p>
              <ProgressBar
                value={(data?.experiencePoints ?? 0) % 100}
                max={100}
                label={`${data?.xpForNextLevel ?? 100} XP para o próximo nível`}
              />
            </div>
          </div>
        </Card>

        {/* Ranking pessoal */}
        <Card title="Ranking Pessoal">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="text-center p-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
              <p className="text-2xl font-bold">{data?.personalRanking.totalRecords ?? 0}</p>
              <p className="text-xs text-gray-500">Registros</p>
            </div>
            <div className="text-center p-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
              <p className="text-2xl font-bold">{data?.personalRanking.achievementsUnlocked ?? 0}/{data?.personalRanking.totalAchievements ?? 0}</p>
              <p className="text-xs text-gray-500">Conquistas</p>
            </div>
            <div className="text-center p-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
              <p className="text-2xl font-bold">{data?.personalRanking.smokeFreeDays ?? 0}</p>
              <p className="text-xs text-gray-500">Dias Limpos</p>
            </div>
            <div className="text-center p-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
              <p className="text-2xl font-bold">{data?.personalRanking.level ?? 1}</p>
              <p className="text-xs text-gray-500">Nível</p>
            </div>
          </div>
        </Card>

        {/* Conquistas desbloqueadas */}
        <Card title="Conquistas Desbloqueadas">
          {data?.achievements.length === 0 ? (
            <p className="text-gray-500 text-center py-4">Nenhuma conquista ainda. Continue registrando!</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {data?.achievements.map((achievement) => (
                <div
                  key={achievement.key}
                  className="flex items-center gap-3 p-4 bg-primary-50 dark:bg-primary-900/20 rounded-xl border border-primary-200 dark:border-primary-800"
                >
                  <div className="text-primary-600">{iconMap[achievement.icon] || <Trophy className="w-6 h-6" />}</div>
                  <div>
                    <p className="font-semibold text-sm">{achievement.title}</p>
                    <p className="text-xs text-gray-500">{achievement.description}</p>
                    {achievement.unlockedAt && (
                      <p className="text-xs text-primary-600 mt-1">
                        {new Date(achievement.unlockedAt).toLocaleDateString('pt-BR')}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Conquistas bloqueadas */}
        {data?.lockedAchievements && data.lockedAchievements.length > 0 && (
          <Card title="Próximas Conquistas">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {data.lockedAchievements.map((achievement) => (
                <div
                  key={achievement.key}
                  className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-gray-700/30 rounded-xl opacity-60"
                >
                  <div className="text-gray-400">
                    <Lock className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm text-gray-500">{achievement.title}</p>
                    <p className="text-xs text-gray-400">{achievement.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    </Layout>
  );
}
