import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import {
  RecordService,
  DashboardService,
  GoalService,
  StatsService,
  GamificationService,
  NotificationService,
  EducationService,
  FinanceService,
} from '../services';

export class RecordController {
  static async create(req: AuthRequest, res: Response) {
    try {
      const { smokedAt, notes } = req.body;
      const record = await RecordService.createRecord(req.userId!, smokedAt, notes);
      res.status(201).json(record);
    } catch (error) {
      res.status(500).json({ message: 'Erro ao registrar cigarro' });
    }
  }

  static async list(req: AuthRequest, res: Response) {
    try {
      const page = Number(req.query.page) || 1;
      const limit = Number(req.query.limit) || 20;
      const result = await RecordService.getRecords(req.userId!, page, limit);
      res.json(result);
    } catch (error) {
      res.status(500).json({ message: 'Erro ao buscar registros' });
    }
  }

  static async update(req: AuthRequest, res: Response) {
    try {
      const record = await RecordService.updateRecord(
        req.userId!,
        Number(req.params.id),
        req.body.smokedAt,
        req.body.notes
      );
      res.json(record);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro ao atualizar';
      res.status(400).json({ message });
    }
  }

  static async delete(req: AuthRequest, res: Response) {
    try {
      const result = await RecordService.deleteRecord(req.userId!, Number(req.params.id));
      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro ao excluir';
      res.status(400).json({ message });
    }
  }
}

export class DashboardController {
  static async get(req: AuthRequest, res: Response) {
    try {
      const data = await DashboardService.getDashboard(req.userId!);
      res.json(data);
    } catch (error) {
      res.status(500).json({ message: 'Erro ao carregar dashboard' });
    }
  }
}

export class GoalController {
  static async get(req: AuthRequest, res: Response) {
    try {
      const goals = await GoalService.getGoals(req.userId!);
      res.json(goals);
    } catch (error) {
      res.status(500).json({ message: 'Erro ao buscar metas' });
    }
  }

  static async update(req: AuthRequest, res: Response) {
    try {
      const goals = await GoalService.updateGoals(req.userId!, req.body);
      res.json(goals);
    } catch (error) {
      res.status(400).json({ message: 'Erro ao atualizar metas' });
    }
  }
}

export class StatsController {
  static async daily(req: AuthRequest, res: Response) {
    try {
      const days = Number(req.query.days) || 30;
      const stats = await StatsService.getDailyStats(req.userId!, days);
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: 'Erro ao buscar estatísticas' });
    }
  }

  static async weekly(req: AuthRequest, res: Response) {
    try {
      const weeks = Number(req.query.weeks) || 12;
      const stats = await StatsService.getWeeklyStats(req.userId!, weeks);
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: 'Erro ao buscar estatísticas' });
    }
  }

  static async monthlyComparison(req: AuthRequest, res: Response) {
    try {
      const stats = await StatsService.getMonthlyComparison(req.userId!);
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: 'Erro ao buscar comparação' });
    }
  }

  static async trend(req: AuthRequest, res: Response) {
    try {
      const stats = await StatsService.getReductionTrend(req.userId!);
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: 'Erro ao buscar tendência' });
    }
  }
}

export class GamificationController {
  static async get(req: AuthRequest, res: Response) {
    try {
      const data = await GamificationService.getGamification(req.userId!);
      res.json(data);
    } catch (error) {
      res.status(500).json({ message: 'Erro ao buscar gamificação' });
    }
  }
}

export class NotificationController {
  static async list(req: AuthRequest, res: Response) {
    try {
      const unreadOnly = req.query.unread === 'true';
      const notifications = await NotificationService.getNotifications(req.userId!, unreadOnly);
      res.json(notifications);
    } catch (error) {
      res.status(500).json({ message: 'Erro ao buscar notificações' });
    }
  }

  static async markAsRead(req: AuthRequest, res: Response) {
    try {
      const result = await NotificationService.markAsRead(req.userId!, Number(req.params.id));
      res.json(result);
    } catch (error) {
      res.status(400).json({ message: 'Erro ao marcar notificação' });
    }
  }

  static async markAllAsRead(req: AuthRequest, res: Response) {
    try {
      const result = await NotificationService.markAllAsRead(req.userId!);
      res.json(result);
    } catch (error) {
      res.status(400).json({ message: 'Erro ao marcar notificações' });
    }
  }

  static async createReminder(req: AuthRequest, res: Response) {
    try {
      const { title, message, scheduledAt } = req.body;
      const reminder = await NotificationService.createReminder(req.userId!, title, message, scheduledAt);
      res.status(201).json(reminder);
    } catch (error) {
      res.status(400).json({ message: 'Erro ao criar lembrete' });
    }
  }

  static async motivational(req: AuthRequest, res: Response) {
    try {
      const result = await NotificationService.sendMotivational(req.userId!);
      res.json(result);
    } catch (error) {
      res.status(500).json({ message: 'Erro ao enviar mensagem' });
    }
  }

  static async unreadCount(req: AuthRequest, res: Response) {
    try {
      const count = await NotificationService.getUnreadCount(req.userId!);
      res.json({ count });
    } catch (error) {
      res.status(500).json({ message: 'Erro ao contar notificações' });
    }
  }
}

export class EducationController {
  static async getContent(req: AuthRequest, res: Response) {
    try {
      const category = req.query.category as string | undefined;
      const content = await EducationService.getContent(category);
      res.json(content);
    } catch (error) {
      res.status(500).json({ message: 'Erro ao buscar conteúdo' });
    }
  }
}

export class FinanceController {
  static async get(req: AuthRequest, res: Response) {
    try {
      const data = await FinanceService.getFinancialData(req.userId!);
      res.json(data);
    } catch (error) {
      res.status(500).json({ message: 'Erro ao buscar dados financeiros' });
    }
  }
}
