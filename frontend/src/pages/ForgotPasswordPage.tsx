import { useState } from 'react';
import { Link } from 'react-router-dom';
import { authApi } from '../services/api';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await authApi.forgotPassword(email);
      setSent(true);
    } catch {
      setError('Erro ao enviar email de recuperação');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 to-green-100 dark:from-gray-900 dark:to-gray-800 px-4">
      <div className="w-full max-w-md card">
        <h2 className="text-xl font-semibold mb-2">Recuperar Senha</h2>
        <p className="text-gray-500 text-sm mb-6">
          Informe seu email e enviaremos instruções para redefinir sua senha.
        </p>

        {sent ? (
          <div className="text-center py-4">
            <div className="w-16 h-16 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl">✉️</span>
            </div>
            <p className="text-gray-700 dark:text-gray-300">
              Se o email existir em nossa base, você receberá instruções em breve.
            </p>
            <Link to="/login" className="text-primary-600 hover:text-primary-700 text-sm mt-4 inline-block">
              Voltar ao login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <Input
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Button type="submit" loading={loading} className="w-full">
              Enviar
            </Button>
            <Link to="/login" className="block text-center text-sm text-gray-500 hover:text-gray-700">
              Voltar ao login
            </Link>
          </form>
        )}
      </div>
    </div>
  );
}
