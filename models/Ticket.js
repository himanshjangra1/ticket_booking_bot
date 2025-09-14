const mongoose = require("mongoose");

const ticketSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  username: String,
  issue: { type: String, required: true },
  status: { type: String, default: "open" }, // open | in-progress | closed
  assignedTo: { type: String, default: null }, // admin username
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Ticket", ticketSchema);


