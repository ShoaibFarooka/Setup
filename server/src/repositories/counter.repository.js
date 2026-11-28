const Counter = require('../models/counter.model');

// The next number of a sequence: 1, 2, 3, ... One atomic update, so two requests at the same moment never get the same
// number (counting the records and adding one would: both count the same). The first call creates the sequence.
//   const seq = await counterRepository.nextNumber(`invoice-${year}`);
//   const number = `INV-${year}-${String(seq).padStart(6, '0')}`;   // INV-2026-000123
// A number taken by a request that fails afterwards stays unused, like a cancelled form: sequences may have gaps.
const nextNumber = async (key) => {
    const counter = await Counter.findOneAndUpdate({ _id: key }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: 'after' }).lean();
    return counter.seq;
};

module.exports = { nextNumber };
