import { useState, useEffect } from 'react';
import { Pencil, Trash2, Plus } from 'lucide-react';
import Layout from '../components/layout/Layout';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import { recordsApi } from '../services/api';
import type { SmokingRecord } from '../types';

/** Página de histórico e gestão de registros de consumo */
export default function RecordsPage() {
  const [records, setRecords] = useState<SmokingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({ smokedAt: '', notes: '' });

  const loadRecords = async () => {
    setLoading(true);
    try {
      const { data } = await recordsApi.list(page);
      setRecords(data.records);
      setTotalPages(data.pagination.totalPages);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecords();
  }, [page]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await recordsApi.update(editingId, {
          smokedAt: form.smokedAt || undefined,
          notes: form.notes,
        });
      } else {
        await recordsApi.create(form.smokedAt || undefined, form.notes);
      }
      setShowForm(false);
      setEditingId(null);
      setForm({ smokedAt: '', notes: '' });
      loadRecords();
    } catch (err) {
      console.error(err);
    }
  };

  const handleEdit = (record: SmokingRecord) => {
    setEditingId(record.id);
    setForm({
      smokedAt: new Date(record.smoked_at).toISOString().slice(0, 16),
      notes: record.notes || '',
    });
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Excluir este registro?')) return;
    try {
      await recordsApi.delete(id);
      loadRecords();
    } catch (err) {
      console.error(err);
    }
  };

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Registros de Consumo</h1>
            <p className="text-gray-500">Histórico completo de cigarros fumados</p>
          </div>
          <Button onClick={() => { setShowForm(true); setEditingId(null); setForm({ smokedAt: '', notes: '' }); }}>
            <Plus className="w-4 h-4" /> Novo Registro
          </Button>
        </div>

        {showForm && (
          <Card title={editingId ? 'Editar Registro' : 'Novo Registro'}>
            <form onSubmit={handleSubmit} className="space-y-4 max-w-md">
              <Input
                label="Data e Hora"
                type="datetime-local"
                value={form.smokedAt}
                onChange={(e) => setForm({ ...form, smokedAt: e.target.value })}
              />
              <Input
                label="Observações"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Opcional: o que estava fazendo, como se sentia..."
              />
              <div className="flex gap-2">
                <Button type="submit">{editingId ? 'Salvar' : 'Registrar'}</Button>
                <Button type="button" variant="secondary" onClick={() => setShowForm(false)}>
                  Cancelar
                </Button>
              </div>
            </form>
          </Card>
        )}

        <Card title="Histórico">
          {loading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
            </div>
          ) : records.length === 0 ? (
            <p className="text-center text-gray-500 py-8">Nenhum registro encontrado</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-700">
                    <th className="text-left py-3 px-2 font-medium text-gray-500">Data/Hora</th>
                    <th className="text-left py-3 px-2 font-medium text-gray-500">Observações</th>
                    <th className="text-right py-3 px-2 font-medium text-gray-500">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((record) => (
                    <tr key={record.id} className="border-b border-gray-100 dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700/30">
                      <td className="py-3 px-2">{formatDate(record.smoked_at)}</td>
                      <td className="py-3 px-2 text-gray-500">{record.notes || '—'}</td>
                      <td className="py-3 px-2 text-right">
                        <button onClick={() => handleEdit(record)} className="p-1.5 text-gray-400 hover:text-primary-600">
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleDelete(record.id)} className="p-1.5 text-gray-400 hover:text-red-500">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-4">
              <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                Anterior
              </Button>
              <span className="py-2 text-sm text-gray-500">{page} / {totalPages}</span>
              <Button variant="secondary" size="sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
                Próximo
              </Button>
            </div>
          )}
        </Card>
      </div>
    </Layout>
  );
}
