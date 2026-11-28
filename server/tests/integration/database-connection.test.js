const mongoose = require('mongoose');
const db = require('../helpers/db');
const connectDB = require('../../src/database/connection');
const { disconnectDB } = require('../../src/database/connection');
const logger = require('../../src/utils/logger.util');

beforeAll(db.connect);
afterAll(db.close);

describe('disconnectDB with a real database', () => {
    // The seeder and a shutdown close the connection on purpose: not logged as a lost connection
    test('closes an open connection, without warning that it was lost', async () => {
        // connectDB on the already open test connection, so its connection listeners are added
        const connect = jest.spyOn(mongoose, 'connect').mockResolvedValue(mongoose);
        await connectDB('mongodb://in-memory/test');
        connect.mockRestore();
        expect(mongoose.connection.readyState).toBe(mongoose.ConnectionStates.connected);

        await expect(disconnectDB()).resolves.toBe(true);

        expect(mongoose.connection.readyState).toBe(mongoose.ConnectionStates.disconnected);
        expect(logger.warn).not.toHaveBeenCalled();
    });

    test('does nothing when there is no connection', async () => {
        await expect(disconnectDB()).resolves.toBe(false);
    });
});
