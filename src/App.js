import React, { Fragment, useReducer } from "react";
import Routes from "./components";
import { LayoutContext, layoutState, layoutReducer } from "./components/shop";
import { WalletContext, walletState, walletReducer } from "./components/shop/wallet";

function App() {
  const [data, dispatch] = useReducer(layoutReducer, layoutState);
  const [walletData, walletDispatch] = useReducer(walletReducer, walletState);
  
  return (
    <Fragment>
      <LayoutContext.Provider value={{ data, dispatch }}>
        <WalletContext.Provider value={{ walletData, walletDispatch }}>
          <Routes />
        </WalletContext.Provider>
      </LayoutContext.Provider>
    </Fragment>
  );
}

export default App;
