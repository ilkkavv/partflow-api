import express from "express";

const app = express();

app.get("/", (_req, res) => {
  res.send("PartFlow API is running!");
});

export default app;
