const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const express = require('express');
const pino = require('pino');

let pairingCode = 'Waiting... Generating...';
const PHONE_NUMBER = process.env.PHONE_NUMBER || '256740736550';
const OWNER_NUMBER = '256740736550@s.whatsapp.net';

const app = express();
app.get('/', (req, res) => res.send(`
  <h1>BUSAGWA_MD_BOT ✅ Online</h1>
  <h2>Pairing Code: <b style="font-size:40px;color:green">${pairingCode}</b></h2>
  <p>WhatsApp > Linked Devices > Link with phone number > Enter this code</p>
  <p>Owner: +256 740 736 550</p>
  <a href="/">Refresh</a>
`));
app.listen(3000, () => console.log('Server running on 3000'));

async function start() {
  const { state, saveCreds } = await useMultiFileAuthState('session');
  const sock = makeWASocket({
    logger: pino({ level: 'silent' }),
    printQRInTerminal: false,
    auth: state,
    browser: ['BUSAGWA_MD_BOT', 'Chrome', '1.0']
  });

  sock.ev.on('creds.update', saveCreds);

  // Pairing Code
  if (!sock.authState.creds.registered) {
    setTimeout(async () => {
      try {
        pairingCode = await sock.requestPairingCode(PHONE_NUMBER);
        console.log(`\n=== PAIRING CODE: ${pairingCode} ===\n`);
      } catch (e) {
        pairingCode = 'Failed, restart service';
        console.log('Pairing failed:', e.message);
      }
    }, 3000);
  }

  sock.ev.on('messages.upsert', async ({ messages }) => {
    const m = messages[0];
    if (!m.message || m.key.fromMe) return;
    const text = m.message.conversation || m.message.extendedTextMessage?.text || '';
    const from = m.key.remoteJid;
    const sender = m.key.participant || from;
    const isOwner = sender === OWNER_NUMBER || from === OWNER_NUMBER;

    // MENU
    if (text === '.menu') {
      await sock.sendMessage(from, { text: `╭━━━〔 BUSAGWA_MD_BOT 〕━━━╮\n┃ Version 4.0 • Simple Menu\n╰━━━━━━━━━━━━━━━━━━━━━━╯\n\n╭─〔 Core 〕\n│ .ping - Check speed\n│ .menu - Show menu\n│ .owner - Contact owner\n╰────────────────────\n\n╭─〔 Fun 〕\n│ .sticker - Make sticker\n│ .quote - Random quote\n╰────────────────────\n\n╭─〔 AI / Auto Reply 〕\n│ Just chat normally, I reply!\n│ .ai <question> - Ask AI\n╰────────────────────\n\n╭─〔 Owner Only 〕\n│ .bc <msg> - Broadcast\n╰────────────────────\n\nOwner: +256 740 736 550` });
    }
    // PING
    else if (text === '.ping') {
      await sock.sendMessage(from, { text: 'Pong! ⚡ BUSAGWA_MD_BOT is fast!' });
    }
    // OWNER
    else if (text === '.owner') {
      await sock.sendMessage(from, { text: 'Owner: BUSAGWA 👑\nNumber: +256 740 736 550\nTelegram: https://t.me/bilal_babar_982' });
    }
    // BROADCAST - Owner Only
    else if (text.startsWith('.bc ')) {
      if (!isOwner) return await sock.sendMessage(from, { text: '❌ Only owner can use this.' });
      const msg = text.replace('.bc ', '');
      await sock.sendMessage(from, { text: `Broadcast ready ✅\nMessage: ${msg}` });
    }
    // AI COMMAND
    else if (text.startsWith('.ai ')) {
      const q = text.replace('.ai ', '');
      await sock.sendMessage(from, { text: `🤖 BUSAGWA AI:\nYou asked: "${q}"\n\nI am still learning, but I will answer soon! Type .menu for commands.` });
    }
    // AUTO REPLY
    else if (text.toLowerCase().includes('hi') || text.toLowerCase().includes('hello')) {
      await sock.sendMessage(from, { text: 'Hello 👋 I am BUSAGWA_MD_BOT. Type .menu to see what I can do.' });
    }
    else if (text && !text.startsWith('.')) {
      await sock.sendMessage(from, { text: `You said: "${text}"\n\nI am BUSAGWA_MD_BOT 🤖 Type .menu for commands.` });
    }
  });

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect } = update;
    if (connection === 'open') { pairingCode = 'Connected ✅'; console.log('✅ BUSAGWA_MD_BOT Connected!'); }
    if (connection === 'close') {
      const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
      if (shouldReconnect) start();
    }
  });
}
start();
