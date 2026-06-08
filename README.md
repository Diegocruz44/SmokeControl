# SmokeControl

Aplicativo web completo para fumantes que desejam **monitorar, reduzir ou abandonar** o consumo de cigarros.

![Stack](https://img.shields.io/badge/React-18-blue) ![Stack](https://img.shields.io/badge/Node.js-20-green) ![Stack](https://img.shields.io/badge/MySQL-8-orange) ![Stack](https://img.shields.io/badge/TypeScript-5-blue)

## Funcionalidades

| Módulo | Descrição |
|--------|-----------|
| **Autenticação** | Cadastro, login, logout, recuperação de senha e perfil |
| **Dashboard** | Consumo diário/semanal/mensal, gastos, economia e tempo sem fumar |
| **Registros** | Registrar cigarros com data/hora, histórico completo, edição e exclusão |
| **Metas** | Meta diária/semanal, redução gradual automática e acompanhamento percentual |
| **Estatísticas** | Gráficos diários/semanais, comparação mensal e tendências de redução |
| **Financeiro** | Calculadora de gastos, projeções e economia acumulada |
| **Gamificação** | Níveis, XP, conquistas, medalhas e ranking pessoal |
| **Educação** | Benefícios, dicas anti-ansiedade, técnicas e FAQ |
| **Notificações** | Lembretes, mensagens motivacionais e alertas de meta |

## Tecnologias

- **Front-end:** React 18, TypeScript, Tailwind CSS, Recharts, React Router
- **Back-end:** Node.js, Express, TypeScript
- **Banco de dados:** MySQL 8
- **Autenticação:** JWT (JSON Web Token)
- **Infraestrutura:** Docker & Docker Compose

## Estrutura do Projeto

```
SmokeControl/
├── backend/                 # API REST (Node.js + Express)
│   ├── src/
│   │   ├── config/          # Configurações (DB, env)
│   │   ├── controllers/     # Controladores HTTP
│   │   ├── middleware/      # Auth JWT, validação
│   │   ├── routes/          # Definição de rotas
│   │   ├── services/        # Lógica de negócio
│   │   └── utils/           # Helpers e constantes
│   ├── Dockerfile
│   └── package.json
├── frontend/                # SPA React
│   ├── src/
│   │   ├── components/      # UI reutilizável e layout
│   │   ├── context/         # Auth e Theme (dark mode)
│   │   ├── pages/           # Páginas da aplicação
│   │   ├── services/        # Cliente HTTP (Axios)
│   │   └── types/           # Tipos TypeScript
│   ├── Dockerfile
│   └── package.json
├── database/
│   └── init.sql             # Schema completo + dados iniciais
├── docker-compose.yml
└── README.md
```

## Pré-requisitos

- [Node.js](https://nodejs.org/) 18+ (recomendado 20)
- [MySQL](https://www.mysql.com/) 8.0+ **ou** [Docker](https://www.docker.com/)

## Instalação e Execução

### Opção 1: Docker (recomendado)

```bash
# Na raiz do projeto
docker-compose up --build
```

Acesse:
- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:3001/api/health
- **MySQL:** localhost:3306

### Opção 2: Execução local

#### 1. Banco de dados

```bash
# Inicie o MySQL e execute o script
mysql -u root -p < database/init.sql
```

Ou apenas o MySQL via Docker:

```bash
docker-compose up mysql -d
```

#### 2. Backend

```bash
cd backend
cp .env.example .env   # Ajuste credenciais se necessário
npm install
npm run dev
```

API disponível em `http://localhost:3001`.

#### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

App disponível em `http://localhost:5173`.

### Acessar no celular (mesma rede Wi-Fi)

1. PC e celular na **mesma rede Wi-Fi**.
2. Inicie backend e frontend (`npm run dev` em cada pasta — o front já usa `--host`).
3. No terminal do Vite, use o endereço **Network** (ex.: `http://192.168.18.230:5173`).
4. Abra esse link no navegador do celular.

Se não conectar, permita as portas **5173** e **3001** no Firewall do Windows (rede privada).

## Variáveis de Ambiente

### Backend (`backend/.env`)

| Variável | Descrição | Padrão |
|----------|-----------|--------|
| `PORT` | Porta da API | `3001` |
| `DB_HOST` | Host MySQL | `localhost` |
| `DB_PORT` | Porta MySQL | `3306` |
| `DB_USER` | Usuário MySQL | `smokecontrol` |
| `DB_PASSWORD` | Senha MySQL | `smokecontrol123` |
| `DB_NAME` | Nome do banco | `smokecontrol` |
| `JWT_SECRET` | Chave secreta JWT | *(alterar em produção)* |
| `JWT_EXPIRES_IN` | Expiração do token | `7d` |
| `FRONTEND_URL` | URL do front (CORS) | `http://localhost:5173` |
| `SMTP_*` | Config email (opcional) | — |

## Banco de Dados

### Tabelas

| Tabela | Descrição |
|--------|-----------|
| `users` | Usuários, configurações financeiras e gamificação |
| `smoking_records` | Registros de cigarros fumados |
| `goals` | Metas diárias/semanais e redução gradual |
| `achievements` | Conquistas desbloqueadas |
| `notifications` | Lembretes, alertas e mensagens |
| `educational_content` | Conteúdo educativo estático |

O script completo está em [`database/init.sql`](database/init.sql).

## API Endpoints

### Autenticação
| Método | Rota | Descrição |
|--------|------|-----------|
| POST | `/api/auth/register` | Cadastro |
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/logout` | Logout |
| POST | `/api/auth/forgot-password` | Recuperar senha |
| POST | `/api/auth/reset-password` | Redefinir senha |
| GET | `/api/auth/profile` | Perfil |
| PUT | `/api/auth/profile` | Atualizar perfil |

### Dados (requer JWT)
| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/api/dashboard` | Dashboard |
| CRUD | `/api/records` | Registros de consumo |
| GET/PUT | `/api/goals` | Metas |
| GET | `/api/stats/*` | Estatísticas |
| GET | `/api/finance` | Dados financeiros |
| GET | `/api/gamification` | Conquistas e nível |
| GET/POST | `/api/notifications/*` | Notificações |
| GET | `/api/education` | Conteúdo educativo |

## Interface

- Design moderno inspirado em apps de saúde
- Dashboard com cards informativos
- Tema claro e escuro (toggle na sidebar)
- Layout responsivo (desktop e mobile)
- Gráficos interativos com Recharts
- Navegação lateral moderna

## Scripts Disponíveis

```bash
# Backend
npm run dev      # Desenvolvimento com hot-reload
npm run build    # Compilar TypeScript
npm start        # Produção

# Frontend
npm run dev      # Servidor de desenvolvimento
npm run build    # Build de produção
npm run preview  # Preview do build
```

## Recuperação de Senha

Em ambiente de desenvolvimento (sem SMTP configurado), o link de recuperação é exibido no **console do backend** ao solicitar reset.

Para produção, configure as variáveis `SMTP_*` no `.env`.

## Licença

Projeto educacional — livre para uso e modificação.
