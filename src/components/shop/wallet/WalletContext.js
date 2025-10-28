import { createContext } from "react";

export const WalletContext = createContext();

export const walletState = {
  account: null,
  isConnected: false,
  isMetaMaskInstalled: false,
  chainId: null,
  balance: null,
  error: null,
};

export const walletReducer = (state, action) => {
  switch (action.type) {
    case "SET_ACCOUNT":
      return {
        ...state,
        account: action.payload,
        isConnected: !!action.payload,
        error: null,
      };
    case "SET_METAMASK_INSTALLED":
      return {
        ...state,
        isMetaMaskInstalled: action.payload,
      };
    case "SET_CHAIN_ID":
      return {
        ...state,
        chainId: action.payload,
      };
    case "SET_BALANCE":
      return {
        ...state,
        balance: action.payload,
      };
    case "SET_ERROR":
      return {
        ...state,
        error: action.payload,
      };
    case "DISCONNECT":
      return {
        ...state,
        account: null,
        isConnected: false,
        balance: null,
        error: null,
      };
    case "RESET":
      return walletState;
    default:
      return state;
  }
};
