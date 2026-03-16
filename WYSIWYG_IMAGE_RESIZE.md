# Redimensionamento e Alinhamento de Imagens no Editor WYSIWYG

## ✅ Funcionalidades Implementadas

Agora você pode **redimensionar e alinhar imagens** diretamente no editor WYSIWYG das páginas customizadas!

## 🎯 Como Usar

### 1. Inserir uma Imagem

No editor de páginas (Admin > Páginas > Nova/Editar Página WYSIWYG):

1. Clique no ícone de **imagem** na barra de ferramentas
2. Insira a URL da imagem ou faça upload
3. A imagem será inserida no editor

### 2. Redimensionar a Imagem

Quando você clicar em uma imagem inserida no editor, você verá:

- **Alças de redimensionamento** nos cantos e laterais da imagem
- **Display de dimensões** mostrando largura x altura em pixels
  
**Para redimensionar:**
- Arraste as alças nos cantos para redimensionar proporcionalmente
- Arraste as alças nas laterais para redimensionar em uma direção
- As dimensões são exibidas em tempo real

### 3. Alinhar a Imagem

Para alinhar a imagem:

1. **Selecione a imagem** clicando nela
2. Use os **botões de alinhamento** na barra de ferramentas principal:
   - **Esquerda**: Imagem flutua à esquerda, texto envolve à direita
   - **Centro**: Imagem centralizada, sem texto ao redor
   - **Direita**: Imagem flutua à direita, texto envolve à esquerda

### 4. Recursos Disponíveis

- ✅ **Resize visual**: Arraste para redimensionar
- ✅ **Proporções mantidas**: Redimensionamento proporcional pelos cantos
- ✅ **Display de tamanho**: Veja as dimensões em pixels
- ✅ **Alinhamento completo**: Esquerda, centro, direita com suporte a float
- ✅ **Funciona na visualização**: Alinhamento preservado na página pública

## 🔧 Implementação Técnica

### Pacote Instalado
```bash
npm install quill-image-resize-module-react
```

### Configuração do Editor

```typescript
import ImageResize from 'quill-image-resize-module-react'
Quill.register('modules/imageResize', ImageResize)

const modules = {
  toolbar: [
    // ... outras opções
    [{ 'align': [] }],  // Botões de alinhamento
    ['link', 'image', 'video'],
  ],
  imageResize: {
    parchment: Quill.import('parchment'),
    modules: ['Resize', 'DisplaySize'],  // Removido 'Toolbar' para usar alinhamento nativo
    handleStyles: {
      backgroundColor: 'black',
      border: 'none',
      color: 'white'
    },
    displayStyles: {
      backgroundColor: 'black',
      border: 'none',
      color: 'white',
      padding: '4px 8px',
      borderRadius: '4px'
    }
  }
}

const formats = [
  // ... outros formatos
  'align',  // Suporte a alinhamento
  'width', 'height', 'style'  // Suporte a dimensões
]
```

### Módulos Ativos

1. **Resize**: Permite arrastar para redimensionar
2. **DisplaySize**: Mostra dimensões em pixels
3. **Align (toolbar)**: Alinhamento via botões da toolbar principal

## 📝 Notas

- As imagens mantêm suas proporções ao redimensionar pelos cantos
- O redimensionamento e alinhamento são salvos automaticamente no conteúdo HTML
- Funciona com imagens inseridas via URL ou upload
- Compatível com todos os navegadores modernos
- **Alinhamento funciona tanto no editor quanto na visualização pública**
- Suporte a `float: left`, `float: right` e `display: block` (centro)

## 🚀 Deploy Realizado

- ✅ Código atualizado
- ✅ Build gerado
- ✅ Arquivos enviados para R2
- ✅ Funcionalidade disponível em produção

## 📍 Arquivos Modificados

- `src/pages/admin/PageForm.tsx` - Adicionado módulo de redimensionamento e estilos de alinhamento
- `src/pages/CustomPage.tsx` - Adicionado suporte CSS para alinhamento de imagens na visualização
- `src/types/quill-image-resize.d.ts` - Declaração de tipos TypeScript
- `package.json` - Nova dependência adicionada

## 🎨 Exemplo de Uso

1. Acesse: https://abotts.goinnovation.ai/index.html
2. Faça login no admin
3. Vá em **Páginas** > **Nova Página**
4. Selecione tipo **Página Padrão (WYSIWYG)**
5. Insira uma imagem no editor
6. Clique na imagem e redimensione usando as alças
7. Use os botões de alinhamento na toolbar para posicionar a imagem
8. Salve e visualize a página para ver o resultado

## 🔍 Como Funciona o Alinhamento

### No Editor (PageForm.tsx)
- Usa os botões nativos de alinhamento do Quill
- CSS customizado aplica `float: left`, `float: right` ou `display: block`
- Visualização em tempo real no editor

### Na Visualização Pública (CustomPage.tsx)
- CSS detecta atributos `style` e classes `.ql-align-*`
- Aplica os mesmos estilos de float e margin
- Garante consistência entre editor e visualização

---

**Última atualização**: 23/11/2025
