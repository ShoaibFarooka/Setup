const Session = require('../models/session.model');

const createSession = (data) => Session.create(data);

const findSessionByTokenHash = (tokenHash) => Session.findOne({ tokenHash });

// Replaces a session's refresh token only while it still holds tokenHash, in one step: of two refreshes with the same
// token at the same moment, one gets the session and the other null (its token was already replaced)
const rotateSessionToken = (sessionId, tokenHash, update) =>
    Session.findOneAndUpdate({ _id: sessionId, tokenHash }, update, { returnDocument: 'after' });

const deleteSessionById = (sessionId) => Session.findByIdAndDelete(sessionId);

const deleteSessionByTokenHash = (tokenHash) => Session.deleteOne({ tokenHash });

const deleteSessionsByUserId = (userId) => Session.deleteMany({ user: userId });

module.exports = {
    createSession,
    findSessionByTokenHash,
    rotateSessionToken,
    deleteSessionById,
    deleteSessionByTokenHash,
    deleteSessionsByUserId,
};
