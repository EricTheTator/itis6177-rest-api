const express = require('express');
const mariadb = require('mariadb');
const swaggerUi = require('swagger-ui-express');
const swaggerJsdoc = require('swagger-jsdoc');

const app = express();
const port = 3000;

app.use(express.json());

// DB pool
const pool = mariadb.createPool({
  host: 'localhost',
  user: 'root',
  password: 'root',
  database: 'sample',
  port: 3306,
  connectionLimit: 5
});

// Swagger setup
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'REST-like API',
      version: '1.0.0',
      description: 'API for ITIS6177 Assignment with CRUD operations on customers',
    },
    servers: [
      { url: 'http://165.227.59.20:3000' } // replace with your Droplet IP if needed
    ],
  },
  apis: ['./server.js'], 
};

const swaggerDocs = swaggerJsdoc(swaggerOptions);
app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocs));

/**
 * @swagger
 * /:
 *   get:
 *     summary: Health check
 *     responses:
 *       200:
 *         description: API is running
 */
app.get('/', (_req, res) => res.send('REST-like API is running'));

/**
 * @swagger
 * /tables:
 *   get:
 *     summary: List all tables in the database
 *     responses:
 *       200:
 *         description: A list of tables
 */
app.get('/tables', async (_req, res) => {
  let conn;
  try {
    conn = await pool.getConnection();
    const rows = await conn.query('SHOW TABLES');
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).send('DB error');
  } finally {
    if (conn) conn.release();
  }
});

/**
 * @swagger
 * /resource/{table}:
 *   get:
 *     summary: Return first 10 rows from a given table
 *     parameters:
 *       - in: path
 *         name: table
 *         schema:
 *           type: string
 *         required: true
 *         description: Table name
 *     responses:
 *       200:
 *         description: Rows from table
 */
app.get('/resource/:table', async (req, res) => {
  let conn;
  try {
    const table = req.params.table.replace(/[^a-zA-Z0-9_]/g, ''); 
    conn = await pool.getConnection();
    const rows = await conn.query(`SELECT * FROM \`${table}\` LIMIT 10`);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).send('DB error (check table name)');
  } finally {
    if (conn) conn.release();
  }
});

/**
 * @swagger
 * /customers:
 *   post:
 *     summary: Create a new customer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               cust_name:
 *                 type: string
 *               city:
 *                 type: string
 *               grade:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Customer created
 */
app.post('/customers', async (req, res) => {
  let conn;
  try {
    const { cust_name, city, grade } = req.body;
    if (!cust_name || !city) {
      return res.status(400).send("cust_name and city are required");
    }
    conn = await pool.getConnection();
    const result = await conn.query(
      "INSERT INTO customer (CUST_NAME, CITY, GRADE) VALUES (?, ?, ?)",
      [cust_name.trim(), city.trim(), grade || null]
    );
    res.json({ insertedId: result.insertId });
  } catch (err) {
    console.error(err);
    res.status(500).send('DB error');
  } finally {
    if (conn) conn.release();
  }
});

/**
 * @swagger
 * /customers/{id}:
 *   patch:
 *     summary: Update customer city
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               city:
 *                 type: string
 *     responses:
 *       200:
 *         description: Customer city updated
 */
app.patch('/customers/:id', async (req, res) => {
  let conn;
  try {
    const id = parseInt(req.params.id, 10);
    const { city } = req.body;
    if (!city) return res.status(400).send("City is required");
    conn = await pool.getConnection();
    await conn.query(
      "UPDATE customer SET CITY = ? WHERE CUST_CODE = ?",
      [city.trim(), id]
    );
    res.send("Customer city updated");
  } catch (err) {
    console.error(err);
    res.status(500).send('DB error');
  } finally {
    if (conn) conn.release();
  }
});

/**
 * @swagger
 * /customers/{id}:
 *   put:
 *     summary: Replace a customer
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               cust_name:
 *                 type: string
 *               city:
 *                 type: string
 *               grade:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Customer replaced
 */
app.put('/customers/:id', async (req, res) => {
  let conn;
  try {
    const id = parseInt(req.params.id, 10);
    const { cust_name, city, grade } = req.body;
    if (!cust_name || !city) {
      return res.status(400).send("cust_name and city are required");
    }
    conn = await pool.getConnection();
    await conn.query(
      "UPDATE customer SET CUST_NAME = ?, CITY = ?, GRADE = ? WHERE CUST_CODE = ?",
      [cust_name.trim(), city.trim(), grade || null, id]
    );
    res.send("Customer replaced");
  } catch (err) {
    console.error(err);
    res.status(500).send('DB error');
  } finally {
    if (conn) conn.release();
  }
});

/**
 * @swagger
 * /customers/{id}:
 *   delete:
 *     summary: Delete a customer
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *     responses:
 *       200:
 *         description: Customer deleted
 */
app.delete('/customers/:id', async (req, res) => {
  let conn;
  try {
    const id = parseInt(req.params.id, 10);
    conn = await pool.getConnection();
    await conn.query("DELETE FROM customer WHERE CUST_CODE = ?", [id]);
    res.send("Customer deleted");
  } catch (err) {
    console.error(err);
    res.status(500).send('DB error');
  } finally {
    if (conn) conn.release();
  }
});

// Start server
app.listen(port, '0.0.0.0', () => {
  console.log(`Server running at http://0.0.0.0:${port}`);
});

