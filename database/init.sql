-- SmokeControl Database Schema
-- Script completo de inicialização do banco de dados MySQL

CREATE DATABASE IF NOT EXISTS smokecontrol CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE smokecontrol;

-- Tabela de usuários
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  -- Configurações financeiras e de consumo
  cigarettes_per_pack INT NOT NULL DEFAULT 20,
  price_per_pack DECIMAL(10, 2) NOT NULL DEFAULT 12.00,
  cigarettes_per_day_baseline INT NOT NULL DEFAULT 20 COMMENT 'Consumo inicial para cálculo de economia',
  -- Gamificação
  level INT NOT NULL DEFAULT 1,
  experience_points INT NOT NULL DEFAULT 0,
  -- Recuperação de senha
  reset_token VARCHAR(255) NULL,
  reset_token_expires DATETIME NULL,
  -- Timestamps
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_email (email)
) ENGINE=InnoDB;

-- Registros de consumo de cigarros
CREATE TABLE IF NOT EXISTS smoking_records (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  smoked_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  notes VARCHAR(255) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_smoking_records_user (user_id),
  INDEX idx_smoking_records_date (user_id, smoked_at)
) ENGINE=InnoDB;

-- Metas de consumo
CREATE TABLE IF NOT EXISTS goals (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  daily_limit INT NOT NULL DEFAULT 10,
  weekly_limit INT NOT NULL DEFAULT 70,
  gradual_reduction_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  reduction_percentage DECIMAL(5, 2) NOT NULL DEFAULT 5.00 COMMENT 'Percentual de redução semanal',
  start_date DATE NOT NULL DEFAULT (CURRENT_DATE),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY uk_goals_user (user_id)
) ENGINE=InnoDB;

-- Conquistas e gamificação
CREATE TABLE IF NOT EXISTS achievements (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  achievement_key VARCHAR(50) NOT NULL COMMENT 'Identificador único da conquista',
  title VARCHAR(100) NOT NULL,
  description VARCHAR(255) NOT NULL,
  icon VARCHAR(50) NOT NULL DEFAULT 'trophy',
  unlocked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY uk_achievements_user_key (user_id, achievement_key),
  INDEX idx_achievements_user (user_id)
) ENGINE=InnoDB;

-- Notificações e lembretes
CREATE TABLE IF NOT EXISTS notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  type ENUM('reminder', 'motivational', 'goal_alert', 'achievement', 'system') NOT NULL DEFAULT 'system',
  title VARCHAR(150) NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  scheduled_at DATETIME NULL COMMENT 'Para lembretes agendados',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_notifications_user (user_id),
  INDEX idx_notifications_read (user_id, is_read)
) ENGINE=InnoDB;

-- Dados de exemplo para conteúdo educativo (tabela estática)
CREATE TABLE IF NOT EXISTS educational_content (
  id INT AUTO_INCREMENT PRIMARY KEY,
  category ENUM('benefits', 'anxiety', 'techniques', 'faq') NOT NULL,
  title VARCHAR(200) NOT NULL,
  content TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Inserir conteúdo educativo padrão
INSERT INTO educational_content (category, title, content, sort_order) VALUES
('benefits', 'Melhora da respiração', 'Em apenas 72 horas sem fumar, a capacidade pulmonar começa a melhorar. Em 2 semanas, a circulação sanguínea melhora significativamente.', 1),
('benefits', 'Redução de riscos cardíacos', 'Após 1 ano sem fumar, o risco de doença cardíaca coronariana é reduzido pela metade comparado a um fumante.', 2),
('benefits', 'Economia financeira', 'Parar de fumar pode economizar milhares de reais por ano. Use nossa calculadora para ver quanto você pode poupar.', 3),
('benefits', 'Melhora do paladar e olfato', 'Em 48 horas, os nervos responsáveis pelo paladar e olfato começam a se regenerar.', 4),
('anxiety', 'Respiração profunda', 'Pratique respiração 4-7-8: inspire por 4 segundos, segure por 7, expire por 8. Repita 4 vezes quando sentir ansiedade.', 1),
('anxiety', 'Beba água', 'Manter-se hidratado ajuda a eliminar toxinas e reduz a vontade de fumar. Beba um copo de água quando sentir o desejo.', 2),
('anxiety', 'Exercício físico', 'Uma caminhada de 10 minutos libera endorfinas que combatem a ansiedade e reduzem a fissura por nicotina.', 3),
('anxiety', 'Distração consciente', 'Quando a fissura aparecer, espere 5 minutos. A maioria das fissuras passa em 3-5 minutos. Use esse tempo para uma atividade.', 4),
('techniques', 'Redução gradual', 'Reduza 1 cigarro por dia a cada semana. Essa abordagem gradual aumenta as chances de sucesso a longo prazo.', 1),
('techniques', 'Identifique gatilhos', 'Anote quando e por que você fuma. Identificar padrões (café, estresse, álcool) é o primeiro passo para controlá-los.', 2),
('techniques', 'Substituição saudável', 'Substitua o cigarro por chás, snacks saudáveis ou chicletes sem açúcar nos momentos de maior tentação.', 3),
('techniques', 'Horários fixos', 'Se não consegue parar de imediato, estabeleça horários específicos para fumar e reduza gradualmente.', 4),
('faq', 'Quanto tempo dura a fissura?', 'A fissura por nicotina dura em média 3 a 5 minutos. Ela atinge o pico nas primeiras 72 horas e diminui progressivamente.', 1),
('faq', 'Vou engordar se parar?', 'Algumas pessoas ganham peso (2-4 kg) porque o metabolismo diminui. Com alimentação equilibrada e exercícios, isso pode ser evitado.', 2),
('faq', 'Adesivos de nicotina funcionam?', 'Sim, são eficazes para muitas pessoas. Consulte um médico para escolher a melhor opção de reposição de nicotina.', 3),
('faq', 'E se eu recair?', 'Recaídas fazem parte do processo. Não desista — analise o que causou a recaída e continue tentando. Cada dia sem fumar é uma vitória.', 4);
