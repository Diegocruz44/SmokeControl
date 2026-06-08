import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { AuthService } from '../services/authService';

export class AuthController {
  static async register(req: AuthRequest, res: Response) {
    try {
      const { name, email, password, cigarettesPerPack, pricePerPack } = req.body;
      const result = await AuthService.register(name, email, password, cigarettesPerPack, pricePerPack);
      res.status(201).json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro ao registrar';
      res.status(400).json({ message });
    }
  }

  static async login(req: AuthRequest, res: Response) {
    try {
      const { email, password } = req.body;
      const result = await AuthService.login(email, password);
      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro ao fazer login';
      res.status(401).json({ message });
    }
  }

  static async forgotPassword(req: AuthRequest, res: Response) {
    try {
      const { email } = req.body;
      const result = await AuthService.forgotPassword(email);
      res.json(result);
    } catch (error) {
      res.status(500).json({ message: 'Erro ao processar solicitação' });
    }
  }

  static async resetPassword(req: AuthRequest, res: Response) {
    try {
      const { token, password } = req.body;
      const result = await AuthService.resetPassword(token, password);
      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro ao redefinir senha';
      res.status(400).json({ message });
    }
  }

  static async getProfile(req: AuthRequest, res: Response) {
    try {
      const profile = await AuthService.getProfile(req.userId!);
      res.json(profile);
    } catch (error) {
      res.status(404).json({ message: 'Usuário não encontrado' });
    }
  }

  static async updateProfile(req: AuthRequest, res: Response) {
    try {
      const profile = await AuthService.updateProfile(req.userId!, req.body);
      res.json(profile);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro ao atualizar perfil';
      res.status(400).json({ message });
    }
  }

  static async changePassword(req: AuthRequest, res: Response) {
    try {
      const { currentPassword, newPassword } = req.body;
      const result = await AuthService.changePassword(req.userId!, currentPassword, newPassword);
      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro ao alterar senha';
      res.status(400).json({ message });
    }
  }

  static logout(_req: AuthRequest, res: Response) {
    // JWT é stateless - logout é feito no cliente removendo o token
    res.json({ message: 'Logout realizado com sucesso' });
  }
}
