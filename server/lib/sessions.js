const { q } = require('../config/db');
exports.killUserSessions = (userId, exceptSessionId = '') =>
  q(
    `DELETE FROM sessions
      WHERE CAST(JSON_UNQUOTE(JSON_EXTRACT(data, '$.userId')) AS UNSIGNED) = ?
        AND session_id <> ?`,
    [userId, exceptSessionId]
  );
