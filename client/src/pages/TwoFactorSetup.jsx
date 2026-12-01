import { useState } from "react";

function TwoFactorSetup() {
  const [qrCode, setQrCode] = useState("");
  const [secret, setSecret] = useState("");
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const API_BASE_URL =
    import.meta.env.VITE_API_URL ||
    "https://quiz-application-ulna.onrender.com";

  const setupTwoFactor = async () => {
    try {
      setLoading(true);
      setMessage("");

      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("Please login first.");
      }

      const response = await fetch(
        `${API_BASE_URL}/api/2fa/setup`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            token,
          }),
        }
      );

      const contentType =
        response.headers.get("content-type");

      if (!contentType || !contentType.includes("application/json")) {
        throw new Error(
          "Backend did not return a valid response. Please make sure the server is running."
        );
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to setup 2FA"
        );
      }

      setQrCode(data.qrCode);
      setSecret(data.secret);

      setMessage("");
    } catch (error) {
      console.error("2FA setup error:", error);
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  const verifyTwoFactor = async () => {
    try {
      setLoading(true);
      setMessage("");

      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("Please login first.");
      }

      if (code.length !== 6) {
        throw new Error("Please enter a valid 6-digit code.");
      }

      const response = await fetch(
        `${API_BASE_URL}/api/2fa/verify`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            token,
            code,
          }),
        }
      );

      const contentType =
        response.headers.get("content-type");

      if (!contentType || !contentType.includes("application/json")) {
        throw new Error(
          "Backend did not return a valid response."
        );
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Verification failed"
        );
      }

      setMessage("2FA enabled successfully!");
    } catch (error) {
      console.error("2FA verification error:", error);
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-xl">

        <h1 className="text-2xl font-bold text-white text-center">
          Enable Two-Factor Authentication
        </h1>

        <p className="text-slate-400 text-center mt-2 mb-6">
          Protect your Quiz App account with an authenticator app.
        </p>

        {!qrCode && (
          <button
            onClick={setupTwoFactor}
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 disabled:cursor-not-allowed text-white py-3 rounded-lg font-semibold transition"
          >
            {loading
              ? "Generating QR Code..."
              : "Generate QR Code"}
          </button>
        )}

        {qrCode && (
          <div className="text-center">

            <p className="text-slate-300 text-sm mb-4">
              Scan this QR code using Google Authenticator
              or Microsoft Authenticator.
            </p>

            <div className="bg-white p-4 rounded-xl inline-block">
              <img
                src={qrCode}
                alt="2FA QR Code"
                className="w-64 h-64"
              />
            </div>

            <p className="text-slate-400 text-xs mt-4">
              Or enter this secret manually:
            </p>

            <p className="text-blue-400 text-sm break-all mt-1">
              {secret}
            </p>

            <div className="mt-6">
              <input
                type="text"
                value={code}
                onChange={(event) => {
                  const value = event.target.value
                    .replace(/\D/g, "")
                    .slice(0, 6);

                  setCode(value);
                }}
                placeholder="Enter 6-digit code"
                inputMode="numeric"
                maxLength="6"
                className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white text-center tracking-[0.5em] outline-none focus:border-blue-500"
              />
            </div>

            <button
              onClick={verifyTwoFactor}
              disabled={loading || code.length !== 6}
              className="w-full mt-4 bg-green-600 hover:bg-green-700 disabled:bg-slate-700 disabled:cursor-not-allowed text-white py-3 rounded-lg font-semibold transition"
            >
              {loading
                ? "Verifying..."
                : "Verify & Enable 2FA"}
            </button>

          </div>
        )}

        {message && (
          <div className="mt-5 text-center text-sm text-slate-300">
            {message}
          </div>
        )}

      </div>
    </div>
  );
}

export default TwoFactorSetup;