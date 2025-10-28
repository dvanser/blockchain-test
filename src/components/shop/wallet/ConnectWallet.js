import React, { useContext, useEffect, useState } from "react";
import { WalletContext } from "./WalletContext";
import { useSnackbar } from "notistack";

const ConnectWallet = () => {
  const { walletData, walletDispatch } = useContext(WalletContext);
  const { enqueueSnackbar } = useSnackbar();
  const [ethPrice, setEthPrice] = useState(null);
  const [loadingPrice, setLoadingPrice] = useState(false);
  const [serverWalletAddress, setServerWalletAddress] = useState(null);
  const [loadingAddress, setLoadingAddress] = useState(false);

  useEffect(() => {
    const checkMetaMask = () => {
      if (typeof window.ethereum !== "undefined") {
        walletDispatch({ type: "SET_METAMASK_INSTALLED", payload: true });
    
        window.ethereum
          .request({ method: "eth_accounts" })
          .then((accounts) => {
            if (accounts.length > 0) {
              walletDispatch({ type: "SET_ACCOUNT", payload: accounts[0] });
              getBalance(accounts[0]);
              getChainId();
            }
          })
          .catch((error) => {
            console.error("Error checking accounts:", error);
          });
      } else {
        walletDispatch({ type: "SET_METAMASK_INSTALLED", payload: false });
      }
    };

    checkMetaMask();
  }, [walletDispatch]);

  useEffect(() => {
    if (typeof window.ethereum !== "undefined") {
      const handleAccountsChanged = (accounts) => {
        if (accounts.length === 0) {
          walletDispatch({ type: "DISCONNECT" });
          enqueueSnackbar("Wallet disconnected", { variant: "info" });
        } else if (accounts[0] !== walletData.account) {
          walletDispatch({ type: "SET_ACCOUNT", payload: accounts[0] });
          getBalance(accounts[0]);
          enqueueSnackbar(`Account changed to ${formatAddress(accounts[0])}`, {
            variant: "info",
          });
        }
      };

      const handleChainChanged = (chainId) => {
        walletDispatch({ type: "SET_CHAIN_ID", payload: chainId });
        enqueueSnackbar("Network changed. Page will reload.", {
          variant: "info",
        });
        window.location.reload();
      };

      const handleDisconnect = () => {
        walletDispatch({ type: "DISCONNECT" });
        enqueueSnackbar("Wallet disconnected", { variant: "info" });
      };

      window.ethereum.on("accountsChanged", handleAccountsChanged);
      window.ethereum.on("chainChanged", handleChainChanged);
      window.ethereum.on("disconnect", handleDisconnect);

      return () => {
        if (window.ethereum.removeListener) {
          window.ethereum.removeListener(
            "accountsChanged",
            handleAccountsChanged
          );
          window.ethereum.removeListener("chainChanged", handleChainChanged);
          window.ethereum.removeListener("disconnect", handleDisconnect);
        }
      };
    }
  }, [walletData.account, walletDispatch, enqueueSnackbar]);

  const getBalance = async (address) => {
    try {
      const balance = await window.ethereum.request({
        method: "eth_getBalance",
        params: [address, "latest"],
      });
      const ethBalance = parseInt(balance, 16) / Math.pow(10, 18);
      walletDispatch({
        type: "SET_BALANCE",
        payload: ethBalance.toFixed(4),
      });
    } catch (error) {
      console.error("Error getting balance:", error);
    }
  };

  const getChainId = async () => {
    try {
      const chainId = await window.ethereum.request({ method: "eth_chainId" });
      walletDispatch({ type: "SET_CHAIN_ID", payload: chainId });
    } catch (error) {
      console.error("Error getting chain ID:", error);
    }
  };

  const connectWallet = async () => {
    if (!walletData.isMetaMaskInstalled) {
      enqueueSnackbar(
        "MetaMask is not installed. Please install MetaMask extension.",
        { variant: "warning", autoHideDuration: 5000 }
      );
      window.open("https://metamask.io/download/", "_blank");
      return;
    }

    try {
      const accounts = await window.ethereum.request({
        method: "eth_requestAccounts",
      });

      if (accounts.length > 0) {
        walletDispatch({ type: "SET_ACCOUNT", payload: accounts[0] });
        getBalance(accounts[0]);
        getChainId();
        enqueueSnackbar(
          `Connected to ${formatAddress(accounts[0])}`,
          { variant: "success" }
        );
      }
    } catch (error) {
      console.error("Error connecting to MetaMask:", error);
      
      if (error.code === 4001) {
        enqueueSnackbar("Connection request rejected", { variant: "error" });
      } else if (error.code === -32002) {
        enqueueSnackbar(
          "Connection request already pending. Please check MetaMask.",
          { variant: "warning" }
        );
      } else {
        enqueueSnackbar("Failed to connect to MetaMask", {
          variant: "error",
        });
      }
      
      walletDispatch({ type: "SET_ERROR", payload: error.message });
    }
  };

  const disconnectWallet = () => {
    walletDispatch({ type: "DISCONNECT" });
    enqueueSnackbar("Wallet disconnected", { variant: "info" });
  };

  const formatAddress = (address) => {
    if (!address) return "";
    return `${address.substring(0, 6)}...${address.substring(
      address.length - 4
    )}`;
  };

  const getNetworkName = (chainId) => {
    const networks = {
      "0x1": "Ethereum Mainnet",
      "0x3": "Ropsten",
      "0x4": "Rinkeby",
      "0x5": "Goerli",
      "0x2a": "Kovan",
      "0x89": "Polygon Mainnet",
      "0x13881": "Polygon Mumbai",
      "0xa86a": "Avalanche",
      "0x38": "BSC Mainnet",
      "0x61": "BSC Testnet",
      "0xaa36a7": "Sepolia",
    };
    return networks[chainId] || `Chain ID: ${chainId}`;
  };

  const fetchEthPrice = async () => {
    setLoadingPrice(true);
    try {
      const response = await fetch(
        "https://api.coingecko.com/api/v3/simple/price?ids=ethereum&vs_currencies=usd&include_24hr_change=true"
      );
      
      if (!response.ok) {
        throw new Error("Failed to fetch ETH price");
      }
      
      const data = await response.json();
      const price = data.ethereum.usd;
      const change24h = data.ethereum.usd_24h_change;
      
      setEthPrice({
        price: price,
        change24h: change24h
      });
      
      const changeIcon = change24h >= 0 ? "📈" : "📉";
      const changeColor = change24h >= 0 ? "success" : "error";
      const changeText = change24h >= 0 ? "+" : "";
      
      enqueueSnackbar(
        `${changeIcon} ETH Price: $${price.toLocaleString(undefined, {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })} (${changeText}${change24h.toFixed(2)}% 24h)`,
        { variant: changeColor, autoHideDuration: 6000 }
      );
    } catch (error) {
      console.error("Error fetching ETH price:", error);
      enqueueSnackbar("Failed to fetch ETH price. Please try again.", {
        variant: "error",
      });
    } finally {
      setLoadingPrice(false);
    }
  };

  const fetchServerWalletAddress = async () => {
    setLoadingAddress(true);
    try {
      const apiUrl = process.env.REACT_APP_API_URL || "http://localhost:8000";
      const response = await fetch(`${apiUrl}/api/crypto/address`);
      
      if (!response.ok) {
        throw new Error("Failed to fetch wallet address");
      }
      
      const data = await response.json();
      
      if (data.success && data.address) {
        setServerWalletAddress(data.address);
        enqueueSnackbar("Server wallet address loaded successfully", {
          variant: "success",
        });
      } else {
        throw new Error("Invalid response from server");
      }
    } catch (error) {
      console.error("Error fetching server wallet address:", error);
      enqueueSnackbar("Failed to load server wallet address", {
        variant: "error",
      });
    } finally {
      setLoadingAddress(false);
    }
  };

  return (
    <div className="flex items-center space-x-2">
      {!walletData.isConnected ? (
        <button
          onClick={connectWallet}
          className="flex items-center space-x-2 bg-yellow-700 hover:bg-yellow-800 text-white px-4 py-2 rounded-lg font-medium transition-all duration-200 shadow-md hover:shadow-lg"
          title={
            walletData.isMetaMaskInstalled
              ? "Connect to MetaMask"
              : "MetaMask not installed"
          }
        >
          <svg
            className="w-5 h-5"
            fill="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path d="M22.05 8.54l-3.15-1.05V4.5c0-.83-.67-1.5-1.5-1.5h-3V1.5c0-.28-.22-.5-.5-.5h-4c-.28 0-.5.22-.5.5V3h-3c-.83 0-1.5.67-1.5 1.5v2.99L1.95 8.54c-.59.2-1 .76-1 1.38v11.58c0 .83.67 1.5 1.5 1.5h19c.83 0 1.5-.67 1.5-1.5V9.92c0-.62-.41-1.18-1-1.38zM8.9 5h6.2v2.5H8.9V5zm-3.4 15v-7c0-.55.45-1 1-1h11c.55 0 1 .45 1 1v7h-13z" />
          </svg>
          <span className="hidden md:inline">Connect Wallet</span>
        </button>
      ) : (
        <div className="walletDropdownBtn relative">
          <button className="flex items-center space-x-2 bg-green-700 hover:bg-green-800 text-white px-4 py-2 rounded-lg font-medium transition-all duration-200 shadow-md cursor-pointer">
            <svg
              className="w-5 h-5"
              fill="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path d="M9 11.75A1.25 1.25 0 1 0 9 9.25 1.25 1.25 0 0 0 9 11.75zm6 0a1.25 1.25 0 1 0 0-2.5 1.25 1.25 0 0 0 0 2.5z" />
              <path d="M22.05 8.54l-3.15-1.05V4.5c0-.83-.67-1.5-1.5-1.5h-3V1.5c0-.28-.22-.5-.5-.5h-4c-.28 0-.5.22-.5.5V3h-3c-.83 0-1.5.67-1.5 1.5v2.99L1.95 8.54c-.59.2-1 .76-1 1.38v11.58c0 .83.67 1.5 1.5 1.5h19c.83 0 1.5-.67 1.5-1.5V9.92c0-.62-.41-1.18-1-1.38zM8.9 5h6.2v2.5H8.9V5zm-3.4 15v-7c0-.55.45-1 1-1h11c.55 0 1 .45 1 1v7h-13z" />
            </svg>
            <span className="hidden md:inline font-mono text-sm">
              {formatAddress(walletData.account)}
            </span>
          </button>
          
          <div className="walletDropdown absolute right-0 mt-2 bg-white rounded-lg shadow-xl border border-gray-200 overflow-hidden z-50">
            <div className="w-64">
              <div className="px-4 py-3 bg-yellow-700 text-white">
                <p className="text-xs font-medium mb-1">Connected Account</p>
                <p className="font-mono text-sm break-all">
                  {walletData.account}
                </p>
              </div>

              {walletData.balance && (
                <div className="px-4 py-3 border-b border-gray-200">
                  <p className="text-xs text-gray-500 mb-1">Balance</p>
                  <p className="font-semibold text-gray-800">
                    {walletData.balance} ETH
                  </p>
                </div>
              )}

              {walletData.chainId && (
                <div className="px-4 py-3 border-b border-gray-200">
                  <p className="text-xs text-gray-500 mb-1">Network</p>
                  <p className="text-sm text-gray-800">
                    {getNetworkName(walletData.chainId)}
                  </p>
                </div>
              )}

              <div className="px-2 py-2">
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(walletData.account);
                    enqueueSnackbar("Address copied to clipboard", {
                      variant: "success",
                    });
                  }}
                  className="w-full flex items-center space-x-2 px-3 py-2 text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                    />
                  </svg>
                  <span className="text-sm">Copy Address</span>
                </button>

                <button
                  onClick={() => {
                    window.open(
                      `https://etherscan.io/address/${walletData.account}`,
                      "_blank"
                    );
                  }}
                  className="w-full flex items-center space-x-2 px-3 py-2 text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                    />
                  </svg>
                  <span className="text-sm">View on Explorer</span>
                </button>

                <button
                  onClick={disconnectWallet}
                  className="w-full flex items-center space-x-2 px-3 py-2 text-red-600 hover:bg-red-50 rounded-md transition-colors"
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                    />
                  </svg>
                  <span className="text-sm">Disconnect</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* ETH Price Button */}
      <button
        onClick={fetchEthPrice}
        disabled={loadingPrice}
        className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-all duration-200 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
        title="Get current ETH price"
      >
        {loadingPrice ? (
          <>
            <svg
              className="animate-spin w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              ></circle>
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              ></path>
            </svg>
            <span className="hidden md:inline">Loading...</span>
          </>
        ) : (
          <>
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <span className="hidden md:inline">Today's ETH Price</span>
            <span className="md:hidden">ETH</span>
          </>
        )}
      </button>

      {/* Server Wallet Address Button */}
      <button
        onClick={fetchServerWalletAddress}
        disabled={loadingAddress}
        className="flex items-center space-x-2 bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg font-medium transition-all duration-200 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
        title="Get server ETH wallet address"
      >
        {loadingAddress ? (
          <>
            <svg
              className="animate-spin w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              ></circle>
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              ></path>
            </svg>
            <span className="hidden md:inline">Loading...</span>
          </>
        ) : (
          <>
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
            <span className="hidden md:inline">Server Wallet</span>
            <span className="md:hidden">Server</span>
          </>
        )}
      </button>

      {/* Server Wallet Address Display */}
      {serverWalletAddress && (
        <div className="fixed bottom-4 right-4 bg-white rounded-lg shadow-xl border-2 border-purple-600 p-4 max-w-md z-50">
          <div className="flex items-start justify-between mb-2">
            <h3 className="text-sm font-bold text-gray-800 flex items-center">
              <svg
                className="w-5 h-5 mr-2 text-purple-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
                />
              </svg>
              Send ETH to this Address
            </h3>
            <button
              onClick={() => setServerWalletAddress(null)}
              className="text-gray-400 hover:text-gray-600"
              title="Close"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
          
          <div className="bg-purple-50 rounded-md p-3 mb-3">
            <p className="text-xs text-gray-600 mb-1">Server ETH Address:</p>
            <p className="font-mono text-sm text-gray-800 break-all">
              {serverWalletAddress}
            </p>
          </div>

          <div className="flex space-x-2">
            <button
              onClick={() => {
                navigator.clipboard.writeText(serverWalletAddress);
                enqueueSnackbar("Address copied to clipboard!", {
                  variant: "success",
                });
              }}
              className="flex-1 flex items-center justify-center space-x-1 bg-purple-600 hover:bg-purple-700 text-white px-3 py-2 rounded-md text-sm font-medium transition-colors"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                />
              </svg>
              <span>Copy</span>
            </button>

            <button
              onClick={() => {
                window.open(
                  `https://etherscan.io/address/${serverWalletAddress}`,
                  "_blank"
                );
              }}
              className="flex-1 flex items-center justify-center space-x-1 bg-gray-200 hover:bg-gray-300 text-gray-800 px-3 py-2 rounded-md text-sm font-medium transition-colors"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                />
              </svg>
              <span>View</span>
            </button>
          </div>

          <p className="text-xs text-gray-500 mt-3 text-center">
            📌 This is the official server wallet address
          </p>
        </div>
      )}
    </div>
  );
};

export default ConnectWallet;
