const express = require('express');
const cors = require('cors');
const path = require('path');
const anovaRoutes = require('./routes/anova');

const app = express();
app.use(cors());
app.use(express.json());

// Serve static files from public folder
app.use(express.static(path.join(__dirname, 'public')));

app.get('/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

app.use('/api/v1/anova', anovaRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`ANOVA API listening on port ${PORT}`);
  console.log(`Open http://localhost:${PORT} in your browser`);
});

module.exports = app;

