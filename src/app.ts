import express from "express";
import routes from "./routes/index.js";
import errorMiddleware from "./middleware/error-middleware.js";
import notFoundMiddleware from "./middleware/not-found-middleware.js";

const app = express();

app.use(express.json());

app.get("/", (_req, res) => {
  res.send("PartFlow API is running!");
});

app.use("/api", routes);

app.use(notFoundMiddleware);
app.use(errorMiddleware);

export default app;
