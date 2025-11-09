/* Baileys
 * npm install @whiskeysockets/baileys
 * npm install qrcode-terminal
 * npm install pino
 * npm install @hapi/boom
*/

// Importar função para criar o socket
import { default as makeWASocket, DisconnectReason, useMultiFileAuthState } from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import pino from 'pino';
import qrcode from 'qrcode-terminal';
import axios from 'axios';
import fs from 'fs';
import path from 'path';
import { Console } from 'console';
import { fileURLToPath } from 'url';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const lmstudioUrl = 'http://localhost:1234'; // URL LMStudio
const conversationHistory = new Map();

const KNOWNLEDGE_FOLDER = path.join(__dirname, 'knowledge');
const STATE_FILE = path.join(__dirname, 'user_states.json'); // Arquivo para persistir o estado do idioma

// Números autorizados
const numerosAutorizados = [
    '5516994246894'
]

console.log('Bot com LMStudio iniciando....');
console.log(`Configurado para responder aos números: ${numerosAutorizados.join(',')}\n`);

// --- FUNÇÕES DE ESTADO DO USUÁRIO (PARA O MODO HACKER) ---

// Função para carregar o estado (idioma) dos usuários
function loadUserStates() {
    if (fs.existsSync(STATE_FILE)) {
        try {
            const data = fs.readFileSync(STATE_FILE, 'utf-8');
            return JSON.parse(data);
        } catch (e) {
            console.error('Erro ao ler ou parsear user_states.json:', e);
            return {};
        }
    }
    return {};
}

// Função para salvar o estado (idioma) dos usuários
function saveUserStates(states) {
    try {
        fs.writeFileSync(STATE_FILE, JSON.stringify(states, null, 2), 'utf-8');
    } catch (e) {
        console.error('Erro ao escrever user_states.json:', e);
    }
}

let userStates = loadUserStates(); // Carrega os estados ao iniciar o bot

// --- FUNÇÕES DE CARREGAMENTO DA BASE DE CONHECIMENTO ---

function loadknowledgeBase() {
    console.log('Carregando nossa base de conhecimento');
    if(!fs.existsSync(KNOWNLEDGE_FOLDER)){
        fs.mkdirSync(KNOWNLEDGE_FOLDER, {recursive:true});
        console.log('Pasta Criada, adicione os arquivos de conhecimento nela');
        return '';
    }

    let allContent = '';
    const files = fs.readdirSync(KNOWNLEDGE_FOLDER);
    
    files.forEach(file =>{
        if (file.endsWith('.txt') || file.endsWith('.json')){
            const filePath = path.join(KNOWNLEDGE_FOLDER, file);
            const content = fs.readFileSync(filePath, 'utf-8');
            allContent += `\n===${file} ===\n${content}\n`;            
        }
    });
    return allContent;
}

const knowledgeContent = loadknowledgeBase();

// Conectando ao Whatsapp

async function connectToWhatsApp() {
    const { state, saveCreds } = await useMultiFileAuthState('auth_info_baileys');
    const sock = makeWASocket({
        auth: state,
        logger: pino({ level: 'silent' }),
        browser: ['Bot', 'Chrome', '1.0']
    })
    sock.ev.on('creds.update', saveCreds);
    sock.ev.on('connection.update', (update) =>{
        const { connection, lastDisconnect, qr} = update;
        if(qr){
            console.log('Escaneio o QRCODE');
            qrcode.generate(qr, { small:true});
        }
        if (connection ==='close'){
            const shouldReconnect = (lastDisconnect?.error instanceof Boom)
                ? lastDisconnect.error.output.statusCode !==DisconnectReason.loggedOut
                : true;
            if (shouldReconnect) connectToWhatsApp();
        } else if (connection === 'open'){
            console.log('Conectado');
            // Verificar LmStudio
            axios.get(`${lmstudioUrl}/v1/models`, { timeout: 5000 })
                .then(()=> console.log('LMStudio online e pronto para uso!'))
                .catch(()=> console.log('Erro ao iniciar o LMStudio. Tente inicia-lo novamente'));
        }
    });

    // Verificar novas mensagens recebidas
    sock.ev.on('messages.upsert', async ({ messages }) =>{
        const msg = messages[0];
        if (!msg.message || msg.key.fromMe) return;
        const from = msg.key.remoteJid;
        
        // Responder somente autorizados
        const numeroRemetente = from.split('@')[0];
        if(!numerosAutorizados.includes(numeroRemetente)){
            console.log('mensagem ignorada');
            console.log(`Remetente: ${numeroRemetente}`);
            return;
        }

        const text = msg.message.conversation || msg.message.extendedTextMessage?.text || '';
        const cleanText = text.toLowerCase().trim(); // Texto limpo para verificação de comandos
        
        console.log(`mensagem ${from}: ${text}`);

        // --- IMPLEMENTAÇÃO DO COMANDO /AJUDA ---
        if (cleanText === '/ajuda') {
            const helpMessage = `
*Menu de Ajuda do Bot de Domínio Específico*

Minha função é responder a perguntas sobre a base de conhecimento carregada.

*Funcionalidades:*
1.  **Respostas Dinâmicas:** Faça perguntas sobre produtos, horários de funcionamento ou procedimentos de formatação.
    (Ex: "Que horas abre?", "Como formatar o positivo?")
2.  **Comando /ajuda:** Exibe este menu.
3.  **Comando /hacker (Ponto Extra):** Muda o idioma de resposta do bot.

*Comando Hacker:*
Use */hacker [código do idioma]* para mudar (Ex: /hacker en, /hacker es).
Use */hacker* (sem idioma) para retornar ao Português.
`;
            await sock.sendMessage(from, { text: helpMessage.trim() });
            return; // Interrompe o processamento para o LM Studio
        }

        // --- IMPLEMENTAÇÃO DO COMANDO /HACKER (PONTO EXTRA) ---
        if (cleanText.startsWith('/hacker')) {
            const parts = cleanText.split(' ');
            if (parts.length === 2) {
                const newLang = parts[1];
                userStates[from] = newLang; // Salva o novo idioma
                saveUserStates(userStates);

                const confirmation = `*Modo Hacker ativado!* O idioma de resposta agora será o *${newLang.toUpperCase()}*.`;
                await sock.sendMessage(from, { text: confirmation });
            } else if (parts.length === 1) {
                userStates[from] = 'pt'; // Retorna para Português
                saveUserStates(userStates);
                await sock.sendMessage(from, { text: '*Modo Hacker desativado.* As respostas voltarão a ser em Português.' });
            } else {
                await sock.sendMessage(from, { text: 'Comando /hacker inválido. Use: */hacker [código do idioma]* (ex: /hacker en), ou */hacker* para voltar ao Português.' });
            }
            return; // Interrompe o processamento para o LM Studio
        }
        
        // enviar uma mensagem
        try{
            // Verifica se o LMStudio esta pronto para responder
            const isOnline = await axios.get(`${lmstudioUrl}/v1/models`, {timeout: 3000})
                .then(() => true).catch(()=>false);
            if(!isOnline){
                await sock.sendMessage(from, {text: 'Inicie o LmStudio'});
                console.log('LMStudio off!!!');            
                return;
            }
        
            const history = conversationHistory.get(from) || [];
            
            // Determina o idioma preferido do usuário
            const userLang = userStates[from] || 'pt';
            
            let systemMessage = 'Você é um assistente útil que reponde em português brasileiro.';

            // INSTRUÇÃO DINÂMICA PARA O MODO HACKER
            if (userLang !== 'pt') {
                systemMessage = `Você é um assistente útil. Responda à pergunta do usuário, mas *traduza integralmente sua resposta para o código de idioma ${userLang.toUpperCase()}*.`;
            }

            // Adicionar arquivos ao contexto
            if(knowledgeContent){
                systemMessage += '\n Base de Conhecimento:\n' +knowledgeContent;
                systemMessage += '\nUse as informações acima para responder quando relevante.'
            }
            
            const messagesForAi = [
                { role: 'system', content: systemMessage },
                ...history,
                { role: 'user', content: text }
            ]

            const response = await axios.post(`${lmstudioUrl}/v1/chat/completions`,{
                model: 'local-model',
                messages: messagesForAi,
                temperature: 0.3,
                max_tokens: 300
            }, {timeout:30000});

            const aiResponse = response.data.choices[0].message.content;
            history.push({ role: 'user', content: text});
            history.push({ role: 'assistant', content: aiResponse});
            if (history.length > 20) history.splice(0,4);
            conversationHistory.set(from, history);
            await sock.sendMessage(from, { text: aiResponse});
            console.log(`IA: ${aiResponse}`);

        } catch (error) {
            console.error('Erro', error.message);
            await sock.sendMessage(from, { text: 'Erro ao processar a mensagem, tente novamente'});
        }           
    });
}
connectToWhatsApp()