import { useState, useEffect } from 'react';
import { DollarSign, TrendingDown, Calendar, PiggyBank } from 'lucide-react';
import Layout from '../components/layout/Layout';
import Card from '../components/ui/Card';
import StatCard from '../components/ui/StatCard';
import { financeApi } from '../services/api';
import type { FinanceData } from '../types';

/** Calculadora financeira de gastos com cigarros */
export default function FinancePage() {
  const [data, setData] = useState<FinanceData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    financeApi.get().then(({ data: financeData }) => {
      setData(financeData);
      setLoading(false);
    });
  }, []);

  const formatCurrency = (value: number) =>
    value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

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
          <h1 className="text-2xl font-bold">Calculadora Financeira</h1>
          <p className="text-gray-500">Entenda o impacto financeiro do seu consumo</p>
        </div>

        {/* Configuração de preços */}
        <Card title="Configuração">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
            <div className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
              <p className="text-sm text-gray-500">Preço do Maço</p>
              <p className="text-xl font-bold">{formatCurrency(data?.pricePerPack ?? 0)}</p>
            </div>
            <div className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
              <p className="text-sm text-gray-500">Cigarros por Maço</p>
              <p className="text-xl font-bold">{data?.cigarettesPerPack ?? 20}</p>
            </div>
            <div className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
              <p className="text-sm text-gray-500">Preço por Cigarro</p>
              <p className="text-xl font-bold">{formatCurrency(data?.pricePerCigarette ?? 0)}</p>
            </div>
          </div>
          <p className="text-xs text-gray-400 mt-3">
            Altere preço e quantidade por maço na página de Perfil.
          </p>
        </Card>

        {/* Gastos */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Gasto Diário"
            value={formatCurrency(data?.dailySpent ?? 0)}
            icon={<DollarSign className="w-6 h-6" />}
            color="red"
          />
          <StatCard
            title="Gasto Mensal"
            value={formatCurrency(data?.monthlySpent ?? 0)}
            subtitle={`Projeção: ${formatCurrency(data?.projectedMonthly ?? 0)}`}
            icon={<Calendar className="w-6 h-6" />}
            color="orange"
          />
          <StatCard
            title="Economia Acumulada"
            value={formatCurrency(data?.accumulatedSavings ?? 0)}
            subtitle="este mês vs baseline"
            icon={<PiggyBank className="w-6 h-6" />}
            color="green"
          />
          <StatCard
            title="Economia Anual"
            value={formatCurrency(data?.annualSavingsIfQuit ?? 0)}
            subtitle="se parar hoje"
            icon={<TrendingDown className="w-6 h-6" />}
            color="blue"
          />
        </div>

        {/* Projeção visual */}
        <Card title="Projeção Anual">
          <div className="space-y-4">
            <div className="flex justify-between items-center p-4 bg-red-50 dark:bg-red-900/20 rounded-xl">
              <span className="text-sm">Gasto anual mantendo consumo atual</span>
              <span className="font-bold text-red-600">
                {formatCurrency((data?.projectedMonthly ?? 0) * 12)}
              </span>
            </div>
            <div className="flex justify-between items-center p-4 bg-primary-50 dark:bg-primary-900/20 rounded-xl">
              <span className="text-sm">Economia anual se parar de fumar</span>
              <span className="font-bold text-primary-600">
                {formatCurrency(data?.annualSavingsIfQuit ?? 0)}
              </span>
            </div>
            <p className="text-sm text-gray-500 text-center">
              Baseline: {data?.baselinePerDay ?? 20} cigarros/dia × 365 dias
            </p>
          </div>
        </Card>
      </div>
    </Layout>
  );
}
