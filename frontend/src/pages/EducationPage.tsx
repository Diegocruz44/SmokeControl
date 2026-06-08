import { useState, useEffect } from 'react';
import { Heart, Brain, Lightbulb, HelpCircle } from 'lucide-react';
import Layout from '../components/layout/Layout';
import Card from '../components/ui/Card';
import { educationApi } from '../services/api';
import type { EducationalContent } from '../types';

const categories = [
  { key: 'benefits', label: 'Benefícios', icon: Heart, color: 'text-red-500' },
  { key: 'anxiety', label: 'Ansiedade', icon: Brain, color: 'text-purple-500' },
  { key: 'techniques', label: 'Técnicas', icon: Lightbulb, color: 'text-yellow-500' },
  { key: 'faq', label: 'FAQ', icon: HelpCircle, color: 'text-blue-500' },
];

/** Página de conteúdo educativo sobre parar de fumar */
export default function EducationPage() {
  const [content, setContent] = useState<Record<string, EducationalContent[]>>({});
  const [activeCategory, setActiveCategory] = useState('benefits');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    educationApi.getAll().then(({ data }) => {
      setContent(data);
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

  const activeContent = content[activeCategory] || [];

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Conteúdo Educativo</h1>
          <p className="text-gray-500">Informações para ajudar na sua jornada</p>
        </div>

        {/* Tabs de categorias */}
        <div className="flex flex-wrap gap-2">
          {categories.map(({ key, label, icon: Icon, color }) => (
            <button
              key={key}
              onClick={() => setActiveCategory(key)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                activeCategory === key
                  ? 'bg-primary-600 text-white'
                  : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'
              }`}
            >
              <Icon className={`w-4 h-4 ${activeCategory === key ? 'text-white' : color}`} />
              {label}
            </button>
          ))}
        </div>

        {/* Conteúdo da categoria */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {activeContent.map((item) => (
            <Card key={item.id}>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">{item.title}</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">{item.content}</p>
            </Card>
          ))}
        </div>

        {activeContent.length === 0 && (
          <p className="text-center text-gray-500 py-8">Nenhum conteúdo disponível nesta categoria.</p>
        )}
      </div>
    </Layout>
  );
}
