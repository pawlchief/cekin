const { one } = require('../config/db');

// Login mencari akun lewat NIM/NIP, atau username (LIMIT 1)
// tidak boleh sama dengan milik akun lain. Email tidak ikut dicek: username/NIM/NIP tidak boleh memuat "@".
// `exceptId` = akun yang sedang diedit (boleh memakai nilainya sendiri).
exports.identitasDipakai = async (nilai, exceptId = 0) =>
  Boolean(await one('SELECT id FROM users WHERE (nim_nip = ? OR username = ?) AND id <> ?', [nilai, nilai, exceptId]));