-- Add permissions system for admin users
-- Each admin user can have specific permissions for each admin menu item

CREATE TABLE IF NOT EXISTS admin_permissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    admin_user_id INTEGER NOT NULL,
    permission_key TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (admin_user_id) REFERENCES admin_users(id) ON DELETE CASCADE,
    UNIQUE(admin_user_id, permission_key)
);

-- Create index for faster permission lookups
CREATE INDEX IF NOT EXISTS idx_admin_permissions_user ON admin_permissions(admin_user_id);
CREATE INDEX IF NOT EXISTS idx_admin_permissions_key ON admin_permissions(permission_key);

-- Permission keys (na ordem do menu do admin):
-- 'content' - Conteúdo
-- 'bulk_import' - Importação em Lote
-- 'pages' - Páginas
-- 'banners' - Banners
-- 'hero' - Destaques Hero
-- 'menu' - Menu e Trilhos
-- 'users' - Usuários
-- 'admin_users' - Usuários CMS
-- 'settings' - Configurações
