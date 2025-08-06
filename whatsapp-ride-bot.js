
// whatsapp-ride-bot.js – Bot de corridas para Planalto da Serra-MT
import fs from 'fs';
import qrcode from 'qrcode-terminal';
import { Client, LocalAuth } from 'whatsapp-web.js';

const CITY_FARE = 20;
const RURAL_LOCATIONS = { 'Comunidade Santa Terezinha': 35, 'Comunidade Agrovila': 40, 'Fazenda Monte Verde': 45 };
const NEIGHBOR_CITIES = { 'Nova Brasilândia': 60, 'Chapada dos Guimarães': 120, 'Campo Verde': 110 };

const SESSION_FILE = 'session_state.json';
let sessionMap = fs.existsSync(SESSION_FILE) ? JSON.parse(fs.readFileSync(SESSION_FILE)) : {};
function saveSessions() { fs.writeFileSync(SESSION_FILE, JSON.stringify(sessionMap)); }

const client = new Client({ authStrategy: new LocalAuth() });
client.on('qr', qr => qrcode.generate(qr, { small: true }));
client.on('ready', () => console.log('🚗 Bot pronto!'));

client.on('message', async msg => {
  const chatId = msg.from;
  const body = msg.body.trim().toLowerCase();
  if (!sessionMap[chatId]) sessionMap[chatId] = { stage: 'idle' };
  const user = sessionMap[chatId];

  if (user.stage === 'confirm') {
    if (body.startsWith('s')) {
      await msg.reply('✅ Corrida agendada! Obrigado.');
      await client.sendMessage(process.env.OWNER_NUMBER,
        `📌 NOVA CORRIDA\nRota: ${user.route}\nPreço: R$${user.price}\nCliente: ${chatId}`);
    } else {
      await msg.reply('👌 Sem problemas, fico à disposição.');
    }
    user.stage = 'idle';
    saveSessions();
    return;
  }

  const m = msg.body.match(/quero (?:uma )?corrida (?:da|de) (.+?) (?:até|para) (.+)/i);
  if (!m) return;
  const [ , originRaw, destRaw ] = m;
  const origin = originRaw.trim();
  const destination = destRaw.trim();
  let price = CITY_FARE;
  if (destination in RURAL_LOCATIONS) price = RURAL_LOCATIONS[destination];
  else if (destination in NEIGHBOR_CITIES) price = NEIGHBOR_CITIES[destination];

  await msg.reply(\`🚕 Rota \${origin} → \${destination}\nValor: *R$\${price}*\nDeseja agendar? (Responda Sim/Não)\`);
  user.stage = 'confirm';
  user.route = \`\${origin} → \${destination}\`;
  user.price = price;
  saveSessions();
});
client.initialize();
