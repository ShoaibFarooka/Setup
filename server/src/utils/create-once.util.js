// Creates a record once, however often the request is sent: a double click, or a retry after a timeout whose first
// try did arrive. The client makes a request key once per form (client utils/requestKey.js), the model stores it with a
// unique index (requestKey: { type: String, unique: true, sparse: true }), and the service creates through this:
//
//   const { record, created } = await createOnce({
//       find: () => orderRepository.findByRequestKey(requestKey),
//       create: () => orderRepository.create({ ...order, requestKey }),
//   });
//   res.status(created ? 201 : 200)...
//
// The same key again finds the record made the first time. Two requests with it at the same moment both miss it, and
// the database refuses the second insert (duplicate key, 11000): that one then finds the first one's record.
const createOnce = async ({ find, create, keyField = 'requestKey' }) => {
    const existing = await find();
    if (existing) {
        return { record: existing, created: false };
    }
    try {
        return { record: await create(), created: true };
    } catch (err) {
        if (err.code === 11000 && err.keyPattern?.[keyField]) {
            return { record: await find(), created: false };
        }
        throw err;
    }
};

module.exports = { createOnce };
