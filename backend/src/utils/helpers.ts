import jwt, { SignOptions } from 'jsonwebtoken';
import crypto from 'crypto';
import { config } from '../config';

interface JwtPayload {
  userId: number;
  email: string;
}

/** Gera token JWT para o usuário autenticado */
export const generateToken = (userId: number, email: string): string => {
  const options: SignOptions = { expiresIn: config.jwt.expiresIn as SignOptions['expiresIn'] };
  return jwt.sign({ userId, email } as JwtPayload, config.jwt.secret, options);
};

/** Gera token aleatório para recuperação de senha */
export const generateResetToken = (): string => {
  return crypto.randomBytes(32).toString('hex');
};

/** Calcula preço por cigarro com base no maço */
export const pricePerCigarette = (
  pricePerPack: number,
  cigarettesPerPack: number
): number => {
  return cigarettesPerPack > 0 ? pricePerPack / cigarettesPerPack : 0;
};

/** Calcula dias consecutivos sem fumar */
export const calculateSmokeFreeDays = (lastSmokedAt: Date | null): number => {
  if (!lastSmokedAt) return 0;
  const now = new Date();
  const diff = now.getTime() - lastSmokedAt.getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24));
};

/** Calcula tempo desde o último cigarro em formato legível */
export const calculateSmokeFreeTime = (lastSmokedAt: Date | null): {
  days: number;
  hours: number;
  minutes: number;
  totalMinutes: number;
} => {
  if (!lastSmokedAt) {
    return { days: 0, hours: 0, minutes: 0, totalMinutes: 0 };
  }

  const diffMs = Date.now() - lastSmokedAt.getTime();
  const totalMinutes = Math.floor(diffMs / (1000 * 60));
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  return { days, hours, minutes, totalMinutes };
};

/** Calcula nível baseado em XP (100 XP por nível) */
export const calculateLevel = (xp: number): number => {
  return Math.floor(xp / 100) + 1;
};

/** XP necessário para o próximo nível */
export const xpForNextLevel = (currentXp: number): number => {
  const currentLevel = calculateLevel(currentXp);
  return currentLevel * 100 - currentXp;
};

/** Calcula meta diária com redução gradual */
export const calculateGradualDailyLimit = (
  baseDailyLimit: number,
  reductionPercentage: number,
  startDate: Date
): number => {
  const weeksPassed = Math.floor(
    (Date.now() - startDate.getTime()) / (7 * 24 * 60 * 60 * 1000)
  );
  const reduction = Math.pow(1 - reductionPercentage / 100, weeksPassed);
  return Math.max(1, Math.round(baseDailyLimit * reduction));
};

/** Definições de conquistas disponíveis no sistema */
export const ACHIEVEMENT_DEFINITIONS = [
  { key: 'first_record', title: 'Primeiro Passo', description: 'Registrou o primeiro cigarro', icon: 'star', xp: 10 },
  { key: 'smoke_free_1', title: '1 Dia Limpo', description: 'Ficou 24 horas sem fumar', icon: 'medal', xp: 50 },
  { key: 'smoke_free_3', title: '3 Dias Limpos', description: 'Ficou 3 dias sem fumar', icon: 'medal', xp: 100 },
  { key: 'smoke_free_7', title: 'Uma Semana', description: 'Ficou 7 dias sem fumar', icon: 'trophy', xp: 200 },
  { key: 'smoke_free_30', title: 'Um Mês', description: 'Ficou 30 dias sem fumar', icon: 'crown', xp: 500 },
  { key: 'goal_met_daily', title: 'Meta Diária', description: 'Cumpriu a meta diária', icon: 'target', xp: 25 },
  { key: 'goal_met_weekly', title: 'Meta Semanal', description: 'Cumpriu a meta semanal', icon: 'target', xp: 75 },
  { key: 'reduction_25', title: 'Redução 25%', description: 'Reduziu consumo em 25%', icon: 'trending-down', xp: 150 },
  { key: 'reduction_50', title: 'Redução 50%', description: 'Reduziu consumo em 50%', icon: 'trending-down', xp: 300 },
  { key: 'records_100', title: 'Centenário', description: 'Registrou 100 cigarros no app', icon: 'chart', xp: 50 },
  { key: 'level_5', title: 'Nível 5', description: 'Alcançou o nível 5', icon: 'level', xp: 0 },
  { key: 'level_10', title: 'Nível 10', description: 'Alcançou o nível 10', icon: 'level', xp: 0 },
];

/** Mensagens motivacionais aleatórias */
export const MOTIVATIONAL_MESSAGES = [
  'Cada cigarro que você não fuma é uma vitória!',
  'Você está mais forte do que pensa. Continue!',
  'Seu corpo agradece cada dia sem fumar.',
  'A fissura passa em minutos. Você consegue!',
  'Pense na economia que você está fazendo.',
  'Seus pulmões estão se recuperando agora mesmo.',
  'Um dia de cada vez. Você está no caminho certo!',
  'Lembre-se: parar de fumar é o presente mais valioso para sua saúde.',
];
