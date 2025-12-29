const express = require('express');
const cors = require('cors');
const path = require('path');
const { pool, initDB } = require('./db');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(__dirname));

// Servir o index.html na raiz
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// POST - Salvar produto
app.post('/produtos', async (req, res) => {
  try {
    const { nome, codigo_barra, preco, quantidade, descricao } = req.body;
    console.log('Recebido:', { nome, codigo_barra, preco, quantidade, descricao });

    if (!nome || preco === undefined || preco === null || String(preco).trim() === '') {
      return res.status(400).json({ error: 'Nome e preço são obrigatórios.' });
    }

    const precoNum = parseFloat(String(preco).replace(',', '.'));
    if (isNaN(precoNum)) return res.status(400).json({ error: 'Preço inválido.' });

    const quantidadeNum = parseInt(quantidade) || 0;

    const result = await pool.query(
      `INSERT INTO produtos (nome, codigo_barra, preco, quantidade, descricao)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [nome, codigo_barra || null, precoNum, quantidadeNum, descricao || null]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Erro POST /produtos:', err);
    if (err.code === '23505') { // unique_violation
      return res.status(400).json({ error: 'Código de barras já cadastrado.' });
    }
    res.status(500).json({ error: 'Erro ao salvar produto' });
  }
});

// GET - Listar produtos
app.get('/produtos', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM produtos ORDER BY id DESC');
    res.json(result.rows);
  } catch (err) {
    console.error('Erro GET /produtos:', err);
    res.status(500).json({ error: 'Erro ao listar produtos' });
  }
});

// PATCH - Atualizar quantidade (delta enviado em { quantidade: 1 } ou -1)
app.patch('/produtos/:id/estoque', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const delta = parseInt(req.body.quantidade) || 0;

    if (isNaN(id)) return res.status(400).json({ error: 'ID inválido' });
    if (delta === 0) return res.status(400).json({ error: 'Quantidade inválida' });

    const result = await pool.query(
      `UPDATE produtos
       SET quantidade = GREATEST(0, quantidade + $1),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING *`,
      [delta, id]
    );

    if (result.rowCount === 0) return res.status(404).json({ error: 'Produto não encontrado' });

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Erro PATCH /produtos/:id/estoque:', err);
    res.status(500).json({ error: 'Erro ao atualizar estoque' });
  }
});

// DELETE - Remover produto
app.delete('/produtos/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: 'ID inválido' });

    const result = await pool.query('DELETE FROM produtos WHERE id = $1 RETURNING *', [id]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'Produto não encontrado' });

    res.json({ success: true });
  } catch (err) {
    console.error('Erro DELETE /produtos/:id:', err);
    res.status(500).json({ error: 'Erro ao remover produto' });
  }
});

async function iniciarServidor() {
  try {
    await initDB();
    const port = process.env.PORT || 3000;
    app.listen(port, () => console.log(`✓ Servidor iniciado na porta ${port}`));
  } catch (err) {
    console.error('Erro ao iniciar servidor:', err);
    process.exit(1);
  }
}

iniciarServidor();