# 🤖 Bot de WhatsApp com LMStudio e PLN.

Este projeto é um bot de WhatsApp desenvolvido para a disciplina de Processamento de Linguagem Natural (PLN) do curso de Desenvolvimento de Software Multiplataforma (DSM) da Fatec Franca - Dr. Thomaz Novelino. O bot utiliza o **LM Studio** para processar a linguagem e responder a perguntas de forma dinâmica, com base em uma base de conhecimento local.

## ✨ Funcionalidades

O bot cumpre os seguintes requisitos da atividade:

* **Respostas Dinâmicas:** O bot responde perguntas de um domínio específico (definido nos arquivos `.txt` da pasta `knowledge`).
* **Base de Conhecimento:** A base de conhecimento é carregada dinamicamente de arquivos de texto.
* **Menu de Ajuda:** O comando `/ajuda` exibe um resumo de como o bot funciona.
* **Ponto Extra - Modo Hacker:** O comando `/hacker [idioma]` permite que o usuário altere o idioma de resposta do bot (ex: `/hacker en` para inglês).

## 🛠️ Tecnologias Utilizadas

* **Node.js** (v20.10.0+ - com suporte a Módulos ES)
* **@whiskeysockets/baileys:** Para a conexão com a API do WhatsApp.
* **LM Studio:** Como servidor local de LLM (Large Language Model) para PLN.
* **Axios:** Para fazer as requisições HTTP para o servidor do LM Studio.

## 🚀 Como Executar o Projeto

**Pré-requisitos:**
1.  **Node.js:** Versão `v20.10.0` ou superior.
2.  **LM Studio:** Instalado e configurado.

### 1. Configuração do Ambiente

1.  Clone este repositório.
2.  Instale as dependências:
    ```bash
    npm install
    ```
3.  Garanta que o `package.json` está configurado para `ES Modules`:
    ```json
    {
      "type": "module"
    }
    ```

### 2. Configuração do LM Studio

1.  Abra o LM Studio.
2.  Baixe um modelo de chat (ex: `Phi-3-mini` ou `Gemma 2B`).
3.  Vá para a aba "Local Server" **(<->)**.
4.  Carregue o modelo.
5.  Inicie o servidor (`Start Server`) na porta `1234`.

### 3. Configuração do Bot

1.  **Base de Conhecimento:** Adicione seus arquivos `.txt` na pasta `knowledge/`.
2.  **Números Autorizados:** Edite o `bot.js` e adicione os números de WhatsApp permitidos no array `numerosAutorizados`.
3.  **Estado (Modo Hacker):** Crie um arquivo JSON vazio chamado `user_states.json` na raiz do projeto.
    ```bash
    echo {} > user_states.json
    ```

### 4. Iniciar o Bot

1.  Mantenha o servidor do LM Studio rodando.
2.  Em um novo terminal, inicie o bot:
    ```bash
    node bot.js
    ```
3.  Escaneie o QR Code com o seu celular (WhatsApp > Aparelhos Conectados).
4.  Envie uma mensagem (como `/ajuda`) de um dos números autorizados para testar.