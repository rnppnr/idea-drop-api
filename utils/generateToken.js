import { SignJWT } from "jose";
import { JWT_SECRET } from "./getJwtSecret.js";

// Function to generate JWT token
// @param {object} payload - The payload to include in the token
// @param {string} expiresIn - Token expiration time (e.g., '1h', '30m', '15m')
export const generateToken = async (payload, expiresIn = "15m") => {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setExpirationTime(expiresIn)
    .sign(JWT_SECRET);
};
