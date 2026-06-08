import { useState, useEffect } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from 'recharts';
import Layout from '../components/layout/Layout';
import Card from '../components/ui/Card';
import StatCard from '../components/ui/StatCard';
import { TrendingDown, TrendingUp, Minus } from 'lucide-react';
import { statsApi } from '../services/api';
import type { DailyStat, WeeklyStat, MonthlyComparison } from '../types';

/** Página de estatísticas com gráficos Recharts */
export default function StatisticsPage() {
  const [dailyStats, setDailyStats] = useState<DailyStat[]>([]);
  const [weeklyStats, setWeeklyStats] = useState<WeeklyStat[]>([]);
  const [monthlyComparison, setMonthlyComparison] = useState<MonthlyComparison | null>(null);
  const [trend, setTrend] = useState<{ trend: string; reductionPercent?: number; weeklyAverages?: { week: string; average: number }[] } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      statsApi.daily(30),
      statsApi.weekly(12),
      statsApi.monthlyComparison(),
      statsApi.trend(),
    ]).then(([daily, weekly, monthly, trendData]) => {
      setDailyStats(daily.data);
      setWeeklyStats(weekly.data);
      setMonthlyComparison(monthly.data);
      setTrend(trendData.data);
      setLoading(false);
    });
  }, []);

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });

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
          <h1 className="text-2xl font-bold">Estatísticas</h1>
          <p className="text-gray-500">Análise detalhada do seu consumo</p>
        </div>

        {/* Comparação mensal */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            title="Mês Atual"
            value={monthlyComparison?.currentMonth ?? 0}
            subtitle="cigarros"
            icon={<Minus className="w-6 h-6" />}
            color="blue"
          />
          <StatCard
            title="Mês Anterior"
            value={monthlyComparison?.previousMonth ?? 0}
            subtitle="cigarros"
            icon={<Minus className="w-6 h-6" />}
            color="purple"
          />
          <StatCard
            title="Variação"
            value={`${monthlyComparison?.changePercent ?? 0}%`}
            subtitle={monthlyComparison?.trend === 'reducing' ? 'Reduzindo!' : monthlyComparison?.trend === 'increasing' ? 'Aumentando' : 'Estável'}
            icon={
              monthlyComparison?.trend === 'reducing' ? (
                <TrendingDown className="w-6 h-6" />
              ) : monthlyComparison?.trend === 'increasing' ? (
                <TrendingUp className="w-6 h-6" />
              ) : (
                <Minus className="w-6 h-6" />
              )
            }
            color={monthlyComparison?.trend === 'reducing' ? 'green' : 'red'}
          />
        </div>

        {/* Gráfico diário */}
        <Card title="Consumo Diário" subtitle="Últimos 30 dias">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyStats}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                <XAxis dataKey="date" tickFormatter={formatDate} fontSize={12} />
                <YAxis allowDecimals={false} fontSize={12} />
                <Tooltip
                  labelFormatter={(label) => formatDate(String(label))}
                  formatter={(value: number) => [`${value} cigarros`, 'Consumo']}
                />
                <Bar dataKey="count" fill="#16a34a" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Gráfico semanal */}
        <Card title="Consumo Semanal" subtitle="Últimas 12 semanas">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyStats}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                <XAxis dataKey="weekStart" tickFormatter={formatDate} fontSize={12} />
                <YAxis allowDecimals={false} fontSize={12} />
                <Tooltip
                  labelFormatter={(label) => `Semana de ${formatDate(String(label))}`}
                  formatter={(value: number) => [`${value} cigarros`, 'Total']}
                />
                <Bar dataKey="count" fill="#2563eb" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Tendência de redução */}
        {trend?.weeklyAverages && trend.weeklyAverages.length > 0 && (
          <Card title="Tendência de Redução" subtitle={`Redução de ${trend.reductionPercent ?? 0}% no período`}>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trend.weeklyAverages}>
                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                  <XAxis dataKey="week" tickFormatter={formatDate} fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip
                    labelFormatter={(label) => formatDate(String(label))}
                    formatter={(value: number) => [`${value} / dia`, 'Média']}
                  />
                  <Line type="monotone" dataKey="average" stroke="#16a34a" strokeWidth={2} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
        )}
      </div>
    </Layout>
  );
}
