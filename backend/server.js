import express from "express";

const app = express();

const PORT = 3000;

app.get("/", (req, res) => {
  res.status(200).json({ message: "hello world" });
});

app.get("/api/data", (req, res) => {
  const data = {
    id: 1,
    name: "sample data",
    description: "it is usually for the sample description",
  };

  res.status(200).json(data);
});

app.listen(PORT, () => {
  console.log("Server is Running on PORT : 3000");
});
