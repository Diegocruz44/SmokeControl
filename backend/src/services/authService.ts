import bcrypt from 'bcryptjs';
import nodemailer from 'nodemailer';
import pool from '../config/database';
import { config } from '../config';
import {
  generateToken,
  generateResetToken,
  calculateLevel,
  ACHIEVEMENT_DEFINITIONS,
} from '../utils/helpers';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

interface UserRow extends RowDataPacket {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  cigarettes_per_pack: number;
  price_per_pack: number;
  cigarettes_per_day_baseline: number;
  level: number;
  experience_points: number;
  reset_token: string | null;
  reset_token_expires: Date | null;
  created_at: Date;
}

export class AuthService {
  /** Registra novo usuário com metas padrão */
  static async register(
    name: string,
    email: string,
    password: string,
    cigarettesPerPack = 20,
    pricePerPack = 12.0
  ) {
    const [existing] = await pool.query<UserRow[]>(
      'SELECT id FROM users WHERE email = ?',
      [email]
    );
    if (existing.length > 0) {
      throw new Error('Email já cadastrado');
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const [result] = await pool.query<ResultSetHeader>(
      `INSERT INTO users (name, email, password_hash, cigarettes_per_pack, price_per_pack, cigarettes_per_day_baseline)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [name, email, passwordHash, cigarettesPerPack, pricePerPack, 20]
    );

    const userId = result.insertId;

    // Cria metas padrão para o novo usuário
    await pool.query(
      `INSERT INTO goals (user_id, daily_limit, weekly_limit) VALUES (?, 10, 70)`,
      [userId]
    );

    const token = generateToken(userId, email);
    return { token, user: { id: userId, name, email } };
  }

  /** Autentica usuário e retorna JWT */
  static async login(email: string, password: string) {
    const [rows] = await pool.query<UserRow[]>(
      'SELECT * FROM users WHERE email = ?',
      [email]
    );

    if (rows.length === 0) {
      throw new Error('Email ou senha incorretos');
    }

    const user = rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      throw new Error('Email ou senha incorretos');
    }

    const token = generateToken(user.id, user.email);
    return {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        level: user.level,
        experiencePoints: user.experience_points,
      },
    };
  }

  /** Solicita recuperação de senha - gera token e envia email */
  static async forgotPassword(email: string) {
    const [rows] = await pool.query<UserRow[]>(
      'SELECT id, name FROM users WHERE email = ?',
      [email]
    );

    // Sempre retorna sucesso por segurança (não revela se email existe)
    if (rows.length === 0) return { message: 'Se o email existir, enviaremos instruções' };

    const user = rows[0];
    const resetToken = generateResetToken();
    const expires = new Date(Date.now() + 3600000); // 1 hora

    await pool.query(
      'UPDATE users SET reset_token = ?, reset_token_expires = ? WHERE id = ?',
      [resetToken, expires, user.id]
    );

    const resetUrl = `${config.frontendUrl}/reset-password?token=${resetToken}`;

    // Envia email se SMTP configurado, senão loga no console (dev)
    if (config.smtp.user) {
      const transporter = nodemailer.createTransport({
        host: config.smtp.host,
        port: config.smtp.port,
        auth: { user: config.smtp.user, pass: config.smtp.pass },
      });
      await transporter.sendMail({
        from: config.smtp.from,
        to: email,
        subject: 'SmokeControl - Recuperação de Senha',
        html: `<p>Olá ${user.name},</p><p>Clique no link para redefinir sua senha:</p><a href="${resetUrl}">${resetUrl}</a><p>Link válido por 1 hora.</p>`,
      });
    } else {
      console.log(`[DEV] Reset password link for ${email}: ${resetUrl}`);
    }

    return { message: 'Se o email existir, enviaremos instruções' };
  }

  /** Redefine senha com token válido */
  static async resetPassword(token: string, newPassword: string) {
    const [rows] = await pool.query<UserRow[]>(
      'SELECT id FROM users WHERE reset_token = ? AND reset_token_expires > NOW()',
      [token]
    );

    if (rows.length === 0) {
      throw new Error('Token inválido ou expirado');
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await pool.query(
      'UPDATE users SET password_hash = ?, reset_token = NULL, reset_token_expires = NULL WHERE id = ?',
      [passwordHash, rows[0].id]
    );

    return { message: 'Senha redefinida com sucesso' };
  }

  /** Busca perfil completo do usuário */
  static async getProfile(userId: number) {
    const [rows] = await pool.query<UserRow[]>(
      'SELECT id, name, email, cigarettes_per_pack, price_per_pack, cigarettes_per_day_baseline, level, experience_points, created_at FROM users WHERE id = ?',
      [userId]
    );

    if (rows.length === 0) throw new Error('Usuário não encontrado');

    const user = rows[0];
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      cigarettesPerPack: user.cigarettes_per_pack,
      pricePerPack: Number(user.price_per_pack),
      cigarettesPerDayBaseline: user.cigarettes_per_day_baseline,
      level: user.level,
      experiencePoints: user.experience_points,
      xpForNextLevel: calculateLevel(user.experience_points) * 100 - user.experience_points,
      createdAt: user.created_at,
    };
  }

  /** Atualiza perfil do usuário */
  static async updateProfile(
    userId: number,
    data: {
      name?: string;
      cigarettesPerPack?: number;
      pricePerPack?: number;
      cigarettesPerDayBaseline?: number;
    }
  ) {
    const fields: string[] = [];
    const values: (string | number)[] = [];

    if (data.name) { fields.push('name = ?'); values.push(data.name); }
    if (data.cigarettesPerPack) { fields.push('cigarettes_per_pack = ?'); values.push(data.cigarettesPerPack); }
    if (data.pricePerPack !== undefined) { fields.push('price_per_pack = ?'); values.push(data.pricePerPack); }
    if (data.cigarettesPerDayBaseline) { fields.push('cigarettes_per_day_baseline = ?'); values.push(data.cigarettesPerDayBaseline); }

    if (fields.length === 0) throw new Error('Nenhum campo para atualizar');

    values.push(userId);
    await pool.query(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, values);

    return AuthService.getProfile(userId);
  }

  /** Altera senha do usuário autenticado */
  static async changePassword(userId: number, currentPassword: string, newPassword: string) {
    const [rows] = await pool.query<UserRow[]>(
      'SELECT password_hash FROM users WHERE id = ?',
      [userId]
    );

    if (rows.length === 0) throw new Error('Usuário não encontrado');

    const valid = await bcrypt.compare(currentPassword, rows[0].password_hash);
    if (!valid) throw new Error('Senha atual incorreta');

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, userId]);

    return { message: 'Senha alterada com sucesso' };
  }
}
