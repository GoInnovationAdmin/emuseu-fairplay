# Configuração do eMuseu do Esporte

## Informações do Projeto

- **Nome**: eMuseu do Esporte
- **Domínio Principal**: emuseudoesporte.com.br
- **URL Frontend**: https://play.emuseudoesporte.com.br
- **URL API**: https://api.play.emuseudoesporte.com.br

## Cloudflare

### Account
- **Account ID**: d03dc5e628efe2ccc2789651f2d3ef86
- **Email**: mgsinteligenciadigital@gmail.com

### D1 Database
- **Nome**: play-emuseudoesporte-db
- **Database ID**: 12daed14-784f-44d3-8a5b-c899fd0e56a8
- **Região**: ENAM (Eastern North America)
- **Status**: ✅ Criado e migrado (34 migrações aplicadas)

### R2 Bucket
- **Nome**: play-emuseudoesporte
- **Binding**: MEDIA_BUCKET
- **Storage Class**: Standard
- **Status**: ✅ Criado

### Workers
- **API Worker**: play-emuseudoesporte-api
- **Frontend Worker**: play-emuseudoesporte-frontend

## Configurações de Autenticação

- **Admin Secret Key**: M@rcelo12

## Padrão de Nomenclatura

Todos os recursos seguem o padrão: `play-emuseudoesporte`

- Database: `play-emuseudoesporte-db`
- Bucket R2: `play-emuseudoesporte`
- Workers: `play-emuseudoesporte-api`, `play-emuseudoesporte-frontend`

## Próximos Passos

### 1. Configurar DNS no Cloudflare
Adicionar os seguintes registros DNS para o domínio `emuseudoesporte.com.br`:

```
Tipo: CNAME
Nome: play
Conteúdo: play-emuseudoesporte.r2.dev
Proxy: Sim (laranja)

Tipo: CNAME  
Nome: api.play
Conteúdo: play-emuseudoesporte-api.workers.dev
Proxy: Sim (laranja)
```

### 2. Configurar Custom Domain no R2
- Acessar R2 > play-emuseudoesporte > Settings > Public Access
- Adicionar custom domain: `play.emuseudoesporte.com.br`

### 3. Deploy dos Workers

#### Worker API:
```bash
npm run deploy:worker
```

#### Worker Frontend:
```bash
wrangler deploy --config wrangler-frontend.toml
```

### 4. Deploy dos Arquivos Estáticos
```bash
./deploy.sh
```

## Comandos Úteis

### Desenvolvimento Local
```bash
npm run dev
```

### Build
```bash
npm run build
```

### Migrações do Banco
```bash
# Aplicar migrações remotas
npm run db:migrate

# Aplicar migrações locais
npm run db:migrate:local
```

### Limpar Cache
```bash
npm run cache:clear
```

### Limpar R2
```bash
npm run r2:cleanup
```

## Arquivos de Configuração Atualizados

- ✅ `wrangler.toml` - Worker API
- ✅ `wrangler-frontend.toml` - Worker Frontend  
- ✅ `.env.production` - Variáveis de produção
- ✅ `.env.example` - Template de configuração
- ✅ `package.json` - Nome e scripts do projeto
- ✅ `deploy.sh` - Script de deploy

## Status do Projeto

- ✅ Projeto clonado do GoPlay (matriz)
- ✅ Banco D1 criado e migrado
- ✅ Bucket R2 criado
- ✅ Arquivos de configuração atualizados
- ⏳ DNS pendente de configuração
- ⏳ Workers pendentes de deploy
- ⏳ Arquivos estáticos pendentes de upload

## Observações

Este projeto é uma versão derivada do **GoPlay** (projeto matriz). Mudanças no GoPlay podem ser replicadas aqui mediante aprovação.
