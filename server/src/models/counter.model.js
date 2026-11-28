const mongoose = require('mongoose');

// Sequences that must never hand out the same number twice: invoice, order or ticket numbers ({ _id: 'invoice-2026' }
// for a sequence per year). counter.repository.js increments them atomically.
const counterSchema = new mongoose.Schema(
    {
        _id: { type: String },
        seq: { type: Number, default: 0 },
    },
    { versionKey: false },
);

const Counter = mongoose.model('Counter', counterSchema);

module.exports = Counter;
