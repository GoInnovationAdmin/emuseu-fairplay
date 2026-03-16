# AbottsPlay - Plataforma de Streaming

Plataforma de streaming moderna construída com Cloudflare Workers, R2, D1 e React.

## 🌐 Produção

- **Frontend**: https://abotts.goinnovation.ai/index.html
- **API**: https://abottsplay-api.guerra-996.workers.dev
- **Bucket R2**: https://abotts.goinnovation.ai

Ver [DEPLOYMENT_INFO.md](./DEPLOYMENT_INFO.md) para detalhes completos do deploy.

## 🚀 Tecnologias

- **Frontend**: React 18 + TypeScript + TailwindCSS + shadcn/ui
- **Backend**: Cloudflare Workers
- **Storage**: Cloudflare R2
- **Database**: Cloudflare D1 (SQLite)
- **Icons**: Lucide React
- **Build**: Vite

## 📁 Estrutura do Projeto

```
abottsplay/
├── src/
│   ├── worker/          # Cloudflare Workers API
│   ├── components/      # Componentes React
│   ├── pages/          # Páginas da aplicação
│   ├── lib/            # Utilitários e helpers
│   └── types/          # TypeScript types
├── migrations/         # D1 Database migrations
└── public/            # Assets estáticos
```

## 🛠️ Setup

1. **Instalar dependências**:
```bash
npm install
```

2. **Configurar variáveis de ambiente**:
```bash
cp .env.example .env
# Edite .env com suas credenciais
```

3. **Criar banco de dados D1**:
```bash
wrangler d1 create abottsplay-db
# Copie o database_id para wrangler.toml
```

4. **Criar bucket R2**:
```bash
wrangler r2 bucket create abottsplay-media
```

5. **Executar migrations**:
```bash
npm run db:migrate:local  # Para desenvolvimento
npm run db:migrate        # Para produção
```

## 🏃 Desenvolvimento

```bash
npm run dev
```

Acesse: http://localhost:5173

## 📦 Deploy

**Deploy do Worker API**:
```bash
npm run deploy:worker
```

**Deploy do Frontend (Cloudflare Pages)**:
```bash
npm run build
npm run deploy:static
```

## 🎨 Funcionalidades

### Frontend (Usuário)
- ✅ Home com carrosséis de conteúdo
- ✅ Categorias e gêneros
- ✅ Página de detalhes do vídeo
- ✅ Player de vídeo (placeholder)
- ✅ Busca de conteúdo
- ✅ Design responsivo

### CMS/Admin
- ✅ Dashboard de gerenciamento
- ✅ CRUD de vídeos/séries
- ✅ CRUD de categorias
- ✅ Upload de mídias para R2
- ✅ Gerenciamento de banners
- ✅ Configurações gerais

## 🔐 Autenticação Admin

O acesso ao CMS é protegido por token. Configure `ADMIN_SECRET_KEY` no `.env`.

## 📝 Licença

MIT
