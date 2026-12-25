// Design pattern: Singleton
// The whole project uses one Database object, so there is only one pool of connections.
const mysql = require('mysql2/promise');

// MySQL 8 sends a public key before the password. We accept it only from our own computer.
const isLocal = ['localhost', '127.0.0.1', '::1'].includes(process.env.DB_HOST);

class Database {
  static #instance = null;
  static #allowed = false;
  #pool;

  constructor() {
    if (!Database.#allowed) {
      throw new Error('Use Database.getInstance()');
    }
    this.#pool = mysql.createPool({
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      timezone: '+06:00',
      dateStrings: true,
      allowPublicKeyRetrieval: isLocal,
    });
    // NOW() in our SQL must give Bangladesh time
    this.#pool.on('connection', (connection) => {
      connection.query("SET time_zone = '+06:00'");
    });
  }

  // Makes the object the first time, then always returns the same one.
  static getInstance() {
    if (!Database.#instance) {
      Database.#allowed = true;
      Database.#instance = new Database();
      Database.#allowed = false;
    }
    return Database.#instance;
  }

  // Runs one SQL command. The values go in place of the ? marks.
  async query(sql, values = []) {
    const [rows] = await this.#pool.execute(sql, values);
    return rows;
  }

  // Returns only the first row, or null.
  async one(sql, values = []) {
    const rows = await this.query(sql, values);
    return rows[0] || null;
  }

  // Runs several commands together: all of them are saved, or none.
  async transaction(work) {
    const connection = await this.#pool.getConnection();
    connection.q = async (sql, values = []) => (await connection.execute(sql, values))[0];
    try {
      await connection.beginTransaction();
      const result = await work(connection);
      await connection.commit();
      return result;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }
}

module.exports = Database.getInstance();
