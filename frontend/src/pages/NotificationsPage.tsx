import { useState, useEffect } from 'react';
import { Bell, Check, Sparkles, AlertTriangle, Trophy, Clock } from 'lucide-react';
import Layout from '../components/layout/Layout';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import { notificationsApi } from '../services/api';
import type { Notification } from '../types';

const typeIcons: Record<string, React.ReactNode> = {
  reminder: <Clock className="w-5 h-5 text-blue-500" />,
  motivational: <Sparkles className="w-5 h-5 text-yellow-500" />,
  goal_alert: <AlertTriangle className="w-5 h-5 text-red-500" />,
  achievement: <Trophy className="w-5 h-5 text-primary-500" />,
  system: <Bell className="w-5 h-5 text-gray-500" />,
};

/** Página de notificações, lembretes e mensagens motivacionais */
export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [showReminderForm, setShowReminderForm] = useState(false);
  const [reminder, setReminder] = useState({ title: '', message: '', scheduledAt: '' });

  const loadNotifications = async () => {
    try {
      const { data } = await notificationsApi.list();
      setNotifications(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const handleMarkAsRead = async (id: number) => {
    await notificationsApi.markAsRead(id);
    loadNotifications();
  };

  const handleMarkAllAsRead = async () => {
    await notificationsApi.markAllAsRead();
    loadNotifications();
  };

  const handleMotivational = async () => {
    await notificationsApi.motivational();
    loadNotifications();
  };

  const handleCreateReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    await notificationsApi.createReminder(
      reminder.title,
      reminder.message,
      reminder.scheduledAt || undefined
    );
    setShowReminderForm(false);
    setReminder({ title: '', message: '', scheduledAt: '' });
    loadNotifications();
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <Layout>
      <div className="space-y-6 max-w-3xl">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Notificações</h1>
            <p className="text-gray-500">
              {unreadCount > 0 ? `${unreadCount} não lida(s)` : 'Todas lidas'}
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={handleMotivational}>
              <Sparkles className="w-4 h-4" /> Motivação
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setShowReminderForm(!showReminderForm)}>
              <Clock className="w-4 h-4" /> Lembrete
            </Button>
            {unreadCount > 0 && (
              <Button variant="ghost" size="sm" onClick={handleMarkAllAsRead}>
                <Check className="w-4 h-4" /> Marcar todas
              </Button>
            )}
          </div>
        </div>

        {showReminderForm && (
          <Card title="Criar Lembrete">
            <form onSubmit={handleCreateReminder} className="space-y-4 max-w-md">
              <Input
                label="Título"
                value={reminder.title}
                onChange={(e) => setReminder({ ...reminder, title: e.target.value })}
                required
              />
              <Input
                label="Mensagem"
                value={reminder.message}
                onChange={(e) => setReminder({ ...reminder, message: e.target.value })}
                required
              />
              <Input
                label="Agendar para (opcional)"
                type="datetime-local"
                value={reminder.scheduledAt}
                onChange={(e) => setReminder({ ...reminder, scheduledAt: e.target.value })}
              />
              <div className="flex gap-2">
                <Button type="submit">Criar</Button>
                <Button type="button" variant="secondary" onClick={() => setShowReminderForm(false)}>
                  Cancelar
                </Button>
              </div>
            </form>
          </Card>
        )}

        <Card>
          {loading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
            </div>
          ) : notifications.length === 0 ? (
            <p className="text-center text-gray-500 py-8">Nenhuma notificação</p>
          ) : (
            <div className="space-y-3">
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`flex items-start gap-3 p-4 rounded-xl transition-colors ${
                    notification.is_read
                      ? 'bg-gray-50 dark:bg-gray-700/30'
                      : 'bg-primary-50 dark:bg-primary-900/20 border border-primary-200 dark:border-primary-800'
                  }`}
                >
                  <div className="mt-0.5">{typeIcons[notification.type]}</div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">{notification.title}</p>
                    <p className="text-sm text-gray-500 mt-0.5">{notification.message}</p>
                    <p className="text-xs text-gray-400 mt-1">
                      {new Date(notification.created_at).toLocaleString('pt-BR')}
                    </p>
                  </div>
                  {!notification.is_read && (
                    <button
                      onClick={() => handleMarkAsRead(notification.id)}
                      className="p-1.5 text-gray-400 hover:text-primary-600"
                      title="Marcar como lida"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </Layout>
  );
}
