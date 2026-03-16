# Sistema de Autenticação - AbottsPlay

## 📋 Visão Geral

Sistema completo de autenticação de usuários com:
- ✅ Registro e login de usuários
- ✅ Recuperação de senha por email
- ✅ Tokens JWT com 6 meses de validade
- ✅ Interface inspirada em plataformas de streaming (Netflix/Globoplay)
- ✅ Painel admin para gerenciar usuários
- ✅ Plataforma permanece pública (login opcional)

## 🚀 Deployment

### 1. Configurar Secrets

Primeiro, configure as chaves secretas:

```bash
# API Key do Resend (para envio de emails)
wrangler secret put RESEND_API_KEY --config wrangler.toml
# Cole a chave do Resend (nunca commitar a key aqui)

# Secret para assinar tokens JWT (gere uma string aleatória segura)
wrangler secret put JWT_SECRET --config wrangler.toml
# Cole uma string aleatória longa, ex: openssl rand -base64 32
```

### 2. Executar Deployment

Execute o script de deployment:

```bash
./deploy-auth.sh
```

Ou execute manualmente:

```bash
# 1. Rodar migrações
npm run db:migrate

# 2. Deploy do worker
npm run deploy:worker

# 3. Build e deploy do frontend
npm run build
npm run deploy:static
```

## 📱 Rotas Disponíveis

### Frontend (Usuário)

- `/login` - Página de login
- `/register` - Página de cadastro
- `/forgot-password` - Solicitar recuperação de senha
- `/reset-password?token=xxx` - Redefinir senha com token

### API (Backend)

#### Autenticação Pública

- `POST /api/auth/register` - Registrar novo usuário
  ```json
  {
    "name": "Nome Completo",
    "email": "email@example.com",
    "phone": "(11) 99999-9999",
    "password": "senha123"
  }
  ```

- `POST /api/auth/login` - Fazer login
  ```json
  {
    "email": "email@example.com",
    "password": "senha123"
  }
  ```

- `POST /api/auth/forgot-password` - Solicitar recuperação de senha
  ```json
  {
    "email": "email@example.com"
  }
  ```

- `POST /api/auth/reset-password` - Redefinir senha
  ```json
  {
    "token": "token-recebido-por-email",
    "password": "novaSenha123"
  }
  ```

- `GET /api/auth/me` - Obter dados do usuário logado
  - Header: `Authorization: Bearer {token}`

#### Admin (Gerenciamento de Usuários)

Todas as rotas requerem token de admin no header:
```
Authorization: Bearer {admin_token}
```

- `GET /api/users?page=1&limit=20&search=termo` - Listar usuários
- `GET /api/users/:email` - Detalhes de um usuário
- `POST /api/users` - Criar usuário manualmente
- `PUT /api/users/:email` - Atualizar dados do usuário
- `DELETE /api/users/:email` - Deletar usuário
- `PATCH /api/users/:email/status` - Ativar/desativar usuário

### Admin Panel

- `/admin/users` - Gerenciar usuários registrados
  - Listar todos os usuários
  - Buscar por email, nome ou telefone
  - Editar dados do usuário
  - Alterar senha do usuário
  - Ativar/desativar conta
  - Deletar usuário
  - Criar usuário manualmente

## 🔐 Segurança

### Senhas
- Hashing com bcrypt (10 salt rounds)
- Mínimo de 8 caracteres
- Indicador de força de senha no cadastro

### Tokens JWT
- Assinados com HMAC-SHA256
- Validade de 6 meses (180 dias)
- Armazenados no localStorage do navegador
- Auto-login ao recarregar a página

### Recuperação de Senha
- Tokens únicos e aleatórios
- Expiração em 10 minutos
- Uso único (marcado como usado após redefinição)
- Email enviado via Resend API

## 🎨 Interface

### Design
- Tema escuro com gradientes
- Efeito glassmorphism (backdrop blur)
- Animações suaves
- Inspirado em Netflix e Globoplay
- Totalmente responsivo

### Componentes
- **Login**: Email, senha, "lembrar de mim", link para recuperação
- **Registro**: Nome, email, telefone, senha com indicador de força
- **Forgot Password**: Email com confirmação de envio
- **Reset Password**: Nova senha com validação e confirmação

## 🔧 Uso no Código

### Hook useAuth

```typescript
import { useAuth } from './hooks/useAuth'

function MyComponent() {
  const { user, isAuthenticated, login, logout, register } = useAuth()

  // Verificar se está logado
  if (isAuthenticated) {
    console.log('Usuário logado:', user.name)
  }

  // Fazer login
  const handleLogin = async () => {
    try {
      await login('email@example.com', 'senha123')
      // Usuário logado com sucesso
    } catch (error) {
      // Erro no login
    }
  }

  // Fazer logout
  const handleLogout = () => {
    logout()
  }

  return (
    <div>
      {isAuthenticated ? (
        <p>Olá, {user?.name}!</p>
      ) : (
        <button onClick={handleLogin}>Entrar</button>
      )}
    </div>
  )
}
```

### Context Provider

O `AuthProvider` já está configurado no `App.tsx` e envolve toda a aplicação.

## 📊 Banco de Dados

### Tabela `users`
```sql
CREATE TABLE users (
  email TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  is_active BOOLEAN DEFAULT 1,
  email_verified BOOLEAN DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### Tabela `password_reset_tokens`
```sql
CREATE TABLE password_reset_tokens (
  token TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  expires_at DATETIME NOT NULL,
  used BOOLEAN DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (email) REFERENCES users(email) ON DELETE CASCADE
);
```

## 🧪 Testes

### Fluxo de Registro
1. Acesse `/register`
2. Preencha: nome, email, telefone, senha
3. Clique em "Criar Conta"
4. Você será automaticamente logado e redirecionado para a home

### Fluxo de Login
1. Acesse `/login`
2. Digite email e senha
3. Marque "Lembrar de mim" (já marcado por padrão)
4. Clique em "Entrar"
5. Token será salvo por 6 meses

### Fluxo de Recuperação de Senha
1. Acesse `/forgot-password`
2. Digite seu email
3. Clique em "Enviar Link de Recuperação"
4. Verifique seu email
5. Clique no link recebido
6. Digite nova senha
7. Clique em "Redefinir Senha"
8. Será redirecionado para o login

### Gerenciamento de Usuários (Admin)
1. Faça login como admin em `/admin/login`
2. Acesse `/admin/users`
3. Veja lista de todos os usuários
4. Use a busca para filtrar
5. Clique em "Editar" para alterar dados
6. Clique no ícone de toggle para ativar/desativar
7. Clique em "Deletar" para remover usuário

## 📝 Notas Importantes

1. **Plataforma Pública**: O sistema de autenticação é opcional. Usuários podem navegar e assistir conteúdo sem login.

2. **Separação Admin/User**: Autenticação de admin e usuário são completamente separadas.

3. **Email de Recuperação**: Certifique-se de que o domínio `goinnovation.ai` está configurado no Resend.

4. **JWT Secret**: Use uma string aleatória forte para o JWT_SECRET em produção.

5. **Backup**: Sempre faça backup do banco de dados antes de rodar migrações.

## 🐛 Troubleshooting

### Email não está sendo enviado
- Verifique se a RESEND_API_KEY está configurada corretamente
- Confirme que o domínio está verificado no Resend
- Verifique os logs do worker: `wrangler tail --config wrangler.toml`

### Token JWT inválido
- Verifique se o JWT_SECRET está configurado
- Limpe o localStorage e faça login novamente
- Verifique se o token não expirou (6 meses)

### Usuário não consegue fazer login
- Verifique se a conta está ativa (is_active = 1)
- Confirme que o email está correto
- Tente redefinir a senha

### Erro ao acessar /admin/users
- Verifique se está logado como admin
- Confirme que o admin_token está no localStorage
- Verifique se as rotas de usuário estão no worker

## 📚 Recursos Adicionais

- [Documentação do Resend](https://resend.com/docs)
- [Documentação do Cloudflare Workers](https://developers.cloudflare.com/workers/)
- [Documentação do D1](https://developers.cloudflare.com/d1/)
- [bcrypt.js](https://github.com/dcodeIO/bcrypt.js)

---

**Desenvolvido para AbottsPlay** 🎬
