import { Router } from 'express';
import { body } from 'express-validator';
import { validate } from '../middleware/validate';
import { authenticate } from '../middleware/auth';
import { AuthController } from '../controllers/authController';
import {
  RecordController,
  DashboardController,
  GoalController,
  StatsController,
  GamificationController,
  NotificationController,
  EducationController,
  FinanceController,
} from '../controllers';

const router = Router();

// --- Autenticação (rotas públicas) ---
router.post(
  '/auth/register',
  validate([
    body('name').trim().notEmpty().withMessage('Nome é obrigatório'),
    body('email').isEmail().withMessage('Email inválido'),
    body('password').isLength({ min: 6 }).withMessage('Senha deve ter no mínimo 6 caracteres'),
  ]),
  AuthController.register
);

router.post(
  '/auth/login',
  validate([
    body('email').isEmail().withMessage('Email inválido'),
    body('password').notEmpty().withMessage('Senha é obrigatória'),
  ]),
  AuthController.login
);

router.post(
  '/auth/forgot-password',
  validate([body('email').isEmail().withMessage('Email inválido')]),
  AuthController.forgotPassword
);

router.post(
  '/auth/reset-password',
  validate([
    body('token').notEmpty().withMessage('Token é obrigatório'),
    body('password').isLength({ min: 6 }).withMessage('Senha deve ter no mínimo 6 caracteres'),
  ]),
  AuthController.resetPassword
);

// --- Rotas autenticadas ---
router.use(authenticate);

router.post('/auth/logout', AuthController.logout);
router.get('/auth/profile', AuthController.getProfile);
router.put('/auth/profile', AuthController.updateProfile);
router.put(
  '/auth/change-password',
  validate([
    body('currentPassword').notEmpty(),
    body('newPassword').isLength({ min: 6 }),
  ]),
  AuthController.changePassword
);

// Dashboard
router.get('/dashboard', DashboardController.get);

// Registros de consumo
router.post('/records', RecordController.create);
router.get('/records', RecordController.list);
router.put('/records/:id', RecordController.update);
router.delete('/records/:id', RecordController.delete);

// Metas
router.get('/goals', GoalController.get);
router.put('/goals', GoalController.update);

// Estatísticas
router.get('/stats/daily', StatsController.daily);
router.get('/stats/weekly', StatsController.weekly);
router.get('/stats/monthly-comparison', StatsController.monthlyComparison);
router.get('/stats/trend', StatsController.trend);

// Gamificação
router.get('/gamification', GamificationController.get);

// Notificações
router.get('/notifications', NotificationController.list);
router.get('/notifications/unread-count', NotificationController.unreadCount);
router.put('/notifications/:id/read', NotificationController.markAsRead);
router.put('/notifications/read-all', NotificationController.markAllAsRead);
router.post('/notifications/reminder', NotificationController.createReminder);
router.post('/notifications/motivational', NotificationController.motivational);

// Conteúdo educativo
router.get('/education', EducationController.getContent);

// Financeiro
router.get('/finance', FinanceController.get);

export default router;
