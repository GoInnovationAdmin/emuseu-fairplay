# Configuração do ConveyThis

## ✅ Implementação Concluída

O ConveyThis foi implementado no projeto. Agora você precisa apenas configurar sua API Key.

## 📋 Passo a Passo

### 1. Criar Conta no ConveyThis

1. Acesse: https://app.conveythis.com/account/register
2. Preencha os dados:
   - Email
   - Senha
   - Nome da empresa: **Abotts**
   - URL do site: **https://abotts.goinnovation.ai**

3. Confirme o email (verifique sua caixa de entrada)

### 2. Obter API Key

1. Faça login em: https://app.conveythis.com/
2. Vá em **Settings** (Configurações)
3. Copie sua **API Key** (algo como: `pub_xxxxxxxxxxxxxxxxxx`)

### 3. Configurar no Código

Abra o arquivo: `src/components/Header.tsx`

Encontre esta linha (linha ~56):
```tsx
apiKey="YOUR_API_KEY_HERE"
```

Substitua por sua API Key real:
```tsx
apiKey="pub_sua_chave_aqui"
```

### 4. Build e Deploy

```bash
npm run build
```

Depois faça o deploy dos arquivos:
```bash
wrangler r2 object put abotts/index.html --file=dist/index.html --content-type="text/html" --remote
wrangler r2 object delete abotts/assets/index-5yh57yHM.js --remote
wrangler r2 object put abotts/assets/[NOVO_ARQUIVO].js --file=dist/assets/[NOVO_ARQUIVO].js --content-type="application/javascript" --remote
```

(Substitua `[NOVO_ARQUIVO]` pelo nome do arquivo JS gerado no build)

## 🎯 Configurações Atuais

- **Idioma Original:** Português (pt)
- **Idioma de Destino:** Inglês (en)
- **Posição do Seletor:** Top-right (canto superior direito)
- **Estilo:** Dropdown
- **Cor:** #e50914 (vermelho do tema)

## 🔧 Personalizações Disponíveis

Se quiser mudar as configurações, edite o arquivo `src/components/ConveyThis.tsx`:

### Adicionar Mais Idiomas

```tsx
targetLanguages={['en', 'es', 'fr']} // Inglês, Espanhol, Francês
```

### Mudar Posição do Seletor

```tsx
switcher: {
  location: 'top-left',    // Canto superior esquerdo
  // ou 'top-right'        // Canto superior direito (atual)
  // ou 'bottom-left'      // Canto inferior esquerdo
  // ou 'bottom-right'     // Canto inferior direito
}
```

### Mudar Estilo do Seletor

```tsx
switcher: {
  style: 'flags',   // Bandeiras dos países
  // ou 'dropdown'  // Dropdown (atual)
  // ou 'list'      // Lista
}
```

### Mudar Formato do Botão

```tsx
switcher: {
  shape: 'pill',     // Formato de pílula
  // ou 'rounded'    // Arredondado (atual)
  // ou 'square'     // Quadrado
}
```

## 📊 Plano Gratuito

O plano gratuito do ConveyThis inclui:
- ✅ 1 idioma de destino (Inglês)
- ✅ 2.500 palavras traduzidas
- ✅ Tradução automática
- ✅ Detecção automática de idioma do navegador
- ✅ SEO-friendly (URLs separadas por idioma)

Se precisar de mais:
- **Starter:** $10/mês - 3 idiomas, 10k palavras
- **Business:** $25/mês - 5 idiomas, 50k palavras

## 🎨 Como Funciona

1. **Automático:** ConveyThis detecta o idioma do navegador do usuário
2. **Seletor:** Aparece um botão no canto superior direito
3. **Tradução:** Ao clicar, traduz toda a página automaticamente
4. **SEO:** Cria URLs separadas (ex: `/en/`, `/pt/`)
5. **Cache:** Traduções são cacheadas para performance

## 🔍 Testando

Após configurar e fazer deploy:

1. Acesse: https://abotts.goinnovation.ai
2. Procure o seletor de idioma no canto superior direito
3. Clique e selecione "English"
4. A página será traduzida automaticamente

## 🐛 Troubleshooting

### Seletor não aparece?
- Verifique se a API Key está correta
- Abra o Console do navegador (F12) e veja se há erros
- Limpe o cache do navegador (Cmd + Shift + R)

### Tradução não funciona?
- Verifique se você tem palavras disponíveis no plano
- Vá no dashboard do ConveyThis e veja o status

### Quer mudar a posição?
- Edite `src/components/ConveyThis.tsx`
- Mude `location` em `switcher`

## 📝 Próximos Passos

Após configurar:

1. **Revisar Traduções:** No dashboard do ConveyThis você pode editar traduções específicas
2. **Adicionar Mais Idiomas:** Se precisar de Espanhol, adicione `'es'` em `targetLanguages`
3. **Personalizar Estilo:** Ajuste cores e posição conforme necessário
4. **Monitorar Uso:** Acompanhe quantas palavras foram traduzidas

## 🎉 Pronto!

Depois de configurar a API Key e fazer deploy, o site terá tradução automática para inglês!
