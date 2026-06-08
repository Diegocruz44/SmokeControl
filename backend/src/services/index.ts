import pool from '../config/database';
import {
  pricePerCigarette,
  calculateSmokeFreeTime,
  calculateGradualDailyLimit,
  ACHIEVEMENT_DEFINITIONS,
  calculateLevel,
  MOTIVATIONAL_MESSAGES,
} from '../utils/helpers';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

interface RecordRow extends RowDataPacket {
  id: number;
  user_id: number;
  smoked_at: Date;
  notes: string | null;
}

interface GoalRow extends RowDataPacket {
  daily_limit: number;
  weekly_limit: number;
  gradual_reduction_enabled: boolean;
  reduction_percentage: number;
  start_date: Date;
}

interface UserRow extends RowDataPacket {
  price_per_pack: number;
  cigarettes_per_pack: number;
  cigarettes_per_day_baseline: number;
  experience_points: number;
  level: number;
}

export class RecordService {
  /** Registra um cigarro fumado e verifica conquistas */
  static async createRecord(userId: number, smokedAt?: string, notes?: string) {
    const [result] = await pool.query<ResultSetHeader>(
      'INSERT INTO smoking_records (user_id, smoked_at, notes) VALUES (?, ?, ?)',
      [userId, smokedAt || new Date(), notes || null]
    );

    // Adiciona XP e verifica conquistas
    await RecordService.addExperience(userId, 5);
    await RecordService.checkAchievements(userId);

    // Verifica se ultrapassou meta diária e cria alerta
    await RecordService.checkGoalAlert(userId);

    const [records] = await pool.query<RecordRow[]>(
      'SELECT * FROM smoking_records WHERE id = ?',
      [result.insertId]
    );

    return records[0];
  }

  /** Lista histórico de registros com paginação */
  static async getRecords(userId: number, page = 1, limit = 20) {
    const offset = (page - 1) * limit;

    const [records] = await pool.query<RecordRow[]>(
      'SELECT * FROM smoking_records WHERE user_id = ? ORDER BY smoked_at DESC LIMIT ? OFFSET ?',
      [userId, limit, offset]
    );

    const [countResult] = await pool.query<RowDataPacket[]>(
      'SELECT COUNT(*) as total FROM smoking_records WHERE user_id = ?',
      [userId]
    );

    return {
      records,
      pagination: {
        page,
        limit,
        total: countResult[0].total,
        totalPages: Math.ceil(countResult[0].total / limit),
      },
    };
  }

  /** Atualiza um registro existente */
  static async updateRecord(userId: number, recordId: number, smokedAt?: string, notes?: string) {
    const [existing] = await pool.query<RecordRow[]>(
      'SELECT id FROM smoking_records WHERE id = ? AND user_id = ?',
      [recordId, userId]
    );

    if (existing.length === 0) throw new Error('Registro não encontrado');

    const fields: string[] = [];
    const values: (string | number)[] = [];

    if (smokedAt) { fields.push('smoked_at = ?'); values.push(smokedAt); }
    if (notes !== undefined) { fields.push('notes = ?'); values.push(notes); }

    if (fields.length === 0) throw new Error('Nenhum campo para atualizar');

    values.push(recordId);
    await pool.query(`UPDATE smoking_records SET ${fields.join(', ')} WHERE id = ?`, values);

    const [updated] = await pool.query<RecordRow[]>(
      'SELECT * FROM smoking_records WHERE id = ?',
      [recordId]
    );

    return updated[0];
  }

  /** Exclui um registro */
  static async deleteRecord(userId: number, recordId: number) {
    const [result] = await pool.query<ResultSetHeader>(
      'DELETE FROM smoking_records WHERE id = ? AND user_id = ?',
      [recordId, userId]
    );

    if (result.affectedRows === 0) throw new Error('Registro não encontrado');
    return { message: 'Registro excluído com sucesso' };
  }

  /** Conta registros em um período */
  static async countInPeriod(userId: number, startDate: Date, endDate: Date): Promise<number> {
    const [result] = await pool.query<RowDataPacket[]>(
      'SELECT COUNT(*) as count FROM smoking_records WHERE user_id = ? AND smoked_at BETWEEN ? AND ?',
      [userId, startDate, endDate]
    );
    return result[0].count;
  }

  /** Adiciona experiência ao usuário e atualiza nível */
  static async addExperience(userId: number, xp: number) {
    await pool.query(
      'UPDATE users SET experience_points = experience_points + ? WHERE id = ?',
      [xp, userId]
    );

    const [users] = await pool.query<UserRow[]>(
      'SELECT experience_points FROM users WHERE id = ?',
      [userId]
    );

    const newLevel = calculateLevel(users[0].experience_points);
    await pool.query('UPDATE users SET level = ? WHERE id = ?', [newLevel, userId]);
  }

  /** Verifica e desbloqueia conquistas */
  static async checkAchievements(userId: number) {
    const [existingAchievements] = await pool.query<RowDataPacket[]>(
      'SELECT achievement_key FROM achievements WHERE user_id = ?',
      [userId]
    );
    const unlocked = new Set(existingAchievements.map((a) => a.achievement_key));

    const [totalRecords] = await pool.query<RowDataPacket[]>(
      'SELECT COUNT(*) as count FROM smoking_records WHERE user_id = ?',
      [userId]
    );

    const [lastRecord] = await pool.query<RecordRow[]>(
      'SELECT smoked_at FROM smoking_records WHERE user_id = ? ORDER BY smoked_at DESC LIMIT 1',
      [userId]
    );

    const smokeFreeTime = calculateSmokeFreeTime(
      lastRecord.length > 0 ? lastRecord[0].smoked_at : null
    );

    const [user] = await pool.query<UserRow[]>(
      'SELECT level, cigarettes_per_day_baseline FROM users WHERE id = ?',
      [userId]
    );

    const checks: { key: string; condition: boolean }[] = [
      { key: 'first_record', condition: totalRecords[0].count >= 1 },
      { key: 'smoke_free_1', condition: smokeFreeTime.totalMinutes >= 1440 },
      { key: 'smoke_free_3', condition: smokeFreeTime.totalMinutes >= 4320 },
      { key: 'smoke_free_7', condition: smokeFreeTime.totalMinutes >= 10080 },
      { key: 'smoke_free_30', condition: smokeFreeTime.totalMinutes >= 43200 },
      { key: 'records_100', condition: totalRecords[0].count >= 100 },
      { key: 'level_5', condition: user[0].level >= 5 },
      { key: 'level_10', condition: user[0].level >= 10 },
    ];

    for (const check of checks) {
      if (check.condition && !unlocked.has(check.key)) {
        const def = ACHIEVEMENT_DEFINITIONS.find((a) => a.key === check.key);
        if (def) {
          await pool.query(
            'INSERT INTO achievements (user_id, achievement_key, title, description, icon) VALUES (?, ?, ?, ?, ?)',
            [userId, def.key, def.title, def.description, def.icon]
          );

          if (def.xp > 0) await RecordService.addExperience(userId, def.xp);

          await pool.query(
            'INSERT INTO notifications (user_id, type, title, message) VALUES (?, ?, ?, ?)',
            [userId, 'achievement', 'Nova Conquista!', `Você desbloqueou: ${def.title}`]
          );
        }
      }
    }
  }

  /** Cria alerta quando meta diária é ultrapassada */
  static async checkGoalAlert(userId: number) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const count = await RecordService.countInPeriod(userId, today, tomorrow);

    const [goals] = await pool.query<GoalRow[]>(
      'SELECT * FROM goals WHERE user_id = ?',
      [userId]
    );

    if (goals.length === 0) return;

    const goal = goals[0];
    let dailyLimit = goal.daily_limit;

    if (goal.gradual_reduction_enabled) {
      dailyLimit = calculateGradualDailyLimit(
        goal.daily_limit,
        Number(goal.reduction_percentage),
        new Date(goal.start_date)
      );
    }

    if (count > dailyLimit) {
      // Evita duplicar alerta no mesmo dia
      const [existingAlert] = await pool.query<RowDataPacket[]>(
        `SELECT id FROM notifications WHERE user_id = ? AND type = 'goal_alert'
         AND DATE(created_at) = CURDATE()`,
        [userId]
      );

      if (existingAlert.length === 0) {
        await pool.query(
          'INSERT INTO notifications (user_id, type, title, message) VALUES (?, ?, ?, ?)',
          [
            userId,
            'goal_alert',
            'Meta Diária Ultrapassada',
            `Você fumou ${count} cigarros hoje, acima da meta de ${dailyLimit}. Não desista, amanhã é um novo dia!`,
          ]
        );
      }
    }
  }
}

export class DashboardService {
  /** Retorna dados consolidados do dashboard */
  static async getDashboard(userId: number) {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayEnd = new Date(todayStart);
    todayEnd.setDate(todayEnd.getDate() + 1);

    const weekStart = new Date(todayStart);
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());

    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    const [user] = await pool.query<UserRow[]>(
      'SELECT * FROM users WHERE id = ?',
      [userId]
    );

    if (user.length === 0) throw new Error('Usuário não encontrado');

    const u = user[0];
    const pricePerCig = pricePerCigarette(Number(u.price_per_pack), u.cigarettes_per_pack);

    const todayCount = await RecordService.countInPeriod(userId, todayStart, todayEnd);
    const weekCount = await RecordService.countInPeriod(userId, weekStart, todayEnd);
    const monthCount = await RecordService.countInPeriod(userId, monthStart, nextMonth);

    const [lastRecord] = await pool.query<RecordRow[]>(
      'SELECT smoked_at FROM smoking_records WHERE user_id = ? ORDER BY smoked_at DESC LIMIT 1',
      [userId]
    );

    const smokeFreeTime = calculateSmokeFreeTime(
      lastRecord.length > 0 ? lastRecord[0].smoked_at : null
    );

    // Economia: diferença entre baseline e consumo atual
    const daysInMonth = now.getDate();
    const expectedConsumption = u.cigarettes_per_day_baseline * daysInMonth;
    const savedCigarettes = Math.max(0, expectedConsumption - monthCount);
    const savedMoney = savedCigarettes * pricePerCig;

    const [goals] = await pool.query<GoalRow[]>(
      'SELECT * FROM goals WHERE user_id = ?',
      [userId]
    );

    let dailyLimit = goals.length > 0 ? goals[0].daily_limit : 10;
    if (goals.length > 0 && goals[0].gradual_reduction_enabled) {
      dailyLimit = calculateGradualDailyLimit(
        goals[0].daily_limit,
        Number(goals[0].reduction_percentage),
        new Date(goals[0].start_date)
      );
    }

    const dailyProgress = dailyLimit > 0 ? Math.min(100, (todayCount / dailyLimit) * 100) : 0;

    return {
      today: todayCount,
      week: weekCount,
      month: monthCount,
      dailyLimit,
      dailyProgress: Math.round(dailyProgress),
      spentToday: todayCount * pricePerCig,
      spentWeek: weekCount * pricePerCig,
      spentMonth: monthCount * pricePerCig,
      savedMoney: Math.round(savedMoney * 100) / 100,
      smokeFreeTime,
      pricePerCigarette: Math.round(pricePerCig * 100) / 100,
      level: u.level,
      experiencePoints: u.experience_points,
    };
  }
}

export class GoalService {
  /** Busca metas do usuário */
  static async getGoals(userId: number) {
    const [goals] = await pool.query<GoalRow[]>(
      'SELECT * FROM goals WHERE user_id = ?',
      [userId]
    );

    if (goals.length === 0) {
      return {
        dailyLimit: 10,
        weeklyLimit: 70,
        gradualReductionEnabled: false,
        reductionPercentage: 5,
        startDate: new Date(),
        currentDailyLimit: 10,
      };
    }

    const goal = goals[0];
    let currentDailyLimit = goal.daily_limit;

    if (goal.gradual_reduction_enabled) {
      currentDailyLimit = calculateGradualDailyLimit(
        goal.daily_limit,
        Number(goal.reduction_percentage),
        new Date(goal.start_date)
      );
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayEnd = new Date(today);
    todayEnd.setDate(todayEnd.getDate() + 1);

    const weekStart = new Date(today);
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());

    const todayCount = await RecordService.countInPeriod(userId, today, todayEnd);
    const weekCount = await RecordService.countInPeriod(userId, weekStart, todayEnd);

    return {
      dailyLimit: goal.daily_limit,
      weeklyLimit: goal.weekly_limit,
      gradualReductionEnabled: Boolean(goal.gradual_reduction_enabled),
      reductionPercentage: Number(goal.reduction_percentage),
      startDate: goal.start_date,
      currentDailyLimit,
      todayCount,
      weekCount,
      dailyProgress: currentDailyLimit > 0 ? Math.round((todayCount / currentDailyLimit) * 100) : 0,
      weeklyProgress: goal.weekly_limit > 0 ? Math.round((weekCount / goal.weekly_limit) * 100) : 0,
    };
  }

  /** Atualiza metas do usuário */
  static async updateGoals(
    userId: number,
    data: {
      dailyLimit?: number;
      weeklyLimit?: number;
      gradualReductionEnabled?: boolean;
      reductionPercentage?: number;
    }
  ) {
    const [existing] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM goals WHERE user_id = ?',
      [userId]
    );

    if (existing.length === 0) {
      await pool.query(
        `INSERT INTO goals (user_id, daily_limit, weekly_limit, gradual_reduction_enabled, reduction_percentage)
         VALUES (?, ?, ?, ?, ?)`,
        [
          userId,
          data.dailyLimit || 10,
          data.weeklyLimit || 70,
          data.gradualReductionEnabled || false,
          data.reductionPercentage || 5,
        ]
      );
    } else {
      const fields: string[] = [];
      const values: (string | number | boolean)[] = [];

      if (data.dailyLimit !== undefined) { fields.push('daily_limit = ?'); values.push(data.dailyLimit); }
      if (data.weeklyLimit !== undefined) { fields.push('weekly_limit = ?'); values.push(data.weeklyLimit); }
      if (data.gradualReductionEnabled !== undefined) {
        fields.push('gradual_reduction_enabled = ?');
        values.push(data.gradualReductionEnabled);
        if (data.gradualReductionEnabled) {
          fields.push('start_date = CURDATE()');
        }
      }
      if (data.reductionPercentage !== undefined) {
        fields.push('reduction_percentage = ?');
        values.push(data.reductionPercentage);
      }

      if (fields.length > 0) {
        values.push(userId);
        await pool.query(`UPDATE goals SET ${fields.join(', ')} WHERE user_id = ?`, values);
      }
    }

    return GoalService.getGoals(userId);
  }
}

export class StatsService {
  /** Estatísticas diárias dos últimos N dias */
  static async getDailyStats(userId: number, days = 30) {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT DATE(smoked_at) as date, COUNT(*) as count
       FROM smoking_records
       WHERE user_id = ? AND smoked_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
       GROUP BY DATE(smoked_at)
       ORDER BY date ASC`,
      [userId, days]
    );

    return rows.map((r) => ({ date: r.date, count: r.count }));
  }

  /** Estatísticas semanais das últimas N semanas */
  static async getWeeklyStats(userId: number, weeks = 12) {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT YEARWEEK(smoked_at, 1) as week, COUNT(*) as count,
              MIN(DATE(smoked_at)) as weekStart
       FROM smoking_records
       WHERE user_id = ? AND smoked_at >= DATE_SUB(CURDATE(), INTERVAL ? WEEK)
       GROUP BY YEARWEEK(smoked_at, 1)
       ORDER BY week ASC`,
      [userId, weeks]
    );

    return rows.map((r) => ({ week: r.week, count: r.count, weekStart: r.weekStart }));
  }

  /** Comparação mês atual vs anterior */
  static async getMonthlyComparison(userId: number) {
    const now = new Date();
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    const previousMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);

    const currentCount = await RecordService.countInPeriod(userId, currentMonthStart, nextMonth);
    const previousCount = await RecordService.countInPeriod(userId, previousMonthStart, currentMonthStart);

    const change = previousCount > 0
      ? Math.round(((currentCount - previousCount) / previousCount) * 100)
      : 0;

    return {
      currentMonth: currentCount,
      previousMonth: previousCount,
      changePercent: change,
      trend: change < 0 ? 'reducing' : change > 0 ? 'increasing' : 'stable',
    };
  }

  /** Tendência de redução (média móvel) */
  static async getReductionTrend(userId: number) {
    const daily = await StatsService.getDailyStats(userId, 60);
    if (daily.length < 7) return { trend: 'insufficient_data', weeklyAverages: [] };

    const weeklyAverages: { week: string; average: number }[] = [];
    for (let i = 0; i < daily.length; i += 7) {
      const weekData = daily.slice(i, i + 7);
      const avg = weekData.reduce((sum, d) => sum + d.count, 0) / weekData.length;
      weeklyAverages.push({ week: weekData[0].date, average: Math.round(avg * 10) / 10 });
    }

    const firstAvg = weeklyAverages[0]?.average || 0;
    const lastAvg = weeklyAverages[weeklyAverages.length - 1]?.average || 0;
    const reduction = firstAvg > 0 ? Math.round(((firstAvg - lastAvg) / firstAvg) * 100) : 0;

    return { trend: reduction > 0 ? 'reducing' : 'stable', reductionPercent: reduction, weeklyAverages };
  }
}

export class GamificationService {
  /** Retorna conquistas, nível e ranking pessoal */
  static async getGamification(userId: number) {
    const [achievements] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM achievements WHERE user_id = ? ORDER BY unlocked_at DESC',
      [userId]
    );

    const [user] = await pool.query<UserRow[]>(
      'SELECT level, experience_points FROM users WHERE id = ?',
      [userId]
    );

    const allDefinitions = ACHIEVEMENT_DEFINITIONS;
    const unlockedKeys = new Set(achievements.map((a) => a.achievement_key));

    const [totalRecords] = await pool.query<RowDataPacket[]>(
      'SELECT COUNT(*) as count FROM smoking_records WHERE user_id = ?',
      [userId]
    );

    const [lastRecord] = await pool.query<RecordRow[]>(
      'SELECT smoked_at FROM smoking_records WHERE user_id = ? ORDER BY smoked_at DESC LIMIT 1',
      [userId]
    );

    const smokeFreeTime = calculateSmokeFreeTime(
      lastRecord.length > 0 ? lastRecord[0].smoked_at : null
    );

    // Ranking pessoal baseado em métricas
    const personalRanking = {
      totalRecords: totalRecords[0].count,
      achievementsUnlocked: achievements.length,
      totalAchievements: allDefinitions.length,
      smokeFreeDays: smokeFreeTime.days,
      level: user[0].level,
      experiencePoints: user[0].experience_points,
    };

    return {
      level: user[0].level,
      experiencePoints: user[0].experience_points,
      xpForNextLevel: calculateLevel(user[0].experience_points) * 100 - user[0].experience_points,
      achievements: achievements.map((a) => ({
        key: a.achievement_key,
        title: a.title,
        description: a.description,
        icon: a.icon,
        unlockedAt: a.unlocked_at,
      })),
      lockedAchievements: allDefinitions
        .filter((d) => !unlockedKeys.has(d.key))
        .map((d) => ({ key: d.key, title: d.title, description: d.description, icon: d.icon })),
      personalRanking,
    };
  }
}

export class NotificationService {
  /** Lista notificações do usuário */
  static async getNotifications(userId: number, unreadOnly = false) {
    const query = unreadOnly
      ? 'SELECT * FROM notifications WHERE user_id = ? AND is_read = FALSE ORDER BY created_at DESC LIMIT 50'
      : 'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50';

    const [notifications] = await pool.query<RowDataPacket[]>(query, [userId]);
    return notifications;
  }

  /** Marca notificação como lida */
  static async markAsRead(userId: number, notificationId: number) {
    await pool.query(
      'UPDATE notifications SET is_read = TRUE WHERE id = ? AND user_id = ?',
      [notificationId, userId]
    );
    return { message: 'Notificação marcada como lida' };
  }

  /** Marca todas como lidas */
  static async markAllAsRead(userId: number) {
    await pool.query('UPDATE notifications SET is_read = TRUE WHERE user_id = ?', [userId]);
    return { message: 'Todas notificações marcadas como lidas' };
  }

  /** Cria lembrete personalizado */
  static async createReminder(userId: number, title: string, message: string, scheduledAt?: string) {
    const [result] = await pool.query<ResultSetHeader>(
      'INSERT INTO notifications (user_id, type, title, message, scheduled_at) VALUES (?, ?, ?, ?, ?)',
      [userId, 'reminder', title, message, scheduledAt || null]
    );
    return { id: result.insertId, title, message, scheduledAt };
  }

  /** Envia mensagem motivacional aleatória */
  static async sendMotivational(userId: number) {
    const message = MOTIVATIONAL_MESSAGES[Math.floor(Math.random() * MOTIVATIONAL_MESSAGES.length)];
    await pool.query(
      'INSERT INTO notifications (user_id, type, title, message) VALUES (?, ?, ?, ?)',
      [userId, 'motivational', 'Mensagem Motivacional', message]
    );
    return { message };
  }

  /** Conta notificações não lidas */
  static async getUnreadCount(userId: number) {
    const [result] = await pool.query<RowDataPacket[]>(
      'SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = FALSE',
      [userId]
    );
    return result[0].count;
  }
}

export class EducationService {
  /** Retorna conteúdo educativo por categoria */
  static async getContent(category?: string) {
    const query = category
      ? 'SELECT * FROM educational_content WHERE category = ? ORDER BY sort_order ASC'
      : 'SELECT * FROM educational_content ORDER BY category, sort_order ASC';

    const params = category ? [category] : [];
    const [content] = await pool.query<RowDataPacket[]>(query, params);

    if (category) return content;

    // Agrupa por categoria
    const grouped: Record<string, RowDataPacket[]> = {};
    for (const item of content) {
      if (!grouped[item.category]) grouped[item.category] = [];
      grouped[item.category].push(item);
    }
    return grouped;
  }
}

export class FinanceService {
  /** Calculadora financeira completa */
  static async getFinancialData(userId: number) {
    const [user] = await pool.query<UserRow[]>(
      'SELECT * FROM users WHERE id = ?',
      [userId]
    );

    if (user.length === 0) throw new Error('Usuário não encontrado');

    const u = user[0];
    const pricePerCig = pricePerCigarette(Number(u.price_per_pack), u.cigarettes_per_pack);

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayEnd = new Date(todayStart);
    todayEnd.setDate(todayEnd.getDate() + 1);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    const todayCount = await RecordService.countInPeriod(userId, todayStart, todayEnd);
    const monthCount = await RecordService.countInPeriod(userId, monthStart, nextMonth);

    const dailySpent = todayCount * pricePerCig;
    const monthlySpent = monthCount * pricePerCig;
    const projectedMonthly = (monthCount / now.getDate()) * 30 * pricePerCig;

    const daysInMonth = now.getDate();
    const expectedConsumption = u.cigarettes_per_day_baseline * daysInMonth;
    const savedCigarettes = Math.max(0, expectedConsumption - monthCount);
    const accumulatedSavings = savedCigarettes * pricePerCig;

    // Projeção anual se parar hoje
    const annualSavings = u.cigarettes_per_day_baseline * 365 * pricePerCig;

    return {
      pricePerPack: Number(u.price_per_pack),
      cigarettesPerPack: u.cigarettes_per_pack,
      pricePerCigarette: Math.round(pricePerCig * 100) / 100,
      dailySpent: Math.round(dailySpent * 100) / 100,
      monthlySpent: Math.round(monthlySpent * 100) / 100,
      projectedMonthly: Math.round(projectedMonthly * 100) / 100,
      accumulatedSavings: Math.round(accumulatedSavings * 100) / 100,
      annualSavingsIfQuit: Math.round(annualSavings * 100) / 100,
      baselinePerDay: u.cigarettes_per_day_baseline,
    };
  }
}
