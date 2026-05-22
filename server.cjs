require("dotenv").config();

const express = require("express");
const { createProxyMiddleware } = require("http-proxy-middleware");
const { ethers } = require("ethers");

const app = express();

app.use(express.json());

// ======================================
// PROVIDER
// ======================================

const provider = new ethers.providers.JsonRpcProvider(
  "https://virtual.binance.eu.rpc.tenderly.co/675fa97c-c2be-423a-b146-380ffccaaf0f"
);

// ======================================
// TOKEN CONFIG
// ======================================

const usdtAddress =
  "0x55d398326f99059fF775485246999027B3197955";

// ======================================
// ERC20 ABI
// ======================================

const abi = [
  "function balanceOf(address owner) view returns (uint256)",
  "function decimals() view returns (uint8)",
  "function symbol() view returns (string)"
];

// ======================================
// CONTRACT INSTANCE
// ======================================

const usdt = new ethers.Contract(
  usdtAddress,
  abi,
  provider
);

// ======================================
// WALLET BALANCES ENDPOINT
// ======================================

app.post("/wallet-balances", async (req, res) => {

  try {

    const wallet = req.body.wallet;

    // ======================================
    // VALIDATE WALLET
    // ======================================

    if (!ethers.utils.isAddress(wallet)) {

      return res.status(400).json({
        success: false,
        error: "Invalid wallet address"
      });
    }

    // ======================================
    // GET BNB BALANCE
    // ======================================

    const bnbBalanceWei =
      await provider.getBalance(wallet);

    const bnbBalance =
      ethers.utils.formatEther(
        bnbBalanceWei
      );

    // ======================================
    // GET USDT DATA
    // ======================================

    const [
      usdtRaw,
      decimals,
      symbol,
      blockNumber
    ] = await Promise.all([

      usdt.balanceOf(wallet),

      usdt.decimals(),

      usdt.symbol(),

      provider.getBlockNumber()

    ]);

    // ======================================
    // FORMAT USDT BALANCE
    // ======================================

    const usdtBalance =
      ethers.utils.formatUnits(
        usdtRaw,
        decimals
      );

    // ======================================
    // STATIC USD PRICES
    // ======================================

    const BNB_PRICE_USD = 650;
    const USDT_PRICE_USD = 1;

    // ======================================
    // CALCULATE USD VALUES
    // ======================================

    const bnbUsdValue =
      parseFloat(bnbBalance) *
      BNB_PRICE_USD;

    const usdtUsdValue =
      parseFloat(usdtBalance) *
      USDT_PRICE_USD;

    const totalUsdValue =
      bnbUsdValue + usdtUsdValue;

    // ======================================
    // RESPONSE
    // ======================================

    res.json({

      success: true,

      timestamp:
        new Date().toISOString(),

      chain: {
        chainId: 56,
        networkName:
          "binance-smart-chain",
        latestBlock: blockNumber
      },

      wallet: {
        address: wallet
      },

      usdt: {
        symbol: symbol,
        quantity:
          parseFloat(usdtBalance)
          .toFixed(4),

        usdValue:
          usdtUsdValue
          .toFixed(2),

        contractAddress:
          usdtAddress
      },

      bnb: {
        symbol: "BNB",

        quantity:
          parseFloat(bnbBalance)
          .toFixed(4),

        usdValue:
          bnbUsdValue
          .toFixed(2)
      },

      portfolio: {

        totalUsdValue:
          totalUsdValue
          .toFixed(2)
      }

    });

  } catch (err) {

    console.error(err);

    res.status(500).json({

      success: false,

      error: err.message

    });
  }
});

// ======================================
// RPC PROXY
// ======================================

app.use(
  "/",
  createProxyMiddleware({

    target:
      "https://virtual.binance.eu.rpc.tenderly.co/675fa97c-c2be-423a-b146-380ffccaaf0f",

    changeOrigin: true,

    ws: true,

    secure: true,

    headers: {
      origin:
        "https://bsc-mainnet.core.chainstack.com"
    },

    onProxyReq(proxyReq, req, res) {

      proxyReq.setHeader(
        "host",
        "bsc-mainnet.core.chainstack.com"
      );
    }
  })
);
// ======================================
// START SERVER
// ======================================

const PORT =
  process.env.PORT || 3000;

app.listen(PORT, () => {

  console.log(
    `🚀 Server running on port ${PORT}`
  );

});