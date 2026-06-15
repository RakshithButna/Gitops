const express = require("express");
const app = express();
const PORT = process.env.PORT || 3001;
const ENV = process.env.NODE_ENV || "development";

app.use(express.json());

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({
    status: "healthy",
    environment: ENV,
    timestamp: new Date().toISOString(),
    version: process.env.APP_VERSION || "1.0.0",
  });
});

// Info endpoint
app.get("/api/info", (req, res) => {
  res.json({
    app: "GitOps Demo",
    environment: ENV,
    region: process.env.AWS_REGION || "us-east-1",
    uptime: process.uptime(),
  });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT} in ${ENV} mode`);
});
