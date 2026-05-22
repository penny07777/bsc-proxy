import express from "express";
import axios from "axios";
import cors from "cors";
import rateLimit from "express-rate-limit";

const app = express();

app.use(express.json());

app.use(cors());

const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
});

app.use(limiter);

const TARGET_RPC =
  "https://virtual.binance.eu.rpc.tenderly.co/675fa97c-c2be-423a-b146-380ffccaaf0f";

const allowedMethods = [
  "eth_blockNumber",
  "eth_call",
  "eth_getBalance",
  "eth_getTransactionReceipt",
  "eth_getBlockByNumber",
  "eth_chainId",
  "net_version"
];

app.post("/", async (req, res) => {
  try {
    const method = req.body.method;

    if (!allowedMethods.includes(method)) {
      return res.status(403).json({
        error: "Method not allowed",
      });
    }

    const response = await axios.post(
      TARGET_RPC,
      req.body,
      {
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    res.json(response.data);

  } catch (err) {
    console.error(err.message);

    res.status(500).json({
      error: err.message,
    });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`🚀 RPC Proxy running on port ${PORT}`);
});