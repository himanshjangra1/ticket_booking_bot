require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const TelegramBot = require("node-telegram-bot-api");
const Ticket = require("./models/Ticket");

const app = express();
app.use(cors());
app.use(express.json());

// MongoDB connection
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => console.error("❌ MongoDB error:", err));

// Telegram bot
const bot = new TelegramBot(process.env.TELEGRAM_TOKEN, { polling: true });

bot.onText(/\/newticket (.+)/, async (msg, match) => {
  const chatId = msg.chat.id;
  const issue = match[1];

  try {
    const ticket = new Ticket({
      userId: chatId,
      username: msg.from.username || "Anonymous",
      issue
    });

    await ticket.save();

    bot.sendMessage(chatId, `✅ Ticket created!\nID: ${ticket._id}\nIssue: ${issue}`);
  } catch (err) {
    console.error(err);
    bot.sendMessage(chatId, "❌ Failed to create ticket. Try again.");
  }
});

bot.onText(/\/mytickets/, async (msg) => {
  const chatId = msg.chat.id;

  try {
    const tickets = await Ticket.find({ userId: chatId });

    if (tickets.length === 0) {
      return bot.sendMessage(chatId, "❌ You don’t have any tickets.");
    }

    let response = "🎟 Your Tickets:\n\n";
    tickets.forEach(t => {
      response += `🆔 ${t._id}\nIssue: ${t.issue}\nStatus: ${t.status}\n\n`;
    });

    bot.sendMessage(chatId, response);
  } catch (err) {
    console.error(err);
    bot.sendMessage(chatId, "⚠️ Error fetching your tickets.");
  }
});


// 📌 Close a ticket
bot.onText(/\/closeticket (.+)/, async (msg, match) => {
  const chatId = msg.chat.id;
  const ticketId = match[1]; // user provides ticket ID

  try {
    const ticket = await Ticket.findOne({ _id: ticketId, userId: chatId });

    if (!ticket) {
      return bot.sendMessage(chatId, "❌ Ticket not found or doesn’t belong to you.");
    }

    ticket.status = "closed";
    await ticket.save();

    bot.sendMessage(chatId, `✅ Ticket ${ticketId} has been closed.`);
  } catch (err) {
    console.error(err);
    bot.sendMessage(chatId, "⚠️ Error closing the ticket. Make sure the ID is correct.");
  }
});

// 📌 Admin-only: View all tickets
const ADMIN_ID = 6904066312; // replace with your Telegram user ID

bot.onText(/\/alltickets/, async (msg) => {
  const chatId = msg.chat.id;

  if (msg.from.id !== ADMIN_ID) {
    return bot.sendMessage(chatId, "🚫 You are not authorized to use this command.");
  }

  try {
    const tickets = await Ticket.find();

    if (tickets.length === 0) {
      return bot.sendMessage(chatId, "📭 No tickets found.");
    }

    let response = "📋 All Tickets:\n\n";
    tickets.forEach(t => {
      response += `🆔 ${t._id}\nUser: ${t.username}\nIssue: ${t.issue}\nStatus: ${t.status}\n\n`;
    });

    bot.sendMessage(chatId, response);
  } catch (err) {
    console.error(err);
    bot.sendMessage(chatId, "⚠️ Error fetching tickets.");
  }
});

// 📌 Admin-only: Assign ticket to self
bot.onText(/\/assignticket (.+)/, async (msg, match) => {
  const chatId = msg.chat.id;
  const ticketId = match[1];

  if (msg.from.id !== ADMIN_ID) {
    return bot.sendMessage(chatId, "🚫 You are not authorized to use this command.");
  }

  try {
    const ticket = await Ticket.findById(ticketId);

    if (!ticket) {
      return bot.sendMessage(chatId, "❌ Ticket not found.");
    }

    ticket.status = "in-progress";
    ticket.assignedTo = msg.from.username || "Admin";
    await ticket.save();

    bot.sendMessage(chatId, `✅ Ticket ${ticketId} assigned to you and marked as in-progress.`);
  } catch (err) {
    console.error(err);
    bot.sendMessage(chatId, "⚠️ Error assigning ticket. Make sure the ID is correct.");
  }
});

app.set("view engine", "ejs");

// Admin dashboard route
app.get("/admin", async (req, res) => {
  try {
    const tickets = await Ticket.find().sort({ createdAt: -1 }); // newest first
    res.render("dashboard", { tickets });
  } catch (err) {
    console.error(err);
    res.send("Error loading tickets.");
  }
});
// Middleware to parse form data
app.use(express.urlencoded({ extended: true }));

// Assign ticket
app.post("/assign/:id", async (req, res) => {
  const ticketId = req.params.id;

  try {
    const ticket = await Ticket.findById(ticketId);
    if (!ticket) return res.send("Ticket not found.");

    ticket.status = "in-progress";
    ticket.assignedTo = "Admin"; // or use your username
    await ticket.save();

    res.redirect("/admin");
  } catch (err) {
    console.error(err);
    res.send("Error assigning ticket.");
  }
});

// Close ticket
app.post("/close/:id", async (req, res) => {
  const ticketId = req.params.id;

  try {
    const ticket = await Ticket.findById(ticketId);
    if (!ticket) return res.send("Ticket not found.");

    ticket.status = "closed";
    await ticket.save();

    res.redirect("/admin");
  } catch (err) {
    console.error(err);
    res.send("Error closing ticket.");
  }
});

app.listen(process.env.PORT || 3000, () => {
  console.log(`🚀 Server running on port ${process.env.PORT || 3000}`);
});

