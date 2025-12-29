const { Pool } = require('pg');

const pool = new Pool({
  user: 'postgres',       // seu usuário
  host: 'localhost',
  database: 'meu banco',   // ajuste para o nome do seu banco no pgAdmin
  password: 'postgrefatec',// sua senha
  port: 5432,
});

pool.on('error', (err) => {
  console.error('Erro no pool:', err);
});

async function initDB() {
  try {
    await pool.query('SELECT NOW()');
    console.log('✓ Conectado ao PostgreSQL');

    const create = `
      CREATE TABLE IF NOT EXISTS produtos (
        id SERIAL PRIMARY KEY,
        nome VARCHAR(255) NOT NULL,
        codigo_barra VARCHAR(50) UNIQUE,
        preco NUMERIC(10,2) NOT NULL,
        quantidade INTEGER NOT NULL DEFAULT 0,
        descricao TEXT,
        created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `;
    await pool.query(create);
    console.log('✓ Tabela "produtos" verificada/criada');
  } catch (err) {
    console.error('✗ Erro ao inicializar banco:', err);
    throw err;
  }
}

module.exports = { pool, initDB };