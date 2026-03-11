const app = require('./app');

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`🚀 Saga Pattern E-commerce server running on http://localhost:${PORT}`);
  console.log(`   POST http://localhost:${PORT}/api/checkout`);
});
