# Guia de Setup - AbottsPlay

Este guia detalha os passos necessários para configurar e executar o projeto AbottsPlay.

## Pré-requisitos

- Node.js 18+ instalado
- Conta na Cloudflare
- Wrangler CLI instalado globalmente: `npm install -g wrangler`

## Passo 1: Instalar Dependências

```bash
cd /Users/marceloguerra/Library/Mobile\ Documents/com~apple~CloudDocs/CascadeProjects/AbottsPlay
npm install
```

## Passo 2: Autenticar no Cloudflare

```bash
wrangler login
```

## Passo 3: Criar Banco de Dados D1

```bash
wrangler d1 create abottsplay-db
```

Copie o `database_id` retornado e cole no arquivo `wrangler.toml` na linha `database_id = ""`.

## Passo 4: Criar Bucket R2

```bash
wrangler r2 bucket create Abotts
```

**Importante**: O bucket está configurado no subdomínio `abotts.goinnovation.ai`
- URL do bucket: `https://abotts.goinnovation.ai`
- Arquivos acessíveis em: `https://abotts.goinnovation.ai/[caminho-do-arquivo]`

## Passo 5: Executar Migrations

```bash
npm run db:migrate
```

## Passo 6: Configurar Variáveis de Ambiente

Crie um arquivo `.env` na raiz do projeto:

```bash
cp .env.example .env
```

Edite o `.env` e configure:
- `ADMIN_SECRET_KEY`: Token para acesso ao CMS (crie um token seguro)

## Passo 7: Executar em Desenvolvimento

### Frontend (Vite)
```bash
npm run dev
```

O frontend estará disponível em: http://localhost:5173

### Worker API (Local)
Em outro terminal:
```bash
wrangler dev --config wrangler.toml
```

O worker estará disponível em: http://localhost:8787

## Passo 8: Deploy em Produção

### Deploy do Worker API
```bash
npm run deploy:worker
```

### Build e Deploy do Frontend
```bash
npm run build
npm run deploy:static
```

## Estrutura do Projeto

```
abottsplay/
├── src/
│   ├── worker/              # Cloudflare Workers (API)
│   │   ├── routes/          # Rotas da API
│   │   ├── utils/           # Utilitários
│   │   └── index.ts         # Entry point do worker
│   ├── components/          # Componentes React
│   ├── pages/              # Páginas da aplicação
│   ├── lib/                # Bibliotecas e helpers
│   └── types/              # TypeScript types
├── migrations/             # Migrations do D1
├── public/                 # Assets estáticos
└── wrangler.toml          # Configuração do Cloudflare
```

## Acessando o CMS

1. Acesse: http://localhost:5173/admin/login
2. Digite o token configurado em `ADMIN_SECRET_KEY`
3. Gerencie conteúdos, categorias, banners e configurações

## Próximos Passos

1. **Adicionar Conteúdo de Exemplo**: Acesse o CMS e adicione categorias, banners e conteúdos
2. **Implementar Player de Vídeo**: Integre um player como Video.js ou Plyr
3. **Configurar CDN**: Configure o Cloudflare CDN para otimizar entrega de mídia
4. **Adicionar Autenticação de Usuários**: Implemente sistema de login para usuários finais
5. **Analytics**: Adicione tracking de visualizações e métricas

## Troubleshooting

### Erros de Lint
Os erros de lint são normais antes de instalar as dependências. Execute `npm install` para resolvê-los.

### Worker não conecta ao D1
Certifique-se de que o `database_id` está correto no `wrangler.toml` e que as migrations foram executadas.

### Problemas com R2
Verifique se o bucket foi criado corretamente com `wrangler r2 bucket list`.

## Comandos Úteis

```bash
# Ver logs do worker em produção
wrangler tail

# Executar migrations localmente
npm run db:migrate:local

# Listar buckets R2
wrangler r2 bucket list

# Ver dados do D1 local
wrangler d1 execute abottsplay-db --local --command "SELECT * FROM content"

# Ver dados do D1 remoto
wrangler d1 execute abottsplay-db --remote --command "SELECT * FROM content"
```

## Suporte

Para questões e suporte, consulte a documentação da Cloudflare:
- [Cloudflare Workers](https://developers.cloudflare.com/workers/)
- [D1 Database](https://developers.cloudflare.com/d1/)
- [R2 Storage](https://developers.cloudflare.com/r2/)
