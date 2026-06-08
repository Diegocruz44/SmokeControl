import { useState, useEffect } from 'react';
import Layout from '../components/layout/Layout';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import { authApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { User } from '../types';

/** Página de perfil do usuário */
export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const [profile, setProfile] = useState<Partial<User>>({});
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState(false);

  useEffect(() => {
    authApi.getProfile().then(({ data }) => {
      setProfile(data);
      setLoading(false);
    });
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      const { data } = await authApi.updateProfile({
        name: profile.name,
        cigarettesPerPack: profile.cigarettesPerPack,
        pricePerPack: profile.pricePerPack,
        cigarettesPerDayBaseline: profile.cigarettesPerDayBaseline,
      });
      updateUser(data);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess(false);

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError('As senhas não coincidem');
      return;
    }

    try {
      await authApi.changePassword(passwordForm.currentPassword, passwordForm.newPassword);
      setPasswordSuccess(true);
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setPasswordError(message || 'Erro ao alterar senha');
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
          <h1 className="text-2xl font-bold">Perfil</h1>
          <p className="text-gray-500">Gerencie suas informações pessoais</p>
        </div>

        <Card title="Informações Pessoais">
          {saved && (
            <div className="mb-4 p-3 bg-primary-50 dark:bg-primary-900/20 text-primary-700 rounded-lg text-sm">
              Perfil atualizado com sucesso!
            </div>
          )}
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <Input
              label="Nome"
              value={profile.name || ''}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
            />
            <Input label="Email" value={profile.email || ''} disabled />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                label="Preço do Maço (R$)"
                type="number"
                step="0.01"
                value={profile.pricePerPack ?? 12}
                onChange={(e) => setProfile({ ...profile, pricePerPack: Number(e.target.value) })}
              />
              <Input
                label="Cigarros/Maço"
                type="number"
                value={profile.cigarettesPerPack ?? 20}
                onChange={(e) => setProfile({ ...profile, cigarettesPerPack: Number(e.target.value) })}
              />
              <Input
                label="Consumo Baseline/Dia"
                type="number"
                value={profile.cigarettesPerDayBaseline ?? 20}
                onChange={(e) => setProfile({ ...profile, cigarettesPerDayBaseline: Number(e.target.value) })}
              />
            </div>
            <p className="text-xs text-gray-400">
              O consumo baseline é usado para calcular economia acumulada.
            </p>
            <Button type="submit" loading={saving}>Salvar</Button>
          </form>
        </Card>

        <Card title="Alterar Senha">
          <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
            {passwordError && <p className="text-red-500 text-sm">{passwordError}</p>}
            {passwordSuccess && (
              <p className="text-primary-600 text-sm">Senha alterada com sucesso!</p>
            )}
            <Input
              label="Senha Atual"
              type="password"
              value={passwordForm.currentPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
              required
            />
            <Input
              label="Nova Senha"
              type="password"
              value={passwordForm.newPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
              required
            />
            <Input
              label="Confirmar Nova Senha"
              type="password"
              value={passwordForm.confirmPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
              required
            />
            <Button type="submit" variant="secondary">Alterar Senha</Button>
          </form>
        </Card>

        <Card title="Informações da Conta">
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Nível</span>
              <span className="font-medium">{user?.level || profile.level || 1}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Experiência</span>
              <span className="font-medium">{profile.experiencePoints || 0} XP</span>
            </div>
            {profile.createdAt && (
              <div className="flex justify-between">
                <span className="text-gray-500">Membro desde</span>
                <span className="font-medium">
                  {new Date(profile.createdAt).toLocaleDateString('pt-BR')}
                </span>
              </div>
            )}
          </div>
        </Card>
      </div>
    </Layout>
  );
}
