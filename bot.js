require('dotenv').config();
const TelegramBot = require('node-telegram-bot-api');
const axios = require('axios');
const Ticket = require('./server'); // import Ticket model

const bot = new TelegramBot(process.env.TELEGRAM_TOKEN, { polling: true });

// Command: /newticket
bot.onText(/\/newticket (.+)/, async (msg, match) => {
  const chatId = msg.chat.id;
  const issue = match[1];

  try {
    const res = await axios.post("http://localhost:3000/tickets", {
      issue,
      telegramUserId: chatId
    });

    bot.sendMessage(chatId, `✅ Ticket created!\nTicket ID: ${res.data._id}`);
  } catch (err) {
    bot.sendMessage(chatId, "❌ Failed to create ticket.");
  }
});

// Command: /status <ticketId>
bot.onText(/\/status (.+)/, async (msg, match) => {
  const chatId = msg.chat.id;
  const ticketId = match[1];

  try {
    const res = await axios.get(`http://localhost:3000/tickets/${ticketId}`);
    bot.sendMessage(chatId, `📌 Ticket Status: ${res.data.status}`);
  } catch (err) {
    bot.sendMessage(chatId, "❌ Ticket not found.");
  }
});

