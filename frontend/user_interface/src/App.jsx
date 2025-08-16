import React, { useState } from "react";
import {
  Keypair,
  TransactionBuilder,
  Networks,
  Operation,
  scval
} from "@stellar/stellar-sdk";
import { SorobanClient } from "@stellar/stellar-sdk";

const CONTRACT_ID = "CDISNHHL75W2C3OBN4V7CDAQO5YHJ7TURQV4NARAOHD5ZD3NMAJXDCVR";
const RPC_URL = "https://soroban-testnet.stellar.org";
const NETWORK_PASSPHRASE = Networks.TESTNET;
const SECRET_KEY = "SAH5HIK6EXLBT3NIC3TWZ4U4J3JWPFYF3FKMPXHMPLBFWG72JCYXY5NK";

function App() {
  const [firstname, setFirstname] = useState("");
  const [lastname, setLastname] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [userInfo, setUserInfo] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [transactionHash, setTransactionHash] = useState("");
  const [status, setStatus] = useState("");

  const rpcClient = new SorobanClient.RPCClient(RPC_URL);
  const keypair = Keypair.fromSecret(SECRET_KEY);

  const submitUserInfo = async () => {
    if (!firstname || !lastname || !email || !phone) {
      alert("Please fill in all fields");
      return;
    }

    setIsLoading(true);
    setTransactionHash("");
    setStatus("Preparing transaction...");

    try {
      const account = await rpcClient.getAccount(keypair.publicKey());

      const tx = new TransactionBuilder(account, {
        fee: "100",
        networkPassphrase: NETWORK_PASSPHRASE,
      })
        .addOperation(
          Operation.invokeHostFunction({
            func: {
              type: "invokeContract",
              invokeContract: {
                contractAddress: CONTRACT_ID,
                functionName: "store_info",
                args: [
                  scval.address(keypair.publicKey()),
                  scval.string(firstname),
                  scval.string(lastname),
                  scval.string(email),
                  scval.string(phone)
                ]
              }
            }
          })
        )
        .setTimeout(30)
        .build();

      setStatus("Simulating transaction...");
      const simResult = await rpcClient.simulateTransaction(tx);

      if (simResult.errorResults) {
        throw new Error("Simulation failed: " + JSON.stringify(simResult.errorResults));
      }

      tx.sign(keypair);

      setStatus("Submitting transaction...");
      const response = await rpcClient.sendTransaction(tx);

      setTransactionHash(response.hash);
      setStatus("Waiting for confirmation...");

      // Poll for completion
      let result;
      do {
        await new Promise((resolve) => setTimeout(resolve, 2000));
        result = await rpcClient.getTransaction(response.hash);
      } while (!result.status || result.status === "NOT_FOUND");

      if (result.status === "SUCCESS") {
        setStatus("Transaction successful!");
        setUserInfo({ firstname, lastname, email, phone });
        alert("User information successfully stored!");

        // Clear form
        setFirstname("");
        setLastname("");
        setEmail("");
        setPhone("");
      } else {
        setStatus("Transaction failed");
        console.error("Transaction failed:", result);
        alert("Transaction failed. Check console for details.");
      }

    } catch (error) {
      console.error("Error submitting transaction:", error);
      setStatus("Error occurred");
      alert("Failed to submit user information. Check console for details.");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchUserInfo = async () => {
    setIsLoading(true);
    setStatus("Fetching user info...");

    try {
      const account = await rpcClient.getAccount(keypair.publicKey());

      const tx = new TransactionBuilder(account, {
        fee: "100",
        networkPassphrase: NETWORK_PASSPHRASE,
      })
        .addOperation(
          Operation.invokeHostFunction({
            func: {
              type: "invokeContract",
              invokeContract: {
                contractAddress: CONTRACT_ID,
                functionName: "get_info",
                args: [scval.address(keypair.publicKey())],
              },
            },
          })
        )
        .setTimeout(30)
        .build();

      const simResult = await rpcClient.simulateTransaction(tx);

      if (simResult.errorResults) {
        throw new Error("Simulation failed: " + JSON.stringify(simResult.errorResults));
      }

      console.log("Fetched data:", simResult.result.retval);
      setStatus("Data fetched successfully");
      alert("Check console for fetched data");

    } catch (error) {
      console.error("Error fetching user info:", error);
      setStatus("Error fetching data");
      alert("Failed to fetch user information. Make sure your contract has a 'get_info' function.");
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    alert("Copied to clipboard!");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md mx-auto bg-white rounded-xl shadow-lg overflow-hidden">
        <div className="px-6 py-8">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mb-4">
              <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-gray-900">Stellar User Registry</h1>
            <p className="text-gray-600 text-sm mt-2">Powered by Soroban Smart Contracts</p>
          </div>

          <div className="space-y-4">
            <input type="text" placeholder="First Name" value={firstname} onChange={(e) => setFirstname(e.target.value)} disabled={isLoading} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100"/>
            <input type="text" placeholder="Last Name" value={lastname} onChange={(e) => setLastname(e.target.value)} disabled={isLoading} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100"/>
            <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} disabled={isLoading} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100"/>
            <input type="tel" placeholder="Phone Number" value={phone} onChange={(e) => setPhone(e.target.value)} disabled={isLoading} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100"/>
          </div>

          <div className="flex space-x-3 pt-6">
            <button onClick={submitUserInfo} disabled={isLoading} className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white py-3 px-4 rounded-lg font-medium transition-colors duration-200">
              {isLoading ? "Processing..." : "Submit"}
            </button>
            <button onClick={fetchUserInfo} disabled={isLoading} className="flex-1 bg-gray-600 hover:bg-gray-700 disabled:bg-gray-400 text-white py-3 px-4 rounded-lg font-medium transition-colors duration-200">
              Fetch Info
            </button>
          </div>

          {status && <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg"><p className="text-blue-800 text-sm font-medium">Status: {status}</p></div>}

          {transactionHash && (
            <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-green-800 font-medium mb-2">Transaction Hash:</p>
              <div className="flex items-center justify-between bg-white p-2 rounded border">
                <code className="text-sm text-gray-800 truncate flex-1 mr-2">{transactionHash}</code>
                <button onClick={() => copyToClipboard(transactionHash)} className="bg-green-100 hover:bg-green-200 text-green-800 px-3 py-1 rounded text-sm font-medium transition-colors duration-200">
                  Copy
                </button>
              </div>
            </div>
          )}

          {userInfo && (
            <div className="mt-4 p-4 bg-indigo-50 border border-indigo-200 rounded-lg">
              <h3 className="text-indigo-800 font-medium mb-3">Stored Information:</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-gray-600">First Name:</span><span className="text-gray-900 font-medium">{userInfo.firstname}</span></div>
                <div className="flex justify-between"><span className="text-gray-600">Last Name:</span><span className="text-gray-900 font-medium">{userInfo.lastname}</span></div>
                <div className="flex justify-between"><span className="text-gray-600">Email:</span><span className="text-gray-900 font-medium">{userInfo.email}</span></div>
                <div className="flex justify-between"><span className="text-gray-600">Phone:</span><span className="text-gray-900 font-medium">{userInfo.phone}</span></div>
              </div>
            </div>
          )}

          <div className="mt-6 p-3 bg-gray-50 rounded-lg">
            <div className="text-xs text-gray-600 space-y-1">
              <p><strong>Contract ID:</strong> {CONTRACT_ID}</p>
              <p><strong>Network:</strong> Testnet</p>
              <p><strong>RPC URL:</strong> {RPC_URL}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
