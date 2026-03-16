# Implementação de SEO - AbottsPlay

## ✅ O que foi implementado

### 1. **Banco de Dados - Novos Campos**

#### Tabela `site_settings` (Configurações Globais)
- `site_description` - Descrição padrão do site (meta description)
- `site_keywords` - Palavras-chave globais
- `og_image_url` - Imagem para compartilhamento social (Open Graph)
- `twitter_handle` - Handle do Twitter (@usuario)
- `organization_name` - Nome da organização
- `organization_url` - URL oficial da organização
- `organization_logo` - Logo para Schema.org
- `contact_email` - Email de contato
- `contact_phone` - Telefone de contato
- `social_facebook` - URL do Facebook
- `social_instagram` - URL do Instagram
- `social_linkedin` - URL do LinkedIn
- `social_youtube` - URL do YouTube

#### Tabela `content` (Conteúdos)
- `seo_title` - Título customizado para SEO
- `seo_description` - Descrição customizada para SEO
- `seo_keywords` - Palavras-chave específicas
- `og_image_url` - Imagem OG específica do conteúdo

#### Tabela `pages` (Páginas Customizadas)
- `seo_title` - Título customizado para SEO
- `seo_keywords` - Palavras-chave específicas
- `og_image_url` - Imagem OG específica da página

### 2. **Componente SEOHead** (`src/components/SEOHead.tsx`)

Componente React reutilizável que gerencia automaticamente:

**Meta Tags Básicas:**
- `<title>` - Título da página
- `<meta name="description">` - Descrição
- `<meta name="keywords">` - Palavras-chave
- `<meta name="robots">` - Indexação

**Open Graph (Facebook, LinkedIn, WhatsApp):**
- `og:title` - Título para compartilhamento
- `og:description` - Descrição para compartilhamento
- `og:type` - Tipo de conteúdo (website, article, video)
- `og:url` - URL canônica
- `og:image` - Imagem de preview
- `og:site_name` - Nome do site

**Twitter Cards:**
- `twitter:card` - Tipo de card (summary_large_image)
- `twitter:title` - Título
- `twitter:description` - Descrição
- `twitter:image` - Imagem
- `twitter:site` - Handle do Twitter

**Structured Data (Schema.org):**
- Organization schema - Dados da organização
- Suporte para schemas customizados por página

**Canonical URL:**
- Link canônico para evitar conteúdo duplicado

### 3. **Admin - Página de Configurações**

Adicionadas 4 novas seções no `/admin/settings`:

#### **SEO & Meta Tags**
- Descrição do Site (160 caracteres)
- Palavras-chave
- Imagem Open Graph (1200x630px)
- Twitter Handle

#### **Informações da Organização**
- Nome da Organização
- URL da Organização
- Logo da Organização (Schema.org)

#### **Contato**
- Email
- Telefone

#### **Redes Sociais**
- Facebook
- Instagram
- LinkedIn
- YouTube

### 4. **Backend API Atualizado**

**Arquivo:** `src/worker/routes/settings.ts`
- ✅ GET `/api/settings` - Retorna todos os campos de SEO
- ✅ PUT `/api/settings` - Atualiza todos os campos de SEO
- ✅ Cache invalidado automaticamente após updates

### 5. **Migrations Aplicadas**

- `0015_add_seo_settings.sql` - Campos de SEO em site_settings
- `0016_add_seo_to_content.sql` - Campos de SEO em content
- `0017_add_seo_to_pages.sql` - Campos de SEO em pages

## 📋 Como Usar

### 1. Configurar SEO Global (Admin)

1. Acesse `/admin/settings`
2. Preencha a seção **SEO & Meta Tags**:
   - Descrição do site (aparece no Google)
   - Palavras-chave relevantes
   - Imagem para compartilhamento social
   - Twitter handle

3. Preencha **Informações da Organização**:
   - Nome oficial
   - URL do site
   - Logo (para Google Knowledge Graph)

4. Adicione **Contato** e **Redes Sociais**

### 2. Usar SEOHead nas Páginas

```tsx
import SEOHead from '../components/SEOHead'

function MinhaPage() {
  return (
    <>
      <SEOHead
        title="Título da Página"
        description="Descrição específica desta página"
        keywords="palavra1, palavra2, palavra3"
        ogImage="https://url-da-imagem.jpg"
        ogType="article"
        canonicalUrl="https://abotts.goinnovation.ai/minha-pagina"
      />
      
      {/* Conteúdo da página */}
    </>
  )
}
```

### 3. Adicionar SEO em Conteúdos (Futuro)

Quando editar um conteúdo no admin, adicione:
- **SEO Title** - Título otimizado para busca
- **SEO Description** - Descrição atrativa (160 chars)
- **SEO Keywords** - Palavras-chave relevantes
- **OG Image** - Imagem específica para compartilhamento

## 🎯 Próximos Passos Recomendados

### 1. **Integrar SEOHead nas Páginas Existentes**

Adicionar o componente em:
- ✅ `HomePage.tsx` - Usar configurações globais
- ✅ `ContentPage.tsx` - Usar dados do conteúdo + SEO fields
- ✅ `CustomPage.tsx` - Usar dados da página + SEO fields
- ✅ `CategoryPage.tsx` - Usar dados da categoria

### 2. **Adicionar Campos de SEO nos Formulários Admin**

- `ContentForm.tsx` - Adicionar seção de SEO
- `PageForm.tsx` - Adicionar seção de SEO (já tem meta_description)

### 3. **Criar Sitemap.xml**

Criar endpoint `/api/sitemap.xml` que retorna:
```xml
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://abotts.goinnovation.ai/</loc>
    <lastmod>2024-11-23</lastmod>
    <priority>1.0</priority>
  </url>
  <!-- Mais URLs -->
</urlset>
```

### 4. **Criar robots.txt**

Criar arquivo estático `/public/robots.txt`:
```
User-agent: *
Allow: /
Sitemap: https://abotts.goinnovation.ai/sitemap.xml
```

### 5. **Structured Data por Tipo de Conteúdo**

Adicionar schemas específicos:

**VideoObject** (para vídeos):
```json
{
  "@context": "https://schema.org",
  "@type": "VideoObject",
  "name": "Título do Vídeo",
  "description": "Descrição",
  "thumbnailUrl": "URL da thumbnail",
  "uploadDate": "2024-11-23",
  "duration": "PT10M30S"
}
```

**Article** (para artigos/páginas):
```json
{
  "@context": "https://schema.org",
  "@type": "Article",
  "headline": "Título",
  "description": "Descrição",
  "image": "URL da imagem",
  "datePublished": "2024-11-23",
  "author": {
    "@type": "Organization",
    "name": "Abotts"
  }
}
```

### 6. **Breadcrumbs (Migalhas de Pão)**

Adicionar navegação estruturada:
```json
{
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": [{
    "@type": "ListItem",
    "position": 1,
    "name": "Home",
    "item": "https://abotts.goinnovation.ai/"
  }, {
    "@type": "ListItem",
    "position": 2,
    "name": "Vídeos",
    "item": "https://abotts.goinnovation.ai/category/videos"
  }]
}
```

### 7. **Alt Text em Imagens**

Garantir que todas as imagens tenham `alt` descritivo:
```tsx
<img src={url} alt="Descrição clara da imagem" />
```

### 8. **Performance**

- Lazy loading de imagens
- Compressão de imagens (WebP, AVIF)
- Minificação de CSS/JS (já feito pelo Vite)
- CDN para assets estáticos (R2 já funciona como CDN)

### 9. **Google Search Console**

1. Verificar propriedade do site
2. Submeter sitemap
3. Monitorar indexação
4. Corrigir erros de rastreamento

### 10. **Google Analytics / Tag Manager**

Adicionar tracking para:
- Pageviews
- Eventos (cliques, plays, etc)
- Conversões

## 📊 Checklist de SEO

### ✅ Implementado
- [x] Meta tags básicas (title, description, keywords)
- [x] Open Graph tags (Facebook, LinkedIn, WhatsApp)
- [x] Twitter Cards
- [x] Canonical URLs
- [x] Robots meta tag
- [x] Organization Schema.org
- [x] Configurações globais de SEO no admin
- [x] Campos de SEO por conteúdo/página no banco
- [x] Componente reutilizável SEOHead
- [x] Favicon configurável
- [x] Redes sociais configuráveis

### 🔄 Pendente (Recomendado)
- [ ] Integrar SEOHead em todas as páginas públicas
- [ ] Adicionar campos de SEO nos formulários admin
- [ ] Sitemap.xml dinâmico
- [ ] robots.txt
- [ ] VideoObject schema para conteúdos
- [ ] Article schema para páginas
- [ ] Breadcrumbs com schema
- [ ] Alt text em todas as imagens
- [ ] Lazy loading de imagens
- [ ] Google Search Console
- [ ] Google Analytics

### 🎨 Boas Práticas Adicionais
- [ ] URLs amigáveis (já implementado com slugs)
- [ ] HTTPS (já implementado)
- [ ] Mobile-friendly (já implementado com TailwindCSS)
- [ ] Velocidade de carregamento (otimizar)
- [ ] Heading hierarchy (H1, H2, H3)
- [ ] Internal linking
- [ ] External linking com rel="noopener"

## 🔍 Testando SEO

### Ferramentas Recomendadas:

1. **Google Search Console** - Indexação e erros
2. **Google PageSpeed Insights** - Performance
3. **Facebook Sharing Debugger** - Preview OG tags
4. **Twitter Card Validator** - Preview Twitter cards
5. **Schema.org Validator** - Validar structured data
6. **Lighthouse** (Chrome DevTools) - Auditoria completa

### Como Testar:

1. **Meta Tags:**
   - Inspecionar elemento no navegador
   - Ver `<head>` da página
   - Verificar se tags estão presentes

2. **Open Graph:**
   - Compartilhar URL no Facebook/WhatsApp
   - Ver preview gerado

3. **Structured Data:**
   - Google Rich Results Test
   - Schema.org Validator

4. **Performance:**
   - Lighthouse no Chrome
   - PageSpeed Insights

## 📝 Notas Importantes

- **Não hardcodear dados**: Todas as informações vêm do admin
- **Cache**: Configurações são cacheadas por 30 minutos
- **Fallbacks**: SEOHead usa configurações globais como fallback
- **Flexibilidade**: Cada página pode sobrescrever SEO global
- **Structured Data**: Injetado dinamicamente no `<head>`

## 🚀 Deploy Realizado

- ✅ Migrations aplicadas no banco de dados
- ✅ Backend atualizado e deployado
- ✅ Frontend buildado e deployado
- ✅ Componente SEOHead criado
- ✅ Admin atualizado com campos de SEO

**Status:** Pronto para configuração no admin! 🎉
