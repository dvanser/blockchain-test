require("dotenv").config();

class Crypto {
  getWalletAddress(req, res) {
    try {
      const ethWalletAddress = process.env.ETH_WALLET_ADDRESS;
      
      if (!ethWalletAddress) {
        return res.status(500).json({
          error: "ETH wallet address not configured on server",
        });
      }

      return res.status(200).json({
        success: true,
        address: ethWalletAddress,
        message: "ETH wallet address retrieved successfully",
      });
    } catch (error) {
      console.error("Error retrieving ETH wallet address:", error);
      return res.status(500).json({
        error: "Failed to retrieve wallet address",
      });
    }
  }
}

const cryptoController = new Crypto();
module.exports = cryptoController;
