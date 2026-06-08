import { useState, useEffect, useCallback } from 'react';
import {
  Cigarette,
  Calendar,
  DollarSign,
  PiggyBank,
  Clock,
  Plus,
  TrendingDown,
} from 'lucide-react';
import Layout from '../components/layout/Layout';
import StatCard from '../components/ui/StatCard';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import ProgressBar from '../components/ui/ProgressBar';
import { dashboardApi, recordsApi } from '../services/api';
import type { DashboardData } from '../types';
import { useAuth } from '../context/AuthContext';

/** Página principal com visão geral do consumo */
export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const { data: dashData } = await dashboardApi.get();
      setData(dashData);
    } catch (err) {
      console.error('Erro ao carregar dashboard:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleRegisterCigarette = async () => {
    setRegistering(true);
    try {
      await recordsApi.create();
      await loadDashboard();
    } catch (err) {
      console.error('Erro ao registrar:', err);
    } finally {
      setRegistering(false);
    }
  };

  const formatCurrency = (value: number) =>
    value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  const formatSmokeFreeTime = () => {
    if (!data) return '—';
    const { days, hours, minutes } = data.smokeFreeTime;
    if (days > 0) return `${days}d ${hours}h ${minutes}m`;
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Olá, {user?.name?.split(' ')[0]}!
            </h1>
            <p className="text-gray-500 dark:text-gray-400">Acompanhe seu progresso hoje</p>
          </div>
          <Button
            onClick={handleRegisterCigarette}
            loading={registering}
            size="lg"
            className="shadow-lg shadow-primary-600/25"
          >
            <Plus className="w-5 h-5" />
            Registrar Cigarro
          </Button>
        </div>

        {/* Cards de estatísticas */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Hoje"
            value={data?.today ?? 0}
            subtitle={`Meta: ${data?.dailyLimit ?? 0} cigarros`}
            icon={<Cigarette className="w-6 h-6" />}
            color="red"
          />
          <StatCard
            title="Esta Semana"
            value={data?.week ?? 0}
            subtitle="cigarros fumados"
            icon={<Calendar className="w-6 h-6" />}
            color="orange"
          />
          <StatCard
            title="Gasto Hoje"
            value={formatCurrency(data?.spentToday ?? 0)}
            subtitle={`Mês: ${formatCurrency(data?.spentMonth ?? 0)}`}
            icon={<DollarSign className="w-6 h-6" />}
            color="blue"
          />
          <StatCard
            title="Economia"
            value={formatCurrency(data?.savedMoney ?? 0)}
            subtitle="economizado este mês"
            icon={<PiggyBank className="w-6 h-6" />}
            color="green"
          />
        </div>

        {/* Progresso e tempo sem fumar */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card title="Progresso da Meta Diária">
            <ProgressBar
              value={data?.today ?? 0}
              max={data?.dailyLimit ?? 10}
              label={`${data?.today ?? 0} / ${data?.dailyLimit ?? 10} cigarros`}
              color={(data?.dailyProgress ?? 0) > 100 ? 'red' : (data?.dailyProgress ?? 0) > 80 ? 'orange' : 'green'}
            />
            <p className="text-sm text-gray-500 mt-3">
              {(data?.dailyProgress ?? 0) > 100
                ? '⚠️ Meta diária ultrapassada. Não desista!'
                : (data?.dailyProgress ?? 0) > 80
                ? '⚡ Quase no limite da meta!'
                : '✅ Você está dentro da meta!'}
            </p>
          </Card>

          <Card title="Tempo Sem Fumar">
            <div className="flex items-center gap-4">
              <div className="p-4 bg-primary-50 dark:bg-primary-900/30 rounded-2xl">
                <Clock className="w-10 h-10 text-primary-600" />
              </div>
              <div>
                <p className="text-3xl font-bold text-gray-900 dark:text-white">
                  {formatSmokeFreeTime()}
                </p>
                <p className="text-sm text-gray-500">desde o último cigarro</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Resumo mensal e nível */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card title="Consumo do Mês" className="lg:col-span-1">
            <p className="text-4xl font-bold text-gray-900 dark:text-white">{data?.month ?? 0}</p>
            <p className="text-sm text-gray-500">cigarros este mês</p>
          </Card>

          <Card title="Seu Nível" className="lg:col-span-1">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-primary-600 rounded-full flex items-center justify-center text-white font-bold text-lg">
                {data?.level ?? 1}
              </div>
              <div>
                <p className="font-semibold">Nível {data?.level ?? 1}</p>
                <p className="text-sm text-gray-500">{data?.experiencePoints ?? 0} XP</p>
              </div>
            </div>
            <div className="mt-3">
              <ProgressBar
                value={(data?.experiencePoints ?? 0) % 100}
                max={100}
                label="Progresso para próximo nível"
              />
            </div>
          </Card>

          <Card title="Dica do Dia" className="lg:col-span-1">
            <div className="flex items-start gap-3">
              <TrendingDown className="w-5 h-5 text-primary-600 mt-0.5 flex-shrink-0" />
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Cada cigarro que você não fuma é uma vitória. Quando sentir vontade, respire
                profundamente por 4 segundos, segure por 7 e expire por 8.
              </p>
            </div>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
