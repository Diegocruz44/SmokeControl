import { useState, useEffect } from 'react';
import Layout from '../components/layout/Layout';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import ProgressBar from '../components/ui/ProgressBar';
import { goalsApi } from '../services/api';
import type { Goals } from '../types';

/** Página de configuração e acompanhamento de metas */
export default function GoalsPage() {
  const [goals, setGoals] = useState<Goals | null>(null);
  const [form, setForm] = useState({
    dailyLimit: 10,
    weeklyLimit: 70,
    gradualReductionEnabled: false,
    reductionPercentage: 5,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    goalsApi.get().then(({ data }) => {
      setGoals(data);
      setForm({
        dailyLimit: data.dailyLimit,
        weeklyLimit: data.weeklyLimit,
        gradualReductionEnabled: data.gradualReductionEnabled,
        reductionPercentage: data.reductionPercentage,
      });
      setLoading(false);
    });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      const { data } = await goalsApi.update(form);
      setGoals(data);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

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
      <div className="space-y-6 max-w-2xl">
        <div>
          <h1 className="text-2xl font-bold">Metas</h1>
          <p className="text-gray-500">Defina e acompanhe suas metas de consumo</p>
        </div>

        {/* Progresso atual */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Card title="Meta Diária">
            <ProgressBar
              value={goals?.todayCount ?? 0}
              max={goals?.currentDailyLimit ?? 10}
              label={`${goals?.todayCount ?? 0} / ${goals?.currentDailyLimit ?? 10}`}
              color={(goals?.dailyProgress ?? 0) > 100 ? 'red' : 'green'}
            />
          </Card>
          <Card title="Meta Semanal">
            <ProgressBar
              value={goals?.weekCount ?? 0}
              max={goals?.weeklyLimit ?? 70}
              label={`${goals?.weekCount ?? 0} / ${goals?.weeklyLimit ?? 70}`}
              color={(goals?.weeklyProgress ?? 0) > 100 ? 'red' : 'green'}
            />
          </Card>
        </div>

        {goals?.gradualReductionEnabled && (
          <Card title="Redução Gradual Ativa">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Sua meta diária atual é <strong>{goals.currentDailyLimit}</strong> cigarros
              (redução de {goals.reductionPercentage}% por semana desde {new Date(goals.startDate).toLocaleDateString('pt-BR')}).
            </p>
          </Card>
        )}

        {/* Formulário de configuração */}
        <Card title="Configurar Metas">
          {saved && (
            <div className="mb-4 p-3 bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-400 rounded-lg text-sm">
              Metas salvas com sucesso!
            </div>
          )}
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Meta Diária (cigarros)"
                type="number"
                min={1}
                value={form.dailyLimit}
                onChange={(e) => setForm({ ...form, dailyLimit: Number(e.target.value) })}
              />
              <Input
                label="Meta Semanal (cigarros)"
                type="number"
                min={1}
                value={form.weeklyLimit}
                onChange={(e) => setForm({ ...form, weeklyLimit: Number(e.target.value) })}
              />
            </div>

            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="gradual"
                checked={form.gradualReductionEnabled}
                onChange={(e) => setForm({ ...form, gradualReductionEnabled: e.target.checked })}
                className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              />
              <label htmlFor="gradual" className="text-sm font-medium">
                Ativar redução gradual automática
              </label>
            </div>

            {form.gradualReductionEnabled && (
              <Input
                label="Redução semanal (%)"
                type="number"
                min={1}
                max={50}
                value={form.reductionPercentage}
                onChange={(e) => setForm({ ...form, reductionPercentage: Number(e.target.value) })}
              />
            )}

            <Button type="submit" loading={saving}>Salvar Metas</Button>
          </form>
        </Card>
      </div>
    </Layout>
  );
}
