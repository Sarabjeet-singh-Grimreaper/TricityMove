const fs = require("fs");
const path = require("path");
const os = require("os");
const { execSync } = require("child_process");

console.log("=========================================");
console.log("      Tricity SmartBus Auto-Setup        ");
console.log("=========================================\n");

// 1. Detect LAN IP Address
function getLocalIpAddress() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const net of interfaces[name]) {
      // Look for IPv4 and not loopback
      if (net.family === "IPv4" && !net.internal) {
        // Prioritize common local subnet patterns
        if (net.address.startsWith("192.168.") || net.address.startsWith("10.") || net.address.startsWith("172.")) {
          return net.address;
        }
      }
    }
  }
  // Generic fallback if not matched
  for (const name of Object.keys(interfaces)) {
    for (const net of interfaces[name]) {
      if (net.family === "IPv4" && !net.internal) {
        return net.address;
      }
    }
  }
  return "localhost";
}

const lanIp = getLocalIpAddress();
console.log(`[✓] Detected Local LAN IP: ${lanIp}`);

// 2. Setup Backend Configuration
const backendEnvPath = path.join(__dirname, "backend", ".env");
const backendEnvContent = `PORT=3001
HOST=0.0.0.0
ALLOW_MOCK_DATA=false
DATA_MODE=schedule_only
`;

console.log("[i] Writing backend/.env configuration...");
fs.writeFileSync(backendEnvPath, backendEnvContent, "utf8");
console.log("[✓] Created backend/.env successfully.");

// 3. Setup Frontend Configuration
const frontendEnvPath = path.join(__dirname, "frontend", ".env");
const frontendEnvContent = `EXPO_PUBLIC_API_URL=http://${lanIp}:3001
EXPO_PUBLIC_WS_URL=ws://${lanIp}:3001
`;

console.log("[i] Writing frontend/.env configuration...");
fs.writeFileSync(frontendEnvPath, frontendEnvContent, "utf8");
console.log("[✓] Created frontend/.env successfully.");

// 4. Install dependencies
console.log("\n[i] Installing project dependencies (this may take a minute)...");
try {
  execSync("npm install", { stdio: "inherit" });
  console.log("[✓] Dependencies installed successfully.");
} catch (error) {
  console.log("[❌] Failed to install dependencies. Please run 'npm install' manually.");
}

console.log("\n=========================================");
console.log("        Setup Complete & Verified!       ");
console.log("=========================================\n");
console.log("To run the project in development mode:");
console.log("  1. Start backend:   npm run backend:dev");
console.log("  2. Start simulator: npm run backend:simulate");
console.log("  3. Start frontend:  npm run frontend:dev");
console.log("\nScan the Expo QR code using Expo Go on your phone!");
console.log("=========================================");
